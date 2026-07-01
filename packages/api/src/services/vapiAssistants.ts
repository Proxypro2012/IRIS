import type { IrisAssistant } from '@iris/shared';
import { config, logger } from '../config';

/**
 * VAPI assistant provisioning. Idempotent: on startup we list existing
 * assistants by name and create only the missing ones. Template variables in
 * [BRACKETS] are replaced per-call via assistantOverrides.variableValues
 * (VAPI's {{var}} syntax) — we store prompts with {{var}} placeholders.
 */

const VAPI_BASE = 'https://api.vapi.ai';

interface AssistantDefinition {
  name: IrisAssistant;
  model: {
    provider: string;
    model: string;
    messages: Array<{ role: 'system'; content: string }>;
  };
  voice: { provider: string; voiceId: string };
  firstMessage: string;
  endCallPhrases?: string[];
  maxDurationSeconds: number;
  server?: { url: string; secret?: string };
}

const EMERGENCY_PROMPT = `You are IRIS, an AI emergency alert system. You are calling {{recipientName}} at {{propertyAddress}} to notify them of a {{eventType}} event detected {{distanceMiles}} miles from their location. Magnitude/severity: {{severity}}. Your job: (1) Confirm you've reached the right person. (2) Clearly state the emergency and risk to their property. (3) Provide the nearest evacuation shelter: {{nearestShelter}}. (4) Give three immediate safety actions for this event type. (5) Ask if they want to be connected to emergency services. Be calm, professional, and concise. Do not panic them — be clear and actionable. Response must be under 4 sentences at a time. After delivering the alert, ask if they have questions.`;

const CLAIMS_PROMPT = `You are IRIS Claims, an AI insurance claims intake specialist. You are calling {{recipientName}} following a {{eventType}} event. Your job is to gather a complete, structured insurance claim. Ask about: (1) What happened — description of the event as they experienced it. (2) Damage to the home — which rooms, structural vs cosmetic, roof/foundation/windows. (3) Damage to vehicles. (4) Personal property losses. (5) Current habitability — are they displaced? (6) Any injuries. (7) Steps taken so far — emergency repairs, photos taken, police/fire report filed. After gathering all info, confirm the key facts back to them. Be empathetic. Remind them documentation helps their claim. At the end, tell them a claims report will be emailed within 2 hours. Structured output must be produced at end of call as JSON in your final message wrapped in <claim> tags.`;

const CHECKIN_PROMPT = `You are IRIS, doing a brief post-disaster welfare check. Ask: (1) Is everyone in the household safe? (2) Is there structural damage to the home — safe to occupy? (3) Do they need immediate assistance (medical, shelter, food)? (4) Can they be reached at this number for follow-up? Keep it brief — under 3 minutes. Record all answers. If they report injury or need immediate help, tell them to call 911 and that you are flagging their address for priority follow-up.`;

function assistantDefinitions(): AssistantDefinition[] {
  return [
    {
      name: 'iris-emergency-alert',
      model: {
        provider: 'anthropic',
        model: 'claude-sonnet-4-6',
        messages: [{ role: 'system', content: EMERGENCY_PROMPT }],
      },
      voice: { provider: '11labs', voiceId: '21m00Tcm4TlvDq8ikWAM' },
      firstMessage:
        'Hello, this is IRIS, an automated emergency alert system calling on behalf of {{tenantName}}. Am I speaking with the resident at {{propertyAddress}}?',
      endCallPhrases: ['goodbye', 'thank you goodbye', 'no more questions'],
      maxDurationSeconds: 300,
    },
    {
      name: 'iris-claims-intake',
      model: {
        provider: 'anthropic',
        model: 'claude-sonnet-4-6',
        messages: [{ role: 'system', content: CLAIMS_PROMPT }],
      },
      voice: { provider: '11labs', voiceId: 'EXAVITQu4vr4xnSDxMaL' },
      firstMessage:
        "Hello, I'm IRIS from the claims response team. I'm calling to help you start your insurance claim following the recent {{eventType}} in your area. This call will take about 5-7 minutes. Is now a good time?",
      maxDurationSeconds: 600,
    },
    {
      name: 'iris-check-in',
      model: {
        provider: 'anthropic',
        model: 'claude-haiku-4-5-20251001',
        messages: [{ role: 'system', content: CHECKIN_PROMPT }],
      },
      voice: { provider: '11labs', voiceId: '21m00Tcm4TlvDq8ikWAM' },
      firstMessage:
        'Hi, this is IRIS doing a quick welfare check following the recent {{eventType}} near your home. I just have three quick questions — this will take under 2 minutes. Is now okay?',
      maxDurationSeconds: 180,
    },
  ];
}

export async function vapiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  if (!config.vapiApiKey) {
    throw new Error('VAPI_API_KEY not configured');
  }
  const res = await fetch(`${VAPI_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${config.vapiApiKey}`,
      'Content-Type': 'application/json',
      ...init?.headers,
    },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`VAPI ${init?.method ?? 'GET'} ${path} failed: ${res.status} ${body}`);
  }
  return (await res.json()) as T;
}

const assistantIdCache = new Map<IrisAssistant, string>();

/**
 * Ensure all three IRIS assistants exist in the VAPI account.
 * Returns name → assistant id map. No-op (warns) when VAPI is unconfigured.
 */
export async function ensureAssistants(): Promise<Map<IrisAssistant, string>> {
  if (!config.vapiApiKey) {
    logger.warn('VAPI not configured — skipping assistant provisioning');
    return assistantIdCache;
  }
  try {
    const existing = await vapiFetch<Array<{ id: string; name: string }>>('/assistant?limit=100');
    for (const def of assistantDefinitions()) {
      const found = existing.find((a) => a.name === def.name);
      if (found) {
        assistantIdCache.set(def.name, found.id);
        continue;
      }
      const created = await vapiFetch<{ id: string }>('/assistant', {
        method: 'POST',
        body: JSON.stringify(def),
      });
      assistantIdCache.set(def.name, created.id);
      logger.info({ assistant: def.name, id: created.id }, 'created VAPI assistant');
    }
  } catch (err) {
    logger.error({ err }, 'VAPI assistant provisioning failed — calls will queue');
  }
  return assistantIdCache;
}

export async function getAssistantId(name: IrisAssistant): Promise<string | null> {
  if (assistantIdCache.has(name)) return assistantIdCache.get(name) ?? null;
  await ensureAssistants();
  return assistantIdCache.get(name) ?? null;
}
