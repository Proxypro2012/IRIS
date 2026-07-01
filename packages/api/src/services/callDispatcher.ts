import type { CallRecord, IrisAssistant } from '@iris/shared';
import { isE164 } from '@iris/shared';
import { config, logger } from '../config';
import { getSupabase } from '../supabase';
import { getAssistantId, vapiFetch } from './vapiAssistants';

export interface DispatchParams {
  phoneNumber: string; // E.164
  assistantName: IrisAssistant;
  templateVars: Record<string, string>;
  callRecord: CallRecord; // pre-inserted Supabase row
}

export interface DispatchResult {
  vapiCallId: string | null;
  status: 'in_progress' | 'pending_provider' | 'failed';
  reason?: string;
}

/**
 * Dispatch an outbound AI phone call through VAPI.
 *
 * Graceful degradation:
 *  - ENABLE_PHONE_CALLS=false → dry-run: log, mark completed-equivalent queue state.
 *  - VAPI unconfigured/unreachable → status 'pending_provider'; the agent
 *    worker retries when the provider becomes available.
 */
export async function dispatchCall(params: DispatchParams): Promise<DispatchResult> {
  const supabase = getSupabase();

  if (!isE164(params.phoneNumber)) {
    await supabase
      .from('calls')
      .update({ status: 'failed' })
      .eq('id', params.callRecord.id);
    return { vapiCallId: null, status: 'failed', reason: 'phone number is not E.164' };
  }

  if (!config.enablePhoneCalls) {
    logger.info(
      { call: params.callRecord.id, phone: params.phoneNumber, assistant: params.assistantName },
      'DRY RUN — phone calls disabled, call left queued',
    );
    await supabase
      .from('calls')
      .update({ status: 'queued', template_vars: params.templateVars })
      .eq('id', params.callRecord.id);
    return { vapiCallId: null, status: 'pending_provider', reason: 'dry-run mode' };
  }

  if (!config.vapiApiKey || !config.vapiPhoneNumberId) {
    await supabase
      .from('calls')
      .update({ status: 'pending_provider', template_vars: params.templateVars })
      .eq('id', params.callRecord.id);
    return { vapiCallId: null, status: 'pending_provider', reason: 'phone agent unavailable' };
  }

  const assistantId = await getAssistantId(params.assistantName);
  if (!assistantId) {
    await supabase
      .from('calls')
      .update({ status: 'pending_provider', template_vars: params.templateVars })
      .eq('id', params.callRecord.id);
    return { vapiCallId: null, status: 'pending_provider', reason: 'assistant not provisioned' };
  }

  try {
    const call = await vapiFetch<{ id: string }>('/call/phone', {
      method: 'POST',
      body: JSON.stringify({
        phoneNumberId: config.vapiPhoneNumberId,
        assistantId,
        customer: { number: params.phoneNumber },
        assistantOverrides: {
          variableValues: params.templateVars,
          metadata: { irisCallId: params.callRecord.id },
        },
      }),
    });

    await supabase
      .from('calls')
      .update({
        vapi_call_id: call.id,
        status: 'in_progress',
        started_at: new Date().toISOString(),
        template_vars: params.templateVars,
      })
      .eq('id', params.callRecord.id);

    logger.info({ call: params.callRecord.id, vapiCallId: call.id }, 'call dispatched');
    return { vapiCallId: call.id, status: 'in_progress' };
  } catch (err) {
    logger.error({ err, call: params.callRecord.id }, 'VAPI dispatch failed');
    await supabase
      .from('calls')
      .update({
        status: 'failed',
        next_retry_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        template_vars: params.templateVars,
      })
      .eq('id', params.callRecord.id);
    return { vapiCallId: null, status: 'failed', reason: String(err) };
  }
}

/** Retry calls that failed or queued while VAPI was unavailable (max 2 retries, 15min apart). */
export async function retryPendingCalls(): Promise<number> {
  const supabase = getSupabase();
  const now = new Date().toISOString();
  const { data: pending } = await supabase
    .from('calls')
    .select('*')
    .in('status', ['pending_provider', 'failed'])
    .lt('retry_count', 2)
    .or(`next_retry_at.is.null,next_retry_at.lte.${now}`)
    .limit(20);

  if (!pending || pending.length === 0) return 0;

  let retried = 0;
  for (const call of pending as CallRecord[]) {
    const assistantName = callTypeToAssistant(call.call_type);
    const templateVars =
      ((call as unknown as { template_vars: Record<string, string> | null }).template_vars) ?? {};
    await supabase
      .from('calls')
      .update({ retry_count: call.retry_count + 1 })
      .eq('id', call.id);
    const result = await dispatchCall({
      phoneNumber: call.phone_number,
      assistantName,
      templateVars,
      callRecord: call,
    });
    if (result.status === 'in_progress') retried++;
  }
  return retried;
}

export function callTypeToAssistant(callType: CallRecord['call_type']): IrisAssistant {
  switch (callType) {
    case 'emergency_alert':
      return 'iris-emergency-alert';
    case 'claims_intake':
      return 'iris-claims-intake';
    case 'check_in':
      return 'iris-check-in';
  }
}
