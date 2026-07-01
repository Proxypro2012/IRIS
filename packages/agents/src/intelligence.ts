import Anthropic from '@anthropic-ai/sdk';
import {
  callTypeToAssistant,
  config,
  dispatchCall,
  getRiskProfile,
  getSupabase,
  logger,
} from '@iris/api';
import type { CallRecord, CallType, DisasterEvent, Property } from '@iris/shared';
import { haversineMiles } from '@iris/shared';

/**
 * Agent intelligence layer. Claude (claude-sonnet-4-6) reasons about ambiguous
 * events, personalizes call template variables, and acts through four tools:
 * get_property_profile, get_evacuation_routes, dispatch_call, log_decision.
 * Used only when ANTHROPIC_API_KEY is configured; the pipeline's deterministic
 * rules handle everything else.
 */

let client: Anthropic | null = null;

function getClient(): Anthropic | null {
  if (!config.anthropicApiKey) return null;
  if (!client) client = new Anthropic({ apiKey: config.anthropicApiKey });
  return client;
}

const AGENT_TOOLS: Anthropic.Tool[] = [
  {
    name: 'get_property_profile',
    description:
      'Fetch the full risk profile for a property: composite risk score, EAL, top hazards, insurance gap. Call this before deciding whether a property warrants an emergency call.',
    input_schema: {
      type: 'object',
      properties: {
        propertyId: { type: 'string', description: 'UUID of the property' },
      },
      required: ['propertyId'],
    },
  },
  {
    name: 'get_evacuation_routes',
    description:
      'Find the nearest emergency shelters to a coordinate using the OpenStreetMap Overpass API. Call this to populate the nearestShelter variable before dispatching an emergency alert.',
    input_schema: {
      type: 'object',
      properties: {
        lat: { type: 'number' },
        lng: { type: 'number' },
      },
      required: ['lat', 'lng'],
    },
  },
  {
    name: 'dispatch_call',
    description:
      'Queue an AI phone call to a property. Use call type emergency_alert for imminent danger, check_in for welfare checks, claims_intake for post-event claims. Provide all template variables.',
    input_schema: {
      type: 'object',
      properties: {
        propertyId: { type: 'string' },
        callType: { type: 'string', enum: ['emergency_alert', 'claims_intake', 'check_in'] },
        templateVars: {
          type: 'object',
          description:
            'Personalized variables: recipientName, propertyAddress, eventType, severity, distanceMiles, nearestShelter, tenantName',
        },
      },
      required: ['propertyId', 'callType', 'templateVars'],
    },
  },
  {
    name: 'log_decision',
    description:
      'Record your reasoning for the audit trail. Call this once per property with your final decision (call dispatched, skipped, or deferred) and a concise justification.',
    input_schema: {
      type: 'object',
      properties: {
        propertyId: { type: 'string' },
        decision: { type: 'string' },
        reasoning: { type: 'string' },
      },
      required: ['decision', 'reasoning'],
    },
  },
];

/** Nearest shelters via Overpass API (amenity=shelter, emergency=assembly_point, schools as fallback). */
export async function findNearestShelters(
  lat: number,
  lng: number,
): Promise<Array<{ name: string; distanceMiles: number }>> {
  const query = `[out:json][timeout:10];(node["amenity"="shelter"](around:16000,${lat},${lng});node["emergency"="assembly_point"](around:16000,${lat},${lng});node["amenity"="school"](around:8000,${lat},${lng}););out body 10;`;
  try {
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: `data=${encodeURIComponent(query)}`,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      elements?: Array<{ lat: number; lon: number; tags?: { name?: string } }>;
    };
    return (data.elements ?? [])
      .filter((el) => el.tags?.name)
      .map((el) => ({
        name: el.tags!.name!,
        distanceMiles: Math.round(haversineMiles(lat, lng, el.lat, el.lon) * 10) / 10,
      }))
      .sort((a, b) => a.distanceMiles - b.distanceMiles)
      .slice(0, 3);
  } catch {
    return [];
  }
}

async function executeTool(
  name: string,
  input: Record<string, unknown>,
  context: { event: DisasterEvent; property: Property; tenantName: string },
): Promise<string> {
  const supabase = getSupabase();
  switch (name) {
    case 'get_property_profile': {
      const profile = await getRiskProfile(context.property.lat, context.property.lng, {
        zip: context.property.zip ?? undefined,
        homeValue: context.property.home_value ?? undefined,
        carValue: context.property.car_value ?? undefined,
        ownershipType: context.property.ownership_type,
      });
      return JSON.stringify(profile);
    }
    case 'get_evacuation_routes': {
      const lat = typeof input.lat === 'number' ? input.lat : context.property.lat;
      const lng = typeof input.lng === 'number' ? input.lng : context.property.lng;
      const shelters = await findNearestShelters(lat, lng);
      return JSON.stringify({ shelters });
    }
    case 'dispatch_call': {
      const callType = input.callType as CallType;
      const templateVars = {
        tenantName: context.tenantName,
        ...(input.templateVars as Record<string, string>),
      };
      if (!context.property.owner_phone) {
        return JSON.stringify({ error: 'property has no owner_phone' });
      }
      const { data: callRow, error } = await supabase
        .from('calls')
        .insert({
          tenant_id: context.property.tenant_id,
          property_id: context.property.id,
          event_id: context.event.id,
          phone_number: context.property.owner_phone,
          call_type: callType,
          status: 'queued',
          template_vars: templateVars,
        })
        .select('*')
        .single();
      if (error || !callRow) return JSON.stringify({ error: error?.message ?? 'insert failed' });
      const result = await dispatchCall({
        phoneNumber: context.property.owner_phone,
        assistantName: callTypeToAssistant(callType),
        templateVars,
        callRecord: callRow as CallRecord,
      });
      return JSON.stringify({ callId: (callRow as CallRecord).id, ...result });
    }
    case 'log_decision': {
      await supabase.from('agent_decisions').insert({
        event_id: context.event.id,
        property_id: context.property.id,
        decision: String(input.decision ?? ''),
        reasoning: String(input.reasoning ?? ''),
        metadata: { source: 'claude-agent' },
      });
      return JSON.stringify({ logged: true });
    }
    default:
      return JSON.stringify({ error: `unknown tool ${name}` });
  }
}

/**
 * Ask Claude to reason about an ambiguous event/property pair and act via
 * tools. Returns true if Claude dispatched a call. Used for events where the
 * deterministic severity rules are uncertain (e.g. huge NOAA polygons).
 */
export async function reasonAndAct(params: {
  event: DisasterEvent;
  property: Property;
  tenantName: string;
  distanceMiles: number;
}): Promise<boolean> {
  const anthropic = getClient();
  if (!anthropic) return false;

  const { event, property, tenantName, distanceMiles } = params;
  const messages: Anthropic.MessageParam[] = [
    {
      role: 'user',
      content: `A disaster event was detected and this registered property is inside the alert area, but the impact is ambiguous. Decide whether to dispatch an AI phone call, which type, and with what personalized variables.

EVENT: ${JSON.stringify({ type: event.event_type, source: event.source, magnitude: event.magnitude, radiusMiles: event.radius_miles, lat: event.lat, lng: event.lng })}
PROPERTY: ${JSON.stringify({ id: property.id, address: property.address, lat: property.lat, lng: property.lng, ownershipType: property.ownership_type, hasPhone: Boolean(property.owner_phone) })}
DISTANCE FROM EVENT: ${distanceMiles.toFixed(1)} miles
TENANT: ${tenantName}

Rules: only dispatch emergency_alert for genuine imminent risk; check_in for moderate exposure; skip when the property is realistically unaffected. Always end by calling log_decision with your reasoning.`,
    },
  ];

  let dispatched = false;
  try {
    for (let turn = 0; turn < 6; turn++) {
      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: 2000,
        tools: AGENT_TOOLS,
        messages,
      });

      const toolUses = response.content.filter(
        (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use',
      );
      if (response.stop_reason !== 'tool_use' || toolUses.length === 0) break;

      messages.push({ role: 'assistant', content: response.content });
      const results: Anthropic.ToolResultBlockParam[] = [];
      for (const toolUse of toolUses) {
        if (toolUse.name === 'dispatch_call') dispatched = true;
        const result = await executeTool(
          toolUse.name,
          toolUse.input as Record<string, unknown>,
          { event, property, tenantName },
        );
        results.push({ type: 'tool_result', tool_use_id: toolUse.id, content: result });
      }
      messages.push({ role: 'user', content: results });
    }
  } catch (err) {
    logger.error({ err, propertyId: property.id }, 'agent reasoning failed');
  }
  return dispatched;
}

/** Fallback claim extraction when no <claim> tag is present in a transcript. */
export async function extractClaimFromTranscript(
  transcript: string,
): Promise<Record<string, unknown> | null> {
  const anthropic = getClient();
  if (!anthropic) return null;
  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1200,
      system:
        'Extract a structured insurance claim from this call transcript. Respond with ONLY a JSON object: {"eventDescription", "homeDamage": {"rooms", "structural", "windows", "roof", "foundation"}, "vehicleDamage", "personalPropertyLosses", "habitability", "injuries", "stepsTaken", "displaced"}. Use null for unknown fields.',
      messages: [{ role: 'user', content: transcript.slice(0, 30_000) }],
    });
    const text = response.content.find(
      (block): block is Anthropic.TextBlock => block.type === 'text',
    )?.text;
    if (!text) return null;
    return JSON.parse(text.replace(/^```(?:json)?\s*/m, '').replace(/```\s*$/m, '').trim()) as Record<
      string,
      unknown
    >;
  } catch {
    return null;
  }
}
