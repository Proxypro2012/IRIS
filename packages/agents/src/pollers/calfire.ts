import type { NormalizedEvent } from '@iris/shared';
import { fetchJson, type IDisasterPoller } from './types';

interface CalFireIncident {
  Name: string;
  Latitude: number;
  Longitude: number;
  AcresBurned: number | null;
  PercentContained: number | null;
  IsActive: boolean;
  Started: string;
  Url?: string;
  UniqueId: string;
}

/**
 * CAL FIRE active incident feed. Affected radius approximated from fire size:
 * radius(mi) ≈ sqrt(acres/640/π) (area→circle) with a 5mi evacuation buffer.
 */
export class CalFirePoller implements IDisasterPoller {
  source = 'calfire';
  pollIntervalMs = 300_000;

  private feedUrl =
    'https://incidents.fire.ca.gov/umbraco/api/IncidentApi/List?inactive=false';

  async poll(): Promise<NormalizedEvent[]> {
    const incidents = await fetchJson<CalFireIncident[]>(this.feedUrl);
    if (!Array.isArray(incidents)) return [];

    const events: NormalizedEvent[] = [];
    for (const incident of incidents) {
      if (!incident.IsActive) continue;
      if (typeof incident.Latitude !== 'number' || typeof incident.Longitude !== 'number') continue;
      const acres = incident.AcresBurned ?? 0;
      const fireRadius = Math.sqrt(acres / 640 / Math.PI);
      events.push({
        source: 'calfire',
        eventType: 'wildfire',
        lat: incident.Latitude,
        lng: incident.Longitude,
        radiusMiles: Math.max(5, fireRadius + 5),
        severity: `${acres.toLocaleString()} acres, ${incident.PercentContained ?? 0}% contained`,
        title: /fire\s*$/i.test(incident.Name.trim())
          ? incident.Name.trim()
          : `${incident.Name.trim()} Fire`,
        url: incident.Url,
        detectedAt: incident.Started ? new Date(incident.Started) : new Date(),
        raw: incident,
      });
    }
    return events;
  }
}
