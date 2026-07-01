import crypto from 'node:crypto';
import { Router } from 'express';
import type { CallRecord } from '@iris/shared';
import { config, logger } from '../config';
import { asyncHandler, unauthorized } from '../errors';
import { dispatchTenantWebhooks } from '../services/webhookDispatcher';
import { getSupabase } from '../supabase';

/**
 * VAPI server-message webhook. No tenant API key — authenticated by signature
 * instead. Accepts either:
 *  - `x-vapi-signature`: HMAC-SHA256 of the raw body with VAPI_WEBHOOK_SECRET
 *  - `x-vapi-secret`: the shared secret verbatim (VAPI's default mechanism)
 * Unsigned requests are rejected with 401.
 */
export const vapiWebhookRouter: Router = Router();

function timingSafeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifySignature(req: { headers: Record<string, unknown>; rawBody?: Buffer }): boolean {
  const secret = config.vapiWebhookSecret;
  if (!secret) {
    logger.warn('VAPI_WEBHOOK_SECRET not set — rejecting webhook');
    return false;
  }
  const headerSecret = req.headers['x-vapi-secret'];
  if (typeof headerSecret === 'string' && timingSafeEqual(headerSecret, secret)) {
    return true;
  }
  const signature = req.headers['x-vapi-signature'];
  if (typeof signature === 'string' && req.rawBody) {
    const expected = crypto.createHmac('sha256', secret).update(req.rawBody).digest('hex');
    return timingSafeEqual(signature.replace(/^sha256=/, ''), expected);
  }
  return false;
}

/** Extract the JSON inside <claim>...</claim> from a transcript, if present. */
export function parseClaimBlock(transcript: string): Record<string, unknown> | null {
  const match = /<claim>([\s\S]*?)<\/claim>/.exec(transcript);
  if (!match || !match[1]) return null;
  try {
    return JSON.parse(match[1].trim()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

interface VapiMessage {
  type: string;
  call?: { id: string };
  status?: string;
  endedReason?: string;
  transcript?: string;
  artifact?: { transcript?: string; recordingUrl?: string };
  durationSeconds?: number;
  recordingUrl?: string;
}

vapiWebhookRouter.post(
  '/vapi',
  asyncHandler(async (req, res) => {
    const rawReq = req as typeof req & { rawBody?: Buffer };
    if (!verifySignature({ headers: req.headers as Record<string, unknown>, rawBody: rawReq.rawBody })) {
      throw unauthorized('Invalid VAPI webhook signature');
    }

    const message = ((req.body ?? {}) as { message?: VapiMessage }).message ?? (req.body as VapiMessage);
    const vapiCallId = message?.call?.id;
    if (!vapiCallId) {
      res.json({ received: true });
      return;
    }

    const supabase = getSupabase();
    const { data: callRow } = await supabase
      .from('calls')
      .select('*')
      .eq('vapi_call_id', vapiCallId)
      .maybeSingle();
    if (!callRow) {
      logger.warn({ vapiCallId, type: message.type }, 'webhook for unknown call');
      res.json({ received: true });
      return;
    }
    const call = callRow as CallRecord;

    switch (message.type) {
      case 'transcript': {
        if (message.transcript) {
          await supabase.from('calls').update({ transcript: message.transcript }).eq('id', call.id);
        }
        break;
      }

      case 'status-update': {
        if (message.status === 'in-progress') {
          await supabase
            .from('calls')
            .update({ status: 'in_progress', started_at: call.started_at ?? new Date().toISOString() })
            .eq('id', call.id);
        }
        break;
      }

      case 'end-of-call-report':
      case 'call-ended': {
        const transcript = message.artifact?.transcript ?? message.transcript ?? call.transcript ?? '';
        const duration = Math.round(message.durationSeconds ?? 0);
        const recordingUrl = message.artifact?.recordingUrl ?? message.recordingUrl ?? null;

        const failed =
          message.endedReason != null &&
          /failed|error|busy|no-answer|voicemail/.test(message.endedReason);

        const claim = call.call_type === 'claims_intake' ? parseClaimBlock(transcript) : null;

        await supabase
          .from('calls')
          .update({
            status: failed ? 'failed' : 'completed',
            duration_seconds: duration || null,
            transcript: transcript || null,
            structured_output: claim ?? call.structured_output,
            recording_url: recordingUrl,
            ended_at: new Date().toISOString(),
            ...(failed
              ? { next_retry_at: new Date(Date.now() + 15 * 60 * 1000).toISOString() }
              : {}),
          })
          .eq('id', call.id);

        if (!failed && call.tenant_id) {
          if (duration > 0) {
            await supabase.rpc('increment_call_minutes', {
              p_tenant_id: call.tenant_id,
              p_minutes: Math.max(1, Math.ceil(duration / 60)),
            });
          }
          await dispatchTenantWebhooks(call.tenant_id, 'call.completed', {
            callId: call.id,
            callType: call.call_type,
            durationSeconds: duration,
          });
          if (claim) {
            await dispatchTenantWebhooks(call.tenant_id, 'claim.filed', {
              callId: call.id,
              claim,
            });
          }
        }
        break;
      }

      case 'call-failed': {
        await supabase
          .from('calls')
          .update({
            status: 'failed',
            ended_at: new Date().toISOString(),
            next_retry_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
          })
          .eq('id', call.id);
        break;
      }

      default:
        logger.debug({ type: message.type }, 'unhandled VAPI webhook type');
    }

    res.json({ received: true });
  }),
);
