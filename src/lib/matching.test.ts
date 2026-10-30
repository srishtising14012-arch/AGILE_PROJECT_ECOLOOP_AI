import { describe, expect, it } from 'vitest';
import type { ResourceUnit } from '@/lib/types';
import {
  DEFAULT_MATCHING_WEIGHTS,
  evaluateReceiverEligibility,
  normalizeUnitQuantity,
  rankExplainableMatches,
  scoreReceiverMatch,
  validateMatchingWeights,
  type MatchingReceiver,
  type MatchingResource,
} from './matching';

const resource: MatchingResource = {
  id: 'resource-a',
  provider_id: 'provider-a',
  category: 'Paper',
  verifiedMaterial: 'Cardboard',
  condition: 'Good',
  quantity: 10,
  unit: 'kg',
  recoveryAction: 'Reuse',
  available_from: '2026-10-01T00:00:00.000Z',
  available_until: '2026-11-01T00:00:00.000Z',
  status: 'AVAILABLE',
  verification: { status: 'VERIFIED', verifiedBy: 'provider-a' },
  location_confirmed: true,
  latitude: 12.9716,
  longitude: 77.5946,
};

const receiver: MatchingReceiver = {
  id: 'receiver-a',
  role: 'receiver',
  status: 'active',
  verificationStatus: 'VERIFIED',
  acceptsMaterials: ['Cardboard'],
  acceptsConditions: ['Good'],
  recoveryMethods: ['Reuse'],
  safetyApprovedMaterials: [],
  maxCapacity: 25,
  reservedCapacity: 0,
  capacityUnit: 'kg',
  maxDistanceKm: 50,
  availabilityFrom: '2026-10-10T00:00:00.000Z',
  availabilityUntil: '2026-10-20T00:00:00.000Z',
  latitude: 12.9816,
  longitude: 77.5946,
  completedHandovers: 10,
  successfulHandovers: 8,
};

describe('explainable matching engine', () => {
  it('recognizes receiver capability on a dual-role profile', () => {
    const result = evaluateReceiverEligibility(resource, {
      ...receiver,
      role: 'provider',
      roles: ['provider', 'receiver'],
    });
    expect(result.exclusionReasons).not.toContain('Receiver account is not active and authorized.');
  });

  it('recognizes receiver capability on a dual-role profile', () => {
    const result = evaluateReceiverEligibility(resource, {
      ...receiver,
      role: 'provider',
      roles: ['provider', 'receiver'],
    });
    expect(result.exclusionReasons).not.toContain('Receiver account is not active and authorized.');
  });

  it('validates the configured weights and rejects invalid configurations', () => {
    expect(Object.values(validateMatchingWeights(DEFAULT_MATCHING_WEIGHTS)).reduce((a, b) => a + b, 0)).toBe(100);
    expect(() => validateMatchingWeights({ ...DEFAULT_MATCHING_WEIGHTS, materialCompatibility: 20 })).toThrow('sum to 100');
    expect(() => validateMatchingWeights({ ...DEFAULT_MATCHING_WEIGHTS, materialCompatibility: -1 })).toThrow('non-negative');
  });

  it('explicitly converts compatible units and rejects incompatible dimensions', () => {
    expect(normalizeUnitQuantity(1500, 'grams', 'kg')).toBe(1.5);
    expect(normalizeUnitQuantity(2, 'pieces', 'units')).toBe(2);
    expect(normalizeUnitQuantity(2, 'kg', 'litres')).toBeNull();
  });

  it('rejects unverified resources, unaccepted materials and insufficient capacity', () => {
    expect(evaluateReceiverEligibility(
      { ...resource, verification: { status: 'AI_CLASSIFIED' } },
      receiver
    ).eligible).toBe(false);
    expect(evaluateReceiverEligibility(resource, {
      ...receiver,
      acceptsMaterials: ['Glass'],
    }).exclusionReasons).toContain('Receiver has not explicitly accepted this verified material.');
    expect(evaluateReceiverEligibility(resource, {
      ...receiver,
      maxCapacity: 5,
    }).exclusionReasons).toContain('Receiver has insufficient unreserved capacity.');
    expect(evaluateReceiverEligibility(resource, {
      ...receiver,
      maxCapacity: Number.NaN,
    }).exclusionReasons).toContain('Receiver capacity is missing or invalid.');
  });

  it('requires declared safety approval for batteries and e-waste', () => {
    const batteryResource: MatchingResource = {
      ...resource,
      category: 'Batteries',
      verifiedMaterial: 'Batteries',
    };
    expect(evaluateReceiverEligibility(batteryResource, {
      ...receiver,
      acceptsMaterials: ['Batteries'],
    }).exclusionReasons).toContain('Receiver has not declared safety approval for Batteries.');
  });

  it('calculates every contribution from configured weights and produces supported explanations', () => {
    const result = scoreReceiverMatch(resource, receiver, DEFAULT_MATCHING_WEIGHTS, '2026-10-11T00:00:00.000Z');
    expect(result).not.toBeNull();
    expect(result?.factorContributions.materialCompatibility).toBe(30);
    expect(result?.factorContributions.receiverReliability).toBe(8);
    expect(result?.compatibilityScore).toBeGreaterThanOrEqual(0);
    expect(result?.compatibilityScore).toBeLessThanOrEqual(100);
    expect(result?.factorExplanations.geographicProximity).toContain('straight-line distance (Haversine)');
    expect(result?.provisional).toBe(false);
  });

  it('labels missing history provisional and deterministically ranks ties', () => {
    const first = scoreReceiverMatch(resource, { ...receiver, id: 'b', completedHandovers: undefined, successfulHandovers: undefined });
    const second = scoreReceiverMatch(resource, { ...receiver, id: 'a', completedHandovers: undefined, successfulHandovers: undefined });
    expect(first?.provisional).toBe(true);
    expect(first?.limitations.join(' ')).toContain('provisional');
    expect(rankExplainableMatches([first!, second!]).map((match) => match.receiverId)).toEqual(['a', 'b']);
  });

  it('does not produce a fabricated distance for invalid coordinates', () => {
    const result = evaluateReceiverEligibility(resource, { ...receiver, latitude: 91 });
    expect(result.eligible).toBe(false);
    expect(result.exclusionReasons).toContain('Receiver location is missing or invalid.');
  });

  it('uses only receiver-declared unit values', () => {
    const capacityUnit: ResourceUnit = 'litres';
    const result = evaluateReceiverEligibility(resource, { ...receiver, capacityUnit });
    expect(result.exclusionReasons).toContain('Resource quantity and receiver capacity use incompatible or invalid units.');
  });
});
