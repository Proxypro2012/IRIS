import {
  callTypeToAssistant,
  dispatchCall,
  dispatchTenantWebhooks,
  getRiskProfile,
  getSupabase,
  logger,
} from '@iris/api';
import { eventExposureMultiplier } from '@iris/risk-engine';
import type {
  CallRecord,
  CallType,
  DisasterEvent,
  EventSeverityClass,
  NormalizedEvent,
  Property,
  Tenant,
} from '@iris/shared';
import {
  EVENT_DEDUP_RADIUS_MILES,
  EVENT_DEDUP_WINDOW_MS,
  haversineMiles,
} from '@iris/shared';
import { findNearestShelters, reasonAndAct } from './intelligence';

export interface ProcessSummary {
  inserted: boolean;
  duplicate: boolean;
  affectedProperties: number;
  callsDispatched: number;
}

/** Severity classification per the IRIS impact rules. */
export function classifySeverity(params: {
  distanceMiles: number;
  radiusMiles: number;
  propertyRiskScore: number;
  eventMagnitude: number | null;
  exposureMultiplier: number;
}): EventSeverityClass {
  const { distanceMiles, radiusMiles, propertyRiskScore, eventMagnitude, exposureMultiplier } =
    params;
  if (distanceMiles > radiusMiles) return 'LOW';

  const intenseEvent =
    (eventMagnitude != null && eventMagnitude >= 5.0) || exposureMultiplier >= 1.2;
  const innerZone = distanceMiles <= radiusMiles * 0.5;

  if (intenseEvent && propertyRiskScore >= 60 && innerZone) return 'HIGH';
  if (propertyRiskScore >= 60 && innerZone) return 'MEDIUM';
  if (distanceMiles <= radiusMiles) {
    return propertyRiskScore < 60 || !intenseEvent ? 'MEDIUM' : 'HIGH';
  }
  return 'LOW';
}

/** Dedup: same source + type within 15mi and 6h is the same event. */
async function isDuplicate(event: NormalizedEvent): Promise<boolean> {
  const since = new Date(Date.now() - EVENT_DEDUP_WINDOW_MS).toISOString();
  const { data } = await getSupabase()
    .from('events')
    .select('id, lat, lng')
    .eq('source', event.source)
    .eq('event_type', event.eventType)
    .gte('detected_at', since)
    .limit(200);
  if (!data) return false;
  return data.some(
    (row: { lat: number; lng: number }) =>
      haversineMiles(event.lat, event.lng, row.lat, row.lng) <= EVENT_DEDUP_RADIUS_MILES,
  );
}

/**
 * The event processing pipeline:
 * dedup → insert → find properties in radius → score & classify each →
 * dispatch calls for MEDIUM/HIGH → fire tenant webhooks → log summary.
 */
export async function processEvent(normalized: NormalizedEvent): Promise<ProcessSummary> {
  const supabase = getSupabase();

  if (await isDuplicate(normalized)) {
    return { inserted: false, duplicate: true, affectedProperties: 0, callsDispatched: 0 };
  }

  const { data: inserted, error: insertError } = await supabase
    .from('events')
    .insert({
      source: normalized.source,
      event_type: normalized.eventType,
      magnitude: normalized.magnitude ?? null,
      lat: normalized.lat,
      lng: normalized.lng,
      radius_miles: normalized.radiusMiles,
      title: normalized.title,
      raw: normalized.raw,
      detected_at: normalized.detectedAt.toISOString(),
    })
    .select('*')
    .single();
  if (insertError || !inserted) {
    logger.error({ insertError }, 'event insert failed');
    return { inserted: false, duplicate: false, affectedProperties: 0, callsDispatched: 0 };
  }
  const event = inserted as DisasterEvent;

  // Bounding-box prefilter, then exact Haversine filter in-app.
  const latDelta = normalized.radiusMiles / 69;
  const lngDelta =
    normalized.radiusMiles / (69 * Math.max(0.2, Math.cos((normalized.lat * Math.PI) / 180)));
  const { data: candidates } = await supabase
    .from('properties')
    .select('*')
    .gte('lat', normalized.lat - latDelta)
    .lte('lat', normalized.lat + latDelta)
    .gte('lng', normalized.lng - lngDelta)
    .lte('lng', normalized.lng + lngDelta);

  const affected = ((candidates ?? []) as Property[])
    .map((property) => ({
      property,
      distanceMiles: haversineMiles(normalized.lat, normalized.lng, property.lat, property.lng),
    }))
    .filter(({ distanceMiles }) => distanceMiles <= normalized.radiusMiles);

  let callsDispatched = 0;
  const tenantAffected = new Map<string, Array<{ propertyId: string; severity: string }>>();
  const tenantNames = new Map<string, string>();

  for (const { property, distanceMiles } of affected) {
    try {
      const profile = await getRiskProfile(property.lat, property.lng, {
        zip: property.zip ?? undefined,
        homeValue: property.home_value ?? undefined,
        carValue: property.car_value ?? undefined,
        ownershipType: property.ownership_type,
      });

      const exposureMultiplier = eventExposureMultiplier(
        normalized.eventType,
        Object.fromEntries(profile.topHazards.map((h) => [h.code, h.pct / 100])),
      );
      const severity = classifySeverity({
        distanceMiles,
        radiusMiles: normalized.radiusMiles,
        propertyRiskScore: profile.riskScore,
        eventMagnitude: normalized.magnitude ?? null,
        exposureMultiplier,
      });

      await supabase.from('agent_decisions').insert({
        event_id: event.id,
        property_id: property.id,
        decision: `severity:${severity}`,
        reasoning: `distance=${distanceMiles.toFixed(1)}mi of ${normalized.radiusMiles}mi radius, riskScore=${profile.riskScore}, exposure×${exposureMultiplier.toFixed(2)}`,
        metadata: { source: 'rules' },
      });

      if (severity === 'LOW' || !property.owner_phone) {
        if (property.tenant_id) {
          const list = tenantAffected.get(property.tenant_id) ?? [];
          list.push({ propertyId: property.id, severity });
          tenantAffected.set(property.tenant_id, list);
        }
        continue;
      }

      const tenantName = await getTenantName(property.tenant_id, tenantNames);

      // Ambiguous large-area alerts → Claude reasons about real impact.
      const ambiguous =
        normalized.radiusMiles >= 100 && normalized.magnitude == null && severity === 'MEDIUM';

      if (ambiguous) {
        const dispatched = await reasonAndAct({
          event,
          property,
          tenantName,
          distanceMiles,
        });
        if (dispatched) callsDispatched++;
      } else {
        const callType: CallType = severity === 'HIGH' ? 'emergency_alert' : 'check_in';
        const shelters = severity === 'HIGH' ? await findNearestShelters(property.lat, property.lng) : [];
        const templateVars: Record<string, string> = {
          tenantName,
          recipientName: 'the resident',
          propertyAddress: property.address ?? `${property.lat}, ${property.lng}`,
          eventType: normalized.eventType.replace('_', ' '),
          severity:
            normalized.magnitude != null
              ? `magnitude ${normalized.magnitude}`
              : (normalized.severity ?? 'significant'),
          distanceMiles: distanceMiles.toFixed(0),
          nearestShelter: shelters[0]?.name ?? 'your local designated emergency shelter',
        };

        const { data: callRow } = await supabase
          .from('calls')
          .insert({
            tenant_id: property.tenant_id,
            property_id: property.id,
            event_id: event.id,
            phone_number: property.owner_phone,
            call_type: callType,
            status: 'queued',
            template_vars: templateVars,
          })
          .select('*')
          .single();

        if (callRow) {
          const result = await dispatchCall({
            phoneNumber: property.owner_phone,
            assistantName: callTypeToAssistant(callType),
            templateVars,
            callRecord: callRow as CallRecord,
          });
          if (result.status === 'in_progress') callsDispatched++;
        }
      }

      if (property.tenant_id) {
        const list = tenantAffected.get(property.tenant_id) ?? [];
        list.push({ propertyId: property.id, severity });
        tenantAffected.set(property.tenant_id, list);
      }
    } catch (err) {
      logger.error({ err, propertyId: property.id }, 'property processing failed');
    }
  }

  // Tenant webhooks: one event.detected per affected tenant.
  for (const [tenantId, properties] of tenantAffected) {
    await dispatchTenantWebhooks(tenantId, 'event.detected', {
      event: {
        id: event.id,
        source: event.source,
        type: event.event_type,
        magnitude: event.magnitude,
        lat: event.lat,
        lng: event.lng,
        radiusMiles: event.radius_miles,
        title: normalized.title,
      },
      affectedProperties: properties,
    });
  }

  logger.info(
    {
      event: event.id,
      title: normalized.title,
      affected: affected.length,
      callsDispatched,
    },
    'event processed',
  );

  return {
    inserted: true,
    duplicate: false,
    affectedProperties: affected.length,
    callsDispatched,
  };
}

async function getTenantName(
  tenantId: string | null,
  cache: Map<string, string>,
): Promise<string> {
  if (!tenantId) return 'IRIS';
  const cached = cache.get(tenantId);
  if (cached) return cached;
  const { data } = await getSupabase()
    .from('tenants')
    .select('name')
    .eq('id', tenantId)
    .maybeSingle();
  const name = (data as Tenant | null)?.name ?? 'IRIS';
  cache.set(tenantId, name);
  return name;
}
