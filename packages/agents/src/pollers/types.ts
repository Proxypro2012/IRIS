import type { NormalizedEvent } from '@iris/shared';

export interface IDisasterPoller {
  source: string;
  pollIntervalMs: number;
  poll(): Promise<NormalizedEvent[]>;
}

export async function fetchJson<T>(url: string, timeoutMs = 15_000): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'IRIS-Disaster-Agent/1.0 (disaster-intelligence; ops@iris.ai)',
        Accept: 'application/geo+json, application/json',
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
