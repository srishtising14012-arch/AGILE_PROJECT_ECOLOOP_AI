import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, query, runTransaction, setDoc, Timestamp, updateDoc, where } from 'firebase/firestore';

const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST;
const rulesDescribe = emulatorHost ? describe : describe.skip;

rulesDescribe('Firestore pickup trip permissions', () => {
  let testEnvironment: RulesTestEnvironment;

  beforeAll(async () => {
    const [host, port] = emulatorHost!.split(':');
    testEnvironment = await initializeTestEnvironment({
      projectId: 'demo-ecoloop-ai',
      firestore: {
        host,
        port: Number(port),
        rules: readFileSync(
          fileURLToPath(new URL('../../firestore.rules', import.meta.url)),
          'utf8'
        ),
      },
    });
  });

  beforeEach(async () => {
    await testEnvironment.clearFirestore();
    await testEnvironment.withSecurityRulesDisabled(async (context) => {
      for (const id of ['receiver-1', 'receiver-2']) {
        await setDoc(doc(context.firestore(), 'profiles', id), {
          role: 'receiver',
          roles: ['receiver'],
          status: 'active',
        });
      }
    });
  });

  afterAll(async () => {
    await testEnvironment.cleanup();
  });

  function tripData(receiverId: string) {
    const now = Timestamp.now();
    return {
      id: 'trip-1',
      receiverId,
      status: 'ACTIVE',
      startingLocation: { address: 'Start point', latitude: 12.9, longitude: 77.5 },
      returnToStart: false,
      departureTime: '2026-10-12T08:00:00.000Z',
      vehicleCapacity: null,
      vehicleCapacityUnit: null,
      stopServiceMinutes: 10,
      stops: [{ resourceId: 'resource-1', status: 'PENDING' }],
      resourceIds: ['resource-1'],
      collectedResourceIds: [],
      routeGeometry: {
        type: 'LineString',
        coordinates: [
          { latitude: 12.9, longitude: 77.5 },
          { latitude: 13, longitude: 77.6 },
        ],
      },
      totalDistanceMeters: 12_000,
      plannedDistanceMeters: 12_000,
      totalDurationSeconds: 2_000,
      constraintIssues: [],
      routingProvider: 'straight-line estimate',
      routingProfile: 'haversine',
      revision: 1,
      createdAt: now,
      updatedAt: now,
    };
  }

  it('allows an active receiver to save and update their own private trip', async () => {
    const receiver = testEnvironment.authenticatedContext('receiver-1').firestore();
    const trip = doc(receiver, 'pickup_trips', 'trip-1');
    await assertSucceeds(setDoc(trip, tripData('receiver-1')));
    await assertSucceeds(updateDoc(trip, {
      status: 'COMPLETED',
      updatedAt: Timestamp.now(),
      completedAt: new Date().toISOString(),
      revision: 2,
    }));
    expect((await getDoc(trip)).data()?.status).toBe('COMPLETED');
  });

  it('denies other accounts from reading or changing a receiver trip', async () => {
    await testEnvironment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'pickup_trips', 'trip-1'), tripData('receiver-1'));
    });
    const otherReceiver = testEnvironment.authenticatedContext('receiver-2').firestore();
    const trip = doc(otherReceiver, 'pickup_trips', 'trip-1');
    await assertFails(getDoc(trip));
    await assertFails(updateDoc(trip, { status: 'CANCELLED' }));
  });

  it('does not allow receivers to save trip data under another receiver identity', async () => {
    const receiver = testEnvironment.authenticatedContext('receiver-1').firestore();
    await assertFails(setDoc(
      doc(receiver, 'pickup_trips', 'trip-1'),
      tripData('receiver-2')
    ));
  });

  it('only returns trips owned by the receiver in an owner-filtered query', async () => {
    await testEnvironment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'pickup_trips', 'trip-1'), tripData('receiver-1'));
    });
    const receiver = testEnvironment.authenticatedContext('receiver-2').firestore();
    await assertFails(getDoc(doc(receiver, 'pickup_trips', 'trip-1')));
    const ownTrips = query(
      collection(receiver, 'pickup_trips'),
      where('receiverId', '==', 'receiver-2')
    );
    expect((await assertSucceeds(getDocs(ownTrips))).empty).toBe(true);
  });

  it('atomically marks the provider listing collected with the receiver trip stop', async () => {
    await testEnvironment.withSecurityRulesDisabled(async (context) => {
      const database = context.firestore();
      await setDoc(doc(database, 'profiles', 'provider-1'), {
        role: 'provider',
        roles: ['provider'],
        status: 'active',
      });
      await setDoc(doc(database, 'resources', 'resource-1'), {
        provider_id: 'provider-1',
        status: 'MATCHED',
        location_confirmed: false,
        latitude: null,
        longitude: null,
      });
      await setDoc(doc(database, 'resource_requests', 'resource-1__receiver-1'), {
        resourceId: 'resource-1',
        receiverId: 'receiver-1',
        providerId: 'provider-1',
        status: 'ACCEPTED',
      });
      const legacyTrip = tripData('receiver-1');
      Reflect.deleteProperty(legacyTrip, 'collectedResourceIds');
      await setDoc(doc(database, 'pickup_trips', 'trip-1'), legacyTrip);
    });

    const receiver = testEnvironment.authenticatedContext('receiver-1').firestore();
    const trip = doc(receiver, 'pickup_trips', 'trip-1');
    const resource = doc(receiver, 'resources', 'resource-1');
    await assertSucceeds(runTransaction(receiver, async (transaction) => {
      transaction.update(trip, {
        status: 'COMPLETED',
        stops: [{ resourceId: 'resource-1', status: 'COLLECTED' }],
        collectedResourceIds: ['resource-1'],
        updatedAt: Timestamp.now(),
        completedAt: new Date().toISOString(),
        revision: 2,
      });
      transaction.update(resource, {
        status: 'COLLECTED',
        pickup_trip_id: 'trip-1',
        updated_at: Timestamp.now(),
      });
    }));
    expect((await getDoc(resource)).data()?.status).toBe('COLLECTED');
    const provider = testEnvironment.authenticatedContext('provider-1').firestore();
    expect((await getDoc(doc(provider, 'resources', 'resource-1'))).data()?.status).toBe('COLLECTED');
  });

  it('does not allow a receiver to mark the resource collected without the matching trip update', async () => {
    await testEnvironment.withSecurityRulesDisabled(async (context) => {
      const database = context.firestore();
      await setDoc(doc(database, 'profiles', 'provider-1'), {
        role: 'provider',
        roles: ['provider'],
        status: 'active',
      });
      await setDoc(doc(database, 'resources', 'resource-1'), {
        provider_id: 'provider-1',
        status: 'MATCHED',
        location_confirmed: false,
        latitude: null,
        longitude: null,
      });
      await setDoc(doc(database, 'resource_requests', 'resource-1__receiver-1'), {
        resourceId: 'resource-1',
        receiverId: 'receiver-1',
        providerId: 'provider-1',
        status: 'ACCEPTED',
      });
    });
    const receiver = testEnvironment.authenticatedContext('receiver-1').firestore();
    await assertFails(updateDoc(doc(receiver, 'resources', 'resource-1'), {
      status: 'COLLECTED',
      pickup_trip_id: 'trip-1',
      updated_at: Timestamp.now(),
    }));
  });

  it('allows a receiver to migrate an old completed trip while marking its matched listing collected', async () => {
    await testEnvironment.withSecurityRulesDisabled(async (context) => {
      const database = context.firestore();
      await setDoc(doc(database, 'profiles', 'provider-1'), {
        role: 'provider',
        roles: ['provider'],
        status: 'active',
      });
      await setDoc(doc(database, 'resources', 'resource-1'), {
        provider_id: 'provider-1',
        status: 'MATCHED',
        location_confirmed: false,
        latitude: null,
        longitude: null,
      });
      await setDoc(doc(database, 'resource_requests', 'resource-1__receiver-1'), {
        resourceId: 'resource-1',
        receiverId: 'receiver-1',
        providerId: 'provider-1',
        status: 'ACCEPTED',
      });
      const legacyTrip = tripData('receiver-1');
      legacyTrip.status = 'COMPLETED';
      legacyTrip.stops = [{ resourceId: 'resource-1', status: 'COLLECTED' }];
      Reflect.deleteProperty(legacyTrip, 'collectedResourceIds');
      await setDoc(doc(database, 'pickup_trips', 'trip-1'), legacyTrip);
    });

    const receiver = testEnvironment.authenticatedContext('receiver-1').firestore();
    const trip = doc(receiver, 'pickup_trips', 'trip-1');
    const resource = doc(receiver, 'resources', 'resource-1');
    await assertSucceeds(runTransaction(receiver, async (transaction) => {
      const tripSnapshot = await transaction.get(trip);
      expect(tripSnapshot.exists()).toBe(true);
      transaction.update(trip, {
        collectedResourceIds: ['resource-1'],
        revision: 2,
        updatedAt: Timestamp.now(),
      });
      transaction.update(resource, {
        status: 'COLLECTED',
        pickup_trip_id: 'trip-1',
        updated_at: Timestamp.now(),
      });
    }));
    const provider = testEnvironment.authenticatedContext('provider-1').firestore();
    expect((await getDoc(doc(provider, 'resources', 'resource-1'))).data()?.status).toBe('COLLECTED');
  });
});
