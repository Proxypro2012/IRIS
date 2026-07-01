import type { NextFunction, Request, Response } from 'express';
import { logger } from '../config';
import { getSupabase } from '../supabase';

/**
 * Increment the tenant's monthly API call counter after each successful
 * (2xx) request. Fire-and-forget: usage accounting must never fail a request.
 */
export function usageMiddleware(req: Request, res: Response, next: NextFunction): void {
  res.on('finish', () => {
    const tenant = req.tenant;
    if (!tenant || res.statusCode >= 400) return;
    getSupabase()
      .rpc('increment_api_calls', { p_tenant_id: tenant.id, p_count: 1 })
      .then(({ error }) => {
        if (error) logger.warn({ error, tenantId: tenant.id }, 'usage increment failed');
      });
  });
  next();
}
