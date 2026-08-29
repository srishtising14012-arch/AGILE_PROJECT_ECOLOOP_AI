export type AccountType = 'individual' | 'organization';

export type UserRole = 'provider' | 'receiver' | 'admin';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  city: string | null;
  account_type: AccountType;
  role: UserRole;
  organization_name: string | null;
  organization_type: string | null;
  address: string | null;
  avatar_url: string | null;
  status: 'active' | 'suspended';
  eco_points: number;
  resources_recovered: number;
  successful_exchanges: number;
  created_at: string;
  updated_at: string;
}

export interface AuthUser {
  id: string;
  email: string;
  emailVerified: boolean;
}

export interface AuthContextValue {
  user: AuthUser | null;
  profile: Profile | null;
  loading: boolean;
  signUp: (data: SignUpData) => Promise<void>;
  signIn: (email: string, password: string) => Promise<UserRole>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  sendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<boolean>;
  refreshProfile: () => Promise<void>;
}

export interface SignUpData {
  full_name: string;
  email: string;
  password: string;
  phone: string;
  city: string;
  account_type: AccountType;
  role: UserRole;
  organization_name?: string;
  organization_type?: string;
  address?: string;
}

// Resource/Listing types for Module 2
export type ResourceCategory =
  | 'Plastic'
  | 'Paper'
  | 'Cardboard'
  | 'Glass'
  | 'Metal'
  | 'Food Waste'
  | 'Garden Waste'
  | 'E-Waste'
  | 'Batteries'
  | 'Furniture'
  | 'Clothes/Textiles'
  | 'Books'
  | 'Appliances'
  | 'Other';

export type ResourceCondition =
  | 'New'
  | 'Good'
  | 'Used - Reusable'
  | 'Damaged'
  | 'For Recycling'
  | 'For Disposal';

export type ResourceUnit = 'kg' | 'grams' | 'litres' | 'pieces' | 'units';

export type ResourceStatus =
  | 'DRAFT'
  | 'AVAILABLE'
  | 'MATCHED'
  | 'PICKUP_REQUESTED'
  | 'COLLECTED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED';

export interface Resource {
  id: string;
  provider_id: string;
  title: string;
  category: ResourceCategory;
  quantity: number;
  unit: ResourceUnit;
  condition: ResourceCondition;
  description: string;
  image_url: string | null;
  city: string;
  area: string | null;
  latitude: number | null;
  longitude: number | null;
  status: ResourceStatus;
  available_from: string; // ISO date
  available_until: string; // ISO date
  created_at: string; // ISO timestamp
  updated_at: string; // ISO timestamp
}

export interface CreateResourceData {
  title: string;
  category: ResourceCategory;
  quantity: number;
  unit: ResourceUnit;
  condition: ResourceCondition;
  description: string;
  image_url?: string | null;
  city: string;
  area?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  available_from: string;
  available_until: string;
}
