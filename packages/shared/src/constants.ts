import type { HazardCode, Plan } from './types';

export const HAZARD_NAMES: Record<HazardCode, string> = {
  AVLN: 'Avalanche',
  CFLD: 'Coastal Flooding',
  CWAV: 'Cold Wave',
  DRGT: 'Drought',
  ERQK: 'Earthquake',
  HAIL: 'Hail',
  HWAV: 'Heat Wave',
  HRCN: 'Hurricane',
  ISTM: 'Ice Storm',
  LNDS: 'Landslide',
  LTNG: 'Lightning',
  RFLD: 'Riverine Flooding',
  SWND: 'Strong Wind',
  TRND: 'Tornado',
  TSUN: 'Tsunami',
  VLCN: 'Volcanic Activity',
  WFIR: 'Wildfire',
  WNTW: 'Winter Weather',
};

export interface PlanLimits {
  apiCallsPerMonth: number; // Infinity = unlimited
  callMinutesPerMonth: number;
  agentZones: number;
  rateLimitPerMin: number;
}

export const PLAN_LIMITS: Record<Plan, PlanLimits> = {
  starter: {
    apiCallsPerMonth: 10_000,
    callMinutesPerMonth: 500,
    agentZones: 5,
    rateLimitPerMin: 100,
  },
  growth: {
    apiCallsPerMonth: 500_000,
    callMinutesPerMonth: 25_000,
    agentZones: 100,
    rateLimitPerMin: 1000,
  },
  enterprise: {
    apiCallsPerMonth: Number.POSITIVE_INFINITY,
    callMinutesPerMonth: Number.POSITIVE_INFINITY,
    agentZones: Number.POSITIVE_INFINITY,
    rateLimitPerMin: 5000,
  },
};

/** Risk score cache TTL: 24 hours. */
export const RISK_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

/** Event dedup window: same source+type+location within 6 hours is a duplicate. */
export const EVENT_DEDUP_WINDOW_MS = 6 * 60 * 60 * 1000;

/** Two events within this distance are considered the same location for dedup. */
export const EVENT_DEDUP_RADIUS_MILES = 15;

export const MAX_CALL_RETRIES = 2;
export const CALL_RETRY_DELAY_MS = 15 * 60 * 1000;

export const IRIS_ASSISTANT_NAMES = [
  'iris-emergency-alert',
  'iris-claims-intake',
  'iris-check-in',
] as const;

export type IrisAssistant = (typeof IRIS_ASSISTANT_NAMES)[number];
