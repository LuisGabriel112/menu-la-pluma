// Vercel function for the admin's login screen: POST /api/login with header
// Authorization: Bearer <password> → 200 if it is ADMIN_PASSWORD, 401 otherwise.
// Every save is checked again in api/menu.js; this only decides what the admin page shows.
import { passwordMatches } from './menu.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ errors: ['Método no permitido.'] });
  }
  if (!process.env.ADMIN_PASSWORD) return res.status(500).json({ errors: ['Falta configurar ADMIN_PASSWORD en Vercel.'] });
  if (!passwordMatches(req.headers.authorization, process.env.ADMIN_PASSWORD)) {
    await new Promise(resolve => setTimeout(resolve, 800)); // slows down password guessing
    return res.status(401).json({ errors: ['Contraseña incorrecta.'] });
  }
  return res.status(200).json({ ok: true });
}
