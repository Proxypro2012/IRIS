import { computeFullRiskProfile } from '@iris/risk-engine';
import type { RiskProfile, RiskProfileOptions } from '@iris/shared';
import { RISK_CACHE_TTL_MS } from '@iris/shared';
import { logger } from '../config';
import { getSupabase } from '../supabase';

/** Round coordinates to ~110m so nearby lookups share a cache row. */
const keyCoord = (value: number): number => Math.round(value * 1000) / 1000;

/**
 * Risk profile with a 24h Supabase-backed cache.
 * Cache rows are keyed on rounded (lat, lng); custom exposure values
 * (homeValue/carValue/ownership) bypass the cache since EAL depends on them.
 */
export async function getRiskProfile(
  lat: number,
  lng: number,
  options?: Partial<RiskProfileOptions>,
): Promise<RiskProfile> {
  const supabase = getSupabase();
  const cacheable = !options?.homeValue && !options?.carValue && !options?.ownershipType;
  const cLat = keyCoord(lat);
  const cLng = keyCoord(lng);

  if (cacheable) {
    const { data } = await supabase
      .from('risk_scores')
      .select('profile, computed_at')
      .eq('lat', cLat)
      .eq('lng', cLng)
      .maybeSingle();
    if (data?.profile) {
      const age = Date.now() - new Date(data.computed_at as string).getTime();
      if (age < RISK_CACHE_TTL_MS) {
        return data.profile as RiskProfile;
      }
    }
  }

  const profile = await computeFullRiskProfile(lat, lng, options);

  if (cacheable) {
    const { error } = await supabase.from('risk_scores').upsert(
      {
        lat: cLat,
        lng: cLng,
        zip: options?.zip ?? null,
        county_fips: profile.countyFips || null,
        risk_score: profile.riskScore,
        eal: profile.eal.total,
        hazards: profile.topHazards,
        insurance_gap: profile.insuranceGap,
        profile,
        computed_at: new Date().toISOString(),
      },
      { onConflict: 'lat,lng' },
    );
    if (error) logger.warn({ error }, 'risk cache write failed');
  }

  return profile;
}
