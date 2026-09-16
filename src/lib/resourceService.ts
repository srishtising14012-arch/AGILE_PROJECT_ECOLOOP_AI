import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  type DocumentData,
  type QueryConstraint,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  analyzeResourceWithAi,
  getVerificationStatus,
} from '@/lib/aiAnalysis';
import type {
  Resource,
  CreateResourceData,
  ResourceStatus,
  ResourceAiAnalysis,
  ResourceAiFeedback,
  ResourceVerification,
} from '@/lib/types';

const COLLECTION = 'resources';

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
  };
}

/**
 * Create a new resource listing
 */
export async function createResource(
  provider_id: string,
  data: CreateResourceData
): Promise<Resource> {
  const resourceRef = doc(collection(db, COLLECTION));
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
    latitude: data.latitude ?? null,
    longitude: data.longitude ?? null,
    status: 'AVAILABLE' as const,
    available_from: new Date(data.available_from),
    available_until: new Date(data.available_until),
    created_at: serverTimestamp(),
    updated_at: serverTimestamp(),
  };
  
  await setDoc(resourceRef, payload);
  const snap = await getDoc(resourceRef);
  return toResource(resourceRef.id, snap.data() ?? {});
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
  return snap.docs
    .map((doc) => toResource(doc.id, doc.data()))
    .filter((resource) => {
      const verification = resource.verification ?? null;
      return verification?.status === 'VERIFIED' || !verification;
    });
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

  await updateDoc(ref, payload as any);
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
  providerId?: string
): Promise<void> {
  const ref = doc(db, COLLECTION, resourceId);
  const resourceSnap = await getDoc(ref);
  const resourceData = resourceSnap.exists() ? resourceSnap.data() : null;

  await updateDoc(ref, {
    verification,
    updated_at: serverTimestamp(),
  });

  if (resourceData) {
    const historyRef = collection(db, 'verification_history');
    await addDoc(historyRef, {
      resourceId,
      resourceTitle: resourceData.title ?? null,
      providerId: providerId ?? resourceData.provider_id ?? null,
      aiPrediction: resourceData.ai_analysis ?? null,
      aiResult: resourceData.ai_analysis?.material ?? null,
      userDecision: verification.userDecision ?? null,
      decision: verification.userDecision ?? null,
      correction: verification.correction ?? null,
      correctionReason: verification.correctionReason ?? null,
      verifiedAt: verification.verifiedAt ?? new Date().toISOString(),
      createdAt: serverTimestamp(),
    });
  }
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
  
  await deleteDoc(ref);
}

/**
 * Update resource status
 */
export async function updateResourceStatus(
  resourceId: string,
  status: ResourceStatus
): Promise<void> {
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
  eco_points_earned: number;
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
    eco_points_earned: collected * 10, // 10 points per kg (example)
  };
}
