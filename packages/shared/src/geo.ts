const EARTH_RADIUS_MILES = 3958.8;

const toRad = (deg: number): number => (deg * Math.PI) / 180;

/** Great-circle distance between two points, in miles. */
export function haversineMiles(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * Affected-radius heuristic for earthquakes, interpolated between the
 * anchor points M3=15mi, M4=30mi, M5=60mi, M6=120mi, M7=250mi.
 */
export function earthquakeRadiusMiles(magnitude: number): number {
  const anchors: Array<[number, number]> = [
    [3, 15],
    [4, 30],
    [5, 60],
    [6, 120],
    [7, 250],
  ];
  const first = anchors[0]!;
  const last = anchors[anchors.length - 1]!;
  if (magnitude <= first[0]) return first[1];
  if (magnitude >= last[0]) return last[1];
  for (let i = 0; i < anchors.length - 1; i++) {
    const [m1, r1] = anchors[i]!;
    const [m2, r2] = anchors[i + 1]!;
    if (magnitude >= m1 && magnitude <= m2) {
      const t = (magnitude - m1) / (m2 - m1);
      return r1 + t * (r2 - r1);
    }
  }
  return last[1];
}

/** Validate a coordinate pair is a plausible location (roughly US + territories). */
export function isValidLatLng(lat: unknown, lng: unknown): lat is number {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/** E.164 phone format check, e.g. +13105551234. */
export function isE164(phone: string): boolean {
  return /^\+[1-9]\d{6,14}$/.test(phone);
}

/** Centroid of a polygon ring of [lng, lat] positions (GeoJSON order). */
export function polygonCentroid(ring: Array<[number, number]>): { lat: number; lng: number } {
  let latSum = 0;
  let lngSum = 0;
  for (const [lng, lat] of ring) {
    latSum += lat;
    lngSum += lng;
  }
  const n = Math.max(1, ring.length);
  return { lat: latSum / n, lng: lngSum / n };
}
