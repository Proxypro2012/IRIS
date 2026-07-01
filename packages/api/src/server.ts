import { createApp } from './app';
import { config, logger } from './config';
import { ensureAssistants } from './services/vapiAssistants';

const app = createApp();

app.listen(config.port, () => {
  logger.info({ port: config.port }, `IRIS API listening on http://localhost:${config.port}`);
  // Idempotent VAPI assistant provisioning; warns (does not crash) if VAPI is absent.
  void ensureAssistants();
});
