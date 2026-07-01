import { envFlag, envInt, loadEnv, optionalEnv, requireEnv } from '@iris/shared/env';
import { createLogger, type Logger } from '@iris/shared/logger';

loadEnv();

export const logger: Logger = createLogger('iris-api');

/**
 * Central runtime configuration. Required vars (Supabase) crash loudly at
 * startup; everything else degrades gracefully with a logged warning.
 */
export const config = {
  supabaseUrl: requireEnv('SUPABASE_URL', 'Supabase project URL — core database'),
  supabaseServiceRoleKey: requireEnv(
    'SUPABASE_SERVICE_ROLE_KEY',
    'Supabase service-role key — server-side database access',
  ),

  anthropicApiKey: optionalEnv('ANTHROPIC_API_KEY'),
  vapiApiKey: optionalEnv('VAPI_API_KEY'),
  vapiPhoneNumberId: optionalEnv('VAPI_PHONE_NUMBER_ID'),
  vapiWebhookSecret: optionalEnv('VAPI_WEBHOOK_SECRET'),
  cronSecret: optionalEnv('CRON_SECRET'),

  enablePhoneCalls: envFlag('ENABLE_PHONE_CALLS', true),
  enableCalfireMonitor: envFlag('ENABLE_CALFIRE_MONITOR', false),
  enableAgentWorker: envFlag('ENABLE_AGENT_WORKER', true),

  starterRateLimitPerMin: envInt('STARTER_RATE_LIMIT_PER_MIN', 100),
  growthRateLimitPerMin: envInt('GROWTH_RATE_LIMIT_PER_MIN', 1000),

  allowedOrigins: (optionalEnv('ALLOWED_ORIGINS') ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),

  port: envInt('PORT', 3000),
} as const;

if (!config.anthropicApiKey) {
  logger.warn(
    'ANTHROPIC_API_KEY is not set — damage analysis and agent intelligence are disabled.',
  );
}
if (!config.vapiApiKey) {
  logger.warn(
    'VAPI_API_KEY is not set — phone calls will queue as pending_provider and retry when configured.',
  );
}
