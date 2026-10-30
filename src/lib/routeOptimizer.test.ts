import { describe, expect, it } from 'vitest';
import {
  canAccessPickupTrip,
  haversineMeters,
  optimizePickupRoute,
  routingNetworkFailure,
  routingFailureMessage,
  summarizePickupStopStatuses,
  type RouteStopInput,
} from '../../functions/src/routeOptimizer';

const stops: RouteStopInput[] = [
  {
    resourceId: 'far',
    title: 'Far stop',
    address: 'Far pickup',
    category: 'Paper',
    latitude: 12.98,
    longitude: 77.62,
    quantity: 4,
    unit: 'kg',
  },
  {
    resourceId: 'near',
    title: 'Near stop',
    address: 'Near pickup',
    category: 'Glass',
    latitude: 12.9717,
    longitude: 77.595,
    quantity: 3,
    unit: 'kg',
  },
];

const matrices = {
  distanceMatrix: [
    [0, 4000, 800],
    [4200, 0, 3500],
    [850, 3600, 0],
  ],
  durationMatrix: [
    [0, 600, 120],
    [620, 0, 500],
    [130, 510, 0],
  ],
};

describe('multi-stop pickup route optimizer', () => {
  it('orders stops from the road distance matrix and includes optional return distance', () => {
    const plan = optimizePickupRoute(stops, {
      ...matrices,
      startingLocation: { latitude: 12.9716, longitude: 77.5946 },
      returnToStart: true,
      departureTime: '2026-10-09T08:00:00.000Z',
    });
    expect(plan.orderedStops.map((stop) => stop.resourceId)).toEqual(['far', 'near']);
    expect(plan.orderedStops.map((stop) => stop.stopNumber)).toEqual([1, 2]);
    expect(plan.totalDistanceMeters).toBe(4000 + 3500 + 850);
  });

  it('applies the 2-opt improvement when the reversed tour is shorter', () => {
    const asymmetricDetour = {
      distanceMatrix: [
        [0, 100, 300],
        [100, 0, 500],
        [300, 100, 0],
      ],
      durationMatrix: [
        [0, 10, 30],
        [10, 0, 50],
        [30, 10, 0],
      ],
    };
    const plan = optimizePickupRoute(stops, {
      ...asymmetricDetour,
      startingLocation: { latitude: 12.9716, longitude: 77.5946 },
      returnToStart: false,
      departureTime: '2026-10-09T08:00:00.000Z',
    });
    expect(plan.totalDistanceMeters).toBeLessThan(600);
  });

  it('validates coordinates and reports incompatible matrix dimensions', () => {
    expect(() => haversineMeters(
      { latitude: 91, longitude: 0 },
      { latitude: 0, longitude: 0 }
    )).toThrow('valid latitude and longitude');
    expect(() => optimizePickupRoute(stops, {
      ...matrices,
      distanceMatrix: [[0]],
      startingLocation: { latitude: 0, longitude: 0 },
      returnToStart: false,
      departureTime: '2026-10-09T08:00:00.000Z',
    })).toThrow('invalid distance matrix');
    expect(haversineMeters(
      { latitude: 0, longitude: 0 },
      { latitude: 0, longitude: 1 }
    )).toBeCloseTo(111_195, -1);
  });

  it('reports capacity overflow and pickup time-window violations', () => {
    const plan = optimizePickupRoute(stops.map((stop) => ({
      ...stop,
      availableFrom: '2026-10-09T00:00:00.000Z',
      availableUntil: '2026-10-09T08:00:01.000Z',
    })), {
      ...matrices,
      startingLocation: { latitude: 12.9716, longitude: 77.5946 },
      returnToStart: false,
      departureTime: '2026-10-09T08:00:00.000Z',
      vehicleCapacity: 5,
      vehicleCapacityUnit: 'kg',
    });
    expect(plan.constraintIssues.join(' ')).toContain('exceeds vehicle capacity');
    expect(plan.constraintIssues.join(' ')).toContain('outside its pickup window');
  });

  it('rejects empty stop selections', () => {
    expect(() => optimizePickupRoute([], {
      ...matrices,
      startingLocation: { latitude: 0, longitude: 0 },
      returnToStart: false,
      departureTime: '2026-10-09T08:00:00.000Z',
    })).toThrow('Select at least one accepted resource');
  });

  it('keeps skipped stops cancelled and completes only after remaining stops are collected', () => {
    expect(summarizePickupStopStatuses([
      { status: 'SKIPPED' },
      { status: 'PENDING' },
    ])).toEqual({ tripStatus: 'ACTIVE', activeStopCount: 1 });
    expect(summarizePickupStopStatuses([
      { status: 'COLLECTED' },
      { status: 'SKIPPED' },
    ])).toEqual({ tripStatus: 'COMPLETED', activeStopCount: 0 });
    expect(summarizePickupStopStatuses([
      { status: 'SKIPPED' },
    ])).toEqual({ tripStatus: 'CANCELLED', activeStopCount: 0 });
  });

  it('denies trips owned by another receiver', () => {
    expect(canAccessPickupTrip('receiver-a', 'receiver-a')).toBe(true);
    expect(canAccessPickupTrip('receiver-a', 'receiver-b')).toBe(false);
    expect(canAccessPickupTrip('', 'receiver-b')).toBe(false);
  });

  it('surfaces routing service rate limits and network errors', () => {
    expect(routingFailureMessage(429)).toContain('rate limit');
    expect(routingFailureMessage(503)).toContain('HTTP 503');
    expect(routingNetworkFailure(new Error('connection refused'))).toEqual({
      code: 'unavailable',
      message: 'Road routing is unavailable. Check connectivity and try again.',
    });
    expect(routingNetworkFailure(Object.assign(new Error('timeout'), { name: 'AbortError' })).code)
      .toBe('deadline-exceeded');
  });
});
