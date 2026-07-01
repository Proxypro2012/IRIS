import type {
  HazardCode,
  HazardScore,
  RiskProfile,
  RiskProfileOptions,
} from '@iris/shared';
import { HAZARD_NAMES } from '@iris/shared';
import { computeEal, hazardBreakdown } from './calculator';
import { claimLikelihoodPct } from './claimsModel';
import {
  fetchCountyNri,
  geocodeCounty,
  STATE_NAME_TO_CODE,
  type FemaCountyNri,
} from './femaClient';
import { optimizeInsurance } from './insuranceOptimizer';
import { ratingForScore, scoreLocation } from './riskModel';

export * from './calculator';
export * from './claimsModel';
export * from './insuranceOptimizer';
export * from './riskModel';
export * from './femaClient';
export { ratesForState } from './data/insuranceRates';
export { riskForState } from './data/stateRiskData';
export { zipMultiplier } from './data/zipRiskData';

/** Convert FEMA per-hazard scores into normalized weights for EAL math. */
function femaHazardWeights(nri: FemaCountyNri): Partial<Record<HazardCode, number>> {
  const total = nri.hazards.reduce((acc, h) => acc + h.score, 0) || 1;
  const weights: Partial<Record<HazardCode, number>> = {};
  for (const h of nri.hazards) weights[h.code] = h.score / total;
  return weights;
}

function femaTopHazards(nri: FemaCountyNri, topN = 5): HazardScore[] {
  const total = nri.hazards.reduce((acc, h) => acc + h.score, 0) || 1;
  return nri.hazards.slice(0, topN).map((h) => ({
    code: h.code,
    name: HAZARD_NAMES[h.code],
    pct: Math.round((h.score / total) * 1000) / 10,
    rating: h.rating,
    score: Math.round(h.score * 10) / 10,
  }));
}

/**
 * The single top-level entry point of the risk engine.
 *
 * Pipeline: reverse-geocode to county → FEMA NRI lookup → (fallback: internal
 * model) → EAL → claims likelihood → insurance optimization.
 * Network failures never throw; the profile degrades to the internal model
 * with `femaAvailable: false`.
 */
export async function computeFullRiskProfile(
  lat: number,
  lng: number,
  options?: Partial<RiskProfileOptions>,
): Promise<RiskProfile> {
  const geo = await geocodeCounty(lat, lng);
  const nri = geo ? await fetchCountyNri(geo.countyFips) : null;

  const stateCode =
    geo?.stateCode ||
    (nri ? (STATE_NAME_TO_CODE[nri.state.toLowerCase()] ?? '') : '') ||
    'CA';

  let riskScore: number;
  let riskRating: RiskProfile['riskRating'];
  let topHazards: HazardScore[];
  let hazardWeights: Partial<Record<HazardCode, number>>;

  if (nri && nri.hazards.length > 0) {
    riskScore = Math.round(nri.riskScore * 10) / 10;
    riskRating = nri.riskRating;
    topHazards = femaTopHazards(nri);
    hazardWeights = femaHazardWeights(nri);
  } else {
    const modeled = scoreLocation({ lat, lng, stateCode, zip: options?.zip });
    riskScore = modeled.score;
    riskRating = ratingForScore(modeled.score);
    hazardWeights = modeled.hazardWeights;
    topHazards = hazardBreakdown(modeled.score, modeled.hazardWeights);
  }

  const eal = computeEal({
    riskScore,
    hazardWeights,
    homeValue: options?.homeValue,
    carValue: options?.carValue,
    ownershipType: options?.ownershipType,
  });

  const optimized = optimizeInsurance({
    riskScore,
    stateCode,
    homeValue: options?.homeValue,
    carValue: options?.carValue,
    ownershipType: options?.ownershipType,
  });

  return {
    riskScore,
    riskRating,
    eal,
    insuranceGap: optimized.insuranceGap,
    recommendedCoverage: optimized.recommendedCoverage,
    annualPremiumEstimate: optimized.annualPremiumEstimate,
    claimLikelihoodPct: claimLikelihoodPct(riskScore),
    topHazards,
    county: geo?.countyName ?? nri?.county ?? 'Unknown County',
    countyFips: geo?.countyFips ?? nri?.countyFips ?? '',
    state: stateCode,
    femaAvailable: Boolean(nri),
    computedAt: new Date().toISOString(),
  };
}
