// Minimal static server for local preview (ES modules and fetch need http://, not file://).
// Also serves the admin API the same way api/menu.js does on Vercel, but on local files:
// GET /api/menu → { menu, sha: null }; PUT /api/menu ← { menu } overwrites menu.json. Writes only come
// from this computer (no password here), so nobody on the café's Wi-Fi can change prices.
import { createServer } from 'node:http';
import { readFile, writeFile, rename } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { validateMenu } from './src/menu-admin.js';

const ROOT = process.cwd();
const PORT = Number(process.env.PORT) || 5173;
const MENU_FILE = join(ROOT, 'menu.json');
const MAX_BODY = 2 * 1024 * 1024;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };

function resolvePath(url) {
  const path = normalize(decodeURIComponent(new URL(url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  return join(ROOT, path || 'index.html');
}

const isLocal = req => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);

const sendJSON = (res, status, data) =>
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(data));

async function readBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw new Error('too large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function saveMenu(req, res) {
  if (!isLocal(req)) return sendJSON(res, 403, { errors: ['Solo se puede editar desde esta computadora.'] });
  let menu;
  try { ({ menu } = JSON.parse(await readBody(req))); } catch { return sendJSON(res, 400, { errors: ['JSON inválido.'] }); }
  const errors = validateMenu(menu);
  if (errors.length) return sendJSON(res, 422, { errors });
  // Write to a temp file and rename, so a crash mid-write never leaves a half-written menu.json.
  const tmp = MENU_FILE + '.tmp';
  await writeFile(tmp, JSON.stringify(menu, null, 2) + '\n', 'utf8');
  await rename(tmp, MENU_FILE);
  sendJSON(res, 200, { ok: true, sha: null });
}

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://x');
  if (pathname === '/api/login') {
    if (req.method !== 'POST') return res.writeHead(405, { Allow: 'POST' }).end();
    return isLocal(req)
      ? sendJSON(res, 200, { ok: true, local: true })
      : sendJSON(res, 403, { errors: ['Solo se puede editar desde esta computadora.'] });
  }
  if (pathname === '/api/menu') {
    if (req.method === 'GET') return readFile(MENU_FILE, 'utf8').then(text => sendJSON(res, 200, { menu: JSON.parse(text), sha: null }))
      .catch(() => sendJSON(res, 500, { errors: ['No se pudo leer menu.json.'] }));
    if (req.method !== 'PUT') return res.writeHead(405, { Allow: 'GET, PUT' }).end();
    return saveMenu(req, res).catch(error => { console.error(error); sendJSON(res, 500, { errors: ['No se pudo guardar.'] }); });
  }
  const file = resolvePath(req.url);
  if (!file.startsWith(ROOT)) return res.writeHead(403).end();
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(PORT, () => console.log(`La Pluma menu on http://localhost:${PORT}  ·  admin: http://localhost:${PORT}/admin.html`));
