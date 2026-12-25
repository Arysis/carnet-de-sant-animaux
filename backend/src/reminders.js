import db from './db.js';
import { today, daysBetween } from './dates.js';

// Seul le dernier vaccin de chaque nom compte : l'ancien est remplacé par le nouveau.
export function listReminders(householdId, animalId = null) {
  const now = today();
  const args = { h: householdId, a: animalId };
  const vaccines = db.prepare(`
    SELECT v.id, v.animal_id, a.name AS animal, v.vaccine_name AS name, v.valid_until AS due, s.until AS snoozed_until
    FROM vaccinations v JOIN animals a ON a.id = v.animal_id
    LEFT JOIN snoozes s ON s.kind = 'vaccin' AND s.ref_id = v.id
    WHERE a.household_id = @h AND a.death_date IS NULL AND (@a IS NULL OR a.id = @a) AND v.valid_until IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM vaccinations n WHERE n.animal_id = v.animal_id
        AND lower(trim(n.vaccine_name)) = lower(trim(v.vaccine_name))
        AND (n.date > v.date OR (n.date = v.date AND n.id > v.id)))`).all(args).map((r) => ({ ...r, kind: 'vaccin' }));
  const cares = db.prepare(`
    SELECT c.id, c.animal_id, a.name AS animal, c.name, c.next_due AS due, c.kind AS care_kind,
      c.every_count, c.every_unit, s.until AS snoozed_until
    FROM cares c JOIN animals a ON a.id = c.animal_id
    LEFT JOIN snoozes s ON s.kind = 'soin' AND s.ref_id = c.id
    WHERE a.household_id = @h AND a.death_date IS NULL AND (@a IS NULL OR a.id = @a) AND c.next_due IS NOT NULL`)
    .all(args).map((r) => ({ ...r, kind: 'soin' }));
  return [...vaccines, ...cares]
    .map((r) => ({ ...r, days: daysBetween(now, r.due), snoozed_until: r.snoozed_until > now ? r.snoozed_until : null }))
    .sort((x, y) => x.due.localeCompare(y.due) || x.animal.localeCompare(y.animal));
}

const LONG = { jour: 1, semaine: 7, mois: 30, an: 365 };
// Un mois avant, une semaine avant, le jour même, puis tous les 3 jours tant que ce n'est pas fait.
export function stageOf(r) {
  if (r.days < 0) return `retard-${Math.floor(-r.days / 3)}`;
  if (r.days === 0) return 'jour';
  const every = r.kind === 'vaccin' ? 365 : r.every_unit ? r.every_count * LONG[r.every_unit] : 365;
  if (r.days <= 7 && every >= 60) return 'semaine';
  if (r.days <= 30 && every >= 180) return 'mois';
  return null;
}
