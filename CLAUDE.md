IRIS — Full Production Implementation Prompt
MISSION
You are building IRIS — a complete, production-ready AI infrastructure platform for disaster intelligence. IRIS transforms the existing Custos codebase into a B2B SaaS platform that provides: a Risk Intelligence API, AI phone call agents for emergency response and insurance claims intake, and an autonomous disaster monitoring agent network. When finished, the operator drops API keys into .env.final and the entire product runs end-to-end with no further configuration.

Do not leave placeholders, stubs, or TODO comments. Every feature must be fully wired, tested, and functional.

PART 0 — REPOSITORY STRUCTURE
Restructure the monorepo as follows:


iris/
├── apps/
│   ├── web/               # Marketing landing page (React + Vite + GSAP + Three.js)
│   ├── dashboard/         # B2B operator dashboard (React + Vite)
│   └── docs/              # API docs (Mintlify or plain static)
├── packages/
│   ├── api/               # Node.js/Express backend (Vercel serverless)
│   ├── agents/            # Autonomous disaster agent workers
│   ├── risk-engine/       # Ported actuarial engine from Custos (pure TS)
│   └── shared/            # Types, constants, utilities shared across packages
├── supabase/
│   ├── migrations/        # SQL migrations for all tables
│   └── seed.sql           # Seed data for demo
├── .env.final.example     # Master env template (all keys documented)
├── .env.final             # Gitignored — operator drops real keys here
├── vercel.json            # Unified Vercel config routing all apps
└── package.json           # Workspace root (pnpm workspaces)
Use pnpm workspaces. All packages share TypeScript, ESLint, and Prettier configs from root.

PART 1 — LANDING PAGE (apps/web)
1.1 Goal
Build an awwwards-worthy animated marketing landing page for IRIS. The benchmark aesthetic is a fictional AI/UX designer portfolio site — dark, atmospheric, precise typography, fluid motion, and scroll-driven storytelling. Every pixel should feel intentional. The page must pass Chrome DevTools Lighthouse at 90+ on Performance, Accessibility, and Best Practices, and be fully mobile-responsive.

1.2 Tech Stack (landing page only)
React 18 + Vite
GSAP 3 (ScrollTrigger, TextPlugin, SplitText) for scroll-driven animations
Three.js (r160+) for the hero 3D scene
Tailwind CSS v3 (utility layer only — no Tailwind for layout-critical animations)
lenis for smooth scroll
@vercel/analytics for page analytics
1.3 Color System & Typography

:root {
  /* Brand colors */
  --iris-black:      #020407;
  --iris-deep:       #060d1a;
  --iris-navy:       #0a1628;
  --iris-blue:       #1a3a6e;
  --iris-electric:   #2563EB;
  --iris-sky:        #60a5fa;
  --iris-glow:       #93c5fd;
  --iris-white:      #f8faff;
  --iris-muted:      rgba(148,163,184,0.6);

  /* Semantic */
  --iris-danger:     #ef4444;
  --iris-warn:       #f59e0b;
  --iris-ok:         #10b981;

  /* Fonts — load from Google Fonts */
  --font-display:    'Clash Display', 'Fraunces', serif;    /* headings */
  --font-body:       'Inter', system-ui, sans-serif;         /* body */
  --font-mono:       'JetBrains Mono', monospace;            /* code/labels */
}
1.4 Section Breakdown (implement all sections in order)
Section 1 — Hero
Three.js scene (full viewport canvas, z-index: 0):

Render a slowly rotating Earth globe (~60% viewport width, right-aligned on desktop, centered on mobile) built from a displacement-mapped sphere with a dark ocean texture and faint glowing coastlines.
Procedurally place ~40 pulsing red/amber incident markers on the globe surface at coordinates of real historically significant US disaster zones (hardcode lat/lng array).
Each marker emits a ripple pulse animation (expanding ring, fading out). Stagger timing so they feel organic, not synchronized.
Thin arc lines connect several incident markers to a central "IRIS" node positioned above the globe — simulating the agent network routing data. Animate line draw-on with dashed SVG-style shader.
Globe rotates slowly on Y axis (0.0005 rad/frame). On cursor hover, add subtle mouse-parallax tilt (±5deg).
Atmosphere glow: additive blending fresnel shader on a slightly larger sphere for the blue atmospheric rim effect.
Fallback: if WebGL unavailable, show a static PNG of the globe render.
Text layer (z-index: 1, centered left on desktop):


[status pill: animated dot + "Live — 47 events monitored"]

IRIS

AI Infrastructure
for Disaster Response

[sub] Risk APIs · AI Phone Agents · Autonomous Monitoring

[two CTAs]
  "Get API Access"   →  /dashboard/signup
  "See It Work"      →  scrolls to demo section
"IRIS" headline: clamp(7rem, 16vw, 14rem), Clash Display, letter-spacing -0.06em. On page load, animate in with GSAP SplitText — each letter drops in from y:80 with stagger 0.04s and slight rotation from -8deg.
Sub-headline: fade up after letters land, 0.3s delay.
Status pill: the dot blinks with a CSS keyframe. Number ("47 events") counts up with GSAP countTo on mount.
Hero background: pure --iris-black with a radial gradient bloom centered behind the globe in --iris-electric at 6% opacity.
Section 2 — The Problem (scroll-triggered)
Layout: Full-width dark section. Three stat cards pinned horizontally on scroll (ScrollTrigger horizontal pin).

Content:


$92.9B       38 days        40%
in disaster  average claim  of Americans
losses 2023  processing     can't cover
             time           a $400 emergency
Each stat: counter animates up from 0 as it enters viewport.
Below stats: one sentence — "Insurance companies still process disaster claims the way they did in 1987. IRIS changes that."
Background: slightly lighter than hero (--iris-deep), diagonal scanline texture at 2% opacity.
Section 3 — What IRIS Does (the platform overview)
Layout: Three columns on desktop, stacked on mobile. Each column is a "pillar card" with a frosted-glass appearance (backdrop-filter: blur(20px), background: rgba(10,22,40,0.7), border: 1px solid rgba(37,99,235,0.15)).

Three Pillars:


🔵  Risk Intelligence API
    Real-time risk scores for any US address.
    FEMA NRI data + actuarial EAL model.
    Latency < 180ms. 99.9% uptime SLA.
    [code snippet: curl example]

📞  AI Phone Agents
    Outbound emergency notifications.
    Inbound claims intake.
    Speaks 6 languages. Available 24/7.
    $0.04/minute vs $35/hour human adjuster.

🤖  Autonomous Agents
    Monitor USGS, NOAA, NWS, CAL FIRE 24/7.
    Detect events → score impact → trigger calls.
    From earthquake detected to call placed: < 90 seconds.
On scroll into view: each card slides up from y:60, staggered 0.15s. Border glows from 0 to full opacity.
Each code snippet: styled with --font-mono, dim background, syntax highlighted with a single accent color.
Section 4 — Live Demo / How It Works
Layout: Two-column. Left: step-by-step narrative. Right: animated terminal/phone mockup.

Steps (left side, GSAP ScrollTrigger scrubbed):

USGS detects M5.8 earthquake — Pasadena, CA
IRIS agent cross-references 1,240 registered properties within 35mi
Risk model scores each property (exposure, vulnerability, hazard profile)
AI phone agent places outbound calls to 847 high-risk properties
Claims intake begins — structured reports filed automatically
Right side mockup:

At step 1-2: animated "terminal" window showing a stream of JSON events appearing line by line (typewriter effect).
At step 3: transitions to a fake map with dots lighting up.
At step 4: morphs into a phone call UI mockup — shows a live transcript animating in as the AI "speaks."
At step 5: shows a claims report PDF mockup appearing.
This entire right-side animation is driven by ScrollTrigger.scrub(1) tied to the scroll position of the left column.

Section 5 — Pricing
Three tiers, horizontal cards:

Starter	Growth	Enterprise
Risk API calls	10K/mo	500K/mo	Unlimited
AI Call minutes	500/mo	25K/mo	Unlimited
Agent monitors	5 zones	100 zones	Unlimited
Price	$299/mo	$1,499/mo	Custom
Most popular badge on Growth.
On hover: card lifts with translateY(-8px) and border transitions to --iris-electric.
CTA buttons: "Start Free Trial" (14-day, no credit card).
Section 6 — Social Proof / Data Credibility
"Built on authoritative data" strip (dark, between pricing and footer):

Horizontal scroll marquee (infinite loop, CSS animation) of data source badges:
FEMA NRI · USGS Earthquake Hazards · NOAA Weather Alerts · NWS Active Alerts · CAL FIRE · US Census ACS · OpenStreetMap · TensorFlow.js

Section 7 — Final CTA
Full-width dark section, centered, minimal.


"The next disaster won't wait.
Neither should your response."

[Get API Access — Free 14-day trial]
[Talk to Sales]
GSAP: On scroll into view, background transitions from --iris-black to --iris-navy, heading fades up, buttons pop in.

Section 8 — Footer
Four columns: Product links, Developers, Company, Legal. Bottom bar: copyright + Built with FEMA · USGS · NOAA data.

1.5 Global Interactions
Lenis smooth scroll: initialize on mount, destroy on unmount.
Cursor: custom cursor on desktop — small dot with a larger ring that follows with slight lag (pure CSS + JS, no library).
Navbar: transparent on hero, transitions to rgba(2,4,7,0.85) + backdrop-filter: blur(20px) on scroll past hero. Animate with GSAP on scroll direction.
Page load: first contentful paint shows a 600ms intro where "IRIS" fades in center-screen then scales away to become the hero headline.
Mobile: all Three.js and complex scroll animations gracefully degrade. On mobile, replace Three.js globe with a static SVG/PNG and use simple fade-in animations only. Test breakpoints at 375px, 768px, 1280px, 1920px.
PART 2 — BACKEND API (packages/api)
2.1 Framework
Node.js + Express + TypeScript, deployed as Vercel serverless functions. Each route file = one Vercel function.

2.2 Database
Supabase (Postgres). Create migrations in supabase/migrations/ for all tables.

Tables:


-- API tenants (B2B customers)
CREATE TABLE tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  api_key TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
  plan TEXT NOT NULL DEFAULT 'starter',   -- starter | growth | enterprise
  monthly_api_calls INT DEFAULT 0,
  monthly_call_minutes INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Properties registered for monitoring
CREATE TABLE properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  lat FLOAT NOT NULL,
  lng FLOAT NOT NULL,
  address TEXT,
  zip TEXT,
  owner_phone TEXT,         -- E.164 format for outbound calls
  home_value INT,
  car_value INT,
  ownership_type TEXT DEFAULT 'owner',
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Detected disaster events
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source TEXT NOT NULL,          -- 'usgs' | 'noaa' | 'nws' | 'calfire'
  event_type TEXT NOT NULL,      -- 'earthquake' | 'flood' | 'wildfire' | ...
  magnitude FLOAT,
  lat FLOAT NOT NULL,
  lng FLOAT NOT NULL,
  radius_miles FLOAT,            -- affected radius
  raw JSONB,                     -- original API payload
  detected_at TIMESTAMPTZ DEFAULT now()
);

-- AI phone calls
CREATE TABLE calls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  property_id UUID REFERENCES properties(id),
  event_id UUID REFERENCES events(id),
  phone_number TEXT NOT NULL,
  call_type TEXT NOT NULL,       -- 'emergency_alert' | 'claims_intake' | 'check_in'
  status TEXT DEFAULT 'queued',  -- queued | in_progress | completed | failed
  duration_seconds INT,
  transcript TEXT,
  structured_output JSONB,       -- parsed claim data, etc.
  vapi_call_id TEXT,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Risk assessment results cache
CREATE TABLE risk_scores (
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
  computed_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(lat, lng)
);

-- Webhook endpoints per tenant
CREATE TABLE webhooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  events TEXT[] DEFAULT ARRAY['event.detected', 'call.completed', 'claim.filed'],
  secret TEXT DEFAULT encode(gen_random_bytes(16), 'hex'),
  created_at TIMESTAMPTZ DEFAULT now()
);
2.3 API Routes
All routes require Authorization: Bearer <api_key> header unless marked [public].

Rate limiting: Use express-rate-limit keyed on api_key. Starter: 100 req/min. Growth: 1000 req/min.

POST /api/v1/risk
Input:


{ "lat": 34.05, "lng": -118.24 }
or


{ "address": "123 Main St, Los Angeles CA" }
or


{ "zip": "90210" }
Logic:

Geocode input to lat/lng if needed (Nominatim).
Check risk_scores cache (invalidate after 24h).
If miss: call Census geocoder → get county FIPS → call FEMA NRI API → run full actuarial engine from packages/risk-engine.
Return full risk profile.
Output:


{
  "riskScore": 78.4,
  "riskRating": "Relatively High",
  "eal": {
    "home": 8200,
    "car": 1100,
    "total": 9300
  },
  "insuranceGap": 45000,
  "topHazards": [
    { "code": "WFIR", "name": "Wildfire", "pct": 38.2, "rating": "Very High" },
    { "code": "ERQK", "name": "Earthquake", "pct": 29.1, "rating": "Relatively High" }
  ],
  "county": "Los Angeles County",
  "countyFips": "06037",
  "femaAvailable": true,
  "computedAt": "2026-06-10T14:22:00Z"
}
POST /api/v1/properties
Register a property for continuous monitoring.

Input: { lat, lng, address, zip, ownerPhone, homeValue, carValue, ownershipType, metadata }

Output: { propertyId, riskScore (computed inline), monitoringActive: true }

GET /api/v1/properties
List all properties for tenant. Supports ?limit&offset&zip&riskMin.

POST /api/v1/calls/dispatch
Manually trigger an AI call.

Input:


{
  "propertyId": "uuid",
  "callType": "emergency_alert",
  "context": {
    "eventType": "earthquake",
    "magnitude": 5.8,
    "distanceMiles": 12,
    "nearestShelter": "Lincoln High School"
  }
}
Logic: Validate inputs → insert call record → call VAPI API to dispatch outbound call → return callId.

GET /api/v1/calls/:callId
Poll call status, transcript, structured output.

GET /api/v1/events
Recent detected events. Supports ?source&type&since&radius_miles&lat&lng.

POST /api/v1/webhooks
Register a webhook URL.

GET /api/v1/usage [public with tenant scope]
Return current month's API call count, call minutes, approaching limit warnings.

POST /api/v1/damage/analyze [multipart/form-data]
Accept image upload (max 10MB). Send to Claude Vision (claude-sonnet-4-6 with vision). Return structured damage assessment:


{
  "damageTypes": ["roof damage", "broken windows", "flooding"],
  "severity": "major",
  "estimatedRepairCost": { "low": 28000, "mid": 42000, "high": 67000 },
  "insuranceClaimRecommended": true,
  "photos": [{ "url": "...", "analysis": "..." }]
}
2.4 Middleware
authMiddleware: Validate API key against Supabase tenants table. Attach tenant to req.
usageMiddleware: Increment monthly_api_calls in Supabase after each successful request.
webhookDispatch: After any state-changing operation, fan out to all tenant webhooks. Use a fire-and-forget queue (Vercel's background functions or a simple retry loop).
errorHandler: Consistent error envelope { error: { code, message, details } }.
PART 3 — AI PHONE AGENT SYSTEM
3.1 Provider
Use VAPI (@vapi-ai/web + VAPI REST API). If VAPI_API_KEY is missing at startup, log a warning but do not crash — calls will fail gracefully with a "phone agent unavailable" response.

3.2 VAPI Assistant Configuration
Create three VAPI assistants via the VAPI REST API on server startup (idempotent — check if they exist first by name):

Assistant 1: iris-emergency-alert


{
  "name": "iris-emergency-alert",
  "model": {
    "provider": "anthropic",
    "model": "claude-sonnet-4-6",
    "systemPrompt": "You are IRIS, an AI emergency alert system. You are calling [RECIPIENT_NAME] at [PROPERTY_ADDRESS] to notify them of a [EVENT_TYPE] event detected [DISTANCE_MILES] miles from their location. Magnitude/severity: [SEVERITY]. Your job: (1) Confirm you've reached the right person. (2) Clearly state the emergency and risk to their property. (3) Provide the nearest evacuation shelter: [NEAREST_SHELTER]. (4) Give three immediate safety actions for this event type. (5) Ask if they want to be connected to emergency services. Be calm, professional, and concise. Do not panic them — be clear and actionable. Response must be under 4 sentences at a time. After delivering the alert, ask if they have questions."
  },
  "voice": {
    "provider": "11labs",
    "voiceId": "21m00Tcm4TlvDq8ikWAM"
  },
  "firstMessage": "Hello, this is IRIS, an automated emergency alert system calling on behalf of [TENANT_NAME]. Am I speaking with the resident at [PROPERTY_ADDRESS]?",
  "endCallPhrases": ["goodbye", "thank you goodbye", "no more questions"],
  "maxDurationSeconds": 300
}
Assistant 2: iris-claims-intake


{
  "name": "iris-claims-intake",
  "model": {
    "provider": "anthropic",
    "model": "claude-sonnet-4-6",
    "systemPrompt": "You are IRIS Claims, an AI insurance claims intake specialist. You are calling [RECIPIENT_NAME] following a [EVENT_TYPE] event. Your job is to gather a complete, structured insurance claim. Ask about: (1) What happened — description of the event as they experienced it. (2) Damage to the home — which rooms, structural vs cosmetic, roof/foundation/windows. (3) Damage to vehicles. (4) Personal property losses. (5) Current habitability — are they displaced? (6) Any injuries. (7) Steps taken so far — emergency repairs, photos taken, police/fire report filed. After gathering all info, confirm the key facts back to them. Be empathetic. Remind them documentation helps their claim. At the end, tell them a claims report will be emailed within 2 hours. Structured output must be produced at end of call as JSON in your final message wrapped in <claim> tags."
  },
  "voice": {
    "provider": "11labs",
    "voiceId": "EXAVITQu4vr4xnSDxMaL"
  },
  "firstMessage": "Hello, I'm IRIS from the claims response team. I'm calling to help you start your insurance claim following the recent [EVENT_TYPE] in your area. This call will take about 5-7 minutes. Is now a good time?",
  "maxDurationSeconds": 600
}
Assistant 3: iris-check-in


{
  "name": "iris-check-in",
  "model": {
    "provider": "anthropic",
    "model": "claude-haiku-4-5-20251001",
    "systemPrompt": "You are IRIS, doing a brief post-disaster welfare check. Ask: (1) Is everyone in the household safe? (2) Is there structural damage to the home — safe to occupy? (3) Do they need immediate assistance (medical, shelter, food)? (4) Can they be reached at this number for follow-up? Keep it brief — under 3 minutes. Record all answers. If they report injury or need immediate help, tell them to call 911 and that you are flagging their address for priority follow-up."
  },
  "voice": {
    "provider": "11labs",
    "voiceId": "21m00Tcm4TlvDq8ikWAM"
  },
  "firstMessage": "Hi, this is IRIS doing a quick welfare check following the recent [EVENT_TYPE] near your home. I just have three quick questions — this will take under 2 minutes. Is now okay?",
  "maxDurationSeconds": 180
}
3.3 Call Dispatch Implementation
In packages/api/src/services/callDispatcher.ts:


export async function dispatchCall(params: {
  phoneNumber: string;        // E.164
  assistantName: IrisAssistant;
  templateVars: Record<string, string>;
  callRecord: CallRecord;     // pre-inserted Supabase row
}): Promise<{ vapiCallId: string }> {
  // 1. Look up VAPI assistant ID by name
  // 2. Build assistantOverrides to inject templateVars into systemPrompt and firstMessage
  // 3. POST to VAPI /call/phone with phoneNumberId, assistantId, assistantOverrides, customer.number
  // 4. On VAPI success: update calls table with vapi_call_id and status='in_progress'
  // 5. Return vapiCallId
}
3.4 VAPI Webhook Handler (POST /api/v1/webhooks/vapi)
Handle VAPI webhook events (no auth header — HMAC signature verify instead):

call-ended: Update calls table with duration_seconds, status='completed', ended_at.
transcript: Update calls.transcript.
Parse <claim>...</claim> JSON block from transcript if call type is claims-intake. Save to calls.structured_output. Fire tenant webhook.
call-failed: Update status='failed'. Schedule retry (up to 2 retries, 15min apart) using Supabase pg_cron or a simple cron job in the agent worker.
PART 4 — AUTONOMOUS AGENT WORKER (packages/agents)
4.1 Architecture
A long-running Node.js process (not serverless) deployed on a Vercel Cron trigger or Railway/Fly.io worker. It polls disaster feeds and orchestrates calls.

Entry point: packages/agents/src/index.ts

4.2 Disaster Feed Pollers
Implement one poller class per source, all implementing IDisasterPoller:


interface IDisasterPoller {
  source: string;
  pollIntervalMs: number;
  poll(): Promise<NormalizedEvent[]>;
}

interface NormalizedEvent {
  source: string;
  eventType: string;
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
Implement these pollers:

USGS Earthquake Poller (pollIntervalMs: 60_000)

URL: https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/significant_hour.geojson
Normalize: magnitude >= 3.0, extract lat/lng, compute radius from magnitude (M3=15mi, M4=30mi, M5=60mi, M6=120mi, M7=250mi)
NOAA Active Alerts Poller (pollIntervalMs: 120_000)

URL: https://api.weather.gov/alerts/active?status=actual&message_type=alert&urgency=Immediate,Expected
Normalize: extract affectedZones, geocode centroid, map event type to IRIS types
NWS Tornado/Severe Weather Poller (pollIntervalMs: 90_000)

URL: https://api.weather.gov/alerts/active?event=Tornado+Warning,Flash+Flood+Warning,Hurricane+Warning,Extreme+Wind+Warning
CAL FIRE Incident Feed Poller (pollIntervalMs: 300_000)

URL: https://incidents.fire.ca.gov/umbraco/api/IncidentApi/List?inactive=false
Only run if ENABLE_CALFIRE_MONITOR=true env var set
4.3 Event Processing Pipeline
On new event detected:


1. Dedup check — query events table: same source + type + lat/lng within 6hr window?
   If duplicate: skip.

2. Insert into events table.

3. Query all registered properties within event.radiusMiles (PostGIS ST_DWithin or
   Haversine in-app filter on lat/lng).

4. For each affected property:
   a. Compute property-specific risk score for this event type.
   b. Classify severity: LOW (skip) | MEDIUM (check-in call) | HIGH (emergency alert).
   c. If property.owner_phone is set AND severity >= MEDIUM:
      → Insert call record (status: queued)
      → dispatchCall()
   d. Fire tenant webhook: event { type: 'event.detected', event, affectedProperties: [...] }

5. Log event processing summary.
Severity classification logic:

HIGH: Event magnitude/category above threshold AND property riskScore >= 60 AND property within 50% of radiusMiles
MEDIUM: Property within radiusMiles but riskScore < 60 or event at lower threshold
LOW: Outer radius or low event intensity
4.4 Agent Intelligence Layer (Claude)
Use Claude (claude-sonnet-4-6) via Anthropic SDK for complex decisions:

When to invoke Claude:

When an event is ambiguous (e.g., NOAA alert covers a huge polygon) — ask Claude to reason about actual impact radius and which property types are at risk.
To generate the custom templateVars for each call (personalized based on property profile + event details).
To parse and structure claim transcripts if <claim> tag not found (fallback extraction).
Tool use: Give Claude these tools in the agent context:


tools: [
  { name: 'get_property_profile', description: 'Fetch full property risk profile' },
  { name: 'get_evacuation_routes', description: 'Find nearest shelters via OpenStreetMap Overpass API' },
  { name: 'dispatch_call', description: 'Queue an AI phone call to a property' },
  { name: 'log_decision', description: 'Record agent reasoning for audit trail' },
]
PART 5 — B2B DASHBOARD (apps/dashboard)
5.1 Stack
React 18 + Vite, same design tokens as landing page but lighter — --iris-navy on white surfaces. Use Recharts for charts (already available), React Table for data tables.

5.2 Pages & Features
Authentication:

Simple email/password via Supabase Auth.
On first login after API key creation: onboarding flow (3 steps: name your workspace, register first property, add webhook URL).
Dashboard Home (/dashboard)

Stats bar: API Calls This Month | Call Minutes Used | Active Properties | Events Detected (last 30 days).
Live event feed: last 20 events with type icon, location, magnitude, affected property count.
Recent calls list: last 10 calls with status badge, duration, call type.
Chart: "Events by Type — Last 90 Days" (Recharts BarChart).
Properties (/dashboard/properties)

Table: address, ZIP, risk score badge (color-coded), owner phone, monitoring status.
Add Property button → modal form.
Bulk import via CSV upload.
Click row → property detail: full risk breakdown, call history, event history for that address.
Calls (/dashboard/calls)

Table with filter by status, call type, date range.
Click call → drawer showing: transcript (formatted), structured output JSON, call recording player (VAPI provides recording URL).
Manual dispatch button: pick a property + call type → triggers API call.
Events (/dashboard/events)

Map view (Leaflet) of all detected events as markers, color by type. Click marker → event detail card with list of affected properties.
Table view toggle.
API Keys & Usage (/dashboard/settings/api)

Show current API key (reveal on click), rotate button.
Usage chart: daily API calls + call minutes for rolling 30 days.
Plan badge + upgrade CTA.
Webhooks (/dashboard/settings/webhooks)

List registered webhooks with last delivery status.
Add webhook: URL input + event type checkboxes + delivery secret displayed once.
Test webhook button.
PART 6 — RISK ENGINE PORT (packages/risk-engine)
Port the entire actuarial engine from the existing Custos codebase to pure TypeScript with no browser dependencies.

Port these files verbatim (converting to TS, removing React imports):

src/utils/calculator.js → risk-engine/src/calculator.ts
src/utils/insuranceOptimizer.js → risk-engine/src/insuranceOptimizer.ts
src/utils/riskModel.js → risk-engine/src/riskModel.ts (server-side TF.js: use @tensorflow/tfjs-node)
src/utils/claimsModel.js → risk-engine/src/claimsModel.ts
src/data/insuranceRates.js → risk-engine/src/data/insuranceRates.ts
src/data/zipRiskData.js → risk-engine/src/data/zipRiskData.ts
src/data/stateRiskData.js → risk-engine/src/data/stateRiskData.ts
Export a single top-level function:


export async function computeFullRiskProfile(
  lat: number,
  lng: number,
  options?: Partial<RiskProfileOptions>
): Promise<RiskProfile>
The existing FEMA API integration in src/utils/api.js should be lifted into risk-engine/src/femaClient.ts.

PART 7 — ENVIRONMENT VARIABLES
Create .env.final.example with every variable documented. The app must read from .env.final (via dotenv configured to load this file). All variables have runtime guards — if a required variable is missing, log clearly which one is missing and what it's for, but only crash for truly required vars (Supabase URL/key). Everything else degrades gracefully.


# ─── SUPABASE (required) ───────────────────────────────────────────────────
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...      # server-side only, never expose to browser

# ─── ANTHROPIC / CLAUDE (required for agent intelligence + damage analysis) ─
ANTHROPIC_API_KEY=sk-ant-...

# ─── VAPI (required for AI phone calls) ────────────────────────────────────
VAPI_API_KEY=...
VAPI_PHONE_NUMBER_ID=...              # your purchased VAPI phone number UUID
VAPI_WEBHOOK_SECRET=...               # for HMAC signature verification

# ─── OPENROUTER (optional — used for free-tier voice assistant in web UI) ──
VITE_OPENROUTER_API_KEY=sk-or-...

# ─── ELEVENLABS (optional — premium voice for phone agents) ─────────────────
ELEVENLABS_API_KEY=...

# ─── FEATURE FLAGS ──────────────────────────────────────────────────────────
ENABLE_CALFIRE_MONITOR=true           # enable CAL FIRE feed poller
ENABLE_PHONE_CALLS=true               # set false to run in dry-run mode (logs but no calls)
ENABLE_AGENT_WORKER=true              # set false to disable autonomous monitoring

# ─── RATE LIMITS ────────────────────────────────────────────────────────────
STARTER_RATE_LIMIT_PER_MIN=100
GROWTH_RATE_LIMIT_PER_MIN=1000

# ─── CORS ────────────────────────────────────────────────────────────────────
ALLOWED_ORIGINS=https://iris.ai,https://dashboard.iris.ai,http://localhost:5173

# ─── VERCEL (auto-injected in Vercel deployments) ───────────────────────────
VERCEL_URL=                           # auto-set
VERCEL_ENV=production                 # auto-set
PART 8 — DEPLOYMENT CONFIGURATION
vercel.json (root)

{
  "buildCommand": "pnpm build",
  "installCommand": "pnpm install",
  "framework": null,
  "rewrites": [
    { "source": "/api/(.*)", "destination": "/packages/api/dist/$1" },
    { "source": "/dashboard/(.*)", "destination": "/apps/dashboard/dist/index.html" },
    { "source": "/(.*)", "destination": "/apps/web/dist/index.html" }
  ],
  "crons": [
    { "path": "/api/v1/internal/agent-tick", "schedule": "* * * * *" }
  ]
}
The /api/v1/internal/agent-tick endpoint runs the agent poller on every Vercel Cron tick (1-minute cadence). Protect it with a CRON_SECRET header check.

PART 9 — QUALITY REQUIREMENTS
TypeScript strict mode everywhere. Zero any types in production code.
No console.log in production — use a structured logger (pino) that outputs JSON in production and pretty-prints in dev.
Error boundaries in React apps — both apps/web and apps/dashboard must have top-level error boundaries that show a branded fallback UI.
Mobile-first responsive design — test landing page at 375px (iPhone SE), 390px (iPhone 14), 768px (iPad), 1280px, 1920px. No horizontal scroll. Touch targets ≥ 44px.
Lighthouse scores — apps/web must score ≥90 on Performance, Accessibility, Best Practices. Three.js canvas must have aria-hidden="true" and role="presentation".
Database migrations are idempotent — all SQL wrapped in IF NOT EXISTS / ON CONFLICT DO NOTHING.
Graceful degradation — if VAPI is unavailable: calls queue in Supabase with status='pending_provider' and retry when ENABLE_PHONE_CALLS is re-enabled.
VAPI webhook signature verification — reject unsigned requests with 401.
API key rotation — rotating a tenant's key invalidates the old one immediately.
All hardcoded strings in the dashboard go through an i18n stub (even if only English for now) so internationalisation can be added later.
PART 10 — README
Write a root README.md with:

One-paragraph description of IRIS.
Quick start: git clone → cp .env.final.example .env.final → fill in keys → pnpm install → pnpm dev
Table of all services and their local ports.
Link to API reference.
Architecture diagram (ASCII art is fine).
Deployment to Vercel (one command).
FINAL CHECKLIST BEFORE COMPLETION
Before declaring done, verify:

 pnpm dev starts all apps simultaneously with no errors
 Landing page loads in Chrome, Safari, Firefox, and mobile Chrome at 375px with no layout issues
 Three.js globe renders and fallback PNG shows when WebGL is disabled
 POST /api/v1/risk with { "zip": "90210" } returns a valid risk profile
 Inserting a property and triggering a simulated earthquake event causes a call record to be inserted in Supabase
 VAPI call dispatches successfully to a real phone number with correct template vars injected
 Dashboard loads, shows mock data (seed.sql), and all nav links work
 No TypeScript errors (pnpm typecheck)
 Lighthouse score ≥ 90 on landing page
 .env.final.example is complete and documents every variable
The goal is a product where Kabir drops real API keys into .env.final, runs pnpm dev, and IRIS is live — monitoring disasters, making phone calls, scoring properties, and serving API customers — with a world-class landing page that could win an awwwards nomination.