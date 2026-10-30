import {
  distanceBetweenCoordinates,
  isValidCoordinates,
  type Coordinates,
} from '@/lib/location';
import type { Resource, ResourceCategory, ResourceCondition, ResourceUnit } from '@/lib/types';

export const MATCHING_ALGORITHM_VERSION = 'eam-v1';
export const MATCHING_CONFIG_VERSION = 'eam-default-v1';

export const DEFAULT_MATCHING_WEIGHTS = {
  materialCompatibility: 30,
  quantityCapacity: 20,
  geographicProximity: 20,
  availabilityCompatibility: 15,
  receiverReliability: 10,
  recoverySuitability: 5,
} as const;

export type MatchingFactor = keyof typeof DEFAULT_MATCHING_WEIGHTS;
export type MatchingWeights = Record<MatchingFactor, number>;

export interface MatchingResource extends Pick<
  Resource,
  | 'id'
  | 'provider_id'
  | 'category'
  | 'condition'
  | 'quantity'
  | 'unit'
  | 'available_from'
  | 'available_until'
  | 'status'
  | 'verification'
  | 'location_confirmed'
> {
  verifiedMaterial: string;
  recoveryAction: string;
  latitude: number;
  longitude: number;
}

export interface MatchingReceiver {
  id: string;
  role: string;
  roles?: string[];
  status: string;
  verificationStatus: string;
  acceptsMaterials: string[];
  acceptsConditions: string[];
  recoveryMethods: string[];
  safetyApprovedMaterials: string[];
  maxCapacity: number;
  reservedCapacity: number;
  capacityUnit: ResourceUnit;
  maxDistanceKm: number;
  availabilityFrom: string;
  availabilityUntil: string;
  latitude: number;
  longitude: number;
  completedHandovers?: number;
  successfulHandovers?: number;
}

export interface FactorEvaluation {
  score: number | null;
  contribution: number | null;
  explanation: string;
}

export interface EligibilityResult {
  eligible: boolean;
  exclusionReasons: string[];
  missingInformation: string[];
  evaluatedAt: string;
}

export interface ExplainableMatch {
  receiverId: string;
  compatibilityScore: number;
  provisional: boolean;
  eligibility: EligibilityResult;
  factorScores: Record<MatchingFactor, number | null>;
  factorWeights: MatchingWeights;
  factorContributions: Record<MatchingFactor, number | null>;
  factorExplanations: Record<MatchingFactor, string>;
  positiveReasons: string[];
  limitations: string[];
  distanceKm: number;
  distanceMethod: 'haversine_straight_line';
  capacityRemaining: number;
  capacityUnit: ResourceUnit;
  availabilityOverlaps: boolean;
  receiverVerificationStatus: string;
  algorithmVersion: string;
  scoringConfigVersion: string;
  evaluatedAt: string;
}

const UNIT_TO_BASE: Record<ResourceUnit, { dimension: string; factor: number }> = {
  grams: { dimension: 'mass', factor: 0.001 },
  kg: { dimension: 'mass', factor: 1 },
  litres: { dimension: 'volume', factor: 1 },
  pieces: { dimension: 'count', factor: 1 },
  units: { dimension: 'count', factor: 1 },
};

const NORMALIZED_UNITS: Record<ResourceUnit, ResourceUnit> = {
  grams: 'kg',
  kg: 'kg',
  litres: 'litres',
  pieces: 'pieces',
  units: 'pieces',
};

const REQUIRED_SAFETY_APPROVALS = new Set<string>(['Batteries', 'E-Waste']);
const FACTORS = Object.keys(DEFAULT_MATCHING_WEIGHTS) as MatchingFactor[];

export function validateMatchingWeights(weights: MatchingWeights): MatchingWeights {
  for (const factor of FACTORS) {
    if (!Number.isFinite(weights[factor]) || weights[factor] < 0) {
      throw new Error(`Matching weight ${factor} must be a non-negative number.`);
    }
  }
  const total = FACTORS.reduce((sum, factor) => sum + weights[factor], 0);
  if (Math.abs(total - 100) > 1e-8) {
    throw new Error('Matching weights must sum to 100.');
  }
  return { ...weights };
}

export function normalizeUnitQuantity(
  amount: number,
  from: ResourceUnit,
  to: ResourceUnit
): number | null {
  if (!Number.isFinite(amount) || amount < 0) return null;
  if (NORMALIZED_UNITS[from] !== NORMALIZED_UNITS[to]) return null;
  const source = UNIT_TO_BASE[from];
  const target = UNIT_TO_BASE[to];
  if (source.dimension !== target.dimension) return null;
  return (amount * source.factor) / target.factor;
}

function validWindow(from: string, until: string): [number, number] | null {
  const start = Date.parse(from);
  const end = Date.parse(until);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end) return null;
  return [start, end];
}

export function evaluateReceiverEligibility(
  resource: MatchingResource,
  receiver: MatchingReceiver,
  now = new Date().toISOString()
): EligibilityResult {
  const exclusionReasons: string[] = [];
  const missingInformation: string[] = [];
  const resourceWindow = validWindow(resource.available_from, resource.available_until);
  const receiverWindow = validWindow(receiver.availabilityFrom, receiver.availabilityUntil);
  const requiredMaterial = resource.verifiedMaterial.trim().toLowerCase();
  const acceptedMaterials = receiver.acceptsMaterials.map((value) => value.trim().toLowerCase());
  const acceptedConditions = receiver.acceptsConditions.map((value) => value.trim().toLowerCase());
  const recoveryMethods = receiver.recoveryMethods.map((value) => value.trim().toLowerCase());

  if (resource.status !== 'AVAILABLE') exclusionReasons.push('Resource is not available for matching.');
  if (resource.verification?.status !== 'VERIFIED' || !resource.verification.verifiedBy) {
    exclusionReasons.push('Resource does not have an explicit completed verification.');
  }
  if (receiver.id === resource.provider_id) {
    exclusionReasons.push('A provider cannot be matched as the receiver of their own resource.');
  }
  if (
    (receiver.role !== 'receiver' && !receiver.roles?.includes('receiver')) ||
    receiver.status !== 'active'
  ) {
    exclusionReasons.push('Receiver account is not active and authorized.');
  }
  if (receiver.verificationStatus !== 'VERIFIED') {
    exclusionReasons.push('Receiver email verification is missing or incomplete.');
  }
  if (!requiredMaterial) {
    exclusionReasons.push('The resource has no verified material classification.');
  } else if (!acceptedMaterials.includes(requiredMaterial)) {
    exclusionReasons.push('Receiver has not explicitly accepted this verified material.');
  }
  if (!acceptedConditions.includes(resource.condition.toLowerCase())) {
    exclusionReasons.push('Receiver does not accept this resource condition.');
  }
  if (!resource.recoveryAction.trim()) {
    exclusionReasons.push('The verified recovery action is missing.');
  } else if (!recoveryMethods.includes(resource.recoveryAction.trim().toLowerCase())) {
    exclusionReasons.push('Receiver has not declared a compatible recovery method.');
  }
  if (
    REQUIRED_SAFETY_APPROVALS.has(resource.category) &&
    !receiver.safetyApprovedMaterials.includes(resource.category)
  ) {
    exclusionReasons.push(`Receiver has not declared safety approval for ${resource.category}.`);
  }

  const requestedCapacity = normalizeUnitQuantity(
    resource.quantity,
    resource.unit,
    receiver.capacityUnit
  );
  if (requestedCapacity === null) {
    exclusionReasons.push('Resource quantity and receiver capacity use incompatible or invalid units.');
  } else if (
    !Number.isFinite(receiver.maxCapacity) ||
    !Number.isFinite(receiver.reservedCapacity) ||
    receiver.maxCapacity < 0 ||
    receiver.reservedCapacity < 0
  ) {
    exclusionReasons.push('Receiver capacity is missing or invalid.');
  } else if (receiver.maxCapacity - receiver.reservedCapacity < requestedCapacity) {
    exclusionReasons.push('Receiver has insufficient unreserved capacity.');
  }

  if (!resourceWindow || !receiverWindow) {
    exclusionReasons.push('Resource or receiver availability window is missing or invalid.');
  } else if (Math.max(resourceWindow[0], receiverWindow[0]) >= Math.min(resourceWindow[1], receiverWindow[1])) {
    exclusionReasons.push('Receiver availability does not overlap the resource collection window.');
  }
  if (!resource.location_confirmed || !isValidCoordinates(resource)) {
    exclusionReasons.push('Resource location is missing or invalid.');
  }
  if (!isValidCoordinates(receiver)) exclusionReasons.push('Receiver location is missing or invalid.');
  if (!Number.isFinite(receiver.maxDistanceKm) || receiver.maxDistanceKm <= 0) {
    exclusionReasons.push('Receiver maximum collection distance is missing or invalid.');
  } else if (
    isValidCoordinates(resource) &&
    isValidCoordinates(receiver) &&
    distanceBetweenCoordinates(resource, receiver) > receiver.maxDistanceKm
  ) {
    exclusionReasons.push('The resource is outside the receiver’s declared collection distance.');
  }
  if (
    !Number.isFinite(receiver.completedHandovers) ||
    !Number.isFinite(receiver.successfulHandovers) ||
    (receiver.completedHandovers ?? 0) < 1
  ) {
    missingInformation.push('Reliability history is unavailable; its score is omitted and the total is provisional.');
  }
  if (Date.parse(now) >= Date.parse(resource.available_until)) {
    exclusionReasons.push('The resource availability window has ended.');
  }

  return {
    eligible: exclusionReasons.length === 0,
    exclusionReasons,
    missingInformation,
    evaluatedAt: now,
  };
}

function scoreMaterial(resource: MatchingResource): FactorEvaluation {
  return { score: 100, contribution: 0, explanation: `Receiver accepts verified material ${resource.verifiedMaterial}.` };
}

function scoreCapacity(
  resource: MatchingResource,
  receiver: MatchingReceiver,
  weights: MatchingWeights
): FactorEvaluation {
  const requested = normalizeUnitQuantity(resource.quantity, resource.unit, receiver.capacityUnit);
  const remaining = receiver.maxCapacity - receiver.reservedCapacity;
  const score = requested === null || remaining <= 0
    ? null
    : Math.min(100, (requested / remaining) * 100);
  return {
    score,
    contribution: score === null ? null : (weights.quantityCapacity * score) / 100,
    explanation: score === null
      ? 'Capacity could not be evaluated.'
      : `Receiver has ${remaining} ${receiver.capacityUnit} unreserved; the resource requires ${requested} ${receiver.capacityUnit}.`,
  };
}

function scoreDistance(
  resource: MatchingResource,
  receiver: MatchingReceiver,
  weights: MatchingWeights
): FactorEvaluation & { distanceKm: number } {
  const distanceKm = distanceBetweenCoordinates(resource, receiver);
  const score = Math.max(0, Math.min(100, (1 - distanceKm / receiver.maxDistanceKm) * 100));
  return {
    score,
    contribution: (weights.geographicProximity * score) / 100,
    distanceKm,
    explanation: `Approximately ${distanceKm.toFixed(1)} km in straight-line distance (Haversine), against a ${receiver.maxDistanceKm} km limit.`,
  };
}

function scoreAvailability(
  resource: MatchingResource,
  receiver: MatchingReceiver,
  weights: MatchingWeights
): FactorEvaluation & { overlaps: boolean } {
  const resourceWindow = validWindow(resource.available_from, resource.available_until);
  const receiverWindow = validWindow(receiver.availabilityFrom, receiver.availabilityUntil);
  const overlaps = Boolean(
    resourceWindow &&
    receiverWindow &&
    Math.max(resourceWindow[0], receiverWindow[0]) < Math.min(resourceWindow[1], receiverWindow[1])
  );
  const score = overlaps ? 100 : 0;
  return {
    score,
    contribution: (weights.availabilityCompatibility * score) / 100,
    overlaps,
    explanation: overlaps
      ? 'The declared receiver availability overlaps the resource availability window.'
      : 'The availability windows do not overlap.',
  };
}

function scoreReliability(
  receiver: MatchingReceiver,
  weights: MatchingWeights
): FactorEvaluation {
  const completed = receiver.completedHandovers;
  const successful = receiver.successfulHandovers;
  if (
    !Number.isFinite(completed) ||
    !Number.isFinite(successful) ||
    (completed ?? 0) < 1 ||
    (successful ?? -1) < 0 ||
    (successful ?? Infinity) > (completed ?? -Infinity)
  ) {
    return {
      score: null,
      contribution: null,
      explanation: 'Reliability score unavailable: no trustworthy completed-handover denominator is recorded.',
    };
  }
  const score = ((successful as number) / (completed as number)) * 100;
  return {
    score,
    contribution: (weights.receiverReliability * score) / 100,
    explanation: `${successful} successful handovers out of ${completed} completed handovers.`,
  };
}

function scoreRecovery(
  resource: MatchingResource,
  weights: MatchingWeights
): FactorEvaluation {
  return {
    score: 100,
    contribution: (weights.recoverySuitability * 100) / 100,
    explanation: `Receiver declares the verified recovery method: ${resource.recoveryAction}.`,
  };
}

export function scoreReceiverMatch(
  resource: MatchingResource,
  receiver: MatchingReceiver,
  weightsInput: MatchingWeights = DEFAULT_MATCHING_WEIGHTS,
  now = new Date().toISOString()
): ExplainableMatch | null {
  const weights = validateMatchingWeights(weightsInput);
  const eligibility = evaluateReceiverEligibility(resource, receiver, now);
  if (!eligibility.eligible) return null;

  const capacity = scoreCapacity(resource, receiver, weights);
  const distance = scoreDistance(resource, receiver, weights);
  const availability = scoreAvailability(resource, receiver, weights);
  const reliability = scoreReliability(receiver, weights);
  const factors: Record<MatchingFactor, FactorEvaluation> = {
    materialCompatibility: scoreMaterial(resource),
    quantityCapacity: capacity,
    geographicProximity: distance,
    availabilityCompatibility: availability,
    receiverReliability: reliability,
    recoverySuitability: scoreRecovery(resource, weights),
  };

  for (const factor of FACTORS) {
    const result = factors[factor];
    result.contribution =
      result.score === null ? null : (weights[factor] * result.score) / 100;
  }

  const availableWeight = FACTORS.reduce(
    (sum, factor) => sum + (factors[factor].score === null ? 0 : weights[factor]),
    0
  );
  const weightedPoints = FACTORS.reduce(
    (sum, factor) => sum + (factors[factor].contribution ?? 0),
    0
  );
  const provisional = availableWeight !== 100;
  const normalizedScore = provisional && availableWeight > 0
    ? (weightedPoints / availableWeight) * 100
    : weightedPoints;
  const positiveReasons = FACTORS
    .filter((factor) => (factors[factor].score ?? 0) >= 75)
    .map((factor) => factors[factor].explanation);
  const limitations = [
    ...eligibility.missingInformation,
    ...FACTORS
      .filter((factor) => factors[factor].score === null)
      .map((factor) => `${factor} factor is unavailable; its weight is omitted from the provisional normalized score.`),
  ];

  return {
    receiverId: receiver.id,
    compatibilityScore: Number(Math.max(0, Math.min(100, normalizedScore)).toFixed(1)),
    provisional,
    eligibility,
    factorScores: Object.fromEntries(FACTORS.map((factor) => [factor, factors[factor].score])) as Record<MatchingFactor, number | null>,
    factorWeights: weights,
    factorContributions: Object.fromEntries(FACTORS.map((factor) => [factor, factors[factor].contribution])) as Record<MatchingFactor, number | null>,
    factorExplanations: Object.fromEntries(FACTORS.map((factor) => [factor, factors[factor].explanation])) as Record<MatchingFactor, string>,
    positiveReasons,
    limitations,
    distanceKm: Number(distance.distanceKm.toFixed(1)),
    distanceMethod: 'haversine_straight_line',
    capacityRemaining: receiver.maxCapacity - receiver.reservedCapacity,
    capacityUnit: receiver.capacityUnit,
    availabilityOverlaps: availability.overlaps,
    receiverVerificationStatus: receiver.verificationStatus,
    algorithmVersion: MATCHING_ALGORITHM_VERSION,
    scoringConfigVersion: MATCHING_CONFIG_VERSION,
    evaluatedAt: eligibility.evaluatedAt,
  };
}

export function rankExplainableMatches(
  matches: ExplainableMatch[]
): ExplainableMatch[] {
  return [...matches].sort(
    (first, second) =>
      second.compatibilityScore - first.compatibilityScore ||
      first.distanceKm - second.distanceKm ||
      first.receiverId.localeCompare(second.receiverId)
  );
}

export function asCoordinates(value: MatchingResource | MatchingReceiver): Coordinates {
  return { latitude: value.latitude, longitude: value.longitude };
}

export type { ResourceCategory, ResourceCondition };
