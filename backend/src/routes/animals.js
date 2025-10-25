import { Router } from 'express';
import db from '../db.js';

const router = Router();

// Helper to compute age (in years, integer) from birth_date (YYYY-MM-DD or ISO string)
function computeAgeYears(birth) {
  if (!birth) return null;
  const d = new Date(birth);
  if (isNaN(d)) return null;
  const today = new Date();
  let years = today.getFullYear() - d.getFullYear();
  const m = today.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) years--;
  return years < 0 ? null : years;
}

router.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT a.*, (
      SELECT filename FROM photos p WHERE p.animal_id = a.id AND p.is_profile = 1 ORDER BY uploaded_at DESC LIMIT 1
    ) as profile_filename
    FROM animals a
    ORDER BY a.created_at DESC
  `).all();
  const withComputed = rows.map(r => {
    const profile_url = r.profile_filename ? `/uploads/${r.profile_filename}` : null;
    const age = computeAgeYears(r.birth_date);
    const { profile_filename, ...rest } = r;
    return { ...rest, profile_url, age };
  });
  res.json(withComputed);
});

router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  const animal = db.prepare('SELECT * FROM animals WHERE id = ?').get(id);
  if (!animal) return res.status(404).json({ error: 'Animal not found' });

  const weights = db.prepare('SELECT * FROM weights WHERE animal_id = ? ORDER BY date').all(id);
  const vaccinations = db.prepare('SELECT * FROM vaccinations WHERE animal_id = ? ORDER BY date DESC').all(id);
  const photos = db.prepare('SELECT * FROM photos WHERE animal_id = ? ORDER BY uploaded_at DESC').all(id)
    .map(p => ({ ...p, url: `/uploads/${p.filename}` }));

  const profilePhoto = photos.find(p => p.is_profile === 1) || null;
  const age = computeAgeYears(animal.birth_date);
  res.json({ ...animal, age, weights, vaccinations, photos, profilePhoto });
});

router.post('/', (req, res) => {
  const { name, sex, breed, height_cm, weight_kg, microchip_number, antecedents, treatments, notes, species, default_weight_unit, birth_date, death_date } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Name is required' });
  const info = db.prepare(`
    INSERT INTO animals (name, sex, breed, height_cm, weight_kg, microchip_number, antecedents, treatments, notes, species, default_weight_unit, birth_date, death_date)
    VALUES (@name, @sex, @breed, @height_cm, @weight_kg, @microchip_number, @antecedents, @treatments, @notes, @species, COALESCE(@default_weight_unit, 'kg'), @birth_date, @death_date)
  `).run({ name, sex, breed, height_cm, weight_kg, microchip_number, antecedents, treatments, notes, species, default_weight_unit, birth_date, death_date });
  const created = db.prepare('SELECT * FROM animals WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(created);
});

router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const exists = db.prepare('SELECT id FROM animals WHERE id = ?').get(id);
  if (!exists) return res.status(404).json({ error: 'Animal not found' });

  const { name, sex, breed, height_cm, weight_kg, microchip_number, antecedents, treatments, notes, species, default_weight_unit, birth_date, death_date } = req.body || {};
  db.prepare(`
    UPDATE animals SET
      name = COALESCE(@name, name),
      sex = COALESCE(@sex, sex),
      breed = COALESCE(@breed, breed),
      height_cm = COALESCE(@height_cm, height_cm),
      weight_kg = COALESCE(@weight_kg, weight_kg),
      microchip_number = COALESCE(@microchip_number, microchip_number),
      antecedents = COALESCE(@antecedents, antecedents),
      treatments = COALESCE(@treatments, treatments),
      notes = COALESCE(@notes, notes),
      species = COALESCE(@species, species),
      default_weight_unit = COALESCE(@default_weight_unit, default_weight_unit),
      birth_date = COALESCE(@birth_date, birth_date),
      death_date = COALESCE(@death_date, death_date)
    WHERE id = @id
  `).run({ id, name, sex, breed, height_cm, weight_kg, microchip_number, antecedents, treatments, notes, species, default_weight_unit, birth_date, death_date });

  const updated = db.prepare('SELECT * FROM animals WHERE id = ?').get(id);
  res.json(updated);
});

router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM animals WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Animal not found' });
  res.json({ success: true });
});

export default router;
