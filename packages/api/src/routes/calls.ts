import { Router } from 'express';
import type { CallRecord, CallType, Property } from '@iris/shared';
import { asyncHandler, badRequest, notFound } from '../errors';
import { callTypeToAssistant, dispatchCall } from '../services/callDispatcher';
import { getSupabase } from '../supabase';

export const callsRouter: Router = Router();

const CALL_TYPES: CallType[] = ['emergency_alert', 'claims_intake', 'check_in'];

/** POST /api/v1/calls/dispatch — manually trigger an AI call to a property. */
callsRouter.post(
  '/dispatch',
  asyncHandler(async (req, res) => {
    const tenant = req.tenant!;
    const body = (req.body ?? {}) as {
      propertyId?: string;
      callType?: CallType;
      context?: {
        eventType?: string;
        magnitude?: number;
        distanceMiles?: number;
        nearestShelter?: string;
        recipientName?: string;
        eventId?: string;
      };
    };

    if (!body.propertyId) throw badRequest('propertyId is required');
    if (!body.callType || !CALL_TYPES.includes(body.callType)) {
      throw badRequest(`callType must be one of ${CALL_TYPES.join(', ')}`);
    }

    const supabase = getSupabase();
    const { data: property } = await supabase
      .from('properties')
      .select('*')
      .eq('id', body.propertyId)
      .eq('tenant_id', tenant.id)
      .maybeSingle();
    if (!property) throw notFound('Property not found');
    const typedProperty = property as Property;
    if (!typedProperty.owner_phone) {
      throw badRequest('Property has no owner_phone on record');
    }

    const ctx = body.context ?? {};
    const templateVars: Record<string, string> = {
      tenantName: tenant.name,
      recipientName: ctx.recipientName ?? 'the property owner',
      propertyAddress: typedProperty.address ?? `${typedProperty.lat}, ${typedProperty.lng}`,
      eventType: ctx.eventType ?? 'emergency',
      severity: ctx.magnitude != null ? `magnitude ${ctx.magnitude}` : 'unknown',
      distanceMiles: ctx.distanceMiles != null ? String(ctx.distanceMiles) : 'an unknown number of',
      nearestShelter: ctx.nearestShelter ?? 'your local designated emergency shelter',
    };

    const { data: callRow, error } = await supabase
      .from('calls')
      .insert({
        tenant_id: tenant.id,
        property_id: typedProperty.id,
        event_id: ctx.eventId ?? null,
        phone_number: typedProperty.owner_phone,
        call_type: body.callType,
        status: 'queued',
        template_vars: templateVars,
      })
      .select('*')
      .single();
    if (error || !callRow) throw badRequest('Failed to create call record', error?.message);

    const result = await dispatchCall({
      phoneNumber: typedProperty.owner_phone,
      assistantName: callTypeToAssistant(body.callType),
      templateVars,
      callRecord: callRow as CallRecord,
    });

    res.status(202).json({
      callId: (callRow as CallRecord).id,
      vapiCallId: result.vapiCallId,
      status: result.status,
      ...(result.reason ? { note: result.reason } : {}),
    });
  }),
);

/** GET /api/v1/calls — list tenant calls. ?status&callType&limit&offset */
callsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const tenant = req.tenant!;
    const limit = Math.min(Number.parseInt(String(req.query.limit ?? '50'), 10) || 50, 200);
    const offset = Number.parseInt(String(req.query.offset ?? '0'), 10) || 0;

    let query = getSupabase()
      .from('calls')
      .select('*', { count: 'exact' })
      .eq('tenant_id', tenant.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    if (typeof req.query.status === 'string') query = query.eq('status', req.query.status);
    if (typeof req.query.callType === 'string') query = query.eq('call_type', req.query.callType);

    const { data, error, count } = await query;
    if (error) throw badRequest('Failed to list calls', error.message);
    res.json({ calls: data ?? [], total: count ?? 0, limit, offset });
  }),
);

/** GET /api/v1/calls/:callId — poll call status, transcript, structured output. */
callsRouter.get(
  '/:callId',
  asyncHandler(async (req, res) => {
    const tenant = req.tenant!;
    const { data } = await getSupabase()
      .from('calls')
      .select('*')
      .eq('id', req.params.callId)
      .eq('tenant_id', tenant.id)
      .maybeSingle();
    if (!data) throw notFound('Call not found');
    res.json(data);
  }),
);
