import { Router } from 'express';
import { isE164, isValidLatLng } from '@iris/shared';
import { asyncHandler, badRequest, notFound } from '../errors';
import { geocodeAddress } from '../services/geocode';
import { getRiskProfile } from '../services/riskService';
import { getSupabase } from '../supabase';

export const propertiesRouter: Router = Router();

/** POST /api/v1/properties — register a property for continuous monitoring. */
propertiesRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const tenant = req.tenant!;
    const body = (req.body ?? {}) as {
      lat?: number;
      lng?: number;
      address?: string;
      zip?: string;
      ownerPhone?: string;
      homeValue?: number;
      carValue?: number;
      ownershipType?: 'owner' | 'renter' | 'landlord';
      metadata?: Record<string, unknown>;
    };

    let lat = body.lat;
    let lng = body.lng;
    if (!isValidLatLng(lat, lng)) {
      if (!body.address) throw badRequest('Provide lat/lng or an address.');
      const geo = await geocodeAddress(body.address);
      if (!geo) throw badRequest(`Could not geocode address: ${body.address}`);
      lat = geo.lat;
      lng = geo.lng;
    }
    if (body.ownerPhone && !isE164(body.ownerPhone)) {
      throw badRequest('ownerPhone must be E.164 format, e.g. +13105551234');
    }

    const profile = await getRiskProfile(lat as number, lng as number, {
      zip: body.zip,
      homeValue: body.homeValue,
      carValue: body.carValue,
      ownershipType: body.ownershipType,
    });

    const { data, error } = await getSupabase()
      .from('properties')
      .insert({
        tenant_id: tenant.id,
        lat,
        lng,
        address: body.address ?? null,
        zip: body.zip ?? null,
        owner_phone: body.ownerPhone ?? null,
        home_value: body.homeValue ?? null,
        car_value: body.carValue ?? null,
        ownership_type: body.ownershipType ?? 'owner',
        risk_score: profile.riskScore,
        metadata: body.metadata ?? {},
      })
      .select('id')
      .single();

    if (error || !data) throw badRequest('Failed to register property', error?.message);

    res.status(201).json({
      propertyId: data.id,
      riskScore: profile.riskScore,
      riskRating: profile.riskRating,
      monitoringActive: true,
    });
  }),
);

/** GET /api/v1/properties — list tenant properties. ?limit&offset&zip&riskMin */
propertiesRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const tenant = req.tenant!;
    const limit = Math.min(Number.parseInt(String(req.query.limit ?? '50'), 10) || 50, 200);
    const offset = Number.parseInt(String(req.query.offset ?? '0'), 10) || 0;

    let query = getSupabase()
      .from('properties')
      .select('*', { count: 'exact' })
      .eq('tenant_id', tenant.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (typeof req.query.zip === 'string') query = query.eq('zip', req.query.zip);
    if (typeof req.query.riskMin === 'string') {
      const riskMin = Number.parseFloat(req.query.riskMin);
      if (Number.isFinite(riskMin)) query = query.gte('risk_score', riskMin);
    }

    const { data, error, count } = await query;
    if (error) throw badRequest('Failed to list properties', error.message);

    res.json({ properties: data ?? [], total: count ?? 0, limit, offset });
  }),
);

/** GET /api/v1/properties/:id — property detail with risk + call/event history. */
propertiesRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const tenant = req.tenant!;
    const supabase = getSupabase();
    const { data: property } = await supabase
      .from('properties')
      .select('*')
      .eq('id', req.params.id)
      .eq('tenant_id', tenant.id)
      .maybeSingle();
    if (!property) throw notFound('Property not found');

    const { data: calls } = await supabase
      .from('calls')
      .select('id, call_type, status, duration_seconds, created_at')
      .eq('property_id', property.id)
      .order('created_at', { ascending: false })
      .limit(20);

    res.json({ property, calls: calls ?? [] });
  }),
);
