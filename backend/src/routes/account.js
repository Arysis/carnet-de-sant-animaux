import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import crypto from 'crypto';
import db from '../db.js';
import { HttpError, bad, wrap, text } from '../http.js';
import { hashPassword, checkPassword, openSession, closeSession, requireUser, sha, currentTokenHash } from '../auth.js';
import { publicKey, checkEndpoint, sendTo } from '../push.js';
import { removeFiles } from '../media.js';

const router = Router();
const limiter = rateLimit({
  windowMs: 15 * 60000, limit: Number(process.env.LIMITE_CONNEXION || 20), standardHeaders: true, legacyHeaders: false,
  message: { error: 'Trop d’essais. Réessaie dans 15 minutes.' }
});

const cleanCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
function password(v) {
  if (typeof v !== 'string' || v.length < 10) throw bad('Le mot de passe doit faire au moins 10 caractères');
  if (v.length > 200) throw bad('Mot de passe trop long');
  return v;
}

router.post('/signup', limiter, wrap(async (req, res) => {
  const { name, email, code } = req.body;
  const n = text(name, 'Ton prénom', { required: true, max: 60 });
  const e = text(email, 'L’adresse e-mail', { required: true, max: 200 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw bad('Adresse e-mail invalide');
  const hash = await hashPassword(password(req.body.password));
  const id = db.transaction(() => {
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(e)) throw new HttpError(409, 'Un compte existe déjà avec cette adresse');
    let household;
    if (cleanCode(code)) {
      const inv = db.prepare('SELECT * FROM invites WHERE code_hash = ? AND expires_at > ?').get(sha(cleanCode(code)), Date.now());
      if (!inv) throw bad('Ce code d’invitation n’est plus valable');
      db.prepare('DELETE FROM invites WHERE code_hash = ?').run(inv.code_hash);
      household = inv.household_id;
    } else household = db.prepare('INSERT INTO households DEFAULT VALUES').run().lastInsertRowid;
    return db.prepare('INSERT INTO users (household_id, email, name, password_hash) VALUES (?, ?, ?, ?)').run(household, e, n, hash).lastInsertRowid;
  })();
  openSession(res, id);
  res.status(201).json({ id, name: n, email: e });
}));

router.post('/login', limiter, wrap(async (req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE email = ?').get(String(req.body.email || '').trim());
  if (!(await checkPassword(req.body.password || '', u?.password_hash))) throw new HttpError(401, 'Adresse ou mot de passe incorrect');
  openSession(res, u.id);
  res.json({ id: u.id, name: u.name, email: u.email });
}));

router.post('/logout', (req, res) => { closeSession(req, res); res.json({ ok: true }); });

router.use(requireUser);

router.get('/me', (req, res) => {
  const members = db.prepare('SELECT id, name FROM users WHERE household_id = ? ORDER BY id').all(req.user.household_id);
  res.json({ id: req.user.id, name: req.user.name, email: req.user.email, members, pushKey: publicKey });
});

router.post('/invites', wrap((req, res) => {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sans 0/O ni 1/I/L
  const code = Array.from({ length: 10 }, () => abc[crypto.randomInt(abc.length)]).join('');
  db.prepare('DELETE FROM invites WHERE household_id = ? OR expires_at < ?').run(req.user.household_id, Date.now());
  db.prepare('INSERT INTO invites VALUES (?, ?, ?)').run(sha(code), req.user.household_id, Date.now() + 7 * 86400000);
  res.status(201).json({ code: `${code.slice(0, 5)}-${code.slice(5)}` });
}));

router.put('/password', limiter, wrap(async (req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!(await checkPassword(req.body.current || '', u.password_hash))) throw bad('Mot de passe actuel incorrect');
  const hash = await hashPassword(password(req.body.password));
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, u.id);
  db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(u.id, currentTokenHash(req));
  res.json({ ok: true });
}));

router.post('/push', wrap((req, res) => {
  const { endpoint, keys } = req.body;
  if (typeof keys?.p256dh !== 'string' || typeof keys?.auth !== 'string') throw bad('Abonnement invalide');
  db.prepare(`INSERT INTO push_subscriptions (endpoint, user_id, keys) VALUES (?, ?, ?)
    ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, keys = excluded.keys`)
    .run(checkEndpoint(endpoint), req.user.id, JSON.stringify({ p256dh: keys.p256dh, auth: keys.auth }));
  res.status(201).json({ ok: true });
}));
router.delete('/push', wrap((req, res) => {
  db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ? AND user_id = ?').run(String(req.body.endpoint || ''), req.user.id);
  res.json({ ok: true });
}));
router.post('/push/test', limiter, wrap(async (req, res) => {
  const sent = await sendTo(req.user.id, { title: 'Les rappels sont activés', body: 'Tu seras prévenu ici.', url: '/', tag: 'test' });
  res.json({ sent });
}));

router.get('/export', wrap((req, res) => {
  const animals = db.prepare('SELECT * FROM animals WHERE household_id = ?').all(req.user.household_id).map((a) => ({
    ...a, ...Object.fromEntries(['weights', 'vaccinations', 'cares', 'events', 'photos']
      .map((t) => [t, db.prepare(`SELECT * FROM ${t} WHERE animal_id = ?`).all(a.id)]))
  }));
  res.setHeader('Content-Disposition', 'attachment; filename="carnet.json"');
  res.json({ exported_at: new Date().toISOString(), animals });
}));

router.delete('/me', limiter, wrap(async (req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!(await checkPassword(req.body.password || '', u.password_hash))) throw bad('Mot de passe incorrect');
  const files = db.transaction(() => {
    db.prepare('DELETE FROM users WHERE id = ?').run(u.id);
    // Le carnet reste tant qu'un autre membre du foyer s'en sert.
    if (db.prepare('SELECT 1 FROM users WHERE household_id = ?').get(u.household_id)) return [];
    const photos = db.prepare('SELECT p.* FROM photos p JOIN animals a ON a.id = p.animal_id WHERE a.household_id = ?').all(u.household_id);
    db.prepare('DELETE FROM animals WHERE household_id = ?').run(u.household_id);
    db.prepare('DELETE FROM households WHERE id = ?').run(u.household_id);
    return photos;
  })();
  files.forEach(removeFiles);
  closeSession(req, res);
  res.json({ ok: true });
}));

export default router;
