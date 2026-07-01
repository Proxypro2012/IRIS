import cors from 'cors';
import express, { type Express, type Request } from 'express';
import { config, logger } from './config';
import { errorHandler, unauthorized } from './errors';
import { authMiddleware } from './middleware/auth';
import { apiRateLimiter } from './middleware/rateLimit';
import { usageMiddleware } from './middleware/usage';
import { callsRouter } from './routes/calls';
import { damageRouter } from './routes/damage';
import { eventsRouter } from './routes/events';
import { propertiesRouter } from './routes/properties';
import { riskRouter } from './routes/risk';
import { usageRouter } from './routes/usage';
import { vapiWebhookRouter } from './routes/vapiWebhook';
import { webhooksRouter } from './routes/webhooks';

export interface AppOptions {
  /** Injected by the cron entrypoint; runs one autonomous-agent polling pass. */
  runAgentTick?: () => Promise<unknown>;
}

export function createApp(options: AppOptions = {}): Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    cors({
      origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
        if (!origin || config.allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(null, false);
        }
      },
      credentials: true,
    }),
  );

  // Capture the raw body for webhook HMAC verification.
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: Buffer }).rawBody = buf;
      },
    }),
  );

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'iris-api', time: new Date().toISOString() });
  });

  // Provider webhooks — signature-authenticated, no tenant key.
  app.use('/api/v1/webhooks', vapiWebhookRouter);

  // Internal cron trigger — protected by CRON_SECRET.
  app.post('/api/v1/internal/agent-tick', (req, res, next) => {
    const provided =
      req.headers['x-cron-secret'] ??
      (typeof req.headers.authorization === 'string'
        ? req.headers.authorization.replace(/^Bearer\s+/i, '')
        : undefined);
    if (!config.cronSecret || provided !== config.cronSecret) {
      next(unauthorized('Invalid cron secret'));
      return;
    }
    if (!options.runAgentTick) {
      res.status(200).json({
        ran: false,
        note: 'Agent tick handled by the dedicated worker/cron function in this deployment.',
      });
      return;
    }
    options
      .runAgentTick()
      .then((summary) => res.json({ ran: true, summary }))
      .catch(next);
  });

  // Tenant-authenticated API surface.
  const v1 = express.Router();
  v1.use(authMiddleware, apiRateLimiter, usageMiddleware);
  v1.use('/risk', riskRouter);
  v1.use('/properties', propertiesRouter);
  v1.use('/calls', callsRouter);
  v1.use('/events', eventsRouter);
  v1.use('/webhooks', webhooksRouter);
  v1.use('/usage', usageRouter);
  v1.use('/damage', damageRouter);
  app.use('/api/v1', v1);

  app.use((_req, res) => {
    res.status(404).json({ error: { code: 'not_found', message: 'Route not found' } });
  });
  app.use(errorHandler);

  logger.debug('express app assembled');
  return app;
}
