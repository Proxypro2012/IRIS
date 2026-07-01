import type { HazardCode, RiskRating } from '@iris/shared';

/**
 * FEMA National Risk Index client.
 *
 * NRI county data is served from FEMA's public ArcGIS feature service
 * (verified live). Field convention: RISK_SCORE / RISK_RATNG for the
 * composite, {HAZARD}_RISKS / {HAZARD}_RISKR per hazard, EAL_VALT for total
 * expected annual loss. All requests are best-effort: any failure returns
 * null and the engine falls back to its internal model.
 */

const NRI_COUNTIES_URL =
  'https://services.arcgis.com/XG15cJAlne2vxtgt/arcgis/rest/services/National_Risk_Index_Counties/FeatureServer/0/query';

const HAZARD_CODES: HazardCode[] = [
  'AVLN', 'CFLD', 'CWAV', 'DRGT', 'ERQK', 'HAIL', 'HWAV', 'HRCN', 'ISTM',
  'LNDS', 'LTNG', 'RFLD', 'SWND', 'TRND', 'TSUN', 'VLCN', 'WFIR', 'WNTW',
];

/**
 * NRI service field prefix per hazard. The current NRI release renamed
 * riverine flooding (RFLD) to inland flooding (IFLD); every other code maps
 * directly.
 */
const NRI_FIELD_PREFIX: Record<HazardCode, string> = {
  AVLN: 'AVLN', CFLD: 'CFLD', CWAV: 'CWAV', DRGT: 'DRGT', ERQK: 'ERQK',
  HAIL: 'HAIL', HWAV: 'HWAV', HRCN: 'HRCN', ISTM: 'ISTM', LNDS: 'LNDS',
  LTNG: 'LTNG', RFLD: 'IFLD', SWND: 'SWND', TRND: 'TRND', TSUN: 'TSUN',
  VLCN: 'VLCN', WFIR: 'WFIR', WNTW: 'WNTW',
};

export interface FemaHazard {
  code: HazardCode;
  score: number;
  rating: RiskRating;
}

export interface FemaCountyNri {
  countyFips: string;
  county: string;
  state: string;
  riskScore: number;
  riskRating: RiskRating;
  ealTotal: number;
  hazards: FemaHazard[];
  raw: Record<string, unknown>;
}

export interface GeocodedCounty {
  countyFips: string;
  countyName: string;
  stateCode: string;
  stateName: string;
}

const FETCH_TIMEOUT_MS = 10_000;

async function fetchJson(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'IRIS-Risk-Engine/1.0 (disaster-intelligence-platform)' },
    });
    if (!res.ok) return null;
    return (await res.json()) as unknown;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const VALID_RATINGS: RiskRating[] = [
  'Very Low',
  'Relatively Low',
  'Relatively Moderate',
  'Relatively High',
  'Very High',
];

function asRating(value: unknown, fallback: RiskRating): RiskRating {
  return VALID_RATINGS.includes(value as RiskRating) ? (value as RiskRating) : fallback;
}

function ratingFromScore(score: number): RiskRating {
  if (score >= 75) return 'Very High';
  if (score >= 55) return 'Relatively High';
  if (score >= 35) return 'Relatively Moderate';
  if (score >= 18) return 'Relatively Low';
  return 'Very Low';
}

/** Reverse-geocode a coordinate to a US county. FCC primary, Census fallback. */
export async function geocodeCounty(lat: number, lng: number): Promise<GeocodedCounty | null> {
  const fcc = (await fetchJson(
    `https://geo.fcc.gov/api/census/area?lat=${lat}&lon=${lng}&format=json`,
  )) as { results?: Array<Record<string, string>> } | null;
  const first = fcc?.results?.[0];
  if (first?.county_fips && first.state_code) {
    return {
      countyFips: first.county_fips,
      countyName: first.county_name ?? 'Unknown County',
      stateCode: first.state_code,
      stateName: first.state_name ?? first.state_code,
    };
  }

  const census = (await fetchJson(
    `https://geocoding.geo.census.gov/geocoder/geographies/coordinates?x=${lng}&y=${lat}` +
      `&benchmark=Public_AR_Current&vintage=Current_Current&format=json&layers=Counties`,
  )) as {
    result?: { geographies?: { Counties?: Array<Record<string, string>> } };
  } | null;
  const county = census?.result?.geographies?.Counties?.[0];
  if (county?.GEOID) {
    return {
      countyFips: county.GEOID,
      countyName: county.NAME ?? county.BASENAME ?? 'Unknown County',
      stateCode: FIPS_TO_STATE[county.STATE ?? ''] ?? '',
      stateName: FIPS_TO_STATE[county.STATE ?? ''] ?? '',
    };
  }
  return null;
}

/** Fetch the FEMA NRI record for a county FIPS code. Null on any failure. */
export async function fetchCountyNri(countyFips: string): Promise<FemaCountyNri | null> {
  const hazardFields = HAZARD_CODES.flatMap((c) => {
    const prefix = NRI_FIELD_PREFIX[c];
    return [`${prefix}_RISKS`, `${prefix}_RISKR`];
  });
  const outFields = ['STCOFIPS', 'COUNTY', 'STATE', 'RISK_SCORE', 'RISK_RATNG', 'EAL_VALT', ...hazardFields].join(',');
  const url =
    `${NRI_COUNTIES_URL}?where=${encodeURIComponent(`STCOFIPS='${countyFips}'`)}` +
    `&outFields=${encodeURIComponent(outFields)}&returnGeometry=false&f=json`;

  const data = (await fetchJson(url)) as {
    features?: Array<{ attributes?: Record<string, unknown> }>;
  } | null;
  const attrs = data?.features?.[0]?.attributes;
  if (!attrs || typeof attrs.RISK_SCORE !== 'number') return null;

  const riskScore = attrs.RISK_SCORE;
  const hazards: FemaHazard[] = [];
  for (const code of HAZARD_CODES) {
    const prefix = NRI_FIELD_PREFIX[code];
    const score = attrs[`${prefix}_RISKS`];
    if (typeof score === 'number' && score > 0) {
      hazards.push({
        code,
        score,
        rating: asRating(attrs[`${prefix}_RISKR`], ratingFromScore(score)),
      });
    }
  }
  hazards.sort((a, b) => b.score - a.score);

  return {
    countyFips,
    county: typeof attrs.COUNTY === 'string' ? attrs.COUNTY : 'Unknown County',
    state: typeof attrs.STATE === 'string' ? attrs.STATE : '',
    riskScore,
    riskRating: asRating(attrs.RISK_RATNG, ratingFromScore(riskScore)),
    ealTotal: typeof attrs.EAL_VALT === 'number' ? attrs.EAL_VALT : 0,
    hazards,
    raw: attrs,
  };
}

/** State FIPS → USPS code, used by the Census fallback geocoder. */
const FIPS_TO_STATE: Record<string, string> = {
  '01': 'AL', '02': 'AK', '04': 'AZ', '05': 'AR', '06': 'CA', '08': 'CO',
  '09': 'CT', '10': 'DE', '11': 'DC', '12': 'FL', '13': 'GA', '15': 'HI',
  '16': 'ID', '17': 'IL', '18': 'IN', '19': 'IA', '20': 'KS', '21': 'KY',
  '22': 'LA', '23': 'ME', '24': 'MD', '25': 'MA', '26': 'MI', '27': 'MN',
  '28': 'MS', '29': 'MO', '30': 'MT', '31': 'NE', '32': 'NV', '33': 'NH',
  '34': 'NJ', '35': 'NM', '36': 'NY', '37': 'NC', '38': 'ND', '39': 'OH',
  '40': 'OK', '41': 'OR', '42': 'PA', '44': 'RI', '45': 'SC', '46': 'SD',
  '47': 'TN', '48': 'TX', '49': 'UT', '50': 'VT', '51': 'VA', '53': 'WA',
  '54': 'WV', '55': 'WI', '56': 'WY',
};

export const STATE_NAME_TO_CODE: Record<string, string> = {
  alabama: 'AL', alaska: 'AK', arizona: 'AZ', arkansas: 'AR', california: 'CA',
  colorado: 'CO', connecticut: 'CT', delaware: 'DE', 'district of columbia': 'DC',
  florida: 'FL', georgia: 'GA', hawaii: 'HI', idaho: 'ID', illinois: 'IL',
  indiana: 'IN', iowa: 'IA', kansas: 'KS', kentucky: 'KY', louisiana: 'LA',
  maine: 'ME', maryland: 'MD', massachusetts: 'MA', michigan: 'MI',
  minnesota: 'MN', mississippi: 'MS', missouri: 'MO', montana: 'MT',
  nebraska: 'NE', nevada: 'NV', 'new hampshire': 'NH', 'new jersey': 'NJ',
  'new mexico': 'NM', 'new york': 'NY', 'north carolina': 'NC',
  'north dakota': 'ND', ohio: 'OH', oklahoma: 'OK', oregon: 'OR',
  pennsylvania: 'PA', 'rhode island': 'RI', 'south carolina': 'SC',
  'south dakota': 'SD', tennessee: 'TN', texas: 'TX', utah: 'UT',
  vermont: 'VT', virginia: 'VA', washington: 'WA', 'west virginia': 'WV',
  wisconsin: 'WI', wyoming: 'WY',
};
