import { Router } from 'express';
import db from '../db.js';
import { animalOf, recordOf, bad, wrap, text, date, kilos, weightUnit } from '../http.js';
import { today, addInterval } from '../dates.js';

const router = Router();
const UNITS = ['jour', 'semaine', 'mois', 'an'];

function interval(b) {
  if (!b.every_count) return { every_count: null, every_unit: null };
  const n = Number(b.every_count);
  if (!Number.isInteger(n) || n < 1 || n > 365 || !UNITS.includes(b.every_unit)) throw bad('Fréquence invalide');
  return { every_count: n, every_unit: b.every_unit };
}

const parsers = {
  weights: (b) => {
    const weight_unit = weightUnit(b.unit);
    const weight_kg = kilos(b.weight, weight_unit);
    if (weight_kg == null) throw bad('Le poids est obligatoire');
    return { date: date(b.date, 'La date', { required: true }), weight_kg, weight_unit };
  },
  vaccinations: (b) => {
    const f = {
      vaccine_name: text(b.vaccine_name, 'Le nom du vaccin', { required: true, max: 100 }), date: date(b.date, 'La date', { required: true }),
      valid_until: date(b.valid_until, 'La date de validité'), notes: text(b.notes, 'Les notes', { max: 2000 })
    };
    if (f.valid_until && f.valid_until < f.date) throw bad('La validité doit finir après l’injection');
    return f;
  },
  cares: (b) => ({
    kind: b.kind === 'pesee' ? 'pesee' : 'soin', name: text(b.name, 'Le nom du soin', { required: true, max: 100 }),
    last_done: date(b.last_done, 'La date'), next_due: date(b.next_due, 'La prochaine date'), ...interval(b), notes: text(b.notes, 'Les notes', { max: 2000 })
  }),
  events: (b) => ({
    title: text(b.title, 'Le problème', { required: true, max: 200 }), date: date(b.date, 'La date', { required: true }),
    ongoing: b.ongoing ? 1 : 0, notes: text(b.notes, 'Les notes', { max: 5000 })
  })
};

// Une pesée récente repousse le rappel « Peser ».
function bumpWeighing(animalId, day) {
  for (const c of db.prepare("SELECT * FROM cares WHERE animal_id = ? AND kind = 'pesee'").all(animalId)) {
    if (c.last_done && c.last_done > day) continue;
    db.prepare('UPDATE cares SET last_done = ?, next_due = ? WHERE id = ?')
      .run(day, c.every_count ? addInterval(day, c.every_count, c.every_unit) : null, c.id);
  }
}

for (const [table, parse] of Object.entries(parsers)) {
  router.post(`/animals/:id/${table}`, wrap((req, res) => {
    const a = animalOf(req, req.params.id);
    const f = { ...parse(req.body), animal_id: a.id };
    const cols = Object.keys(f);
    const r = db.transaction(() => {
      const x = db.prepare(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map((c) => '@' + c).join(', ')})`).run(f);
      if (table === 'weights') bumpWeighing(a.id, f.date);
      return x;
    })();
    res.status(201).json({ id: r.lastInsertRowid });
  }));
  router.put(`/${table}/:id`, wrap((req, res) => {
    const r = recordOf(req, table, req.params.id);
    const f = parse(req.body);
    db.prepare(`UPDATE ${table} SET ${Object.keys(f).map((c) => `${c} = @${c}`).join(', ')} WHERE id = @id`).run({ ...f, id: r.id });
    res.json({ id: r.id });
  }));
  router.delete(`/${table}/:id`, wrap((req, res) => {
    const r = recordOf(req, table, req.params.id);
    db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(r.id);
    const kind = { vaccinations: 'vaccin', cares: 'soin' }[table];
    if (kind) db.prepare('DELETE FROM snoozes WHERE kind = ? AND ref_id = ?').run(kind, r.id);
    res.json({ ok: true });
  }));
}

router.post('/cares/:id/done', wrap((req, res) => {
  const c = recordOf(req, 'cares', req.params.id);
  const day = today();
  const next_due = c.every_count ? addInterval(day, c.every_count, c.every_unit) : null;
  db.prepare('UPDATE cares SET last_done = ?, next_due = ? WHERE id = ?').run(day, next_due, c.id);
  db.prepare("DELETE FROM snoozes WHERE kind = 'soin' AND ref_id = ?").run(c.id);
  res.json({ previous: c, next_due });
}));

router.post('/reminders/:kind/:id/snooze', wrap((req, res) => {
  const table = { vaccin: 'vaccinations', soin: 'cares' }[req.params.kind];
  if (!table) throw bad('Rappel inconnu');
  const r = recordOf(req, table, req.params.id);
  const until = addInterval(today(), 3, 'jour');
  db.prepare('INSERT INTO snoozes VALUES (?, ?, ?) ON CONFLICT(kind, ref_id) DO UPDATE SET until = excluded.until').run(req.params.kind, r.id, until);
  res.json({ until });
}));

export default router;
