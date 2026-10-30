export type AccountType = 'individual' | 'organization';

export type UserRole = 'provider' | 'receiver' | 'admin';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  city: string | null;
  account_type: AccountType;
  roles: UserRole[];
  /** Legacy primary role retained while older app surfaces are migrated. */
  role: UserRole;
  organization_name: string | null;
  organization_type: string | null;
  address: string | null;
  avatar_url: string | null;
  timeZone?: string;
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
  signInWithGoogle: () => Promise<void>;
  signInWithGoogleRedirect: () => Promise<void>;
  linkGoogleToExistingAccount: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  sendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<boolean>;
  refreshProfile: () => Promise<void>;
  enableRole: (role: Exclude<UserRole, 'admin'>) => Promise<void>;
}

export interface SignUpData {
  full_name: string;
  email: string;
  password: string;
  phone: string;
  city: string;
  account_type: AccountType;
  roles: Exclude<UserRole, 'admin'>[];
  role: UserRole;
  organization_name?: string;
  organization_type?: string;
  address?: string;
}

export type ExchangeType = 'Giveaway' | 'Borrow' | 'Sale' | 'Exchange';
export const EXCHANGE_TYPES: ExchangeType[] = ['Giveaway', 'Borrow', 'Sale', 'Exchange'];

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

export type VerificationDecision = 'CONFIRMED' | 'CORRECTED' | 'REJECTED';

export type ResourceVerificationStatus =
  | 'AI_PENDING'
  | 'AI_CLASSIFIED'
  | 'AWAITING_VERIFICATION'
  | 'VERIFIED'
  | 'CORRECTION_REQUIRED'
  | 'USER_CORRECTED'
  | 'REJECTED';

export interface ResourceVerificationCorrection {
  material?: string;
  category?: string;
  condition?: string;
  recommendedAction?: string;
}

export interface ResourceVerification {
  status: ResourceVerificationStatus;
  verifiedBy?: string | null;
  verifiedAt?: string | null;
  userDecision?: VerificationDecision | null;
  correction?: ResourceVerificationCorrection | null;
  correctionReason?: string | null;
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
  address?: string | null;
  location_confirmed?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  available_from: string;
  available_until: string;
  exchange_type?: ExchangeType;
  price?: number | null;
  borrow_days?: number | null;
  exchange_item?: string | null;
}

export interface ResourceAiAnalysis {
  material: string;
  category: string;
  condition: string;
  recommendedAction: string;
  confidence: number;
  requiresManualReview: boolean;
  analyzedAt: string;
  aiConfirmed?: boolean;
}

export interface ResourceAiFeedback {
  wasCorrect: boolean;
  predictedMaterial: string | null;
  actualUserSelection: string | null;
  recordedAt: string;
}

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
  address: string | null;
  location_confirmed: boolean;
  latitude: number | null;
  longitude: number | null;
  status: ResourceStatus;
  available_from: string;
  available_until: string;
  created_at: string;
  updated_at: string;
  ai_analysis?: ResourceAiAnalysis | null;
  ai_confirmed?: boolean;
  ai_feedback?: ResourceAiFeedback | null;
  verification?: ResourceVerification | null;
  exchange_type?: ExchangeType;
  price?: number | null;
  borrow_days?: number | null;
  exchange_item?: string | null;
}

export type ResourceRequestStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';

export interface ResourceInterestRequest {
  id: string;
  resourceId: string;
  resourceTitle: string;
  providerId: string;
  receiverId: string;
  message: string;
  status: ResourceRequestStatus;
  createdAt: string;
  updatedAt: string;
}
