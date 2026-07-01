import { Router } from 'express';
import { haversineMiles, isValidLatLng } from '@iris/shared';
import type { DisasterEvent } from '@iris/shared';
import { asyncHandler, badRequest } from '../errors';
import { getSupabase } from '../supabase';

export const eventsRouter: Router = Router();

/** GET /api/v1/events — recent events. ?source&type&since&lat&lng&radius_miles */
eventsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const limit = Math.min(Number.parseInt(String(req.query.limit ?? '100'), 10) || 100, 500);

    let query = getSupabase()
      .from('events')
      .select('*')
      .order('detected_at', { ascending: false })
      .limit(limit);

    if (typeof req.query.source === 'string') query = query.eq('source', req.query.source);
    if (typeof req.query.type === 'string') query = query.eq('event_type', req.query.type);
    if (typeof req.query.since === 'string') {
      const since = new Date(req.query.since);
      if (Number.isNaN(since.getTime())) throw badRequest('since must be an ISO timestamp');
      query = query.gte('detected_at', since.toISOString());
    }

    const { data, error } = await query;
    if (error) throw badRequest('Failed to list events', error.message);

    let events = (data ?? []) as DisasterEvent[];

    // Optional radius filter, computed in-app.
    const lat = Number.parseFloat(String(req.query.lat ?? ''));
    const lng = Number.parseFloat(String(req.query.lng ?? ''));
    const radius = Number.parseFloat(String(req.query.radius_miles ?? ''));
    if (isValidLatLng(lat, lng) && Number.isFinite(radius)) {
      events = events.filter((e) => haversineMiles(lat, lng, e.lat, e.lng) <= radius);
    }

    res.json({ events });
  }),
);
