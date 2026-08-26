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
