// Vercel function behind the admin page.
//   GET  /api/menu  → { menu, sha }  the menu as it is in GitHub right now (public, like the menu itself)
//   PUT  /api/menu  ← { menu, sha, message }, header Authorization: Bearer <ADMIN_PASSWORD>
// A PUT commits menu.json to GitHub; Vercel then republishes the site in a minute or two.
// Environment variables (Vercel → Settings → Environment Variables):
//   ADMIN_PASSWORD, GITHUB_TOKEN, GITHUB_REPO (owner/name), optional GITHUB_BRANCH (main), MENU_PATH (menu.json)
import { createHash, timingSafeEqual } from 'node:crypto';
import { validateMenu } from '../src/menu-admin.js';
import { storeConfig, readMenu, writeMenu, StoreError } from '../src/github-store.js';

const digest = text => createHash('sha256').update(String(text)).digest();

export function passwordMatches(header, password) {
  if (!password) return false;
  const given = String(header ?? '').replace(/^Bearer\s+/i, '');
  return timingSafeEqual(digest(given), digest(password));
}

const send = (res, status, data) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(data);
};

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') return send(res, 200, await readMenu(storeConfig(process.env)));
    if (req.method !== 'PUT') { res.setHeader('Allow', 'GET, PUT'); return send(res, 405, { errors: ['Método no permitido.'] }); }

    if (!process.env.ADMIN_PASSWORD) return send(res, 500, { errors: ['Falta configurar ADMIN_PASSWORD en Vercel.'] });
    if (!passwordMatches(req.headers.authorization, process.env.ADMIN_PASSWORD)) {
      await new Promise(resolve => setTimeout(resolve, 800)); // slows down password guessing
      return send(res, 401, { errors: ['Contraseña incorrecta.'] });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const errors = validateMenu(body?.menu);
    if (errors.length) return send(res, 422, { errors });
    if (typeof body.sha !== 'string') return send(res, 400, { errors: ['Falta la versión del menú (sha). Recarga la página.'] });

    const message = String(body.message ?? '').slice(0, 120);
    const sha = await writeMenu(storeConfig(process.env), { menu: body.menu, sha: body.sha, message });
    return send(res, 200, { ok: true, sha });
  } catch (error) {
    if (error instanceof StoreError) return send(res, error.status, { errors: [error.message] });
    if (error instanceof SyntaxError) return send(res, 400, { errors: ['JSON inválido.'] });
    console.error(error);
    return send(res, 500, { errors: ['No se pudo guardar.'] });
  }
}
