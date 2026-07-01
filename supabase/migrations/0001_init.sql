-- IRIS initial schema. Idempotent: safe to re-run.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ── API tenants (B2B customers) ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  api_key TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
  plan TEXT NOT NULL DEFAULT 'starter'
    CHECK (plan IN ('starter', 'growth', 'enterprise')),
  monthly_api_calls INT NOT NULL DEFAULT 0,
  monthly_call_minutes INT NOT NULL DEFAULT 0,
  auth_user_id UUID,                      -- Supabase Auth user owning this tenant
  onboarded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tenants_api_key ON tenants (api_key);
CREATE INDEX IF NOT EXISTS idx_tenants_auth_user ON tenants (auth_user_id);

-- ── Properties registered for monitoring ───────────────────────────────────
CREATE TABLE IF NOT EXISTS properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  lat FLOAT NOT NULL,
  lng FLOAT NOT NULL,
  address TEXT,
  zip TEXT,
  owner_phone TEXT,                       -- E.164 format for outbound calls
  home_value INT,
  car_value INT,
  ownership_type TEXT NOT NULL DEFAULT 'owner'
    CHECK (ownership_type IN ('owner', 'renter', 'landlord')),
  risk_score FLOAT,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_properties_tenant ON properties (tenant_id);
CREATE INDEX IF NOT EXISTS idx_properties_zip ON properties (zip);
CREATE INDEX IF NOT EXISTS idx_properties_latlng ON properties (lat, lng);

-- ── Detected disaster events ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source TEXT NOT NULL,                   -- 'usgs' | 'noaa' | 'nws' | 'calfire' | 'manual'
  event_type TEXT NOT NULL,               -- 'earthquake' | 'flood' | 'wildfire' | ...
  magnitude FLOAT,
  lat FLOAT NOT NULL,
  lng FLOAT NOT NULL,
  radius_miles FLOAT,
  title TEXT,
  raw JSONB,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_detected ON events (detected_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_source_type ON events (source, event_type);

-- ── AI phone calls ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS calls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  property_id UUID REFERENCES properties(id),
  event_id UUID REFERENCES events(id),
  phone_number TEXT NOT NULL,
  call_type TEXT NOT NULL
    CHECK (call_type IN ('emergency_alert', 'claims_intake', 'check_in')),
  status TEXT NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'pending_provider', 'in_progress', 'completed', 'failed')),
  duration_seconds INT,
  transcript TEXT,
  structured_output JSONB,
  vapi_call_id TEXT,
  retry_count INT NOT NULL DEFAULT 0,
  next_retry_at TIMESTAMPTZ,
  recording_url TEXT,
  template_vars JSONB,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_calls_tenant ON calls (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_calls_status ON calls (status);
CREATE INDEX IF NOT EXISTS idx_calls_vapi ON calls (vapi_call_id);

-- ── Risk assessment results cache ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS risk_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lat FLOAT NOT NULL,
  lng FLOAT NOT NULL,
  zip TEXT,
  county_fips TEXT,
  risk_score FLOAT,
  eal FLOAT,
  hazards JSONB,
  insurance_gap FLOAT,
  raw_fema JSONB,
  profile JSONB,                          -- full RiskProfile payload for cache hits
  computed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (lat, lng)
);

CREATE INDEX IF NOT EXISTS idx_risk_scores_computed ON risk_scores (computed_at);

-- ── Webhook endpoints per tenant ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS webhooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  events TEXT[] NOT NULL DEFAULT ARRAY['event.detected', 'call.completed', 'claim.filed'],
  secret TEXT NOT NULL DEFAULT encode(gen_random_bytes(16), 'hex'),
  last_delivery_status TEXT,
  last_delivery_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_webhooks_tenant ON webhooks (tenant_id);

-- ── Daily usage rollups (powers the dashboard usage chart) ──────────────────
CREATE TABLE IF NOT EXISTS usage_daily (
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  day DATE NOT NULL,
  api_calls INT NOT NULL DEFAULT 0,
  call_minutes INT NOT NULL DEFAULT 0,
  PRIMARY KEY (tenant_id, day)
);

-- ── Agent decision audit trail ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS agent_decisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES events(id),
  property_id UUID REFERENCES properties(id),
  decision TEXT NOT NULL,
  reasoning TEXT,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_agent_decisions_event ON agent_decisions (event_id);

-- ── Atomic usage increment helpers ──────────────────────────────────────────
CREATE OR REPLACE FUNCTION increment_api_calls(p_tenant_id UUID, p_count INT DEFAULT 1)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE tenants
     SET monthly_api_calls = monthly_api_calls + p_count
   WHERE id = p_tenant_id;

  INSERT INTO usage_daily (tenant_id, day, api_calls)
  VALUES (p_tenant_id, CURRENT_DATE, p_count)
  ON CONFLICT (tenant_id, day)
  DO UPDATE SET api_calls = usage_daily.api_calls + EXCLUDED.api_calls;
END;
$$;

CREATE OR REPLACE FUNCTION increment_call_minutes(p_tenant_id UUID, p_minutes INT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE tenants
     SET monthly_call_minutes = monthly_call_minutes + p_minutes
   WHERE id = p_tenant_id;

  INSERT INTO usage_daily (tenant_id, day, call_minutes)
  VALUES (p_tenant_id, CURRENT_DATE, p_minutes)
  ON CONFLICT (tenant_id, day)
  DO UPDATE SET call_minutes = usage_daily.call_minutes + EXCLUDED.call_minutes;
END;
$$;

-- ── API key rotation: new key takes effect immediately ──────────────────────
CREATE OR REPLACE FUNCTION rotate_api_key(p_tenant_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_key TEXT := encode(gen_random_bytes(32), 'hex');
BEGIN
  -- Owners may rotate their own key; the service role (auth.uid() IS NULL)
  -- may rotate any. The old key is invalid the moment this commits.
  UPDATE tenants
     SET api_key = new_key
   WHERE id = p_tenant_id
     AND (auth.uid() IS NULL OR auth_user_id = auth.uid());
  IF NOT FOUND THEN
    RAISE EXCEPTION 'tenant not found or not owned by caller';
  END IF;
  RETURN new_key;
END;
$$;

-- ── Row Level Security ───────────────────────────────────────────────────────
-- The API server uses the service-role key (bypasses RLS). The dashboard uses
-- the anon key + Supabase Auth, so tenants may only see their own rows.
ALTER TABLE tenants     ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties  ENABLE ROW LEVEL SECURITY;
ALTER TABLE events      ENABLE ROW LEVEL SECURITY;
ALTER TABLE calls       ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhooks    ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE risk_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_decisions ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'tenant_self_select') THEN
    CREATE POLICY tenant_self_select ON tenants
      FOR SELECT USING (auth_user_id = auth.uid());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'tenant_self_update') THEN
    CREATE POLICY tenant_self_update ON tenants
      FOR UPDATE USING (auth_user_id = auth.uid());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'tenant_self_insert') THEN
    -- Dashboard signup creates the caller's own workspace row.
    CREATE POLICY tenant_self_insert ON tenants
      FOR INSERT WITH CHECK (auth_user_id = auth.uid());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'properties_by_tenant') THEN
    CREATE POLICY properties_by_tenant ON properties
      FOR ALL USING (tenant_id IN (SELECT id FROM tenants WHERE auth_user_id = auth.uid()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'calls_by_tenant') THEN
    CREATE POLICY calls_by_tenant ON calls
      FOR SELECT USING (tenant_id IN (SELECT id FROM tenants WHERE auth_user_id = auth.uid()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'webhooks_by_tenant') THEN
    CREATE POLICY webhooks_by_tenant ON webhooks
      FOR ALL USING (tenant_id IN (SELECT id FROM tenants WHERE auth_user_id = auth.uid()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'usage_by_tenant') THEN
    CREATE POLICY usage_by_tenant ON usage_daily
      FOR SELECT USING (tenant_id IN (SELECT id FROM tenants WHERE auth_user_id = auth.uid()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'events_read_all') THEN
    -- Events are platform-wide (not tenant-scoped); authenticated users may read.
    CREATE POLICY events_read_all ON events
      FOR SELECT USING (auth.role() = 'authenticated');
  END IF;
END;
$$;
