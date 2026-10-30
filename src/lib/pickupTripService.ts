import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { distanceBetweenCoordinates, type ResourceLocation } from '@/lib/location';

export type PickupStopStatus = 'PENDING' | 'COLLECTED' | 'SKIPPED' | 'RESCHEDULED';
export type PickupTripStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

export interface AcceptedPickupResource {
  resourceId: string;
  title: string;
  address?: string;
  category?: string;
  latitude?: number;
  longitude?: number;
  quantity?: number;
  unit?: string;
  availableFrom?: string;
  availableUntil?: string;
  unavailableReason?: string;
}

export interface PickupTripStop extends Omit<AcceptedPickupResource, 'availableFrom' | 'availableUntil'> {
  address: string;
  category: string;
  latitude: number;
  longitude: number;
  quantity: number;
  unit: string;
  availableFrom: string | null;
  availableUntil: string | null;
  status: PickupStopStatus;
  stopNumber: number;
  estimatedArrival: string;
  statusUpdatedAt?: string;
  statusHistory?: Array<{ status: PickupStopStatus; at: string }>;
}

export interface PickupTrip {
  id: string;
  receiverId: string;
  status: PickupTripStatus;
  startingLocation: ResourceLocation;
  returnToStart: boolean;
  departureTime: string;
  vehicleCapacity: number | null;
  vehicleCapacityUnit: string | null;
  stopServiceMinutes: number;
  stops: PickupTripStop[];
  resourceIds: string[];
  collectedResourceIds: string[];
  routeGeometry: { type: 'LineString'; coordinates: Array<{ latitude: number; longitude: number }> };
  totalDistanceMeters: number;
  plannedDistanceMeters: number;
  totalDurationSeconds: number;
  constraintIssues: string[];
  routingProvider: string;
  routingProfile: string;
  revision: number;
  createdAt?: string;
  updatedAt?: string;
  completedAt?: string;
}

export interface PickupTripSummary {
  tripsTotal: number;
  tripsActive: number;
  tripsCompleted: number;
  stopsCollected: number;
  completedDistanceMeters: number;
}

const MAX_TRIP_STOPS = 20;
const AVERAGE_SPEED_METERS_PER_SECOND = 25_000 / 3_600;

function toIso(value: unknown): string | undefined {
  if (value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    return value.toDate().toISOString();
  }
  if (value instanceof Date) return value.toISOString();
  return undefined;
}

function requireReceiverId(): string {
  const receiverId = auth.currentUser?.uid;
  if (!receiverId) throw new Error('Sign in to plan and save pickup trips.');
  return receiverId;
}

function tripFromData(id: string, data: DocumentData): PickupTrip {
  return {
    id,
    receiverId: data.receiverId,
    status: data.status,
    startingLocation: data.startingLocation,
    returnToStart: data.returnToStart,
    departureTime: data.departureTime,
    vehicleCapacity: data.vehicleCapacity ?? null,
    vehicleCapacityUnit: data.vehicleCapacityUnit ?? null,
    stopServiceMinutes: data.stopServiceMinutes,
    stops: data.stops ?? [],
    resourceIds: data.resourceIds ?? [],
    collectedResourceIds: data.collectedResourceIds ?? (data.stops ?? [])
      .filter((stop: PickupTripStop) => stop.status === 'COLLECTED')
      .map((stop: PickupTripStop) => stop.resourceId),
    routeGeometry: data.routeGeometry,
    totalDistanceMeters: data.totalDistanceMeters,
    plannedDistanceMeters: data.plannedDistanceMeters,
    totalDurationSeconds: data.totalDurationSeconds,
    constraintIssues: data.constraintIssues ?? [],
    routingProvider: 'straight-line estimate',
    routingProfile: 'haversine',
    revision: data.revision ?? 1,
    ...(toIso(data.createdAt) ? { createdAt: toIso(data.createdAt) } : {}),
    ...(toIso(data.updatedAt) ? { updatedAt: toIso(data.updatedAt) } : {}),
    ...(toIso(data.completedAt) ? { completedAt: toIso(data.completedAt) } : {}),
  };
}

function distanceMeters(first: { latitude: number; longitude: number }, second: { latitude: number; longitude: number }): number {
  return distanceBetweenCoordinates(first, second) * 1000;
}

function isCoordinate(latitude: unknown, longitude: unknown): boolean {
  return typeof latitude === 'number' &&
    Number.isFinite(latitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    typeof longitude === 'number' &&
    Number.isFinite(longitude) &&
    longitude >= -180 &&
    longitude <= 180;
}

function getUnavailableReason(
  resource: DocumentData,
  location: DocumentData | undefined
): string | undefined {
  if (
    resource.status !== 'MATCHED' ||
    resource.verification?.status !== 'VERIFIED' ||
    typeof resource.verification?.verifiedBy !== 'string'
  ) {
    return 'The resource must be matched and verified before it can be collected.';
  }
  if (
    !location ||
    location.confirmed !== true ||
    !isCoordinate(location.latitude, location.longitude) ||
    typeof location.address !== 'string' ||
    !location.address.trim()
  ) {
    return 'The provider must confirm a valid pickup location.';
  }
  if (
    typeof resource.quantity !== 'number' ||
    !Number.isFinite(resource.quantity) ||
    resource.quantity <= 0 ||
    !['kg', 'grams', 'litres', 'pieces', 'units'].includes(resource.unit)
  ) {
    return 'The resource has an invalid quantity or unit for pickup planning.';
  }
  return undefined;
}

export async function getAcceptedPickupResources(
  receiverId: string,
  excludedResourceIds: string[] = []
): Promise<AcceptedPickupResource[]> {
  if (!receiverId) throw new Error('Sign in as a receiver to load accepted pickup resources.');

  const [requestSnapshot, matchSnapshot] = await Promise.all([
    getDocs(query(
      collection(db, 'resource_requests'),
      where('receiverId', '==', receiverId)
    )),
    getDocs(query(
      collection(db, 'matches'),
      where('receiverId', '==', receiverId)
    )),
  ]);
  const resourceIds = new Set<string>();
  for (const request of requestSnapshot.docs) {
    const data = request.data();
    const id = data.status === 'ACCEPTED' ? data.resourceId : undefined;
    if (typeof id === 'string' && id) resourceIds.add(id);
  }
  for (const match of matchSnapshot.docs) {
    const data = match.data();
    const id = data.status === 'ACCEPTED' ? data.resourceId : undefined;
    if (typeof id === 'string' && id) resourceIds.add(id);
  }
  for (const resourceId of excludedResourceIds) resourceIds.delete(resourceId);

  const resources = await Promise.all([...resourceIds].map(async (resourceId): Promise<AcceptedPickupResource | null> => {
    const resourceSnapshot = await getDoc(doc(db, 'resources', resourceId));
    if (!resourceSnapshot.exists()) {
      return {
        resourceId,
        title: 'Accepted resource',
        unavailableReason: 'The resource listing could not be found.',
      };
    }
    const resource = resourceSnapshot.data();
    if (resource.status === 'COLLECTED' || resource.status === 'COMPLETED') return null;
    const locationSnapshot = await getDoc(doc(db, 'resource_private_locations', resourceId));
    const location = locationSnapshot.exists() ? locationSnapshot.data() : undefined;
    const unavailableReason = getUnavailableReason(resource, location);

    return {
      resourceId,
      title: typeof resource.title === 'string' ? resource.title : 'Accepted resource',
      category: typeof resource.category === 'string' ? resource.category : 'Other',
      quantity: typeof resource.quantity === 'number' ? resource.quantity : undefined,
      unit: typeof resource.unit === 'string' ? resource.unit : undefined,
      address: location?.address,
      latitude: location?.latitude,
      longitude: location?.longitude,
      availableFrom: toIso(resource.available_from),
      availableUntil: toIso(resource.available_until),
      unavailableReason,
    };
  }));
  return resources.filter((resource): resource is AcceptedPickupResource => resource !== null);
}

export async function getPickupTrips(): Promise<PickupTrip[]> {
  const receiverId = requireReceiverId();
  const snapshot = await getDocs(query(
    collection(db, 'pickup_trips'),
    where('receiverId', '==', receiverId)
  ));
  const trips = snapshot.docs
    .map((trip) => tripFromData(trip.id, trip.data()))
    .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));
  return trips;
}

export async function savePickupTrip(input: {
  tripId?: string;
  resourceIds: string[];
  startingLocation: ResourceLocation;
  returnToStart: boolean;
  departureTime: string;
  vehicleCapacity: number | null;
  vehicleCapacityUnit: string | null;
  stopServiceMinutes: number;
}): Promise<PickupTrip> {
  const receiverId = requireReceiverId();
  const requestedIds = [...new Set(input.resourceIds)];
  if (requestedIds.length === 0 || requestedIds.length > MAX_TRIP_STOPS) {
    throw new Error(`Select between 1 and ${MAX_TRIP_STOPS} accepted resources.`);
  }
  if (!input.startingLocation.address.trim() ||
      !isCoordinate(input.startingLocation.latitude, input.startingLocation.longitude)) {
    throw new Error('Choose a valid starting location on the map.');
  }
  const departure = Date.parse(input.departureTime);
  if (!Number.isFinite(departure)) throw new Error('Choose a valid departure time.');
  if (!Number.isInteger(input.stopServiceMinutes) || input.stopServiceMinutes < 0 || input.stopServiceMinutes > 240) {
    throw new Error('Pickup time per stop must be between 0 and 240 minutes.');
  }

  const acceptedResources = await getAcceptedPickupResources(receiverId);
  const resourcesById = new Map(acceptedResources.map((resource) => [resource.resourceId, resource]));
  const selected = requestedIds.map((id) => {
    const resource = resourcesById.get(id);
    if (!resource || resource.unavailableReason) {
      throw new Error('An accepted resource is missing a confirmed pickup location or is no longer eligible.');
    }
    const { latitude, longitude, quantity, unit } = resource;
    if (
      typeof latitude !== 'number' ||
      typeof longitude !== 'number' ||
      typeof quantity !== 'number' ||
      typeof unit !== 'string' ||
      !isCoordinate(latitude, longitude)
    ) {
      throw new Error('An accepted resource is missing valid pickup coordinates or quantity details.');
    }
    return { ...resource, latitude, longitude, quantity, unit };
  });

  const existingRef = input.tripId ? doc(db, 'pickup_trips', input.tripId) : null;
  const existingSnapshot = existingRef ? await getDoc(existingRef) : null;
  if (existingSnapshot && (!existingSnapshot.exists() || existingSnapshot.data().receiverId !== receiverId)) {
    throw new Error('This pickup trip could not be found for your account.');
  }
  const existing = existingSnapshot?.exists()
    ? tripFromData(existingSnapshot.id, existingSnapshot.data())
    : null;
  if (existing && existing.status !== 'ACTIVE') {
    throw new Error('Only active trips can be changed. Start a new trip instead.');
  }
  const previousStops = existing?.stops ?? [];
  const finalizedStops = previousStops.filter((stop) =>
    !requestedIds.includes(stop.resourceId) && ['COLLECTED', 'SKIPPED'].includes(stop.status)
  );
  if (finalizedStops.length + requestedIds.length > MAX_TRIP_STOPS) {
    throw new Error(`A trip can contain at most ${MAX_TRIP_STOPS} resources, including completed or skipped stops.`);
  }
  const activeStops: PickupTripStop[] = selected.map((resource) => {
    const previous = previousStops.find((stop) => stop.resourceId === resource.resourceId);
    if (previous?.status === 'COLLECTED') {
      throw new Error(`${resource.title} is already marked collected in this trip.`);
    }
    return {
      resourceId: resource.resourceId,
      title: resource.title,
      address: resource.address ?? '',
      category: resource.category ?? 'Other',
      latitude: resource.latitude,
      longitude: resource.longitude,
      quantity: resource.quantity,
      unit: resource.unit,
      availableFrom: resource.availableFrom ?? null,
      availableUntil: resource.availableUntil ?? null,
      status: previous?.status === 'SKIPPED' ? 'PENDING' : previous?.status ?? 'PENDING',
      stopNumber: 0,
      estimatedArrival: previous?.estimatedArrival ?? input.departureTime,
      ...(previous?.statusUpdatedAt ? { statusUpdatedAt: previous.statusUpdatedAt } : {}),
      ...(previous?.statusHistory ? { statusHistory: previous.statusHistory } : {}),
    };
  });
  const remaining = new Set(activeStops.map((_, index) => index));
  const ordered: PickupTripStop[] = [];
  let current = input.startingLocation;
  while (remaining.size > 0) {
    let nearestIndex = -1;
    let nearestDistance = Number.POSITIVE_INFINITY;
    for (const index of remaining) {
      const stop = activeStops[index];
      const distance = distanceMeters(current, stop);
      if (distance < nearestDistance) {
        nearestIndex = index;
        nearestDistance = distance;
      }
    }
    const next = activeStops[nearestIndex];
    ordered.push({ ...next, stopNumber: ordered.length + 1 });
    current = next;
    remaining.delete(nearestIndex);
  }

  let estimatedDistance = 0;
  let clock = departure;
  let previousPoint = input.startingLocation;
  const constraintIssues: string[] = [];
  ordered.forEach((stop) => {
    const legDistance = distanceMeters(previousPoint, stop);
    estimatedDistance += legDistance;
    const arrival = clock + (legDistance / AVERAGE_SPEED_METERS_PER_SECOND) * 1000;
    const earliest = stop.availableFrom ? Date.parse(stop.availableFrom) : Number.NaN;
    const latest = stop.availableUntil ? Date.parse(stop.availableUntil) : Number.NaN;
    const serviceStart = Number.isFinite(earliest) ? Math.max(arrival, earliest) : arrival;
    if (Number.isFinite(latest) && serviceStart > latest) {
      constraintIssues.push(`${stop.title}: the approximate arrival is outside the pickup window.`);
    }
    stop.estimatedArrival = new Date(serviceStart).toISOString();
    clock = serviceStart + input.stopServiceMinutes * 60_000;
    previousPoint = stop;
  });
  if (input.returnToStart) {
    const returnDistance = distanceMeters(previousPoint, input.startingLocation);
    estimatedDistance += returnDistance;
    clock += (returnDistance / AVERAGE_SPEED_METERS_PER_SECOND) * 1000;
  }
  const estimatedDuration = Math.max(0, (clock - departure) / 1000);
  if (input.vehicleCapacity != null) {
    const total = ordered.reduce((sum, stop) => sum + stop.quantity, 0);
    const allSameUnit = ordered.every((stop) => stop.unit === input.vehicleCapacityUnit);
    const massUnits = ordered.every((stop) => ['kg', 'grams'].includes(stop.unit)) &&
      ['kg', 'grams'].includes(input.vehicleCapacityUnit ?? '');
    if (allSameUnit || massUnits) {
      const normalized = ordered.reduce((sum, stop) => {
        const quantity = massUnits && stop.unit === 'grams' && input.vehicleCapacityUnit === 'kg'
          ? stop.quantity / 1000
          : massUnits && stop.unit === 'kg' && input.vehicleCapacityUnit === 'grams'
            ? stop.quantity * 1000
            : stop.quantity;
        return sum + quantity;
      }, 0);
      if (normalized > input.vehicleCapacity) constraintIssues.push('Selected resources exceed vehicle capacity.');
    } else if (total > 0) {
      constraintIssues.push('Vehicle capacity could not be checked because selected resource units differ.');
    }
  }

  const stops = [...ordered, ...finalizedStops];
  const geometry: [number, number][] = [
    [input.startingLocation.longitude, input.startingLocation.latitude],
    ...ordered.map((stop) => [stop.longitude, stop.latitude] as [number, number]),
    ...(input.returnToStart ? [[input.startingLocation.longitude, input.startingLocation.latitude] as [number, number]] : []),
  ];
  const tripId = input.tripId ?? doc(collection(db, 'pickup_trips')).id;
  const now = new Date().toISOString();
  const trip: PickupTrip = {
    id: tripId,
    receiverId,
    status: 'ACTIVE',
    startingLocation: input.startingLocation,
    returnToStart: input.returnToStart,
    departureTime: input.departureTime,
    vehicleCapacity: input.vehicleCapacity,
    vehicleCapacityUnit: input.vehicleCapacityUnit,
    stopServiceMinutes: input.stopServiceMinutes,
    stops,
    resourceIds: [...new Set(stops.map((stop) => stop.resourceId))],
    collectedResourceIds: stops
      .filter((stop) => stop.status === 'COLLECTED')
      .map((stop) => stop.resourceId),
    routeGeometry: {
      type: 'LineString',
      coordinates: geometry.map(([longitude, latitude]) => ({ latitude, longitude })),
    },
    totalDistanceMeters: estimatedDistance,
    plannedDistanceMeters: estimatedDistance,
    totalDurationSeconds: estimatedDuration,
    constraintIssues,
    routingProvider: 'straight-line estimate',
    routingProfile: 'haversine',
    revision: (existing?.revision ?? 0) + 1,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  const tripRef = doc(db, 'pickup_trips', tripId);
  if (existing) {
    const update = { ...trip };
    delete update.createdAt;
    if (!update.completedAt) delete update.completedAt;
    await updateDoc(tripRef, {
      ...update,
      updatedAt: serverTimestamp(),
    });
  } else {
    await setDoc(tripRef, {
      ...trip,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  return trip;
}

export async function updatePickupTripStop(input: {
  tripId: string;
  resourceId: string;
  status: PickupStopStatus;
  availableFrom?: string;
  availableUntil?: string;
}): Promise<PickupTrip> {
  const receiverId = requireReceiverId();
  const tripRef = doc(db, 'pickup_trips', input.tripId);
  const resourceRef = doc(db, 'resources', input.resourceId);
  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(tripRef);
    if (!snapshot.exists() || snapshot.data().receiverId !== receiverId) {
      throw new Error('This pickup trip could not be found for your account.');
    }
    const trip = tripFromData(snapshot.id, snapshot.data());
    if (trip.status !== 'ACTIVE') throw new Error('This pickup trip is no longer active.');
    const index = trip.stops.findIndex((stop) => stop.resourceId === input.resourceId);
    if (index < 0) throw new Error('The selected pickup stop is not part of this trip.');
    const previous = trip.stops[index];
    if (['COLLECTED', 'SKIPPED'].includes(previous.status)) {
      throw new Error('This pickup stop has already been completed or skipped.');
    }
    const resourceSnapshot = input.status === 'COLLECTED'
      ? await transaction.get(resourceRef)
      : null;
    if (input.status === 'COLLECTED' &&
        (!resourceSnapshot?.exists() || resourceSnapshot.data().status !== 'MATCHED')) {
      throw new Error('The provider listing is no longer matched and cannot be marked collected.');
    }

    const now = new Date().toISOString();
    const stops = trip.stops.map((stop, stopIndex) => stopIndex === index
      ? {
          ...stop,
          status: input.status,
          statusUpdatedAt: now,
          ...(input.status === 'RESCHEDULED' ? {
            availableFrom: input.availableFrom ?? null,
            availableUntil: input.availableUntil ?? null,
          } : {}),
          statusHistory: [...(stop.statusHistory ?? []), { status: input.status, at: now }],
        }
      : stop
    );
    const collectedResourceIds = input.status === 'COLLECTED'
      ? [...new Set([...trip.collectedResourceIds, input.resourceId])]
      : trip.collectedResourceIds;
    const activeStops = stops.filter((stop) => !['COLLECTED', 'SKIPPED'].includes(stop.status));
    const status: PickupTripStatus = activeStops.length > 0
      ? 'ACTIVE'
      : stops.some((stop) => stop.status === 'COLLECTED') ? 'COMPLETED' : 'CANCELLED';
    const updated: PickupTrip = {
      ...trip,
      status,
      stops,
      resourceIds: stops.map((stop) => stop.resourceId),
      collectedResourceIds,
      routeGeometry: {
        type: 'LineString',
        coordinates: [
          { latitude: trip.startingLocation.latitude, longitude: trip.startingLocation.longitude },
          ...activeStops.map((stop) => ({ latitude: stop.latitude, longitude: stop.longitude })),
          ...(trip.returnToStart && activeStops.length > 0
            ? [{ latitude: trip.startingLocation.latitude, longitude: trip.startingLocation.longitude }]
            : activeStops.length === 0
              ? [{ latitude: trip.startingLocation.latitude, longitude: trip.startingLocation.longitude }]
              : []),
        ],
      },
      updatedAt: now,
      ...(status === 'COMPLETED' ? { completedAt: now } : {}),
    };
    const update = { ...updated };
    delete update.createdAt;
    if (!update.completedAt) delete update.completedAt;
    transaction.update(tripRef, {
      ...update,
      updatedAt: serverTimestamp(),
    });
    if (input.status === 'COLLECTED') {
      transaction.update(resourceRef, {
        status: 'COLLECTED',
        pickup_trip_id: trip.id,
        updated_at: serverTimestamp(),
      });
    }
    return updated;
  });
}

export async function getPickupTripSummary(): Promise<PickupTripSummary> {
  const trips = await getPickupTrips();
  const completedTrips = trips.filter((trip) => trip.status === 'COMPLETED');
  return {
    tripsTotal: trips.length,
    tripsActive: trips.filter((trip) => trip.status === 'ACTIVE').length,
    tripsCompleted: completedTrips.length,
    stopsCollected: trips.reduce(
      (total, trip) => total + trip.stops.filter((stop) => stop.status === 'COLLECTED').length,
      0
    ),
    completedDistanceMeters: completedTrips.reduce((total, trip) => total + trip.totalDistanceMeters, 0),
  };
}
