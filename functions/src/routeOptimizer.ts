export interface RouteCoordinate {
  latitude: number;
  longitude: number;
}

export interface RouteStopInput extends RouteCoordinate {
  resourceId: string;
  title: string;
  address: string;
  category: string;
  quantity: number;
  unit: string;
  availableFrom?: string | null;
  availableUntil?: string | null;
  status?: 'PENDING' | 'COLLECTED' | 'SKIPPED' | 'RESCHEDULED';
}

export interface RouteStopResult extends RouteStopInput {
  stopNumber: number;
  estimatedArrival: string;
}

export interface RoutePlan {
  orderedStops: RouteStopResult[];
  totalDistanceMeters: number;
  totalDurationSeconds: number;
  routeIndices: number[];
  constraintIssues: string[];
  capacityUsed: number | null;
}

export function summarizePickupStopStatuses(
  stops: Array<{ status?: RouteStopInput['status'] }>
): { tripStatus: 'ACTIVE' | 'COMPLETED' | 'CANCELLED'; activeStopCount: number } {
  const activeStopCount = stops.filter(
    (stop) => !['COLLECTED', 'SKIPPED'].includes(stop.status ?? '')
  ).length;
  if (activeStopCount > 0) return { tripStatus: 'ACTIVE', activeStopCount };
  return {
    tripStatus: stops.some((stop) => stop.status === 'COLLECTED') ? 'COMPLETED' : 'CANCELLED',
    activeStopCount,
  };
}

export interface RouteOptimizationOptions {
  distanceMatrix: number[][];
  durationMatrix: number[][];
  startingLocation: RouteCoordinate;
  returnToStart: boolean;
  departureTime: string;
  vehicleCapacity?: number | null;
  vehicleCapacityUnit?: string | null;
  serviceDurationSeconds?: number;
}

const EARTH_RADIUS_METERS = 6_371_000;

export function isValidRouteCoordinate(value: RouteCoordinate): boolean {
  return (
    Number.isFinite(value.latitude) &&
    value.latitude >= -90 &&
    value.latitude <= 90 &&
    Number.isFinite(value.longitude) &&
    value.longitude >= -180 &&
    value.longitude <= 180
  );
}

export function canAccessPickupTrip(tripOwnerId: string, authenticatedUserId: string): boolean {
  return tripOwnerId.length > 0 && tripOwnerId === authenticatedUserId;
}

export function routingFailureMessage(status: number): string {
  return status === 429
    ? 'Road routing service rate limit reached. Please retry later.'
    : `Road routing service failed (HTTP ${status}).`;
}

export function routingNetworkFailure(error: unknown): {
  code: 'deadline-exceeded' | 'unavailable';
  message: string;
} {
  if (error instanceof Error && error.name === 'AbortError') {
    return {
      code: 'deadline-exceeded',
      message: 'Road routing took too long. Please retry.',
    };
  }
  return {
    code: 'unavailable',
    message: 'Road routing is unavailable. Check connectivity and try again.',
  };
}

export function haversineMeters(first: RouteCoordinate, second: RouteCoordinate): number {
  if (!isValidRouteCoordinate(first) || !isValidRouteCoordinate(second)) {
    throw new Error('Route distance requires valid latitude and longitude values.');
  }
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = radians(second.latitude - first.latitude);
  const longitudeDelta = radians(second.longitude - first.longitude);
  const value =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(first.latitude)) *
      Math.cos(radians(second.latitude)) *
      Math.sin(longitudeDelta / 2) ** 2;
  return EARTH_RADIUS_METERS * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

function routeDistance(route: number[], matrix: number[][], returnToStart: boolean): number {
  let total = 0;
  let previous = 0;
  for (const next of route) {
    total += matrix[previous][next];
    previous = next;
  }
  if (returnToStart) total += matrix[previous][0];
  return total;
}

function improveTwoOpt(
  initial: number[],
  matrix: number[][],
  returnToStart: boolean
): number[] {
  let route = [...initial];
  let improved = true;
  while (improved) {
    improved = false;
    for (let start = 0; start < route.length - 1; start += 1) {
      for (let end = start + 1; end < route.length; end += 1) {
        const candidate = [
          ...route.slice(0, start),
          ...route.slice(start, end + 1).reverse(),
          ...route.slice(end + 1),
        ];
        if (
          routeDistance(candidate, matrix, returnToStart) + 0.01 <
          routeDistance(route, matrix, returnToStart)
        ) {
          route = candidate;
          improved = true;
        }
      }
    }
  }
  return route;
}

function convertCapacity(quantity: number, fromUnit: string, toUnit: string): number | null {
  if (fromUnit === toUnit || (['pieces', 'units'].includes(fromUnit) && ['pieces', 'units'].includes(toUnit))) {
    return quantity;
  }
  if (fromUnit === 'grams' && toUnit === 'kg') return quantity / 1000;
  if (fromUnit === 'kg' && toUnit === 'grams') return quantity * 1000;
  return null;
}

export function optimizePickupRoute(
  stops: RouteStopInput[],
  options: RouteOptimizationOptions
): RoutePlan {
  if (stops.length === 0) throw new Error('Select at least one accepted resource for a pickup trip.');
  if (stops.length > 20) throw new Error('A pickup trip can contain at most 20 resources.');
  if (!isValidRouteCoordinate(options.startingLocation)) {
    throw new Error('Choose a valid starting location.');
  }
  const expectedSize = stops.length + 1;
  if (
    options.distanceMatrix.length !== expectedSize ||
    options.durationMatrix.length !== expectedSize ||
    [...options.distanceMatrix, ...options.durationMatrix].some(
      (row) => row.length !== expectedSize || row.some((value) => !Number.isFinite(value) || value < 0)
    )
  ) {
    throw new Error('The road-routing service returned an invalid distance matrix.');
  }
  for (const stop of stops) {
    if (!isValidRouteCoordinate(stop)) {
      throw new Error(`Resource ${stop.resourceId} does not have a valid pickup location.`);
    }
  }
  const departure = Date.parse(options.departureTime);
  if (!Number.isFinite(departure)) throw new Error('Choose a valid trip departure time.');

  const remaining = new Set(stops.map((_, index) => index + 1));
  const nearestRoute: number[] = [];
  let current = 0;
  while (remaining.size > 0) {
    let nearest = -1;
    let nearestDistance = Number.POSITIVE_INFINITY;
    for (const candidate of remaining) {
      const distance = options.distanceMatrix[current][candidate];
      if (distance < nearestDistance || (distance === nearestDistance && candidate < nearest)) {
        nearest = candidate;
        nearestDistance = distance;
      }
    }
    nearestRoute.push(nearest);
    remaining.delete(nearest);
    current = nearest;
  }
  const routeIndices = improveTwoOpt(
    nearestRoute,
    options.distanceMatrix,
    options.returnToStart
  );
  const durationSeconds = options.serviceDurationSeconds ?? 600;
  if (!Number.isFinite(durationSeconds) || durationSeconds < 0) {
    throw new Error('Stop service duration must be a non-negative number.');
  }
  const constraintIssues: string[] = [];
  for (const stop of stops) {
    if (!stop.availableFrom || !stop.availableUntil) {
      constraintIssues.push(`${stop.title}: pickup time window is incomplete; time-window feasibility could not be fully checked.`);
    }
  }
  let currentTime = departure;
  let previous = 0;
  let capacityUsed: number | null = options.vehicleCapacity == null ? null : 0;
  let capacityComparable = true;
  const orderedStops: RouteStopResult[] = [];

  routeIndices.forEach((matrixIndex, index) => {
    const stop = stops[matrixIndex - 1];
    const arrival = currentTime + options.durationMatrix[previous][matrixIndex] * 1000;
    const earliest = stop.availableFrom ? Date.parse(stop.availableFrom) : Number.NaN;
    const latest = stop.availableUntil ? Date.parse(stop.availableUntil) : Number.NaN;
    const serviceStart = Number.isFinite(earliest) ? Math.max(arrival, earliest) : arrival;
    if (Number.isFinite(latest) && serviceStart > latest) {
      constraintIssues.push(`${stop.title}: estimated arrival is outside its pickup window.`);
    }
    const arrivalIso = new Date(serviceStart).toISOString();
    orderedStops.push({ ...stop, stopNumber: index + 1, estimatedArrival: arrivalIso });
    currentTime = serviceStart + durationSeconds * 1000;
    previous = matrixIndex;

    if (capacityUsed !== null) {
      const vehicleUnit = options.vehicleCapacityUnit;
      const converted = vehicleUnit ? convertCapacity(stop.quantity, stop.unit, vehicleUnit) : null;
      if (converted === null) {
        constraintIssues.push(`${stop.title}: ${stop.quantity} ${stop.unit} cannot be compared with vehicle capacity.`);
        capacityComparable = false;
      } else if (Number.isFinite(capacityUsed)) {
        capacityUsed += converted;
      }
    }
  });

  if (options.vehicleCapacity != null) {
    if (!Number.isFinite(options.vehicleCapacity) || options.vehicleCapacity <= 0) {
      constraintIssues.push('Vehicle capacity must be a positive finite value.');
    } else if (capacityComparable && Number.isFinite(capacityUsed) && capacityUsed! > options.vehicleCapacity) {
      constraintIssues.push(
        `Planned load ${capacityUsed} ${options.vehicleCapacityUnit ?? ''} exceeds vehicle capacity ${options.vehicleCapacity} ${options.vehicleCapacityUnit ?? ''}.`.trim()
      );
    }
  }

  return {
    orderedStops,
    totalDistanceMeters: routeDistance(routeIndices, options.distanceMatrix, options.returnToStart),
    totalDurationSeconds:
      routeIndices.reduce((sum, matrixIndex, index) => {
        const from = index === 0 ? 0 : routeIndices[index - 1];
        return sum + options.durationMatrix[from][matrixIndex] + durationSeconds;
      }, 0) +
      (options.returnToStart
        ? options.durationMatrix[routeIndices[routeIndices.length - 1]][0]
        : 0),
    routeIndices,
    constraintIssues: [...new Set(constraintIssues)],
    capacityUsed: capacityComparable ? capacityUsed : null,
  };
}
