import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  runTransaction,
  serverTimestamp,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Profile, SignUpData } from '@/lib/types';
import { normalizeRoles, type ParticipantRole } from '@/lib/roles';

const COLLECTION = 'profiles';

function toProfile(id: string, data: DocumentData): Profile {
  const toIso = (value: unknown) => {
    if (value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
      return value.toDate().toISOString();
    }
    return value instanceof Date ? value.toISOString() : new Date().toISOString();
  };

  return {
    id,
    full_name: data.full_name ?? '',
    email: data.email ?? '',
    phone: data.phone ?? null,
    city: data.city ?? null,
    account_type: data.account_type ?? 'individual',
    role: data.role ?? 'receiver',
    roles: normalizeRoles(data.role, data.roles),
    organization_name: data.organization_name ?? null,
    organization_type: data.organization_type ?? null,
    address: data.address ?? null,
    avatar_url: data.avatar_url ?? null,
    timeZone: data.timeZone ?? 'UTC',
    status: data.status ?? 'active',
    eco_points: data.eco_points ?? 0,
    resources_recovered: data.resources_recovered ?? 0,
    successful_exchanges: data.successful_exchanges ?? 0,
    created_at: toIso(data.created_at),
    updated_at: toIso(data.updated_at),
  };
}

export async function createProfile(uid: string, data: SignUpData): Promise<Profile> {
  const ref = doc(db, COLLECTION, uid);
  const payload = {
    full_name: data.full_name,
    email: data.email,
    phone: data.phone || null,
    city: data.city || null,
    account_type: data.account_type,
    roles: data.roles,
    role: data.role,
    organization_name: data.organization_name || null,
    organization_type: data.organization_type || null,
    address: data.address || null,
    avatar_url: null,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    status: 'active',
    eco_points: 0,
    resources_recovered: 0,
    successful_exchanges: 0,
    created_at: serverTimestamp(),
    updated_at: serverTimestamp(),
  };
  await setDoc(ref, payload);
  const snap = await getDoc(ref);
  return toProfile(uid, snap.data() ?? {});
}

export async function getProfile(uid: string): Promise<Profile | null> {
  const ref = doc(db, COLLECTION, uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const data = snap.data();
  const profile = toProfile(uid, data);
  const migratedData = { ...data };
  const migrations: DocumentData = {};
  if (
    !Array.isArray(data.roles) &&
    (data.role === 'provider' || data.role === 'receiver')
  ) {
    migrations.roles = profile.roles;
    migratedData.roles = profile.roles;
  }
  if (typeof data.timeZone !== 'string' || !data.timeZone) {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    migrations.timeZone = timeZone;
    migratedData.timeZone = timeZone;
  }
  if (Object.keys(migrations).length > 0) {
    await updateDoc(ref, { ...migrations, updated_at: serverTimestamp() });
  }
  return toProfile(uid, migratedData);
}

export async function addParticipantRole(uid: string, role: ParticipantRole): Promise<void> {
  const ref = doc(db, COLLECTION, uid);
  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(ref);
    if (!snap.exists()) throw new Error('Your account profile could not be loaded.');
    const data = snap.data();
    if (data.role === 'admin') throw new Error('Admin accounts cannot enable participant modes.');
    const roles = normalizeRoles(data.role, data.roles)
      .filter((value): value is ParticipantRole => value === 'provider' || value === 'receiver');
    transaction.update(ref, {
      roles: [...new Set([...roles, role])],
      updated_at: serverTimestamp(),
    });
  });
}

export async function updateProfile(
  uid: string,
  changes: Partial<Pick<Profile, 'full_name' | 'phone' | 'city' | 'address' | 'organization_name' | 'organization_type' | 'avatar_url'>>
): Promise<void> {
  const ref = doc(db, COLLECTION, uid);
  await updateDoc(ref, {
    ...changes,
    updated_at: serverTimestamp(),
  });
}
