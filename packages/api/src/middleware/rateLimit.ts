import rateLimit from 'express-rate-limit';
import { config } from '../config';

/**
 * Per-API-key rate limiting. Limits by plan:
 * starter 100/min, growth 1000/min (both configurable), enterprise 5000/min.
 */
export const apiRateLimiter = rateLimit({
  windowMs: 60_000,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.tenant?.api_key ?? req.ip ?? 'anonymous',
  limit: (req) => {
    switch (req.tenant?.plan) {
      case 'growth':
        return config.growthRateLimitPerMin;
      case 'enterprise':
        return 5000;
      default:
        return config.starterRateLimitPerMin;
    }
  },
  message: {
    error: {
      code: 'rate_limited',
      message: 'Rate limit exceeded for your plan. Retry after the indicated window.',
    },
  },
});
