import { collection, getDocs, orderBy, query, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db } from '@/lib/firebase';
import { functions } from '@/lib/firebaseFunctions';
import type { MatchingFactor, MatchingWeights } from '@/lib/matching';

export interface ReceiverMatchingPreferences {
  acceptsMaterials: string[];
  acceptsConditions: string[];
  recoveryMethods: string[];
  safetyApprovedMaterials: string[];
  maxCapacity: number;
  reservedCapacity: number;
  capacityUnit: string;
  maxDistanceKm: number;
  availabilityFrom: string;
  availabilityUntil: string;
  latitude: number;
  longitude: number;
  address: string;
  verificationStatus: string;
}

export interface MatchRecommendation {
  receiverId: string;
  receiverName: string;
  receiverCity: string;
  receiverLocation: { latitude: number; longitude: number };
  compatibilityScore: number;
  provisional: boolean;
  eligibilityStatus: string;
  factorScores: Record<MatchingFactor, number | null>;
  factorWeights: MatchingWeights;
  factorContributions: Record<MatchingFactor, number | null>;
  factorExplanations: Record<MatchingFactor, string>;
  positiveReasons: string[];
  limitations: string[];
  distanceKm: number;
  distanceMethod: 'haversine_straight_line';
  capacityRemaining: number;
  capacityUnit: string;
  availabilityOverlaps: boolean;
  receiverVerificationStatus: string;
  algorithmVersion: string;
  scoringConfigVersion: string;
  evaluatedAt: string;
  resource: {
    id: string;
    title: string;
    category: string;
    city: string;
    latitude: number;
    longitude: number;
  };
}

export interface ExplainableMatchesResponse {
  resourceId: string;
  recommendations: MatchRecommendation[];
  excludedSummary: Array<{ reason: string; count: number }>;
  truncated: boolean;
  evaluatedAt: string;
  algorithmVersion: string;
  scoringConfigVersion: string;
}

export interface MatchRequest {
  id: string;
  resourceId: string;
  providerId: string;
  receiverId: string;
  resourceTitle: string;
  resourceCategory: string;
  resourceCondition: string;
  quantity: number;
  unit: string;
  message: string;
  compatibilityScore: number;
  provisional: boolean;
  distanceKm: number;
  distanceMethod: string;
  capacityRemaining: number;
  capacityUnit: string;
  availabilityOverlaps: boolean;
  factorScores: Record<MatchingFactor, number | null>;
  factorWeights: MatchingWeights;
  factorContributions: Record<MatchingFactor, number | null>;
  factorExplanations: Record<MatchingFactor, string>;
  positiveReasons: string[];
  limitations: string[];
  algorithmVersion: string;
  scoringConfigVersion: string;
  evaluatedAt: string;
  status: 'REQUESTED' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';
  createdAt: string;
}

function callable<Input, Output>(name: string) {
  return httpsCallable<Input, Output>(functions, name);
}

export async function getReceiverMatchingPreferences(): Promise<ReceiverMatchingPreferences | null> {
  const result = await callable<void, ReceiverMatchingPreferences | null>(
    'getReceiverMatchingProfile'
  )();
  return result.data;
}

export async function saveReceiverMatchingPreferences(
  preferences: Omit<ReceiverMatchingPreferences, 'reservedCapacity' | 'verificationStatus'>
): Promise<void> {
  await callable<Omit<ReceiverMatchingPreferences, 'reservedCapacity' | 'verificationStatus'>, { saved: true }>(
    'saveReceiverMatchingProfile'
  )(preferences);
}

export async function getExplainableMatches(resourceId: string): Promise<ExplainableMatchesResponse> {
  const result = await callable<{ resourceId: string }, ExplainableMatchesResponse>(
    'getExplainableMatches'
  )({ resourceId });
  return result.data;
}

export async function requestExplainableMatch(
  resourceId: string,
  receiverId: string,
  message: string
): Promise<{ matchId: string; status: 'REQUESTED' }> {
  const result = await callable<
    { resourceId: string; receiverId: string; message: string },
    { matchId: string; status: 'REQUESTED' }
  >('requestExplainableMatch')({ resourceId, receiverId, message });
  return result.data;
}

export async function decideExplainableMatch(
  matchId: string,
  decision: 'ACCEPTED' | 'REJECTED'
): Promise<void> {
  await callable<
    { matchId: string; decision: 'ACCEPTED' | 'REJECTED' },
    { matchId: string; status: string }
  >('decideExplainableMatch')({ matchId, decision });
}

export async function submitMatchFeedback(
  matchId: string,
  feedbackType: string,
  reason = ''
): Promise<void> {
  await callable<
    { matchId: string; feedbackType: string; reason: string },
    { saved: true }
  >('submitMatchFeedback')({ matchId, feedbackType, reason });
}

function toIso(value: unknown): string {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof value.toDate === 'function'
  ) {
    return value.toDate().toISOString();
  }
  return value instanceof Date ? value.toISOString() : new Date().toISOString();
}

export async function getIncomingMatchRequests(receiverId: string): Promise<MatchRequest[]> {
  if (!receiverId) return [];
  const snapshot = await getDocs(query(
    collection(db, 'matches'),
    where('receiverId', '==', receiverId),
    orderBy('createdAt', 'desc')
  ));
  return snapshot.docs
    .map((matchDoc) => {
      const data = matchDoc.data();
      return {
        ...data,
        id: matchDoc.id,
        createdAt: toIso(data.createdAt),
      } as MatchRequest;
    })
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt));
}
