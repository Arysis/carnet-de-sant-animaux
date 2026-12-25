import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const dataDir = path.resolve(process.env.DATA_DIR || path.join(here, '..', 'data'));
export const uploadsDir = path.resolve(process.env.UPLOADS_DIR || path.join(here, '..', 'uploads'));
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(uploadsDir, { recursive: true });

const VERSION = 1;
const dbPath = path.join(dataDir, 'animaux.sqlite');
const existed = fs.existsSync(dbPath);

export const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const hasTable = (t) => !!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t);
const hasColumn = (t, c) => db.prepare(`PRAGMA table_info(${t})`).all().some((x) => x.name === c);

// Copie de sécurité avant de toucher à une base existante.
if (existed && hasTable('animals') && db.pragma('user_version', { simple: true }) < VERSION) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backup = path.join(dataDir, `avant-migration-${stamp}.sqlite`);
  db.prepare('VACUUM INTO ?').run(backup);
  console.log(`Copie de sécurité de la base : ${backup}`);
}

const legacy = `
CREATE TABLE IF NOT EXISTS animals (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, age INTEGER, sex TEXT, breed TEXT,
  height_cm REAL, weight_kg REAL, microchip_number TEXT, antecedents TEXT, treatments TEXT, notes TEXT,
  species TEXT, default_weight_unit TEXT DEFAULT 'kg', birth_date TEXT, death_date TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS weights (
  id INTEGER PRIMARY KEY AUTOINCREMENT, animal_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  date TEXT NOT NULL DEFAULT (date('now')), weight_kg REAL NOT NULL, weight_unit TEXT NOT NULL DEFAULT 'kg'
);
CREATE TABLE IF NOT EXISTS vaccinations (
  id INTEGER PRIMARY KEY AUTOINCREMENT, animal_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  vaccine_name TEXT NOT NULL, date TEXT NOT NULL, notes TEXT
);
CREATE TABLE IF NOT EXISTS photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT, animal_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  filename TEXT NOT NULL, original_name TEXT, mime_type TEXT, is_profile INTEGER NOT NULL DEFAULT 0,
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER IF NOT EXISTS trg_animals_updated_at AFTER UPDATE ON animals FOR EACH ROW
BEGIN UPDATE animals SET updated_at = CURRENT_TIMESTAMP WHERE id = OLD.id; END;
`;

const additions = `
CREATE TABLE IF NOT EXISTS households (
  id INTEGER PRIMARY KEY AUTOINCREMENT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT, household_id INTEGER NOT NULL REFERENCES households(id),
  email TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL, password_hash TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS invites (
  code_hash TEXT PRIMARY KEY, household_id INTEGER NOT NULL REFERENCES households(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS cares (
  id INTEGER PRIMARY KEY AUTOINCREMENT, animal_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'soin', name TEXT NOT NULL, last_done TEXT, next_due TEXT,
  every_count INTEGER, every_unit TEXT, notes TEXT
);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT, animal_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  title TEXT NOT NULL, date TEXT NOT NULL, ongoing INTEGER NOT NULL DEFAULT 1, notes TEXT
);
CREATE TABLE IF NOT EXISTS snoozes (
  kind TEXT NOT NULL, ref_id INTEGER NOT NULL, until TEXT NOT NULL, PRIMARY KEY (kind, ref_id)
);
CREATE TABLE IF NOT EXISTS push_subscriptions (
  endpoint TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, keys TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS notifications_sent (
  kind TEXT NOT NULL, ref_id INTEGER NOT NULL, due TEXT NOT NULL, stage TEXT NOT NULL, PRIMARY KEY (kind, ref_id, due, stage)
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_weights_animal ON weights(animal_id, date);
CREATE INDEX IF NOT EXISTS idx_vaccinations_animal ON vaccinations(animal_id, date);
CREATE INDEX IF NOT EXISTS idx_photos_animal ON photos(animal_id);
CREATE INDEX IF NOT EXISTS idx_cares_animal ON cares(animal_id);
CREATE INDEX IF NOT EXISTS idx_events_animal ON events(animal_id);
`;

// Rien n'est supprimé ni renommé : on ajoute seulement des tables et des colonnes.
db.transaction(() => {
  db.exec(legacy);
  db.exec(additions);
  const columns = {
    animals: {
      species: 'TEXT', default_weight_unit: "TEXT DEFAULT 'kg'", birth_date: 'TEXT', death_date: 'TEXT',
      household_id: 'INTEGER REFERENCES households(id)', allergies: 'TEXT', neutered: 'TEXT',
      weight_goal_kg: 'REAL', weight_goal_since: 'TEXT'
    },
    weights: { weight_unit: "TEXT NOT NULL DEFAULT 'kg'" },
    vaccinations: { valid_until: 'TEXT' },
    photos: { mime_type: 'TEXT', taken_at: 'TEXT', caption: 'TEXT', size_bytes: 'INTEGER' }
  };
  for (const [table, cols] of Object.entries(columns)) {
    for (const [c, type] of Object.entries(cols)) {
      if (!hasColumn(table, c)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${c} ${type}`);
    }
  }
  db.exec('CREATE INDEX IF NOT EXISTS idx_animals_household ON animals(household_id)');
  db.pragma(`user_version = ${VERSION}`);
})();

export const getSetting = (k) => db.prepare('SELECT value FROM settings WHERE key = ?').get(k)?.value;
export const setSetting = (k, v) =>
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(k, v);

export default db;
