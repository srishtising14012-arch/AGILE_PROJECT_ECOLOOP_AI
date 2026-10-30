import { describe, expect, it } from 'vitest';
import { filterVisibleResourcesForReceiver } from './resourceService';
import type { Profile, Resource } from './types';

const makeResource = (overrides: Partial<Resource> = {}): Resource => ({
  id: 'resource-1',
  provider_id: 'provider-1',
  title: 'Cardboard boxes',
  category: 'Paper',
  quantity: 10,
  unit: 'kg',
  condition: 'Good',
  description: 'Used shipping boxes',
  image_url: null,
  city: 'Vellore',
  area: 'Katpadi',
  address: null,
  location_confirmed: false,
  latitude: null,
  longitude: null,
  status: 'AVAILABLE',
  available_from: '2026-01-01T00:00:00.000Z',
  available_until: '2026-01-10T00:00:00.000Z',
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

const makeProfile = (status: Profile['status'] = 'active'): Profile => ({
  id: 'provider-1',
  full_name: 'Example Provider',
  email: 'provider@example.com',
  phone: '9999999999',
  city: 'Vellore',
  account_type: 'organization',
  roles: ['provider'],
  role: 'provider',
  organization_name: 'EcoLoop Org',
  organization_type: 'NGO',
  address: 'Katpadi',
  avatar_url: null,
  status,
  eco_points: 0,
  resources_recovered: 0,
  successful_exchanges: 0,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
});

describe('filterVisibleResourcesForReceiver', () => {
  it('keeps active provider listings and hides deleted or suspended provider listings', () => {
    const activeResource = makeResource({ id: 'r-active', provider_id: 'p-active' });
    const missingProviderResource = makeResource({ id: 'r-missing', provider_id: 'p-missing' });
    const suspendedProviderResource = makeResource({ id: 'r-suspended', provider_id: 'p-suspended' });
    const inactiveResource = makeResource({ id: 'r-inactive', provider_id: 'p-inactive', status: 'DRAFT' });

    const profiles = new Map<string, Profile | null>([
      ['p-active', makeProfile('active')],
      ['p-suspended', makeProfile('suspended')],
    ]);

    const result = filterVisibleResourcesForReceiver(
      [activeResource, missingProviderResource, suspendedProviderResource, inactiveResource],
      profiles
    );

    expect(result.map((resource) => resource.id)).toEqual(['r-active']);
  });
});
