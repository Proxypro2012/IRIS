import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

/**
 * Loads `.env.final` from the repository root (walking up from cwd), then
 * exposes typed, guarded accessors. Required vars crash loudly; optional vars
 * log a warning via the caller and degrade gracefully.
 */

let loaded = false;

export function loadEnv(): void {
  if (loaded) return;
  loaded = true;
  let dir = process.cwd();
  for (let i = 0; i < 6; i++) {
    const candidate = path.join(dir, '.env.final');
    if (fs.existsSync(candidate)) {
      dotenv.config({ path: candidate });
      return;
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  // No .env.final found — fall back to process env (e.g. Vercel-injected vars).
  dotenv.config();
}

export class MissingEnvError extends Error {
  constructor(name: string, purpose: string) {
    super(
      `Missing required environment variable ${name} (${purpose}). ` +
        `Add it to .env.final — see .env.final.example for documentation.`,
    );
    this.name = 'MissingEnvError';
  }
}

export function requireEnv(name: string, purpose: string): string {
  loadEnv();
  const value = process.env[name];
  if (!value || value.trim() === '') {
    throw new MissingEnvError(name, purpose);
  }
  return value;
}

export function optionalEnv(name: string): string | undefined {
  loadEnv();
  const value = process.env[name];
  return value && value.trim() !== '' ? value : undefined;
}

export function envFlag(name: string, defaultValue: boolean): boolean {
  const raw = optionalEnv(name);
  if (raw === undefined) return defaultValue;
  return raw === 'true' || raw === '1' || raw === 'yes';
}

export function envInt(name: string, defaultValue: number): number {
  const raw = optionalEnv(name);
  if (raw === undefined) return defaultValue;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : defaultValue;
}

export function isProduction(): boolean {
  loadEnv();
  return process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production';
}
