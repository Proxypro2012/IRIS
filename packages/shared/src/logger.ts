import pino from 'pino';
import { isProduction } from './env';

/**
 * Structured logger. JSON lines in production (for log drains), pretty-printed
 * in development. There is intentionally no console.* anywhere in IRIS server
 * code — everything routes through here.
 */
export function createLogger(name: string): pino.Logger {
  const prod = isProduction();
  return pino({
    name,
    level: process.env.LOG_LEVEL ?? (prod ? 'info' : 'debug'),
    ...(prod
      ? {}
      : {
          transport: {
            target: 'pino-pretty',
            options: { colorize: true, translateTime: 'HH:MM:ss', ignore: 'pid,hostname' },
          },
        }),
  });
}

export type Logger = pino.Logger;
