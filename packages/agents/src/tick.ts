import { config, logger, retryPendingCalls } from '@iris/api';
import { CalFirePoller } from './pollers/calfire';
import { NoaaPoller, NwsSevereWeatherPoller } from './pollers/noaa';
import type { IDisasterPoller } from './pollers/types';
import { UsgsPoller } from './pollers/usgs';
import { processEvent } from './pipeline';

export interface TickSummary {
  polled: string[];
  eventsSeen: number;
  eventsProcessed: number;
  callsDispatched: number;
  callsRetried: number;
}

export function buildPollers(): IDisasterPoller[] {
  const pollers: IDisasterPoller[] = [
    new UsgsPoller(),
    new NoaaPoller(),
    new NwsSevereWeatherPoller(),
  ];
  if (config.enableCalfireMonitor) pollers.push(new CalFirePoller());
  return pollers;
}

/**
 * One full monitoring pass: poll every feed, run the processing pipeline on
 * each normalized event, then retry calls stranded by provider outages.
 * Used by both the Vercel cron endpoint and the long-running worker loop.
 */
export async function runAgentTick(pollers?: IDisasterPoller[]): Promise<TickSummary> {
  const active = pollers ?? buildPollers();
  const summary: TickSummary = {
    polled: active.map((p) => p.source),
    eventsSeen: 0,
    eventsProcessed: 0,
    callsDispatched: 0,
    callsRetried: 0,
  };

  const results = await Promise.allSettled(active.map((poller) => poller.poll()));
  for (const [i, result] of results.entries()) {
    if (result.status === 'rejected') {
      logger.warn({ source: active[i]?.source, err: result.reason }, 'poller failed');
      continue;
    }
    summary.eventsSeen += result.value.length;
    for (const event of result.value) {
      const processed = await processEvent(event);
      if (processed.inserted) {
        summary.eventsProcessed++;
        summary.callsDispatched += processed.callsDispatched;
      }
    }
  }

  summary.callsRetried = await retryPendingCalls();
  logger.info(summary, 'agent tick complete');
  return summary;
}
