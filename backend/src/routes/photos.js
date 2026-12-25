import { Router } from 'express';
import fs from 'fs';
import db from '../db.js';
import { animalOf, recordOf, HttpError, wrap, text, date } from '../http.js';
import { upload, identify, takenAt, store, variant, originalPath, removeFiles } from '../media.js';

const router = Router();
const QUOTA = Number(process.env.QUOTA_MO || 5000) * 1024 * 1024;

router.post('/animals/:id/photos', wrap((req, res, next) => { animalOf(req, req.params.id); next(); }), upload.array('photos', 20), wrap(async (req, res) => {
  const files = req.files || [];
  try {
    const a = animalOf(req, req.params.id);
    const used = db.prepare('SELECT COALESCE(SUM(size_bytes), 0) AS n FROM photos p JOIN animals a ON a.id = p.animal_id WHERE a.household_id = ?').get(req.user.household_id).n;
    if (used + files.reduce((s, f) => s + f.size, 0) > QUOTA) throw new HttpError(413, 'Ta galerie est pleine');
    const day = date(req.body.date, 'La date');
    const caption = text(req.body.caption, 'La légende', { max: 200 });
    const added = [];
    const refused = [];
    for (const f of files) {
      const type = await identify(f.path);
      if (!type) { refused.push(Buffer.from(f.originalname, 'latin1').toString('utf8')); continue; }
      const taken = day || (type.mime.startsWith('image/') ? await takenAt(f.path) : null);
      const filename = await store(f.path, type.ext);
      const first = type.mime.startsWith('image/') && !db.prepare('SELECT 1 FROM photos WHERE animal_id = ? AND is_profile = 1').get(a.id);
      added.push(db.prepare(`INSERT INTO photos (animal_id, filename, original_name, mime_type, is_profile, taken_at, caption, size_bytes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(a.id, filename, f.originalname.slice(0, 200), type.mime, first ? 1 : 0, taken, caption, f.size).lastInsertRowid);
    }
    if (!added.length) throw new HttpError(415, 'Format non lisible. Utilise JPEG, PNG, WebP, GIF, MP4, MOV ou WebM.');
    res.status(201).json({ added, refused });
  } finally {
    files.forEach((f) => fs.rmSync(f.path, { force: true }));
  }
}));

router.get('/photos/:id/:size(petit|grand|original)', wrap(async (req, res) => {
  const p = recordOf(req, 'photos', req.params.id);
  if (!fs.existsSync(originalPath(p))) throw new HttpError(404, 'Fichier introuvable');
  res.setHeader('Cache-Control', 'private, max-age=86400');
  const isVideo = (p.mime_type || '').startsWith('video/');
  if (req.params.size !== 'original' && !isVideo) return res.sendFile(await variant(p, req.params.size), { dotfiles: 'allow', headers: { 'Content-Type': 'image/webp' } });
  const safe = /^(image\/(jpeg|png|webp|gif)|video\/(mp4|quicktime|webm))$/.test(p.mime_type || '');
  if (!isVideo || !safe) res.setHeader('Content-Disposition', 'attachment');
  res.sendFile(originalPath(p), { headers: { 'Content-Type': safe ? p.mime_type : 'application/octet-stream' } });
}));

router.put('/photos/:id', wrap((req, res) => {
  const p = recordOf(req, 'photos', req.params.id);
  db.prepare('UPDATE photos SET taken_at = ?, caption = ? WHERE id = ?').run(date(req.body.date, 'La date') || p.taken_at, text(req.body.caption, 'La légende', { max: 200 }), p.id);
  res.json({ ok: true });
}));

router.post('/photos/:id/profile', wrap((req, res) => {
  const p = recordOf(req, 'photos', req.params.id);
  db.prepare('UPDATE photos SET is_profile = (id = ?) WHERE animal_id = ?').run(p.id, p.animal_id);
  res.json({ ok: true });
}));

router.delete('/photos/:id', wrap((req, res) => {
  const p = recordOf(req, 'photos', req.params.id);
  db.prepare('DELETE FROM photos WHERE id = ?').run(p.id);
  removeFiles(p);
  res.json({ ok: true });
}));

export default router;
