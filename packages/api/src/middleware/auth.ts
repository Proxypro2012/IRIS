import type { NextFunction, Request, Response } from 'express';
import type { Tenant } from '@iris/shared';
import { unauthorized } from '../errors';
import { getSupabase } from '../supabase';

declare module 'express-serve-static-core' {
  interface Request {
    tenant?: Tenant;
  }
}

/** Validate `Authorization: Bearer <api_key>` against the tenants table. */
export async function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const header = req.headers.authorization ?? '';
    const match = /^Bearer\s+(.+)$/i.exec(header);
    if (!match || !match[1]) {
      next(unauthorized());
      return;
    }
    const apiKey = match[1].trim();

    const { data, error } = await getSupabase()
      .from('tenants')
      .select('*')
      .eq('api_key', apiKey)
      .maybeSingle();

    if (error || !data) {
      next(unauthorized());
      return;
    }
    req.tenant = data as Tenant;
    next();
  } catch (err) {
    next(err);
  }
}
