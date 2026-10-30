import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  approximateCoordinates,
  distanceBetweenCoordinates,
  filterByDistance,
  geocodeAddress,
  getCurrentPosition,
  isValidCoordinates,
} from './location';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('map location helpers', () => {
  it('validates geographic coordinate bounds and rejects non-finite values', () => {
    expect(isValidCoordinates({ latitude: -90, longitude: 180 })).toBe(true);
    expect(isValidCoordinates({ latitude: 90.01, longitude: 0 })).toBe(false);
    expect(isValidCoordinates({ latitude: 0, longitude: Number.NaN })).toBe(false);
  });

  it('creates a public marker with rounded, approximate coordinates', () => {
    expect(approximateCoordinates({ latitude: 12.971598, longitude: 77.594566 })).toEqual({
      latitude: 12.97,
      longitude: 77.59,
    });
  });

  it('calculates distance and applies the maximum-distance filter only to confirmed locations', () => {
    const origin = { latitude: 0, longitude: 0 };
    const oneDegreeNorth = { latitude: 1, longitude: 0 };
    expect(distanceBetweenCoordinates(origin, oneDegreeNorth)).toBeCloseTo(111.2, 0);

    const items = [
      { id: 'near', latitude: 0.01, longitude: 0, location_confirmed: true },
      { id: 'far', latitude: 1, longitude: 0, location_confirmed: true },
      { id: 'unconfirmed', latitude: 0, longitude: 0, location_confirmed: false },
      { id: 'missing', latitude: null, longitude: null, location_confirmed: true },
    ];
    expect(filterByDistance(items, origin, 5).map((item) => item.id)).toEqual(['near']);
  });

  it('returns geocoded coordinates and explicit errors for no match and network failure', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [{ lat: '12.97', lon: '77.59', display_name: 'Bengaluru, India' }],
      })
      .mockResolvedValueOnce({ ok: true, json: async () => [] })
      .mockResolvedValueOnce({ ok: false }));

    await expect(geocodeAddress('Bengaluru')).resolves.toEqual({
      latitude: 12.97,
      longitude: 77.59,
      address: 'Bengaluru, India',
    });
    await expect(geocodeAddress('unknown place')).rejects.toThrow('No matching address');
    await expect(geocodeAddress('network failure')).rejects.toThrow('temporarily unavailable');
  });

  it('reports denied browser location permission', async () => {
    vi.stubGlobal('navigator', {
      geolocation: {
        getCurrentPosition: (
          _success: PositionCallback,
          failure: PositionErrorCallback
        ) => failure({
          code: 1,
          message: 'Permission denied',
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
        } as GeolocationPositionError),
      },
    });

    await expect(getCurrentPosition()).rejects.toThrow('permission was denied');
  });
});
