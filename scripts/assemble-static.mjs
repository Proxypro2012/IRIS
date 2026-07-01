// Assembles the unified Vercel static output:
//   apps/web/dist            ← landing page (root)
//   apps/web/dist/dashboard  ← dashboard SPA (built with base /dashboard/)
//   apps/web/dist/docs       ← static API reference
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const webDist = join(root, 'apps/web/dist');

if (!existsSync(webDist)) {
  console.error('apps/web/dist missing — run pnpm build first');
  process.exit(1);
}

const dashboardDist = join(root, 'apps/dashboard/dist');
if (existsSync(dashboardDist)) {
  cpSync(dashboardDist, join(webDist, 'dashboard'), { recursive: true });
}

const docsDist = join(root, 'apps/docs/dist');
if (existsSync(docsDist)) {
  mkdirSync(join(webDist, 'docs'), { recursive: true });
  cpSync(join(docsDist, 'index.html'), join(webDist, 'docs/index.html'));
}

console.error('static output assembled at apps/web/dist');
