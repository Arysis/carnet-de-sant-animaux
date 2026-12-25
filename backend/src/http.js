import db from './db.js';
import { normalizeDate } from './dates.js';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const bad = (m) => new HttpError(400, m);
export const wrap = (fn) => (req, res, next) => Promise.resolve().then(() => fn(req, res, next)).catch(next);

// Un animal d'un autre foyer répond comme un animal qui n'existe pas.
export function animalOf(req, id) {
  const a = db.prepare('SELECT * FROM animals WHERE id = ? AND household_id = ?').get(Number(id), req.user.household_id);
  if (!a) throw new HttpError(404, 'Animal introuvable');
  return a;
}
const TABLES = new Set(['weights', 'vaccinations', 'cares', 'events', 'photos']);
export function recordOf(req, table, id) {
  if (!TABLES.has(table)) throw new Error('table inconnue');
  const r = db.prepare(`SELECT r.* FROM ${table} r JOIN animals a ON a.id = r.animal_id WHERE r.id = ? AND a.household_id = ?`)
    .get(Number(id), req.user.household_id);
  if (!r) throw new HttpError(404, 'Élément introuvable');
  return r;
}

export function text(v, label, { required = false, max = 200 } = {}) {
  const s = v == null ? '' : String(v).trim();
  if (!s) { if (required) throw bad(`${label} est obligatoire`); return null; }
  if (s.length > max) throw bad(`${label} : ${max} caractères au maximum`);
  return s;
}
export function date(v, label, { required = false } = {}) {
  if (v == null || v === '') { if (required) throw bad(`${label} est obligatoire`); return null; }
  const d = normalizeDate(v);
  if (!d) throw bad(`${label} : date invalide`);
  return d;
}
export function kilos(value, unit) {
  if (value == null || value === '') return null;
  const n = Number(String(value).replace(/[\s\u00a0\u202f]/g, '').replace(',', '.'));
  const kg = unit === 'g' ? n / 1000 : n;
  if (!Number.isFinite(kg) || kg <= 0 || kg > 2000) throw bad('Poids invalide');
  return Math.round(kg * 1e5) / 1e5;
}
export const weightUnit = (u) => (u === 'g' ? 'g' : 'kg');
