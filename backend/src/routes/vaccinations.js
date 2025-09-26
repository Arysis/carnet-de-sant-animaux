import { Router } from 'express';
import db from '../db.js';

const router = Router();

router.get('/animals/:id/vaccinations', (req, res) => {
  const id = Number(req.params.id);
  const rows = db.prepare('SELECT * FROM vaccinations WHERE animal_id = ? ORDER BY date DESC').all(id);
  res.json(rows);
});

router.post('/animals/:id/vaccinations', (req, res) => {
  const animalId = Number(req.params.id);
  const { vaccine_name, date, notes } = req.body || {};
  if (!vaccine_name || !date) return res.status(400).json({ error: 'vaccine_name and date are required' });
  const info = db.prepare('INSERT INTO vaccinations (animal_id, vaccine_name, date, notes) VALUES (?, ?, ?, ?)')
    .run(animalId, vaccine_name, date, notes || null);
  const created = db.prepare('SELECT * FROM vaccinations WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(created);
});

router.put('/vaccinations/:id', (req, res) => {
  const id = Number(req.params.id);
  const { vaccine_name, date, notes } = req.body || {};
  const exists = db.prepare('SELECT id FROM vaccinations WHERE id = ?').get(id);
  if (!exists) return res.status(404).json({ error: 'Vaccination not found' });
  db.prepare('UPDATE vaccinations SET vaccine_name = COALESCE(?, vaccine_name), date = COALESCE(?, date), notes = COALESCE(?, notes) WHERE id = ?')
    .run(vaccine_name || null, date || null, notes || null, id);
  const updated = db.prepare('SELECT * FROM vaccinations WHERE id = ?').get(id);
  res.json(updated);
});

router.delete('/vaccinations/:id', (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM vaccinations WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Vaccination not found' });
  res.json({ success: true });
});

export default router;
