import type { DisasterEventType, HazardCode } from '@iris/shared';

/**
 * Claims likelihood model: probability (as a percentage) that a property at
 * this risk level files at least one hazard-related claim in a 12-month
 * window. Derived from industry claim-frequency data (≈5.3 claims per 100
 * insured homes nationally, weather/catastrophe claims ≈45% of those),
 * scaled by the composite risk score.
 */

export function claimLikelihoodPct(riskScore: number): number {
  const s = Math.min(100, Math.max(0, riskScore)) / 100;
  // 1.2% floor (low-risk areas still hail/wind claim) up to ~14% in the
  // highest-risk counties.
  const pct = 1.2 + 12.8 * Math.pow(s, 1.8);
  return Math.round(pct * 10) / 10;
}

/** Map a live disaster event type onto the NRI hazard taxonomy. */
export const EVENT_TO_HAZARD: Record<DisasterEventType, HazardCode> = {
  earthquake: 'ERQK',
  flood: 'RFLD',
  wildfire: 'WFIR',
  tornado: 'TRND',
  hurricane: 'HRCN',
  severe_storm: 'SWND',
  extreme_wind: 'SWND',
  winter_storm: 'WNTW',
  heat: 'HWAV',
  tsunami: 'TSUN',
  other: 'SWND',
};

/**
 * Event-conditional severity multiplier: how much this property's exposure to
 * the *specific* hazard amplifies its base risk for an in-progress event.
 * Returns 0.5–2.0.
 */
export function eventExposureMultiplier(
  eventType: DisasterEventType,
  hazardWeights: Partial<Record<HazardCode, number>>,
): number {
  const hazard = EVENT_TO_HAZARD[eventType];
  const weight = hazardWeights[hazard] ?? 0.05;
  // weight 0.05 (negligible local exposure) → 0.5; weight 0.4 (dominant) → 2.0.
  return Math.min(2, Math.max(0.5, 0.5 + weight * 4));
}
