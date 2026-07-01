#!/usr/bin/env node
// Applies supabase/migrations/*.sql (and seed.sql with --seed) against the
// Postgres connection in SUPABASE_DB_URL. All migrations are idempotent, so
// re-running is safe. Loads .env.final from the repo root.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// Minimal .env.final loader (no dotenv dep at root).
const envPath = join(root, '.env.final');
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const match = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (match && !(match[1] in process.env)) {
      process.env[match[1]] = match[2];
    }
  }
}

const dbUrl = process.env.SUPABASE_DB_URL;
if (!dbUrl) {
  console.error(
    'SUPABASE_DB_URL is not set.\n' +
      'Find it in Supabase → Project Settings → Database → Connection string (URI),\n' +
      'add it to .env.final, then re-run. Alternatively paste the SQL from\n' +
      'supabase/migrations/ into the Supabase SQL editor.',
  );
  process.exit(1);
}

const client = new pg.Client({ connectionString: dbUrl });
await client.connect();

try {
  const migrationsDir = join(root, 'supabase/migrations');
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const file of files) {
    console.error(`applying ${file}…`);
    await client.query(readFileSync(join(migrationsDir, file), 'utf8'));
  }

  if (process.argv.includes('--seed')) {
    console.error('applying seed.sql…');
    await client.query(readFileSync(join(root, 'supabase/seed.sql'), 'utf8'));
  }

  console.error('done.');
} finally {
  await client.end();
}
