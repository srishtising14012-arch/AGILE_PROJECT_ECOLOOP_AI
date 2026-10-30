export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface ResourceLocation extends Coordinates {
  address: string;
}

export function isValidCoordinates(value: Coordinates): boolean {
  return (
    Number.isFinite(value.latitude) &&
    Number.isFinite(value.longitude) &&
    value.latitude >= -90 &&
    value.latitude <= 90 &&
    value.longitude >= -180 &&
    value.longitude <= 180
  );
}

export function approximateCoordinates(value: Coordinates): Coordinates {
  if (!isValidCoordinates(value)) {
    throw new Error('A valid latitude and longitude are required.');
  }

  return {
    latitude: Number(value.latitude.toFixed(2)),
    longitude: Number(value.longitude.toFixed(2)),
  };
}

export function distanceBetweenCoordinates(
  first: Coordinates,
  second: Coordinates
): number {
  if (!isValidCoordinates(first) || !isValidCoordinates(second)) {
    throw new Error('Distance requires valid latitude and longitude values.');
  }

  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = radians(second.latitude - first.latitude);
  const longitudeDelta = radians(second.longitude - first.longitude);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(first.latitude)) *
      Math.cos(radians(second.latitude)) *
      Math.sin(longitudeDelta / 2) ** 2;

  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

export function filterByDistance<
  T extends {
    latitude: number | null;
    longitude: number | null;
    location_confirmed: boolean;
  },
>(items: T[], origin: Coordinates, maximumDistanceKm: number): T[] {
  if (!Number.isFinite(maximumDistanceKm) || maximumDistanceKm < 0) {
    throw new Error('Maximum distance must be a non-negative number.');
  }
  if (!isValidCoordinates(origin)) {
    throw new Error('A valid origin location is required.');
  }

  return items.filter((item) => {
    if (
      !item.location_confirmed ||
      item.latitude === null ||
      item.longitude === null ||
      !isValidCoordinates({ latitude: item.latitude, longitude: item.longitude })
    ) return false;

    return distanceBetweenCoordinates(origin, {
      latitude: item.latitude,
      longitude: item.longitude,
    }) <= maximumDistanceKm;
  });
}

interface NominatimResult {
  lat: string;
  lon: string;
  display_name: string;
}

let geocodingQueue: Promise<void> = Promise.resolve();
let lastGeocodingRequestAt = 0;

function fetchGeocodingResult(url: URL): Promise<Response> {
  const request = geocodingQueue.then(async () => {
    const waitTime = Math.max(0, 1000 - (Date.now() - lastGeocodingRequestAt));
    if (waitTime > 0) await new Promise((resolve) => setTimeout(resolve, waitTime));
    lastGeocodingRequestAt = Date.now();
    return fetch(url);
  });
  geocodingQueue = request.then(() => undefined, () => undefined);
  return request;
}

export async function geocodeAddress(address: string): Promise<ResourceLocation> {
  const query = address.trim();
  if (!query) throw new Error('Enter an address to search.');

  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('limit', '1');
  url.searchParams.set('q', query);

  const response = await fetchGeocodingResult(url);
  if (!response.ok) {
    throw new Error('Address search is temporarily unavailable. Please try again.');
  }

  const results = (await response.json()) as NominatimResult[];
  const result = results[0];
  if (!result) throw new Error('No matching address was found. Try a more specific search.');

  const coordinates = {
    latitude: Number(result.lat),
    longitude: Number(result.lon),
  };
  if (!isValidCoordinates(coordinates)) {
    throw new Error('The address search returned invalid coordinates.');
  }

  return { ...coordinates, address: result.display_name };
}

export async function reverseGeocode(
  coordinates: Coordinates
): Promise<string> {
  if (!isValidCoordinates(coordinates)) {
    throw new Error('A valid map location is required.');
  }

  const url = new URL('https://nominatim.openstreetmap.org/reverse');
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('lat', String(coordinates.latitude));
  url.searchParams.set('lon', String(coordinates.longitude));
  const response = await fetchGeocodingResult(url);
  if (!response.ok) {
    throw new Error('Could not look up this map location. Please enter its address.');
  }

  const result = (await response.json()) as { display_name?: string };
  if (!result.display_name) {
    throw new Error('No address was found for this map location.');
  }
  return result.display_name;
}

export function getCurrentPosition(): Promise<Coordinates> {
  if (!navigator.geolocation) {
    return Promise.reject(new Error('Location services are not available in this browser.'));
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const position = { latitude: coords.latitude, longitude: coords.longitude };
        if (!isValidCoordinates(position)) {
          reject(new Error('Your device returned an invalid location.'));
          return;
        }
        resolve(position);
      },
      (error) => {
        const message =
          error.code === error.PERMISSION_DENIED
            ? 'Location permission was denied. You can still search for an address or select it on the map.'
            : error.code === error.POSITION_UNAVAILABLE
              ? 'Your current location is unavailable. Search for an address or select it on the map.'
              : 'Could not determine your current location. Please try again.';
        reject(new Error(message));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  });
}
