import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { getResource } from '@/lib/resourceService';
import type { Resource } from '@/lib/types';

function savedItemsCollection(userId: string) {
  return collection(db, 'user_saved_resources', userId, 'items');
}

export async function getSavedResourceIds(userId: string): Promise<string[]> {
  const snapshot = await getDocs(savedItemsCollection(userId));
  return snapshot.docs.map((savedItem) => savedItem.id);
}

export async function getSavedResources(userId: string): Promise<Resource[]> {
  const resourceIds = await getSavedResourceIds(userId);
  const resources = await Promise.all(resourceIds.map((resourceId) => getResource(resourceId)));
  return resources.filter((resource): resource is Resource => resource !== null);
}

export async function saveResource(userId: string, resource: Resource): Promise<void> {
  if (!userId || resource.provider_id === userId) {
    throw new Error('You cannot save your own resource.');
  }
  if (resource.status !== 'AVAILABLE') {
    throw new Error('Only available resources can be saved.');
  }
  await setDoc(doc(db, 'user_saved_resources', userId, 'items', resource.id), {
    resourceId: resource.id,
    savedAt: serverTimestamp(),
  });
}

export async function removeSavedResource(userId: string, resourceId: string): Promise<void> {
  if (!userId || !resourceId) throw new Error('A valid account and resource are required.');
  await deleteDoc(doc(db, 'user_saved_resources', userId, 'items', resourceId));
}
