import { config, ensureAssistants, logger } from '@iris/api';
import { buildPollers } from './tick';
import { processEvent } from './pipeline';
import { retryPendingCalls } from '@iris/api';

export { runAgentTick, buildPollers, type TickSummary } from './tick';
export { processEvent, classifySeverity, type ProcessSummary } from './pipeline';
export { reasonAndAct, findNearestShelters, extractClaimFromTranscript } from './intelligence';

/**
 * Long-running worker entrypoint. Each poller runs on its own interval
 * (USGS 60s, NWS 90s, NOAA 120s, CAL FIRE 300s); pending-call retries run
 * every 5 minutes. Started via `pnpm --filter @iris/agents dev|start`.
 */
function main(): void {
  if (!config.enableAgentWorker) {
    logger.warn('ENABLE_AGENT_WORKER=false — autonomous monitoring disabled; worker idle.');
    return;
  }

  void ensureAssistants();

  const pollers = buildPollers();
  logger.info(
    { pollers: pollers.map((p) => `${p.source}@${p.pollIntervalMs / 1000}s`) },
    'IRIS agent worker started',
  );

  for (const poller of pollers) {
    const run = async (): Promise<void> => {
      try {
        const events = await poller.poll();
        for (const event of events) {
          await processEvent(event);
        }
      } catch (err) {
        logger.error({ err, source: poller.source }, 'poller pass failed');
      }
    };
    void run();
    setInterval(() => void run(), poller.pollIntervalMs);
  }

  setInterval(() => {
    retryPendingCalls().catch((err) => logger.error({ err }, 'call retry pass failed'));
  }, 5 * 60 * 1000);
}

// Run the loop only when executed directly (not when imported by the cron fn).
if (require.main === module) {
  main();
}
