import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, 'animaux.sqlite');
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Run schema if not exists
const schemaPath = path.join(__dirname, 'schema.sql');
const schema = fs.readFileSync(schemaPath, 'utf-8');
db.exec(schema);

// Lightweight migrations: add columns if missing
function columnExists(table, column) {
  const stmt = db.prepare(`PRAGMA table_info(${table})`);
  const cols = stmt.all();
  return cols.some(c => c.name === column);
}

if (!columnExists('animals', 'species')) {
  db.exec("ALTER TABLE animals ADD COLUMN species TEXT;");
}
if (!columnExists('animals', 'default_weight_unit')) {
  db.exec("ALTER TABLE animals ADD COLUMN default_weight_unit TEXT DEFAULT 'kg';");
}
if (!columnExists('weights', 'weight_unit')) {
  db.exec("ALTER TABLE weights ADD COLUMN weight_unit TEXT NOT NULL DEFAULT 'kg';");
}
if (!columnExists('animals', 'birth_date')) {
  db.exec("ALTER TABLE animals ADD COLUMN birth_date TEXT;");
}
if (!columnExists('animals', 'death_date')) {
  db.exec("ALTER TABLE animals ADD COLUMN death_date TEXT;");
}

// Add mime_type to photos for image/video support
if (!columnExists('photos', 'mime_type')) {
  db.exec("ALTER TABLE photos ADD COLUMN mime_type TEXT;");
}

export default db;
