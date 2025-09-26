import { Router } from 'express';
import db from '../db.js';

const router = Router();

function normalizeDate(input) {
  if (!input) return null;
  // If format is DD/MM/YYYY, convert to YYYY-MM-DD
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(input)) {
    const [d, m, y] = input.split('/').map(Number);
    const dd = String(d).padStart(2, '0');
    const mm = String(m).padStart(2, '0');
    return `${y}-${mm}-${dd}`;
  }
  // Assume already ISO-like
  return input;
}

router.get('/animals/:id/weights', (req, res) => {
  try {
    const id = Number(req.params.id);
    const rows = db.prepare('SELECT * FROM weights WHERE animal_id = ? ORDER BY date').all(id);
    res.json(rows);
  } catch (err) {
    console.error('GET /animals/:id/weights error', err);
    res.status(500).json({ error: err.message });
  }
});

router.post('/animals/:id/weights', (req, res) => {
  try {
    const animalId = Number(req.params.id);
    let { date, weight, weight_unit, weight_kg } = req.body || {};
    date = normalizeDate(date);
    weight_unit = (weight_unit || 'kg').toLowerCase();
    if (!['kg', 'g'].includes(weight_unit)) return res.status(400).json({ error: 'weight_unit must be kg or g' });
    if (weight_kg == null) {
      if (weight == null) return res.status(400).json({ error: 'weight is required' });
      weight_kg = weight_unit === 'g' ? Number(weight) / 1000 : Number(weight);
    }
    const info = db.prepare("INSERT INTO weights (animal_id, date, weight_kg, weight_unit) VALUES (?, COALESCE(?, date('now')), ?, ?)")
      .run(animalId, date || null, weight_kg, weight_unit);
    const created = db.prepare('SELECT * FROM weights WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    console.error('POST /animals/:id/weights error', err);
    res.status(500).json({ error: err.message });
  }
});

router.put('/weights/:weightId', (req, res) => {
  try {
    const weightId = Number(req.params.weightId);
    let { date, weight, weight_unit, weight_kg } = req.body || {};
    date = normalizeDate(date);
    const exists = db.prepare('SELECT id FROM weights WHERE id = ?').get(weightId);
    if (!exists) return res.status(404).json({ error: 'Weight entry not found' });
    if (weight_kg == null && (weight != null)) {
      weight_unit = (weight_unit || 'kg').toLowerCase();
      if (!['kg', 'g'].includes(weight_unit)) return res.status(400).json({ error: 'weight_unit must be kg or g' });
      weight_kg = weight_unit === 'g' ? Number(weight) / 1000 : Number(weight);
    }
    const stmt = db.prepare('UPDATE weights SET date = COALESCE(?, date), weight_kg = COALESCE(?, weight_kg), weight_unit = COALESCE(?, weight_unit) WHERE id = ?');
    stmt.run(date || null, weight_kg, weight_unit || null, weightId);
    const updated = db.prepare('SELECT * FROM weights WHERE id = ?').get(weightId);
    res.json(updated);
  } catch (err) {
    console.error('PUT /weights/:weightId error', err);
    res.status(500).json({ error: err.message });
  }
});

router.delete('/weights/:weightId', (req, res) => {
  const weightId = Number(req.params.weightId);
  const info = db.prepare('DELETE FROM weights WHERE id = ?').run(weightId);
  if (info.changes === 0) return res.status(404).json({ error: 'Weight entry not found' });
  res.json({ success: true });
});

export default router;
