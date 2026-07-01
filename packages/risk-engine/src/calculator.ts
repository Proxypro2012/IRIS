import type { EalBreakdown, HazardCode, HazardScore, OwnershipType } from '@iris/shared';
import { HAZARD_NAMES } from '@iris/shared';
import { ratingForScore } from './riskModel';

/**
 * Expected Annual Loss (EAL) calculator.
 *
 * EAL = exposure × annualized loss rate, where the loss rate is derived from
 * the composite risk score using a calibrated power curve. The curve maps
 * NRI-style scores to loss rates consistent with national EAL/building-value
 * ratios (≈0.05% at score 20 up to ≈2.4% at score 100).
 */

export const DEFAULT_HOME_VALUE = 350_000;
export const DEFAULT_CAR_VALUE = 28_000;

export function annualLossRate(riskScore: number): number {
  const s = Math.min(100, Math.max(0, riskScore)) / 100;
  // Power curve: convex in score — high-risk counties lose disproportionately.
  return 0.0002 + 0.024 * Math.pow(s, 2.2);
}

/** Vehicles are more exposed to wind/hail/flood, less to quake/fire structure loss. */
const CAR_HAZARD_FACTOR: Partial<Record<HazardCode, number>> = {
  HAIL: 1.8,
  RFLD: 1.5,
  CFLD: 1.4,
  TRND: 1.2,
  HRCN: 1.1,
  SWND: 1.0,
  WFIR: 0.6,
  ERQK: 0.3,
  WNTW: 0.8,
  ISTM: 0.9,
};

export interface EalInput {
  riskScore: number;
  hazardWeights: Partial<Record<HazardCode, number>>;
  homeValue?: number | null;
  carValue?: number | null;
  ownershipType?: OwnershipType;
}

export function computeEal(input: EalInput): EalBreakdown {
  const homeValue = input.homeValue ?? DEFAULT_HOME_VALUE;
  const carValue = input.carValue ?? DEFAULT_CAR_VALUE;
  const rate = annualLossRate(input.riskScore);

  // Renters carry contents risk (~25% of structure exposure), not the dwelling.
  const homeExposure = input.ownershipType === 'renter' ? homeValue * 0.25 : homeValue;

  let carFactor = 1.0;
  let weightSum = 0;
  for (const [code, weight] of Object.entries(input.hazardWeights) as Array<[HazardCode, number]>) {
    carFactor += (CAR_HAZARD_FACTOR[code] ?? 0.7) * weight;
    weightSum += weight;
  }
  carFactor = weightSum > 0 ? (carFactor - 1) / weightSum : 0.8;

  const home = Math.round(homeExposure * rate);
  const car = Math.round(carValue * rate * carFactor);
  return { home, car, total: home + car };
}

/**
 * Expand hazard weights into ranked HazardScore entries. Each hazard's score
 * scales the composite by its relative contribution.
 */
export function hazardBreakdown(
  riskScore: number,
  hazardWeights: Partial<Record<HazardCode, number>>,
  topN = 5,
): HazardScore[] {
  const entries = Object.entries(hazardWeights) as Array<[HazardCode, number]>;
  const totalWeight = entries.reduce((acc, [, w]) => acc + w, 0) || 1;
  return entries
    .map(([code, weight]) => {
      const pct = (weight / totalWeight) * 100;
      // Hazard-specific score: composite, scaled by how dominant the hazard is.
      const score = Math.min(100, riskScore * (0.55 + 0.9 * (weight / totalWeight) * entries.length * 0.5));
      return {
        code,
        name: HAZARD_NAMES[code],
        pct: Math.round(pct * 10) / 10,
        rating: ratingForScore(score),
        score: Math.round(score * 10) / 10,
      };
    })
    .sort((a, b) => b.pct - a.pct)
    .slice(0, topN);
}
