import { createApp, ensureAssistants } from '@iris/api';

/**
 * Vercel serverless entrypoint for the entire IRIS API. Express apps are
 * (req, res) handlers, so the app itself is the function. Assistant
 * provisioning runs once per cold start (idempotent).
 */
const app: ReturnType<typeof createApp> = createApp();
void ensureAssistants();

export default app;
