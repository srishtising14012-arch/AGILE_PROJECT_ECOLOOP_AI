import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, runTransaction, setDoc, Timestamp, updateDoc } from 'firebase/firestore';

const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST;
const rulesDescribe = emulatorHost ? describe : describe.skip;

rulesDescribe('Firestore gamification permissions', () => {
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
      const database = context.firestore();
      await setDoc(doc(database, 'profiles', 'provider-1'), {
        role: 'provider',
        roles: ['provider'],
        account_type: 'individual',
        status: 'active',
        eco_points: 0,
        resources_recovered: 0,
        successful_exchanges: 0,
      });
      await setDoc(doc(database, 'resources', 'resource-1'), {
        provider_id: 'provider-1',
        status: 'AVAILABLE',
        location_confirmed: false,
        latitude: null,
        longitude: null,
        verification: { status: 'AI_CLASSIFIED' },
      });
      await setDoc(doc(database, 'eco_activities', 'activity-1'), {
        userId: 'provider-1',
        type: 'handover_completed',
      });
    });
  });

  afterAll(async () => {
    await testEnvironment.cleanup();
  });

  it('requires zero points when creating an account and denies client balance edits', async () => {
    const provider = testEnvironment.authenticatedContext('new-provider').firestore();
    const profile = doc(provider, 'profiles', 'new-provider');
    const profileData = {
      role: 'provider',
      roles: ['provider'],
      account_type: 'individual',
      status: 'active',
      eco_points: 0,
      resources_recovered: 0,
      successful_exchanges: 0,
    };
    await assertSucceeds(setDoc(profile, profileData));
    await assertSucceeds(updateDoc(profile, { full_name: 'Updated Provider' }));
    expect((await getDoc(profile)).data()?.full_name).toBe('Updated Provider');
    await assertFails(updateDoc(profile, { leaderboardOptIn: true, leaderboardDisplayName: 'Provider One' }));
    await assertFails(setDoc(doc(testEnvironment.authenticatedContext('fraudster').firestore(), 'profiles', 'fraudster'), {
      ...profileData,
      eco_points: 1000,
    }));
    await assertFails(updateDoc(profile, { eco_points: 1000 }));
  });

  it('denies clients writing verification, activity, ledger, claims, and leaderboard data', async () => {
    const provider = testEnvironment.authenticatedContext('provider-1').firestore();
    await assertSucceeds(updateDoc(doc(provider, 'resources', 'resource-1'), {
      title: 'Updated resource',
    }));
    await assertFails(updateDoc(doc(provider, 'resources', 'resource-1'), {
      verification: {
        status: 'VERIFIED',
        verifiedBy: 'provider-1',
        userDecision: 'CONFIRMED',
      },
    }));
    await assertFails(setDoc(doc(provider, 'eco_activities', 'forged-activity'), {
      userId: 'provider-1',
      type: 'handover_completed',
    }));
    await assertFails(setDoc(doc(provider, 'eco_points_ledger', 'forged-ledger'), {
      userId: 'provider-1',
      points: 500,
    }));
    await assertFails(setDoc(doc(provider, 'eco_mission_claims', 'forged-claim'), {
      userId: 'provider-1',
      points: 500,
    }));
    await assertFails(setDoc(doc(provider, 'eco_leaderboards', 'forged-entry'), {
      userId: 'provider-1',
      points: 500,
    }));
  });

  it('allows an active provider to verify their resource and create its audit record atomically', async () => {
    const provider = testEnvironment.authenticatedContext('provider-1').firestore();
    const resource = doc(provider, 'resources', 'resource-1');
    const history = doc(provider, 'verification_history', 'verification-1');
    const verifiedAt = Timestamp.now();

    await testEnvironment.withSecurityRulesDisabled(async (context) => {
      await updateDoc(doc(context.firestore(), 'resources', 'resource-1'), {
        location_confirmed: true,
        address: 'Katpadi',
        latitude: 12.97,
        longitude: 79.16,
      });
      await setDoc(doc(context.firestore(), 'resource_private_locations', 'resource-1'), {
        address: 'Exact pickup point',
        latitude: 12.97,
        longitude: 79.16,
        confirmed: true,
      });
    });

    await assertSucceeds(runTransaction(provider, async (transaction) => {
      transaction.update(resource, {
        verification: {
          status: 'VERIFIED',
          verifiedBy: 'provider-1',
          verifiedAt,
          userDecision: 'CONFIRMED',
          correction: null,
          correctionReason: null,
        },
        updated_at: verifiedAt,
      });
      transaction.set(history, {
        resourceId: 'resource-1',
        resourceTitle: 'Cardboard boxes',
        providerId: 'provider-1',
        aiPrediction: null,
        aiResult: null,
        userDecision: 'CONFIRMED',
        decision: 'CONFIRMED',
        correction: null,
        correctionReason: null,
        verifiedAt,
        createdAt: verifiedAt,
      });
    }));

    expect((await getDoc(resource)).data()?.verification.status).toBe('VERIFIED');
    expect((await getDoc(history)).data()?.resourceId).toBe('resource-1');
  });

  it('denies a provider from verifying another provider resource or fabricating verification history', async () => {
    const otherProvider = testEnvironment.authenticatedContext('provider-2').firestore();
    await testEnvironment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'profiles', 'provider-2'), {
        role: 'provider',
        roles: ['provider'],
        account_type: 'individual',
        status: 'active',
        eco_points: 0,
        resources_recovered: 0,
        successful_exchanges: 0,
      });
    });

    await assertFails(updateDoc(doc(otherProvider, 'resources', 'resource-1'), {
      verification: {
        status: 'VERIFIED',
        verifiedBy: 'provider-2',
        verifiedAt: Timestamp.now(),
        userDecision: 'CONFIRMED',
        correction: null,
        correctionReason: null,
      },
    }));
    await assertFails(setDoc(doc(otherProvider, 'verification_history', 'forged-history'), {
      resourceId: 'resource-1',
      providerId: 'provider-2',
      userDecision: 'CONFIRMED',
      verifiedAt: Timestamp.now(),
    }));
  });

  it('allows owners to read their private activity but denies other accounts', async () => {
    const owner = testEnvironment.authenticatedContext('provider-1').firestore();
    const otherUser = testEnvironment.authenticatedContext('receiver-1').firestore();
    await assertSucceeds(getDoc(doc(owner, 'eco_activities', 'activity-1')));
    await assertFails(getDoc(doc(otherUser, 'eco_activities', 'activity-1')));
  });
});
