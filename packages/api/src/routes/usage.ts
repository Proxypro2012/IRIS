import { Router } from 'express';
import { PLAN_LIMITS } from '@iris/shared';
import { asyncHandler, badRequest } from '../errors';
import { getSupabase } from '../supabase';

export const usageRouter: Router = Router();

/** GET /api/v1/usage — current month usage + limit warnings (tenant scope). */
usageRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const tenant = req.tenant!;
    const limits = PLAN_LIMITS[tenant.plan];

    const monthStart = new Date();
    monthStart.setUTCDate(1);
    const { data: daily, error } = await getSupabase()
      .from('usage_daily')
      .select('day, api_calls, call_minutes')
      .eq('tenant_id', tenant.id)
      .gte('day', monthStart.toISOString().slice(0, 10))
      .order('day', { ascending: true });
    if (error) throw badRequest('Failed to load usage', error.message);

    const apiCallPct =
      limits.apiCallsPerMonth === Number.POSITIVE_INFINITY
        ? 0
        : (tenant.monthly_api_calls / limits.apiCallsPerMonth) * 100;
    const callMinutesPct =
      limits.callMinutesPerMonth === Number.POSITIVE_INFINITY
        ? 0
        : (tenant.monthly_call_minutes / limits.callMinutesPerMonth) * 100;

    const warnings: string[] = [];
    if (apiCallPct >= 80) {
      warnings.push(`API call usage at ${apiCallPct.toFixed(0)}% of your ${tenant.plan} plan.`);
    }
    if (callMinutesPct >= 80) {
      warnings.push(
        `Call minute usage at ${callMinutesPct.toFixed(0)}% of your ${tenant.plan} plan.`,
      );
    }

    res.json({
      plan: tenant.plan,
      monthlyApiCalls: tenant.monthly_api_calls,
      monthlyCallMinutes: tenant.monthly_call_minutes,
      limits: {
        apiCallsPerMonth: Number.isFinite(limits.apiCallsPerMonth)
          ? limits.apiCallsPerMonth
          : 'unlimited',
        callMinutesPerMonth: Number.isFinite(limits.callMinutesPerMonth)
          ? limits.callMinutesPerMonth
          : 'unlimited',
      },
      daily: daily ?? [],
      warnings,
    });
  }),
);
