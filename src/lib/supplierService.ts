import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { normalizeRoles } from '@/lib/roles';

export interface Supplier {
  id: string;
  name: string;
  organizationName: string | null;
  organizationType: string | null;
  city: string | null;
  recovered: number;
  exchanges: number;
}

export async function getSuppliers(excludeUserId?: string): Promise<Supplier[]> {
  const profiles = await getDocs(query(
    collection(db, 'profiles'),
    where('status', '==', 'active')
  ));

  return profiles.docs.flatMap((profileDoc) => {
    const data = profileDoc.data();
    if (
      profileDoc.id === excludeUserId ||
      data.role === 'admin' ||
      !normalizeRoles(data.role, data.roles).includes('provider')
    ) return [];

    return [{
      id: profileDoc.id,
      name: typeof data.full_name === 'string' ? data.full_name : 'EcoLoop provider',
      organizationName: typeof data.organization_name === 'string' ? data.organization_name : null,
      organizationType: typeof data.organization_type === 'string' ? data.organization_type : null,
      city: typeof data.city === 'string' ? data.city : null,
      recovered: typeof data.resources_recovered === 'number' ? data.resources_recovered : 0,
      exchanges: typeof data.successful_exchanges === 'number' ? data.successful_exchanges : 0,
    }];
  }).sort((left, right) => right.exchanges - left.exchanges || left.name.localeCompare(right.name));
}
