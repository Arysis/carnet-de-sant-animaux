import crypto from 'crypto';
import { promisify } from 'util';
import db from './db.js';
import { HttpError } from './http.js';

const scrypt = promisify(crypto.scrypt);
const PARAMS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const DAYS = 60;
const COOKIE = 'carnet_session';
const secure = process.env.NODE_ENV === 'production' && process.env.COOKIE_NON_SECURISE !== '1';

export const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
export const randomToken = () => crypto.randomBytes(32).toString('base64url');

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password.normalize('NFKC'), salt, 32, PARAMS);
  return `scrypt:${salt.toString('base64')}:${key.toString('base64')}`;
}
export async function checkPassword(password, stored) {
  // Même travail quand le compte n'existe pas, pour ne pas révéler les adresses inscrites.
  const [, salt, key] = (stored || `scrypt:${'A'.repeat(22)}==:${'A'.repeat(43)}=`).split(':');
  const got = await scrypt(String(password).normalize('NFKC'), Buffer.from(salt, 'base64'), 32, PARAMS);
  return crypto.timingSafeEqual(got, Buffer.from(key, 'base64')) && !!stored;
}

export function openSession(res, userId) {
  const token = randomToken();
  const expires = Date.now() + DAYS * 86400000;
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(sha(token), userId, expires);
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure, path: '/', expires: new Date(expires) });
}
function tokenOf(req) {
  const m = (req.headers.cookie || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  return m ? m[1] : null;
}
export function closeSession(req, res) {
  const t = tokenOf(req);
  if (t) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(t));
  res.clearCookie(COOKIE, { httpOnly: true, sameSite: 'lax', secure, path: '/' });
}
export const currentTokenHash = (req) => sha(tokenOf(req) || '');

export function requireUser(req, res, next) {
  const t = tokenOf(req);
  const user = t && db.prepare(`SELECT u.id, u.name, u.email, u.household_id FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ?`).get(sha(t), Date.now());
  if (!user) return next(new HttpError(401, 'Connecte-toi pour continuer'));
  req.user = user;
  next();
}

// Un autre site ne peut pas envoyer de formulaire au nom de la personne connectée.
export function sameOrigin(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.headers.origin;
  let ok = req.headers['sec-fetch-site'] !== 'cross-site';
  if (origin) { try { ok = ok && new URL(origin).host === req.headers.host; } catch { ok = false; } }
  next(ok ? undefined : new HttpError(403, 'Requête refusée'));
}
