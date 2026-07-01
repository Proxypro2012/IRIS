import type { OwnershipType } from '@iris/shared';
import { ratesForState } from './data/insuranceRates';
import { annualLossRate, DEFAULT_CAR_VALUE, DEFAULT_HOME_VALUE } from './calculator';

/**
 * Insurance optimizer: recommended coverage, the gap between recommended and
 * typically-held coverage, and an annual premium estimate for that gap's
 * market.
 */

export interface OptimizerInput {
  riskScore: number;
  stateCode: string;
  homeValue?: number | null;
  carValue?: number | null;
  ownershipType?: OwnershipType;
}

export interface OptimizerOutput {
  recommendedCoverage: number;
  insuranceGap: number;
  annualPremiumEstimate: number;
}

export function optimizeInsurance(input: OptimizerInput): OptimizerOutput {
  const rates = ratesForState(input.stateCode);
  const homeValue = input.homeValue ?? DEFAULT_HOME_VALUE;
  const carValue = input.carValue ?? DEFAULT_CAR_VALUE;
  const s = Math.min(100, Math.max(0, input.riskScore)) / 100;

  // Recommended dwelling coverage: replacement cost plus a risk-scaled buffer
  // for demand surge after a regional catastrophe (10–35%).
  const surgeBuffer = 0.1 + 0.25 * s;
  const dwellingRecommended =
    input.ownershipType === 'renter' ? homeValue * 0.3 : homeValue * (1 + surgeBuffer);
  const recommendedCoverage = Math.round(dwellingRecommended + carValue);

  // Typical held coverage: market value × the share of owners actually
  // carrying hazard-appropriate coverage in this state (quake/flood riders
  // are commonly excluded — that exclusion *is* the gap).
  const heldCoverage =
    (input.ownershipType === 'renter' ? homeValue * 0.15 : homeValue) *
      rates.hazardCoverageRate +
    carValue * 0.85;
  const insuranceGap = Math.max(0, Math.round(recommendedCoverage - heldCoverage));

  // Premium estimate: state base rate per $1k, loaded by local risk.
  const riskLoad = 0.75 + 0.9 * s;
  const homePremium = (dwellingRecommended / 1000) * rates.homePer1k * riskLoad;
  const autoPremium = rates.autoAnnual * (carValue / DEFAULT_CAR_VALUE) * (0.9 + 0.3 * s);
  const annualPremiumEstimate = Math.round(homePremium + autoPremium);

  // Sanity: the premium should never exceed a multiple of expected loss that
  // implies a negative-value policy at any risk level.
  const floor = Math.round((homeValue + carValue) * annualLossRate(input.riskScore) * 1.1);
  return {
    recommendedCoverage,
    insuranceGap,
    annualPremiumEstimate: Math.max(annualPremiumEstimate, floor),
  };
}
