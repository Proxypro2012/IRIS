import type { NormalizedEvent } from '@iris/shared';
import { earthquakeRadiusMiles } from '@iris/shared';
import { fetchJson, type IDisasterPoller } from './types';

interface UsgsFeature {
  id: string;
  properties: {
    mag: number | null;
    place: string | null;
    time: number;
    url: string;
    title: string;
  };
  geometry: { coordinates: [number, number, number] };
}

interface UsgsFeed {
  features: UsgsFeature[];
}

/**
 * USGS significant earthquakes, past hour. Normalizes M>=3.0 events with a
 * magnitude-derived affected radius (M3=15mi … M7=250mi).
 */
export class UsgsPoller implements IDisasterPoller {
  source = 'usgs';
  pollIntervalMs = 60_000;

  private feedUrl =
    'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/significant_hour.geojson';

  async poll(): Promise<NormalizedEvent[]> {
    const feed = await fetchJson<UsgsFeed>(this.feedUrl);
    if (!feed?.features) return [];

    const events: NormalizedEvent[] = [];
    for (const feature of feed.features) {
      const mag = feature.properties.mag;
      if (mag == null || mag < 3.0) continue;
      const [lng, lat] = feature.geometry.coordinates;
      if (typeof lat !== 'number' || typeof lng !== 'number') continue;
      events.push({
        source: 'usgs',
        eventType: 'earthquake',
        lat,
        lng,
        radiusMiles: earthquakeRadiusMiles(mag),
        magnitude: mag,
        title: feature.properties.title,
        url: feature.properties.url,
        detectedAt: new Date(feature.properties.time),
        raw: feature,
      });
    }
    return events;
  }
}
