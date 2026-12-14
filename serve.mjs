// Minimal static server for local preview (ES modules and fetch need http://, not file://).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const ROOT = process.cwd();
const PORT = Number(process.env.PORT) || 5173;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };

function resolvePath(url) {
  const path = normalize(decodeURIComponent(new URL(url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  return join(ROOT, path || 'index.html');
}

createServer(async (req, res) => {
  const file = resolvePath(req.url);
  if (!file.startsWith(ROOT)) return res.writeHead(403).end();
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(PORT, () => console.log(`La Pluma menu on http://localhost:${PORT}`));
