import type { IncomingMessage, ServerResponse } from 'node:http';
import { config, logger } from '@iris/api';
import { runAgentTick } from '@iris/agents';

/**
 * Vercel Cron target (vercel.json routes /api/v1/internal/agent-tick here,
 * every minute). Vercel sends `Authorization: Bearer ${CRON_SECRET}` when the
 * CRON_SECRET env var is set; we also accept the x-cron-secret header for
 * manual triggers.
 */
export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const auth = req.headers.authorization ?? '';
  const headerSecret = req.headers['x-cron-secret'];
  const provided = auth.replace(/^Bearer\s+/i, '') || (typeof headerSecret === 'string' ? headerSecret : '');

  if (!config.cronSecret || provided !== config.cronSecret) {
    res.statusCode = 401;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: { code: 'unauthorized', message: 'Invalid cron secret' } }));
    return;
  }

  if (!config.enableAgentWorker) {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ran: false, note: 'ENABLE_AGENT_WORKER=false' }));
    return;
  }

  try {
    const summary = await runAgentTick();
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ran: true, summary }));
  } catch (err) {
    logger.error({ err }, 'agent tick failed');
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: { code: 'internal_error', message: 'agent tick failed' } }));
  }
}
