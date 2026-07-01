/** Core domain types shared across the IRIS platform. */

export type Plan = 'starter' | 'growth' | 'enterprise';

export interface Tenant {
  id: string;
  name: string;
  api_key: string;
  plan: Plan;
  monthly_api_calls: number;
  monthly_call_minutes: number;
  created_at: string;
}

export type OwnershipType = 'owner' | 'renter' | 'landlord';

export interface Property {
  id: string;
  tenant_id: string;
  lat: number;
  lng: number;
  address: string | null;
  zip: string | null;
  owner_phone: string | null;
  home_value: number | null;
  car_value: number | null;
  ownership_type: OwnershipType;
  risk_score: number | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export type EventSource = 'usgs' | 'noaa' | 'nws' | 'calfire' | 'manual';

export type DisasterEventType =
  | 'earthquake'
  | 'flood'
  | 'wildfire'
  | 'tornado'
  | 'hurricane'
  | 'severe_storm'
  | 'extreme_wind'
  | 'winter_storm'
  | 'heat'
  | 'tsunami'
  | 'other';

export interface DisasterEvent {
  id: string;
  source: EventSource;
  event_type: DisasterEventType;
  magnitude: number | null;
  lat: number;
  lng: number;
  radius_miles: number | null;
  raw: unknown;
  detected_at: string;
}

/** A feed event normalized by a poller before persistence. */
export interface NormalizedEvent {
  source: EventSource;
  eventType: DisasterEventType;
  lat: number;
  lng: number;
  radiusMiles: number;
  magnitude?: number;
  severity?: string;
  title: string;
  url?: string;
  detectedAt: Date;
  raw: unknown;
}

export type CallType = 'emergency_alert' | 'claims_intake' | 'check_in';

export type CallStatus =
  | 'queued'
  | 'pending_provider'
  | 'in_progress'
  | 'completed'
  | 'failed';

export interface CallRecord {
  id: string;
  tenant_id: string;
  property_id: string | null;
  event_id: string | null;
  phone_number: string;
  call_type: CallType;
  status: CallStatus;
  duration_seconds: number | null;
  transcript: string | null;
  structured_output: Record<string, unknown> | null;
  vapi_call_id: string | null;
  retry_count: number;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
}

export type WebhookEventType = 'event.detected' | 'call.completed' | 'claim.filed';

export interface WebhookEndpoint {
  id: string;
  tenant_id: string;
  url: string;
  events: WebhookEventType[];
  secret: string;
  last_delivery_status: string | null;
  last_delivery_at: string | null;
  created_at: string;
}

/** FEMA NRI hazard codes covered by the risk engine. */
export type HazardCode =
  | 'AVLN' | 'CFLD' | 'CWAV' | 'DRGT' | 'ERQK' | 'HAIL' | 'HWAV' | 'HRCN'
  | 'ISTM' | 'LNDS' | 'LTNG' | 'RFLD' | 'SWND' | 'TRND' | 'TSUN' | 'VLCN'
  | 'WFIR' | 'WNTW';

export type RiskRating =
  | 'Very Low'
  | 'Relatively Low'
  | 'Relatively Moderate'
  | 'Relatively High'
  | 'Very High';

export interface HazardScore {
  code: HazardCode;
  name: string;
  /** Contribution to the composite risk, as a percentage of total. */
  pct: number;
  rating: RiskRating;
  /** Raw 0–100 hazard risk score. */
  score: number;
}

export interface EalBreakdown {
  home: number;
  car: number;
  total: number;
}

export interface RiskProfile {
  riskScore: number;
  riskRating: RiskRating;
  eal: EalBreakdown;
  insuranceGap: number;
  recommendedCoverage: number;
  annualPremiumEstimate: number;
  claimLikelihoodPct: number;
  topHazards: HazardScore[];
  county: string;
  countyFips: string;
  state: string;
  femaAvailable: boolean;
  computedAt: string;
}

export interface RiskProfileOptions {
  zip: string;
  homeValue: number;
  carValue: number;
  ownershipType: OwnershipType;
}

export type EventSeverityClass = 'LOW' | 'MEDIUM' | 'HIGH';

/** Consistent API error envelope. */
export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
