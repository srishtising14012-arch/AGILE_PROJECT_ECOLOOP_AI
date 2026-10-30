import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { auth, db } from '@/lib/firebase';
import { functions } from '@/lib/firebaseFunctions';
import {
  isVITStudentEmail,
  validateVITCampusItem,
  VIT_STUDENT_EMAIL_DOMAIN,
  type VITExchangeType,
  type VITHostelBlock,
} from '@/lib/vitCampus';

const LISTINGS = 'vit_campus_listings';
const PRIVATE_INSTRUCTIONS = 'vit_campus_private_instructions';
const INTEREST_REQUESTS = 'vit_campus_interest_requests';

export interface VITCampusItem {
  id: string;
  ownerId: string;
  title: string;
  category: string;
  condition: string;
  quantity: number;
  description: string;
  exchangeType: VITExchangeType;
  hostelBlock: VITHostelBlock;
  availableFrom: string;
  availableUntil: string;
  expiresAt: string;
  status: 'ACTIVE' | 'REMOVED';
  imageDataUrl: string | null;
  price: number | null;
  borrowDays: number | null;
  exchangeDetails: string;
  createdAt: string;
}

export type VITInterestStatus = 'PENDING' | 'APPROVED' | 'COMPLETED' | 'DECLINED';

export interface VITCampusInterestRequest {
  id: string;
  listingId: string;
  ownerId: string;
  requesterId: string;
  requesterEmail: string;
  itemTitle: string;
  category: string;
  exchangeType: VITExchangeType;
  status: VITInterestStatus;
  pickupTime?: string;
  pickupLocation?: string;
  pickupNotes?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateVITCampusItem {
  title: string;
  category: string;
  condition: string;
  quantity: number;
  description: string;
  exchangeType: VITExchangeType;
  hostelBlock: VITHostelBlock;
  availableFrom: Date;
  availableUntil: Date;
  expiresAt: Date;
  imageDataUrl: string | null;
  price: number | null;
  borrowDays: number | null;
  exchangeDetails: string;
  privateInstructions: string;
}

function toIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  return typeof value === 'string' ? value : '';
}

function toCampusItem(id: string, data: DocumentData): VITCampusItem {
  return {
    id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    title: typeof data.title === 'string' ? data.title : '',
    category: typeof data.category === 'string' ? data.category : 'Other',
    condition: typeof data.condition === 'string' ? data.condition : 'Good',
    quantity: typeof data.quantity === 'number' ? data.quantity : 1,
    description: typeof data.description === 'string' ? data.description : '',
    exchangeType: data.exchangeType,
    hostelBlock: data.hostelBlock,
    availableFrom: toIso(data.availableFrom),
    availableUntil: toIso(data.availableUntil),
    expiresAt: toIso(data.expiresAt),
    status: data.status,
    imageDataUrl: typeof data.imageDataUrl === 'string' ? data.imageDataUrl : null,
    price: typeof data.price === 'number' ? data.price : null,
    borrowDays: typeof data.borrowDays === 'number' ? data.borrowDays : null,
    exchangeDetails: typeof data.exchangeDetails === 'string' ? data.exchangeDetails : '',
    createdAt: toIso(data.createdAt),
  };
}

function toInterestRequest(id: string, data: DocumentData): VITCampusInterestRequest {
  const rawStatus = typeof data.status === 'string' ? data.status.toUpperCase() : 'PENDING';
  const status: VITInterestStatus =
    rawStatus === 'APPROVED' || rawStatus === 'COMPLETED' || rawStatus === 'DECLINED'
      ? (rawStatus as VITInterestStatus)
      : 'PENDING';

  return {
    id,
    listingId: typeof data.listingId === 'string' ? data.listingId : '',
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    requesterId: typeof data.requesterId === 'string' ? data.requesterId : '',
    requesterEmail: typeof data.requesterEmail === 'string' ? data.requesterEmail : '',
    itemTitle: typeof data.itemTitle === 'string' ? data.itemTitle : 'Campus item',
    category: typeof data.category === 'string' ? data.category : 'Other',
    exchangeType: data.exchangeType,
    status,
    pickupTime: typeof data.pickupTime === 'string' ? data.pickupTime : undefined,
    pickupLocation: typeof data.pickupLocation === 'string' ? data.pickupLocation : undefined,
    pickupNotes: typeof data.pickupNotes === 'string' ? data.pickupNotes : undefined,
    approvedAt: toIso(data.approvedAt) || undefined,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt) || undefined,
  };
}

export async function activateVITCampusMembership(): Promise<void> {
  try {
    const callable = httpsCallable<void, { eligible: boolean; campus: string }>(
      functions,
      'activateVITCampusMembership'
    );
    const result = await callable();
    if (!result.data.eligible) {
      throw new Error('This account is not eligible for VIT Vellore campus access.');
    }
    return;
  } catch (error) {
    // If the callable function is not deployed (e.g. Spark free plan), fallback to direct Firestore activation
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw error instanceof Error ? error : new Error('Sign in with your VIT student account.');
    }

    const email = currentUser.email?.trim().toLowerCase() ?? '';
    if (!isVITStudentEmail(email)) {
      throw new Error('Only official VIT student accounts (@vitstudent.ac.in / @student.vit.ac.in) can access the VIT Vellore campus.');
    }

    const memberRef = doc(db, 'vit_campus_members', currentUser.uid);
    try {
      const snap = await getDoc(memberRef);
      if (snap.exists() && snap.data()?.eligible) {
        return;
      }
    } catch {
      // If reading the existing doc fails or does not exist yet, proceed with creation
    }

    await setDoc(memberRef, {
      userId: currentUser.uid,
      email: currentUser.email ?? email,
      campus: 'VIT Vellore',
      eligible: true,
      verifiedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    });
  }
}

export async function createVITCampusItem(
  ownerId: string,
  input: CreateVITCampusItem
): Promise<void> {
  const validationError = validateVITCampusItem(input);
  if (validationError) throw new Error(validationError);
  if (!input.privateInstructions.trim() || input.privateInstructions.length > 500) {
    throw new Error('Add private pickup instructions (up to 500 characters); do not include a room number.');
  }
  const batch = writeBatch(db);
  const listingRef = doc(collection(db, LISTINGS));
  const privateRef = doc(db, PRIVATE_INSTRUCTIONS, listingRef.id);
  const {
    privateInstructions,
    availableFrom,
    availableUntil,
    expiresAt,
    ...publicFields
  } = input;
  batch.set(listingRef, {
    ...publicFields,
    ownerId,
    title: input.title.trim(),
    description: input.description.trim(),
    exchangeDetails: input.exchangeDetails.trim(),
    availableFrom: Timestamp.fromDate(availableFrom),
    availableUntil: Timestamp.fromDate(availableUntil),
    expiresAt: Timestamp.fromDate(expiresAt),
    status: 'ACTIVE',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(privateRef, {
    ownerId,
    instructions: privateInstructions.trim(),
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
}

export async function getVITCampusItems(): Promise<VITCampusItem[]> {
  try {
    const listingsQuery = query(
      collection(db, LISTINGS),
      where('status', '==', 'ACTIVE'),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(listingsQuery);
    const now = Date.now();
    return snapshot.docs
      .map((listing) => toCampusItem(listing.id, listing.data()))
      .filter((listing) => Date.parse(listing.expiresAt) > now);
  } catch {
    // Fallback: If composite index is building or not available, query single field and sort in memory
    const fallbackQuery = query(
      collection(db, LISTINGS),
      where('status', '==', 'ACTIVE')
    );
    const snapshot = await getDocs(fallbackQuery);
    const now = Date.now();
    return snapshot.docs
      .map((listing) => toCampusItem(listing.id, listing.data()))
      .filter((listing) => Date.parse(listing.expiresAt) > now)
      .sort((a, b) => Date.parse(b.createdAt || '0') - Date.parse(a.createdAt || '0'));
  }
}

export async function getMyVITCampusItems(ownerId: string): Promise<VITCampusItem[]> {
  try {
    const listingsQuery = query(
      collection(db, LISTINGS),
      where('ownerId', '==', ownerId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(listingsQuery);
    return snapshot.docs.map((listing) => toCampusItem(listing.id, listing.data()));
  } catch {
    // Fallback: If composite index is building or not available, query single field and sort in memory
    const fallbackQuery = query(
      collection(db, LISTINGS),
      where('ownerId', '==', ownerId)
    );
    const snapshot = await getDocs(fallbackQuery);
    return snapshot.docs
      .map((listing) => toCampusItem(listing.id, listing.data()))
      .sort((a, b) => Date.parse(b.createdAt || '0') - Date.parse(a.createdAt || '0'));
  }
}

export async function createVITCampusInterestRequest(
  item: VITCampusItem,
  requesterId: string
): Promise<VITCampusInterestRequest> {
  const currentUser = auth.currentUser;
  const requesterEmail = currentUser?.email?.trim() ?? '';
  if (!currentUser || currentUser.uid !== requesterId || !isVITStudentEmail(requesterEmail)) {
    throw new Error('Sign in with your VIT student Google account to express interest.');
  }
  if (item.ownerId === requesterId) {
    throw new Error('You cannot express interest in your own listing.');
  }

  const requestId = `${item.id}__${requesterId}`;
  const requestRef = doc(db, INTEREST_REQUESTS, requestId);
  const listingRef = doc(db, LISTINGS, item.id);
  await runTransaction(db, async (transaction) => {
    const [listingSnapshot, existingRequest] = await Promise.all([
      transaction.get(listingRef),
      transaction.get(requestRef),
    ]);
    if (!listingSnapshot.exists()) throw new Error('This campus listing is no longer available.');
    const listing = listingSnapshot.data();
    if (listing.status !== 'ACTIVE' || Date.parse(toIso(listing.expiresAt)) <= Date.now()) {
      throw new Error('This campus listing is no longer active.');
    }
    if (listing.ownerId !== item.ownerId || listing.ownerId === requesterId) {
      throw new Error('You cannot express interest in this listing.');
    }
    if (existingRequest.exists()) return;

    transaction.set(requestRef, {
      listingId: item.id,
      ownerId: listing.ownerId,
      requesterId,
      requesterEmail,
      itemTitle: typeof listing.title === 'string' ? listing.title : item.title,
      category: typeof listing.category === 'string' ? listing.category : item.category,
      exchangeType: listing.exchangeType,
      status: 'PENDING',
      createdAt: serverTimestamp(),
    });
  });

  const requestSnapshot = await getDoc(requestRef);
  if (!requestSnapshot.exists()) {
    throw new Error('Your interest request could not be confirmed. Please try again.');
  }
  return toInterestRequest(requestSnapshot.id, requestSnapshot.data());
}

export async function getMyVITCampusInterestRequests(
  requesterId: string
): Promise<VITCampusInterestRequest[]> {
  const snapshot = await getDocs(query(
    collection(db, INTEREST_REQUESTS),
    where('requesterId', '==', requesterId)
  ));
  return snapshot.docs
    .map((request) => toInterestRequest(request.id, request.data()))
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt));
}

export async function getProviderVITCampusInterestRequests(
  ownerId: string
): Promise<VITCampusInterestRequest[]> {
  const snapshot = await getDocs(query(
    collection(db, INTEREST_REQUESTS),
    where('ownerId', '==', ownerId)
  ));
  return snapshot.docs
    .map((request) => toInterestRequest(request.id, request.data()))
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt));
}

export async function updateVITCampusItem(
  listingId: string,
  changes: { status?: 'ACTIVE' | 'REMOVED'; expiresAt?: Date }
): Promise<void> {
  if (!Object.keys(changes).length) return;
  await updateDoc(doc(db, LISTINGS, listingId), {
    ...changes,
    ...(changes.expiresAt ? { expiresAt: Timestamp.fromDate(changes.expiresAt) } : {}),
    updatedAt: serverTimestamp(),
  });
}

export async function updateVITCampusInterestRequest(
  requestId: string,
  updates: {
    status: 'APPROVED' | 'COMPLETED' | 'DECLINED';
    pickupTime?: string;
    pickupLocation?: string;
    pickupNotes?: string;
  }
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('You must be signed in.');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const payload: Record<string, any> = {
    status: updates.status,
    updatedAt: serverTimestamp(),
  };

  if (updates.status === 'APPROVED') {
    payload.approvedAt = serverTimestamp();
  }
  if (updates.pickupTime !== undefined) {
    payload.pickupTime = updates.pickupTime.trim();
  }
  if (updates.pickupLocation !== undefined) {
    payload.pickupLocation = updates.pickupLocation.trim();
  }
  if (updates.pickupNotes !== undefined) {
    payload.pickupNotes = updates.pickupNotes.trim();
  }

  await updateDoc(doc(db, INTEREST_REQUESTS, requestId), payload);
}
