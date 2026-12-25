// Copie la base dans data/sauvegardes et garde les 10 dernières copies. Les photos n'y sont pas.
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';

const { dataDir } = await import('../db.js');
const dir = path.join(dataDir, 'sauvegardes');
fs.mkdirSync(dir, { recursive: true });
const file = path.join(dir, `${new Date().toISOString().replace(/[:.]/g, '-')}.sqlite`);
const db = new Database(path.join(dataDir, 'animaux.sqlite'), { readonly: true });
db.prepare('VACUUM INTO ?').run(file);
db.close();
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.sqlite')).sort().slice(0, -10)) fs.rmSync(path.join(dir, f));
console.log(`Base sauvegardée : ${path.basename(file)}`);
