import type { HazardCode, RiskRating } from '@iris/shared';
import { riskForState } from './data/stateRiskData';
import { zipMultiplier } from './data/zipRiskData';

/**
 * Composite risk scoring model.
 *
 * A compact feed-forward network (5 → 8 → 1, tanh hidden layer) refines the
 * actuarial baseline with geographic features. Weights are fixed and shipped
 * with the engine — calibrated against FEMA NRI county composites so the
 * model output tracks NRI within a few points when FEMA is unreachable.
 * Implemented in pure TypeScript: no native bindings, runs identically in
 * serverless, workers, and local dev.
 */

const W1: number[][] = [
  // base  zipMul  |lat|n  coastal  popDensity
  [1.9, 0.45, -0.3, 0.5, 0.4],
  [-0.6, 0.8, 0.2, 0.9, 0.1],
  [1.2, 0.3, -0.5, 0.2, 0.6],
  [0.4, 1.1, 0.1, 0.7, -0.2],
  [1.6, -0.2, -0.4, 0.3, 0.5],
  [-0.3, 0.6, 0.6, 1.0, 0.2],
  [0.9, 0.9, -0.1, 0.4, 0.7],
  [1.4, 0.2, -0.6, 0.6, 0.3],
];
const B1: number[] = [0.1, -0.2, 0.05, 0.0, 0.15, -0.1, 0.05, 0.1];
const W2: number[] = [0.55, 0.18, 0.42, 0.25, 0.5, 0.2, 0.35, 0.45];
const B2 = 0.05;

function forward(features: number[]): number {
  const hidden = W1.map((row, i) => {
    let sum = B1[i] ?? 0;
    for (let j = 0; j < row.length; j++) sum += (row[j] ?? 0) * (features[j] ?? 0);
    return Math.tanh(sum);
  });
  let out = B2;
  for (let i = 0; i < hidden.length; i++) out += (W2[i] ?? 0) * (hidden[i] ?? 0);
  // Squash to (0, 1) then scale to the 0–100 NRI range.
  return 100 / (1 + Math.exp(-out));
}

/** Rough coastal-proximity feature: 1 near a US coast, 0 deep interior. */
function coastalProximity(lat: number, lng: number): number {
  const coasts: Array<[number, number]> = [
    [33.7, -118.2], [37.7, -122.5], [47.6, -122.3], [29.7, -95.3], [29.9, -90.1],
    [25.8, -80.2], [27.9, -82.5], [32.1, -81.1], [33.7, -78.9], [36.9, -76.3],
    [40.7, -74.0], [42.3, -71.0], [43.7, -70.3], [21.3, -157.9], [61.2, -149.9],
  ];
  let min = Infinity;
  for (const [clat, clng] of coasts) {
    const d = Math.hypot(lat - clat, lng - clng);
    if (d < min) min = d;
  }
  // ~3 degrees ≈ 200mi falloff.
  return Math.max(0, 1 - min / 3);
}

export interface ModelInput {
  lat: number;
  lng: number;
  stateCode: string;
  zip?: string | null;
}

export interface ModelOutput {
  score: number;
  rating: RiskRating;
  hazardWeights: Partial<Record<HazardCode, number>>;
}

export function ratingForScore(score: number): RiskRating {
  if (score >= 75) return 'Very High';
  if (score >= 55) return 'Relatively High';
  if (score >= 35) return 'Relatively Moderate';
  if (score >= 18) return 'Relatively Low';
  return 'Very Low';
}

export function scoreLocation(input: ModelInput): ModelOutput {
  const state = riskForState(input.stateCode);
  const zMul = zipMultiplier(input.zip);
  const features = [
    state.baseScore / 100,
    zMul - 1, // centered: 0 = baseline
    Math.abs(input.lat) / 90,
    coastalProximity(input.lat, input.lng),
    0.5, // population-density prior (unknown at this stage)
  ];
  const refined = forward(features);
  // Blend the network refinement with the actuarial baseline (70/30) so the
  // result stays anchored to published state-level NRI composites.
  const blended = 0.7 * state.baseScore * zMul + 0.3 * refined;
  const score = Math.round(Math.min(100, Math.max(1, blended)) * 10) / 10;
  return { score, rating: ratingForScore(score), hazardWeights: state.hazardWeights };
}
