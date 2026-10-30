import {
  collection,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  Timestamp,
  updateDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  writeBatch,
  type DocumentData,
  type QueryConstraint,
} from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { functions } from '@/lib/firebaseFunctions';
import { httpsCallable } from 'firebase/functions';
import {
  analyzeResourceWithAi,
  getVerificationStatus,
} from '@/lib/aiAnalysis';
import type {
  Profile,
  Resource,
  CreateResourceData,
  ResourceStatus,
  ResourceAiAnalysis,
  ResourceAiFeedback,
  ResourceVerification,
} from '@/lib/types';
import {
  approximateCoordinates,
  isValidCoordinates,
  type ResourceLocation,
} from '@/lib/location';
import { normalizeRoles } from '@/lib/roles';

const COLLECTION = 'resources';
const PRIVATE_LOCATIONS = 'resource_private_locations';

export function createResourceSubmissionId(): string {
  return doc(collection(db, COLLECTION)).id;
}

function toResource(id: string, data: DocumentData): Resource {
  const toIso = (value: unknown) => {
    if (value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
      return value.toDate().toISOString();
    }
    return value instanceof Date ? value.toISOString() : new Date().toISOString();
  };

  return {
    id,
    provider_id: data.provider_id ?? '',
    title: data.title ?? '',
    category: data.category ?? 'Other',
    quantity: data.quantity ?? 0,
    unit: data.unit ?? 'kg',
    condition: data.condition ?? 'Good',
    description: data.description ?? '',
    image_url: data.image_url ?? null,
    city: data.city ?? '',
    area: data.area ?? null,
    address: data.address ?? null,
    location_confirmed: data.location_confirmed === true,
    latitude: data.latitude ?? null,
    longitude: data.longitude ?? null,
    status: data.status ?? 'DRAFT',
    available_from: toIso(data.available_from),
    available_until: toIso(data.available_until),
    created_at: toIso(data.created_at),
    updated_at: toIso(data.updated_at),
    ai_analysis: data.ai_analysis ?? null,
    ai_confirmed: data.ai_confirmed ?? false,
    ai_feedback: data.ai_feedback ?? null,
    verification: data.verification ?? null,
    exchange_type: data.exchange_type ?? 'Giveaway',
    price: typeof data.price === 'number' ? data.price : null,
    borrow_days: typeof data.borrow_days === 'number' ? data.borrow_days : null,
    exchange_item: data.exchange_item ?? null,
  };
}

/**
 * Create a new resource listing
 */
export async function createResource(
  provider_id: string,
  data: CreateResourceData,
  submissionId?: string
): Promise<Resource> {
  const resourceRef = submissionId
    ? doc(db, COLLECTION, submissionId)
    : doc(collection(db, COLLECTION));
  const hasAnyLocation = Boolean(data.address?.trim()) ||
    data.latitude !== null && data.latitude !== undefined ||
    data.longitude !== null && data.longitude !== undefined;
  let exactLocation: ResourceLocation | null = null;
  if (hasAnyLocation) {
    if (
      !data.address?.trim() ||
      data.latitude === null || data.latitude === undefined ||
      data.longitude === null || data.longitude === undefined
    ) {
      throw new Error('Provide a pickup address and select its location on the map.');
    }
    exactLocation = {
      address: data.address.trim(),
      latitude: data.latitude,
      longitude: data.longitude,
    };
    if (exactLocation.address.length > 500 || !isValidCoordinates(exactLocation)) {
      throw new Error('A valid pickup address and map location are required.');
    }
  }

  const publicCoordinates = exactLocation ? approximateCoordinates(exactLocation) : null;
  const batch = writeBatch(db);
  const privateLocationRef = doc(db, PRIVATE_LOCATIONS, resourceRef.id);
  const payload = {
    provider_id,
    title: data.title,
    category: data.category,
    quantity: data.quantity,
    unit: data.unit,
    condition: data.condition,
    description: data.description,
    image_url: data.image_url ?? null,
    city: data.city,
    area: data.area ?? null,
    address: exactLocation ? (data.area?.trim() || data.city.trim()) : null,
    location_confirmed: exactLocation !== null,
    latitude: publicCoordinates?.latitude ?? null,
    longitude: publicCoordinates?.longitude ?? null,
    status: 'AVAILABLE' as const,
    available_from: new Date(data.available_from),
    available_until: new Date(data.available_until),
    exchange_type: data.exchange_type ?? 'Giveaway',
    price: data.exchange_type === 'Sale' ? (Number(data.price) || 0) : null,
    borrow_days: data.exchange_type === 'Borrow' ? (Number(data.borrow_days) || 7) : null,
    exchange_item: data.exchange_type === 'Exchange' ? (data.exchange_item?.trim() || null) : null,
    created_at: serverTimestamp(),
    updated_at: serverTimestamp(),
  };
  if (submissionId) {
    const existing = await getDoc(resourceRef);
    if (existing.exists()) {
      if (existing.data().provider_id !== provider_id) {
        throw new Error('This resource submission could not be verified.');
      }
      return toResource(existing.id, existing.data());
    }
  }

  batch.set(resourceRef, payload);
  if (exactLocation) {
    batch.set(privateLocationRef, {
      address: exactLocation.address,
      latitude: exactLocation.latitude,
      longitude: exactLocation.longitude,
      confirmed: true,
      updated_at: serverTimestamp(),
    });
  }
  await batch.commit();
  const snap = await getDoc(resourceRef);
  return toResource(resourceRef.id, snap.data() ?? {});
}

export async function getResourcePrivateLocation(
  resourceId: string
): Promise<ResourceLocation | null> {
  const snapshot = await getDoc(doc(db, PRIVATE_LOCATIONS, resourceId));
  if (!snapshot.exists()) return null;
  const data = snapshot.data();
  const location = {
    address: typeof data.address === 'string' ? data.address : '',
    latitude: data.latitude,
    longitude: data.longitude,
  };
  if (!location.address || !isValidCoordinates(location)) {
    throw new Error('The saved pickup location is invalid. Please correct it before continuing.');
  }
  return location;
}

export async function saveResourceLocation(
  resourceId: string,
  providerId: string,
  location: ResourceLocation
): Promise<void> {
  if (!resourceId || !providerId) throw new Error('A valid resource owner is required.');
  if (!location.address.trim() || location.address.trim().length > 500) {
    throw new Error('Enter a valid pickup address (up to 500 characters).');
  }
  if (!isValidCoordinates(location)) throw new Error('A valid map location is required.');

  const resourceRef = doc(db, COLLECTION, resourceId);
  const resourceSnapshot = await getDoc(resourceRef);
  if (!resourceSnapshot.exists()) throw new Error('Resource not found.');
  if (resourceSnapshot.data().provider_id !== providerId) {
    throw new Error('Only the resource owner can change its pickup location.');
  }

  const publicCoordinates = approximateCoordinates(location);
  const batch = writeBatch(db);
  batch.update(resourceRef, {
    address: resourceSnapshot.data().area?.trim() || resourceSnapshot.data().city || '',
    latitude: publicCoordinates.latitude,
    longitude: publicCoordinates.longitude,
    location_confirmed: true,
    updated_at: serverTimestamp(),
  });
  batch.set(doc(db, PRIVATE_LOCATIONS, resourceId), {
    address: location.address.trim(),
    latitude: location.latitude,
    longitude: location.longitude,
    confirmed: true,
    updated_at: serverTimestamp(),
  });
  await batch.commit();
}

/**
 * Get a single resource by ID
 */
export async function getResource(resourceId: string): Promise<Resource | null> {
  const ref = doc(db, COLLECTION, resourceId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return toResource(resourceId, snap.data());
}

/**
 * Get all resources for a specific provider
 */
export async function getProviderResources(provider_id: string): Promise<Resource[]> {
  const q = query(
    collection(db, COLLECTION),
    where('provider_id', '==', provider_id),
    orderBy('created_at', 'desc')
  );
  
  const snap = await getDocs(q);
  return snap.docs.map((doc) => toResource(doc.id, doc.data()));
}

/**
 * Filters receiver-visible resources to only those whose provider still exists and is active.
 */
export function filterVisibleResourcesForReceiver(
  resources: Resource[],
  providerProfiles: Map<string, Profile | null>
): Resource[] {
  return resources.filter((resource) => {
    const provider = providerProfiles.get(resource.provider_id);
    if (!provider || provider.status !== 'active') {
      return false;
    }

    const verification = resource.verification ?? null;
    return verification?.status === 'VERIFIED' || !verification;
  });
}

/**
 * Get all AVAILABLE resources (for receiver discovery)
 */
export async function getAvailableResources(filters?: {
  category?: string;
  city?: string;
  condition?: string;
}): Promise<Resource[]> {
  const constraints: QueryConstraint[] = [
    where('status', '==', 'AVAILABLE'),
  ];
  
  if (filters?.category) {
    constraints.push(where('category', '==', filters.category));
  }
  if (filters?.city) {
    constraints.push(where('city', '==', filters.city));
  }
  if (filters?.condition) {
    constraints.push(where('condition', '==', filters.condition));
  }
  
  constraints.push(orderBy('created_at', 'desc'));
  
  const q = query(collection(db, COLLECTION), ...constraints);
  const snap = await getDocs(q);
  const resources = snap.docs.map((doc) => toResource(doc.id, doc.data()));

  const providerIds = [...new Set(resources.map((resource) => resource.provider_id).filter(Boolean))];
  const providerProfiles = new Map<string, Profile | null>();

  for (const providerId of providerIds) {
    try {
      const profileRef = doc(db, 'profiles', providerId);
      const profileSnap = await getDoc(profileRef);
      providerProfiles.set(providerId, profileSnap.exists() ? ({
        id: profileSnap.id,
        full_name: profileSnap.data().full_name ?? '',
        email: profileSnap.data().email ?? '',
        phone: profileSnap.data().phone ?? null,
        city: profileSnap.data().city ?? null,
        account_type: profileSnap.data().account_type ?? 'individual',
        role: profileSnap.data().role ?? 'receiver',
        roles: normalizeRoles(profileSnap.data().role, profileSnap.data().roles),
        organization_name: profileSnap.data().organization_name ?? null,
        organization_type: profileSnap.data().organization_type ?? null,
        address: profileSnap.data().address ?? null,
        avatar_url: profileSnap.data().avatar_url ?? null,
        status: profileSnap.data().status ?? 'active',
        eco_points: profileSnap.data().eco_points ?? 0,
        resources_recovered: profileSnap.data().resources_recovered ?? 0,
        successful_exchanges: profileSnap.data().successful_exchanges ?? 0,
        created_at: profileSnap.data().created_at ? (profileSnap.data().created_at.toDate ? profileSnap.data().created_at.toDate().toISOString() : new Date(profileSnap.data().created_at).toISOString()) : new Date().toISOString(),
        updated_at: profileSnap.data().updated_at ? (profileSnap.data().updated_at.toDate ? profileSnap.data().updated_at.toDate().toISOString() : new Date(profileSnap.data().updated_at).toISOString()) : new Date().toISOString(),
      } as Profile) : null);
    } catch (profileErr) {
      console.warn(`Could not load profile for provider ${providerId}:`, profileErr);
      providerProfiles.set(providerId, null);
    }
  }

  return filterVisibleResourcesForReceiver(resources, providerProfiles);
}

/**
 * Update a resource listing
 */
export async function updateResource(
  resourceId: string,
  changes: Partial<
    Omit<CreateResourceData, 'available_from' | 'available_until'> & {
      available_from?: string;
      available_until?: string;
      status?: ResourceStatus;
      ai_analysis?: ResourceAiAnalysis | null;
      ai_confirmed?: boolean;
      ai_feedback?: ResourceAiFeedback | null;
      verification?: ResourceVerification | null;
    }
  >
): Promise<void> {
  const ref = doc(db, COLLECTION, resourceId);
  const payload: DocumentData = { ...changes };

  if (changes.available_from) {
    payload.available_from = new Date(changes.available_from);
  }
  if (changes.available_until) {
    payload.available_until = new Date(changes.available_until);
  }

  payload.updated_at = serverTimestamp();

  await updateDoc(ref, payload);
}

export async function analyzeResourceListing(
  resourceId: string,
  resource: Pick<Resource, 'title' | 'category' | 'description' | 'image_url'>
): Promise<ResourceAiAnalysis> {
  const analysis = analyzeResourceWithAi({
    title: resource.title,
    category: resource.category,
    description: resource.description,
    imageUrl: resource.image_url,
  });

  await updateResource(resourceId, {
    ai_analysis: analysis,
    ai_confirmed: false,
    verification: {
      status: getVerificationStatus(analysis.confidence),
      verifiedBy: null,
      verifiedAt: null,
      userDecision: null,
      correction: null,
      correctionReason: null,
    },
  });

  return analysis;
}

export async function saveAiFeedback(
  resourceId: string,
  feedback: ResourceAiFeedback
): Promise<void> {
  const ref = doc(db, COLLECTION, resourceId);
  await updateDoc(ref, {
    ai_feedback: feedback,
    ai_confirmed: feedback.wasCorrect,
    updated_at: serverTimestamp(),
  });
}

export async function saveVerification(
  resourceId: string,
  verification: ResourceVerification,
  resourceUpdates: Partial<Pick<Resource, 'category' | 'condition' | 'ai_analysis' | 'ai_confirmed'>> = {}
): Promise<void> {
  const ref = doc(db, COLLECTION, resourceId);
  const privateLocationRef = doc(db, PRIVATE_LOCATIONS, resourceId);
  const historyRef = doc(collection(db, 'verification_history'));
  await runTransaction(db, async (transaction) => {
    const [resourceSnapshot, locationSnapshot] = await Promise.all([
      transaction.get(ref),
      transaction.get(privateLocationRef),
    ]);
    if (!resourceSnapshot.exists()) {
      throw new Error('Resource not found.');
    }

    const resourceData = resourceSnapshot.data();
    const uid = auth.currentUser?.uid;
    if (!uid || resourceData.provider_id !== uid) {
      throw new Error('Only the resource provider can verify this resource.');
    }

    const locationData = locationSnapshot.exists() ? locationSnapshot.data() : null;
    if (
      verification.status === 'VERIFIED' &&
      (
        !resourceData.location_confirmed ||
        !locationData?.confirmed ||
        !isValidCoordinates({
          latitude: locationData.latitude,
          longitude: locationData.longitude,
        }) ||
        typeof locationData.address !== 'string' ||
        !locationData.address.trim()
      )
    ) {
      throw new Error('Confirm and save a valid pickup location before verifying this resource.');
    }

    const decision = verification.userDecision ?? 'CONFIRMED';
    if (
      (verification.status === 'VERIFIED' && !['CONFIRMED', 'CORRECTED'].includes(decision)) ||
      (verification.status === 'REJECTED' && decision !== 'REJECTED')
    ) {
      throw new Error('The verification decision does not match its status.');
    }
    if (resourceData.verification?.status === 'VERIFIED') {
      throw new Error('This resource is already verified.');
    }

    const verifiedAt = verification.status === 'VERIFIED' ? Timestamp.now() : null;
    const savedVerification = {
      status: verification.status,
      verifiedBy: uid,
      verifiedAt,
      userDecision: decision,
      correction: verification.correction ?? null,
      correctionReason: verification.correctionReason ?? null,
    };

    transaction.update(ref, {
      verification: savedVerification,
      ...resourceUpdates,
      updated_at: serverTimestamp(),
    });
    transaction.set(historyRef, {
      resourceId,
      resourceTitle: resourceData.title ?? null,
      providerId: uid,
      aiPrediction: resourceData.ai_analysis ?? null,
      aiResult: resourceData.ai_analysis?.material ?? null,
      userDecision: decision,
      decision,
      correction: verification.correction ?? null,
      correctionReason: verification.correctionReason ?? null,
      verifiedAt,
      createdAt: serverTimestamp(),
    });
  });
}

/**
 * Delete a resource listing (only if DRAFT or AVAILABLE)
 */
export async function deleteResource(resourceId: string): Promise<void> {
  const ref = doc(db, COLLECTION, resourceId);
  const snap = await getDoc(ref);
  
  if (!snap.exists()) {
    throw new Error('Resource not found');
  }
  
  const resource = toResource(resourceId, snap.data());
  const deletableStatuses = ['DRAFT', 'AVAILABLE'];
  
  if (!deletableStatuses.includes(resource.status)) {
    throw new Error(`Cannot delete resource with status: ${resource.status}`);
  }
  
  const batch = writeBatch(db);
  batch.delete(ref);
  batch.delete(doc(db, PRIVATE_LOCATIONS, resourceId));
  await batch.commit();
}

/**
 * Update resource status
 */
export async function updateResourceStatus(
  resourceId: string,
  status: ResourceStatus
): Promise<void> {
  if (status === 'COMPLETED') {
    await httpsCallable<{ resourceId: string }, { success: boolean }>(
      functions,
      'completeResourceHandover'
    )({ resourceId });
    return;
  }
  const ref = doc(db, COLLECTION, resourceId);
  await updateDoc(ref, {
    status,
    updated_at: serverTimestamp(),
  });
}

/**
 * Get provider statistics for dashboard
 */
export async function getProviderStats(provider_id: string): Promise<{
  total_listings: number;
  active_listings: number;
  resources_collected: number;
}> {
  const resources = await getProviderResources(provider_id);
  
  const active_listings = resources.filter((r) =>
    ['AVAILABLE', 'MATCHED', 'PICKUP_REQUESTED'].includes(r.status)
  ).length;
  
  const collected = resources
    .filter((r) => r.status === 'COLLECTED')
    .reduce((sum, r) => sum + r.quantity, 0);
  
  return {
    total_listings: resources.length,
    active_listings,
    resources_collected: Math.floor(collected),
  };
}
