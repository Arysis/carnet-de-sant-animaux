import { Router } from 'express';
import db from '../db.js';
import upload from '../middleware/upload.js';

const router = Router();

router.get('/animals/:id/photos', (req, res) => {
  const id = Number(req.params.id);
  const rows = db.prepare('SELECT * FROM photos WHERE animal_id = ? ORDER BY uploaded_at DESC').all(id)
    .map(p => ({ ...p, url: `/uploads/${p.filename}` }));
  res.json(rows);
});

router.post('/animals/:id/photos', upload.array('photos', 10), (req, res) => {
  const animalId = Number(req.params.id);
  const files = req.files || [];
  const insert = db.prepare('INSERT INTO photos (animal_id, filename, original_name, mime_type) VALUES (?, ?, ?, ?)');
  const created = [];
  const tx = db.transaction((arr) => {
    for (const f of arr) {
      const info = insert.run(animalId, f.filename, f.originalname, f.mimetype || null);
      const rec = db.prepare('SELECT * FROM photos WHERE id = ?').get(info.lastInsertRowid);
      created.push({ ...rec, url: `/uploads/${rec.filename}` });
    }
  });
  tx(files);
  res.status(201).json(created);
});

router.post('/photos/:photoId/profile', (req, res) => {
  const photoId = Number(req.params.photoId);
  const photo = db.prepare('SELECT * FROM photos WHERE id = ?').get(photoId);
  if (!photo) return res.status(404).json({ error: 'Photo not found' });

  const tx = db.transaction((p) => {
    db.prepare('UPDATE photos SET is_profile = 0 WHERE animal_id = ?').run(p.animal_id);
    db.prepare('UPDATE photos SET is_profile = 1 WHERE id = ?').run(p.id);
  });
  tx(photo);
  const updated = db.prepare('SELECT * FROM photos WHERE id = ?').get(photoId);
  res.json({ ...updated, url: `/uploads/${updated.filename}` });
});

router.delete('/photos/:photoId', (req, res) => {
  const photoId = Number(req.params.photoId);
  const info = db.prepare('DELETE FROM photos WHERE id = ?').run(photoId);
  if (info.changes === 0) return res.status(404).json({ error: 'Photo not found' });
  res.json({ success: true });
});

export default router;
