import { logger } from '../config';

/**
 * Forward geocoding via Nominatim (OpenStreetMap). Rate-limited upstream to
 * 1 req/s — fine for API-path geocoding; bulk imports should send lat/lng.
 */

const NOMINATIM = 'https://nominatim.openstreetmap.org/search';
const USER_AGENT = 'IRIS-Disaster-Intelligence/1.0 (api@iris.ai)';

export interface GeocodeResult {
  lat: number;
  lng: number;
  displayName: string;
  zip?: string;
}

async function nominatim(params: Record<string, string>): Promise<GeocodeResult | null> {
  const search = new URLSearchParams({
    format: 'jsonv2',
    limit: '1',
    countrycodes: 'us',
    addressdetails: '1',
    ...params,
  });
  try {
    const res = await fetch(`${NOMINATIM}?${search}`, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const results = (await res.json()) as Array<{
      lat: string;
      lon: string;
      display_name: string;
      address?: { postcode?: string };
    }>;
    const first = results[0];
    if (!first) return null;
    const lat = Number.parseFloat(first.lat);
    const lng = Number.parseFloat(first.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng, displayName: first.display_name, zip: first.address?.postcode };
  } catch (err) {
    logger.warn({ err }, 'nominatim geocode failed');
    return null;
  }
}

export function geocodeAddress(address: string): Promise<GeocodeResult | null> {
  return nominatim({ q: address });
}

export function geocodeZip(zip: string): Promise<GeocodeResult | null> {
  return nominatim({ postalcode: zip, country: 'us' });
}
