# IRIS — AI Infrastructure for Disaster Response

IRIS is a B2B SaaS platform that gives insurers and enterprises three production capabilities behind one API key: a **Risk Intelligence API** (FEMA NRI data + a pure-TypeScript actuarial engine producing risk scores, expected annual loss, and insurance-gap analysis for any US location), **AI phone agents** (VAPI + Claude voice assistants for outbound emergency alerts, inbound claims intake, and welfare check-ins), and an **autonomous monitoring agent network** that polls USGS, NOAA, NWS, and CAL FIRE around the clock, scores the impact of every detected event against registered properties, and places calls to high-risk owners — from earthquake detected to phone ringing in under 90 seconds.

## Quick start

```sh
git clone <repo> iris && cd iris
cp .env.final.example .env.final   # fill in your keys (see the file — every var is documented)
pnpm install
pnpm db:migrate && pnpm db:seed    # applies supabase/migrations + demo data
pnpm dev                           # starts web, dashboard, API, and agent worker
```

Only Supabase keys are strictly required to boot. Everything else degrades gracefully:
no `VAPI_API_KEY` → calls queue as `pending_provider` and retry once configured;
no `ANTHROPIC_API_KEY` → damage analysis and the agent reasoning layer are disabled with a logged warning.

The seed data includes a demo tenant whose API key is in `supabase/seed.sql`, so you can call the API immediately:

```sh
curl -X POST http://localhost:3000/api/v1/risk \
  -H "Authorization: Bearer iris_demo_b6d2f8e4a1c94a7d9e3f5b8c2d6e0a4f7b9c1d3e5f8a0b2c4d6e8f0a1b3c5d7" \
  -H "Content-Type: application/json" \
  -d '{"zip": "90210"}'
```

## Services & local ports

| Service                | Package           | Port | Notes |
|------------------------|-------------------|------|-------|
| Marketing landing page | `apps/web`        | 5173 | GSAP + Three.js globe |
| Operator dashboard     | `apps/dashboard`  | 5174 | Served at `/dashboard/` in production |
| API docs               | `apps/docs`       | 5175 | `pnpm --filter @iris/docs dev` |
| REST API               | `packages/api`    | 3000 | Express; one serverless function on Vercel |
| Agent worker           | `packages/agents` | —    | Long-running poller loop (no port) |

API reference: [apps/docs/index.html](apps/docs/index.html) (served at `/docs` in production).

## Architecture

```
                       ┌────────────────────────────────────────────┐
   USGS / NOAA / NWS   │            packages/agents                 │
   CAL FIRE feeds ────▶│  pollers → dedup → impact pipeline         │
                       │  Claude reasoning (ambiguous events)       │
                       └──────┬───────────────────────┬─────────────┘
                              │ events / decisions    │ dispatchCall()
                              ▼                       ▼
                       ┌─────────────┐         ┌──────────────┐      ┌─────────────┐
                       │  Supabase   │◀───────▶│ packages/api │─────▶│ VAPI + 11labs│──▶ 📞
                       │  (Postgres) │         │  Express     │◀─────│  webhooks    │
                       └─────────────┘         └──────┬───────┘      └─────────────┘
                              ▲                       │
                              │                       ├──▶ packages/risk-engine
              ┌───────────────┴────────┐              │    (FEMA NRI + actuarial model)
              │ apps/dashboard (B2B)   │              └──▶ Claude vision (damage analysis)
              │ apps/web (marketing)   │
              └────────────────────────┘
```

## Deployment (Vercel)

```sh
vercel --prod
```

`vercel.json` does the rest: `pnpm build:vercel` builds every workspace and assembles a single
static output (landing page at `/`, dashboard at `/dashboard`, docs at `/docs`); the root `api/`
directory becomes two serverless functions (the full Express API and the cron-protected agent
tick); a Vercel Cron hits `/api/v1/internal/agent-tick` every minute, authenticated with
`CRON_SECRET`. Add all variables from `.env.final` to the Vercel project environment.

For a continuously running worker instead of cron ticks, deploy `packages/agents`
(`pnpm --filter @iris/agents start`) on Railway or Fly.io with the same `.env.final`.

## Repository layout

```
apps/web          Marketing site (React + Vite + GSAP + Three.js)
apps/dashboard    Operator dashboard (React + Vite + Recharts + Leaflet)
apps/docs         Static API reference
packages/api      Express backend (auth, rate limiting, risk, calls, webhooks, damage)
packages/agents   Autonomous disaster monitoring worker + Claude intelligence layer
packages/risk-engine  Actuarial engine (FEMA client, EAL, claims, insurance optimizer)
packages/shared   Types, constants, geo utils, env guards, structured logger
supabase/         Idempotent SQL migrations + demo seed
api/              Vercel serverless entrypoints
```
