import { Router } from 'express';
import type { WebhookEventType } from '@iris/shared';
import { asyncHandler, badRequest, notFound } from '../errors';
import { getSupabase } from '../supabase';

export const webhooksRouter: Router = Router();

const VALID_EVENTS: WebhookEventType[] = ['event.detected', 'call.completed', 'claim.filed'];

/** POST /api/v1/webhooks — register a webhook URL. Secret is returned once. */
webhooksRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const tenant = req.tenant!;
    const body = (req.body ?? {}) as { url?: string; events?: WebhookEventType[] };

    if (!body.url || !/^https?:\/\//.test(body.url)) {
      throw badRequest('url must be a valid http(s) URL');
    }
    const events = (body.events ?? VALID_EVENTS).filter((e) => VALID_EVENTS.includes(e));
    if (events.length === 0) {
      throw badRequest(`events must include at least one of ${VALID_EVENTS.join(', ')}`);
    }

    const { data, error } = await getSupabase()
      .from('webhooks')
      .insert({ tenant_id: tenant.id, url: body.url, events })
      .select('id, url, events, secret, created_at')
      .single();
    if (error || !data) throw badRequest('Failed to register webhook', error?.message);

    res.status(201).json(data);
  }),
);

/** GET /api/v1/webhooks — list registered webhooks (secret omitted). */
webhooksRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const tenant = req.tenant!;
    const { data, error } = await getSupabase()
      .from('webhooks')
      .select('id, url, events, last_delivery_status, last_delivery_at, created_at')
      .eq('tenant_id', tenant.id)
      .order('created_at', { ascending: false });
    if (error) throw badRequest('Failed to list webhooks', error.message);
    res.json({ webhooks: data ?? [] });
  }),
);

/** DELETE /api/v1/webhooks/:id */
webhooksRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const tenant = req.tenant!;
    const { data, error } = await getSupabase()
      .from('webhooks')
      .delete()
      .eq('id', req.params.id)
      .eq('tenant_id', tenant.id)
      .select('id');
    if (error) throw badRequest('Failed to delete webhook', error.message);
    if (!data || data.length === 0) throw notFound('Webhook not found');
    res.status(204).end();
  }),
);
