import crypto from 'node:crypto';
import type { WebhookEndpoint, WebhookEventType } from '@iris/shared';
import { logger } from '../config';
import { getSupabase } from '../supabase';

/**
 * Tenant webhook fan-out. Fire-and-forget with bounded retry (3 attempts,
 * exponential backoff). Payloads are HMAC-SHA256 signed with the endpoint's
 * secret in the `X-IRIS-Signature` header.
 */

const MAX_ATTEMPTS = 3;

async function deliver(endpoint: WebhookEndpoint, body: string): Promise<void> {
  const signature = crypto.createHmac('sha256', endpoint.secret).update(body).digest('hex');
  let lastStatus = 'failed';
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const res = await fetch(endpoint.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-IRIS-Signature': `sha256=${signature}`,
          'X-IRIS-Delivery-Attempt': String(attempt),
        },
        body,
        signal: AbortSignal.timeout(10_000),
      });
      lastStatus = `${res.status} ${res.statusText}`.trim();
      if (res.ok) break;
    } catch (err) {
      lastStatus = 'connection error';
      logger.warn({ err, url: endpoint.url, attempt }, 'webhook delivery attempt failed');
    }
    if (attempt < MAX_ATTEMPTS) {
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
  await getSupabase()
    .from('webhooks')
    .update({ last_delivery_status: lastStatus, last_delivery_at: new Date().toISOString() })
    .eq('id', endpoint.id);
}

/** Fan an event out to every tenant webhook subscribed to its type. */
export async function dispatchTenantWebhooks(
  tenantId: string,
  eventType: WebhookEventType,
  payload: unknown,
): Promise<void> {
  const { data: endpoints } = await getSupabase()
    .from('webhooks')
    .select('*')
    .eq('tenant_id', tenantId)
    .contains('events', [eventType]);

  if (!endpoints || endpoints.length === 0) return;

  const body = JSON.stringify({
    type: eventType,
    createdAt: new Date().toISOString(),
    data: payload,
  });

  // Fire-and-forget: never block the request path on tenant endpoints.
  void Promise.allSettled((endpoints as WebhookEndpoint[]).map((e) => deliver(e, body)));
}
