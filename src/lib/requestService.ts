import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { ResourceInterestRequest, ResourceRequestStatus } from '@/lib/types';
import { canDecideResourceRequest, validateResourceInterestInput } from '@/lib/requestWorkflow';

const COLLECTION = 'resource_requests';

function toRequest(id: string, data: DocumentData): ResourceInterestRequest {
  const toIso = (value: unknown): string => {
    if (value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
      return value.toDate().toISOString();
    }
    return value instanceof Date ? value.toISOString() : new Date().toISOString();
  };

  return {
    id,
    resourceId: data.resourceId ?? '',
    resourceTitle: data.resourceTitle ?? '',
    providerId: data.providerId ?? '',
    receiverId: data.receiverId ?? '',
    message: data.message ?? '',
    status: data.status ?? 'PENDING',
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function getResourceInterestRequestsForReceiver(
  receiverId: string
): Promise<ResourceInterestRequest[]> {
  if (!receiverId) return [];
  const requestQuery = query(collection(db, COLLECTION), where('receiverId', '==', receiverId));
  const snapshot = await getDocs(requestQuery);
  return snapshot.docs
    .map((requestDoc) => toRequest(requestDoc.id, requestDoc.data()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getResourceInterestRequestsForProvider(
  providerId: string
): Promise<ResourceInterestRequest[]> {
  if (!providerId) return [];
  const requestQuery = query(collection(db, COLLECTION), where('providerId', '==', providerId));
  const snapshot = await getDocs(requestQuery);
  return snapshot.docs
    .map((requestDoc) => toRequest(requestDoc.id, requestDoc.data()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createResourceInterest(input: {
  resourceId: string;
  resourceTitle: string;
  providerId: string;
  receiverId: string;
  message?: string;
}): Promise<ResourceInterestRequest> {
  const cleanTitle = input.resourceTitle.trim();
  const validationError = validateResourceInterestInput(input);
  if (validationError) throw new Error(validationError);

  const requestId = `${encodeURIComponent(input.resourceId)}__${encodeURIComponent(input.receiverId)}`;
  const requestRef = doc(db, COLLECTION, requestId);
  const resourceRef = doc(db, 'resources', input.resourceId);

  await runTransaction(db, async (transaction) => {
    const existingRequest = await transaction.get(requestRef);
    const resourceSnapshot = await transaction.get(resourceRef);
    if (existingRequest.exists()) {
      throw new Error('You already sent a request for this resource.');
    }
    if (!resourceSnapshot.exists()) throw new Error('Resource not found.');

    const resource = resourceSnapshot.data();
    if (resource.provider_id !== input.providerId) throw new Error('The resource provider has changed.');
    if (resource.status !== 'AVAILABLE') throw new Error('This resource is no longer available.');
    if (resource.verification && resource.verification.status !== 'VERIFIED') {
      throw new Error('This resource has not been verified by its provider.');
    }

    transaction.set(requestRef, {
      resourceId: input.resourceId,
      resourceTitle: resource.title || cleanTitle,
      providerId: input.providerId,
      receiverId: input.receiverId,
      message: input.message?.trim() || 'I am interested in this resource and would like to learn more.',
      status: 'PENDING' satisfies ResourceRequestStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  const created = await getDoc(requestRef);
  if (!created.exists()) throw new Error('The request could not be confirmed. Please try again.');
  return toRequest(created.id, created.data());
}

export async function updateResourceInterestStatus(
  requestId: string,
  providerId: string,
  status: Extract<ResourceRequestStatus, 'ACCEPTED' | 'REJECTED'>
): Promise<void> {
  if (!requestId || !providerId) throw new Error('A valid request and provider are required.');

  const requestRef = doc(db, COLLECTION, requestId);
  await runTransaction(db, async (transaction) => {
    const requestSnapshot = await transaction.get(requestRef);
    if (!requestSnapshot.exists()) throw new Error('Request not found.');

    const request = requestSnapshot.data();
    if (request.providerId !== providerId) throw new Error('You are not authorized to decide this request.');
    if (!canDecideResourceRequest(request.status)) {
      throw new Error('Only pending requests can be accepted or rejected.');
    }

    if (status === 'ACCEPTED') {
      const resourceRef = doc(db, 'resources', request.resourceId);
      const resourceSnapshot = await transaction.get(resourceRef);
      if (!resourceSnapshot.exists()) throw new Error('The requested resource no longer exists.');
      const resource = resourceSnapshot.data();
      if (resource.provider_id !== providerId || resource.status !== 'AVAILABLE') {
        throw new Error('This resource is no longer available to accept.');
      }
      transaction.update(resourceRef, {
        status: 'MATCHED',
        updated_at: serverTimestamp(),
      });
    }

    transaction.update(requestRef, {
      status,
      updatedAt: serverTimestamp(),
    });
  });
}
