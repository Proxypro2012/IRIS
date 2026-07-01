import { Router } from 'express';
import { isValidLatLng } from '@iris/shared';
import { asyncHandler, badRequest } from '../errors';
import { geocodeAddress, geocodeZip } from '../services/geocode';
import { getRiskProfile } from '../services/riskService';

export const riskRouter: Router = Router();

/**
 * POST /api/v1/risk
 * Body: { lat, lng } | { address } | { zip }, plus optional
 * { homeValue, carValue, ownershipType }.
 */
riskRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const body = (req.body ?? {}) as {
      lat?: number;
      lng?: number;
      address?: string;
      zip?: string;
      homeValue?: number;
      carValue?: number;
      ownershipType?: 'owner' | 'renter' | 'landlord';
    };

    let lat = body.lat;
    let lng = body.lng;
    let zip = body.zip;

    if (!isValidLatLng(lat, lng)) {
      if (typeof body.address === 'string' && body.address.trim()) {
        const geo = await geocodeAddress(body.address.trim());
        if (!geo) throw badRequest(`Could not geocode address: ${body.address}`);
        lat = geo.lat;
        lng = geo.lng;
        zip = zip ?? geo.zip;
      } else if (typeof body.zip === 'string' && /^\d{5}$/.test(body.zip.trim())) {
        const geo = await geocodeZip(body.zip.trim());
        if (!geo) throw badRequest(`Could not geocode ZIP: ${body.zip}`);
        lat = geo.lat;
        lng = geo.lng;
      } else {
        throw badRequest(
          'Provide { lat, lng }, { address }, or { zip } (5-digit US ZIP).',
        );
      }
    }

    const profile = await getRiskProfile(lat as number, lng as number, {
      zip,
      homeValue: body.homeValue,
      carValue: body.carValue,
      ownershipType: body.ownershipType,
    });

    res.json(profile);
  }),
);
