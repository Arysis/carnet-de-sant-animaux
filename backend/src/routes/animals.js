import { Router } from 'express';
import db from '../db.js';
import { animalOf, bad, wrap, text, date, kilos, weightUnit } from '../http.js';
import { listReminders } from '../reminders.js';
import { removeFiles } from '../media.js';

const router = Router();

function fields(b) {
  const unit = weightUnit(b.default_weight_unit);
  const f = {
    name: text(b.name, 'Le nom', { required: true, max: 60 }), species: text(b.species, 'L’espèce', { max: 60 }),
    breed: text(b.breed, 'La race', { max: 100 }), sex: ['M', 'F'].includes(b.sex) ? b.sex : null,
    birth_date: date(b.birth_date, 'La naissance'), death_date: date(b.death_date, 'Le décès'),
    microchip_number: text(b.microchip_number, 'Le numéro de puce', { max: 40 }),
    allergies: text(b.allergies, 'Les allergies', { max: 500 }), neutered: text(b.neutered, 'La stérilisation', { max: 100 }),
    notes: text(b.notes, 'Les notes', { max: 10000 }), default_weight_unit: unit,
    weight_goal_kg: kilos(b.weight_goal, unit), weight_goal_since: date(b.weight_goal_since, 'Le début du régime')
  };
  if (f.birth_date && f.death_date && f.death_date < f.birth_date) throw bad('Le décès ne peut pas précéder la naissance');
  return f;
}
const lastWeight = `(SELECT weight_kg FROM weights w WHERE w.animal_id = a.id ORDER BY date DESC, id DESC LIMIT 1)`;
const profile = `(SELECT id FROM photos p WHERE p.animal_id = a.id AND p.is_profile = 1 ORDER BY id DESC LIMIT 1)`;

router.get('/animals', (req, res) => {
  res.json(db.prepare(`SELECT a.id, a.name, a.species, a.breed, a.birth_date, a.death_date, a.default_weight_unit, a.weight_goal_kg,
    COALESCE(${lastWeight}, a.weight_kg) AS last_weight,
    (a.death_date IS NULL AND EXISTS (SELECT 1 FROM vaccinations v WHERE v.animal_id = a.id)
      AND NOT EXISTS (SELECT 1 FROM vaccinations v WHERE v.animal_id = a.id AND v.valid_until IS NOT NULL)) AS undated_vaccines, ${profile} AS photo_id
    FROM animals a WHERE a.household_id = ? ORDER BY a.created_at, a.id`).all(req.user.household_id));
});

router.get('/reminders', (req, res) => res.json(listReminders(req.user.household_id)));

router.get('/animals/:id', wrap((req, res) => {
  const a = animalOf(req, req.params.id);
  const all = (sql) => db.prepare(sql).all(a.id);
  const { household_id, age, ...rest } = a;
  res.json({
    ...rest,
    photo_id: db.prepare(`SELECT ${profile} AS id FROM animals a WHERE a.id = ?`).get(a.id).id,
    weights: all('SELECT id, date, weight_kg FROM weights WHERE animal_id = ? ORDER BY date, id'),
    vaccinations: all('SELECT * FROM vaccinations WHERE animal_id = ? ORDER BY date DESC, id DESC'),
    cares: all('SELECT * FROM cares WHERE animal_id = ? ORDER BY next_due IS NULL, next_due, id'),
    events: all('SELECT * FROM events WHERE animal_id = ? ORDER BY date DESC, id DESC'),
    photos: all(`SELECT id, mime_type, is_profile, caption, COALESCE(taken_at, substr(uploaded_at, 1, 10)) AS date, taken_at IS NULL AS date_guessed
      FROM photos WHERE animal_id = ? ORDER BY date DESC, id DESC`),
    reminders: listReminders(req.user.household_id, a.id)
  });
}));

router.post('/animals', wrap((req, res) => {
  const f = { ...fields(req.body), household_id: req.user.household_id };
  const cols = Object.keys(f);
  const r = db.prepare(`INSERT INTO animals (${cols.join(', ')}) VALUES (${cols.map((c) => '@' + c).join(', ')})`).run(f);
  res.status(201).json({ id: r.lastInsertRowid });
}));

router.put('/animals/:id', wrap((req, res) => {
  const a = animalOf(req, req.params.id);
  const f = fields(req.body);
  db.prepare(`UPDATE animals SET ${Object.keys(f).map((c) => `${c} = @${c}`).join(', ')} WHERE id = @id`).run({ ...f, id: a.id });
  res.json({ id: a.id });
}));

router.delete('/animals/:id', wrap((req, res) => {
  const a = animalOf(req, req.params.id);
  const photos = db.prepare('SELECT * FROM photos WHERE animal_id = ?').all(a.id);
  db.prepare('DELETE FROM animals WHERE id = ?').run(a.id);
  photos.forEach(removeFiles);
  res.json({ ok: true });
}));

export default router;
