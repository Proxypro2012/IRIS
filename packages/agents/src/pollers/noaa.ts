import type { DisasterEventType, NormalizedEvent } from '@iris/shared';
import { polygonCentroid } from '@iris/shared';
import { fetchJson, type IDisasterPoller } from './types';

interface NwsAlertFeature {
  id: string;
  geometry: { type: string; coordinates: unknown } | null;
  properties: {
    event: string;
    headline?: string;
    severity?: string;
    urgency?: string;
    areaDesc?: string;
    effective?: string;
    affectedZones?: string[];
    ['@id']?: string;
  };
}

interface NwsAlertFeed {
  features: NwsAlertFeature[];
}

/** Map NWS event names onto the IRIS taxonomy. */
export function mapNwsEventType(event: string): DisasterEventType {
  const e = event.toLowerCase();
  if (e.includes('tornado')) return 'tornado';
  if (e.includes('hurricane') || e.includes('tropical storm')) return 'hurricane';
  if (e.includes('flood')) return 'flood';
  if (e.includes('fire')) return 'wildfire';
  if (e.includes('wind')) return 'extreme_wind';
  if (e.includes('winter') || e.includes('blizzard') || e.includes('ice')) return 'winter_storm';
  if (e.includes('heat')) return 'heat';
  if (e.includes('tsunami')) return 'tsunami';
  if (e.includes('thunderstorm') || e.includes('storm')) return 'severe_storm';
  return 'other';
}

/** Severity-based affected radius heuristic for area alerts. */
function alertRadiusMiles(eventType: DisasterEventType, severity?: string): number {
  const base: Partial<Record<DisasterEventType, number>> = {
    tornado: 25,
    hurricane: 150,
    flood: 40,
    wildfire: 25,
    extreme_wind: 60,
    winter_storm: 80,
    heat: 100,
    severe_storm: 50,
    tsunami: 30,
  };
  const radius = base[eventType] ?? 40;
  return severity === 'Extreme' ? radius * 1.5 : radius;
}

/** Extract a representative point from alert geometry (polygon centroid). */
export function alertCentroid(
  geometry: NwsAlertFeature['geometry'],
): { lat: number; lng: number } | null {
  if (!geometry) return null;
  if (geometry.type === 'Polygon') {
    const ring = (geometry.coordinates as Array<Array<[number, number]>>)[0];
    if (ring && ring.length > 0) return polygonCentroid(ring);
  }
  if (geometry.type === 'Point') {
    const [lng, lat] = geometry.coordinates as [number, number];
    return { lat, lng };
  }
  return null;
}

abstract class BaseNwsPoller implements IDisasterPoller {
  abstract source: string;
  abstract pollIntervalMs: number;
  protected abstract feedUrl: string;

  async poll(): Promise<NormalizedEvent[]> {
    const feed = await fetchJson<NwsAlertFeed>(this.feedUrl);
    if (!feed?.features) return [];

    const events: NormalizedEvent[] = [];
    for (const feature of feed.features) {
      const centroid = alertCentroid(feature.geometry) ?? (await this.zoneCentroid(feature));
      if (!centroid) continue;
      const eventType = mapNwsEventType(feature.properties.event);
      events.push({
        source: this.source as NormalizedEvent['source'],
        eventType,
        lat: centroid.lat,
        lng: centroid.lng,
        radiusMiles: alertRadiusMiles(eventType, feature.properties.severity),
        severity: feature.properties.severity,
        title: feature.properties.headline ?? feature.properties.event,
        url: feature.properties['@id'],
        detectedAt: feature.properties.effective
          ? new Date(feature.properties.effective)
          : new Date(),
        raw: feature,
      });
    }
    return events;
  }

  /** Fallback: geocode the first affected UGC zone's geometry centroid. */
  private async zoneCentroid(
    feature: NwsAlertFeature,
  ): Promise<{ lat: number; lng: number } | null> {
    const zoneUrl = feature.properties.affectedZones?.[0];
    if (!zoneUrl) return null;
    const zone = await fetchJson<{ geometry: NwsAlertFeature['geometry'] }>(zoneUrl, 8000);
    return zone ? alertCentroid(zone.geometry) : null;
  }
}

/** NOAA active alerts: immediate/expected urgency, all hazards. */
export class NoaaPoller extends BaseNwsPoller {
  override source = 'noaa';
  override pollIntervalMs = 120_000;
  protected feedUrl =
    'https://api.weather.gov/alerts/active?status=actual&message_type=alert&urgency=Immediate,Expected';
}

/** NWS severe weather: tornado / flash flood / hurricane / extreme wind warnings. */
export class NwsSevereWeatherPoller extends BaseNwsPoller {
  override source = 'nws';
  override pollIntervalMs = 90_000;
  protected feedUrl =
    'https://api.weather.gov/alerts/active?event=' +
    encodeURIComponent('Tornado Warning,Flash Flood Warning,Hurricane Warning,Extreme Wind Warning');
}
