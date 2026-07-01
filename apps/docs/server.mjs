// Tiny static server for local docs preview (pnpm --filter @iris/docs dev).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(fileURLToPath(import.meta.url));
const port = 5175;

createServer(async (_req, res) => {
  const html = await readFile(join(root, 'index.html'));
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}).listen(port, () => {
  process.stdout.write(`IRIS docs at http://localhost:${port}\n`);
});
