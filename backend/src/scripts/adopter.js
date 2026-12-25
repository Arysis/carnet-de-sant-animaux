// Rattache les animaux de l'ancienne app (sans propriétaire) à un compte : npm run adopter -- adresse@mail.fr
import 'dotenv/config';
import fs from 'fs';

const { default: db } = await import('../db.js');
const { takenAt, originalPath, identify } = await import('../media.js');
const { normalizeDate } = await import('../dates.js');

const email = process.argv[2];
const user = email && db.prepare('SELECT * FROM users WHERE email = ?').get(email);
if (!user) { console.error('Donne l’adresse d’un compte déjà créé dans l’app : npm run adopter -- adresse@mail.fr'); process.exit(1); }

const animals = db.prepare('SELECT * FROM animals WHERE household_id IS NULL').all();
const count = Object.fromEntries(['weights', 'vaccinations', 'photos'].map((t) => [t, 0]));
let missing = 0;
let dated = 0;
for (const a of animals) {
  for (const t of Object.keys(count)) count[t] += db.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE animal_id = ?`).get(a.id).n;
  for (const p of db.prepare('SELECT * FROM photos WHERE animal_id = ?').all(a.id)) {
    const f = originalPath(p);
    if (!fs.existsSync(f)) { missing++; console.warn(`Fichier absent : ${p.filename}`); continue; }
    const type = await identify(f);
    const taken = p.taken_at || (await takenAt(f));
    if (taken) dated++;
    db.prepare('UPDATE photos SET mime_type = COALESCE(?, mime_type), taken_at = ?, size_bytes = ? WHERE id = ?').run(type?.mime ?? null, taken, fs.statSync(f).size, p.id);
  }
}
db.transaction(() => {
  for (const a of animals) {
    db.prepare('UPDATE animals SET household_id = ?, birth_date = ?, death_date = ? WHERE id = ?')
      .run(user.household_id, normalizeDate(a.birth_date) ?? (a.birth_date || null), normalizeDate(a.death_date) ?? (a.death_date || null), a.id);
    for (const t of ['weights', 'vaccinations']) {
      for (const r of db.prepare(`SELECT id, date FROM ${t} WHERE animal_id = ?`).all(a.id)) {
        const d = normalizeDate(r.date);
        if (d && d !== r.date) db.prepare(`UPDATE ${t} SET date = ? WHERE id = ?`).run(d, r.id);
      }
    }
  }
})();
console.log(`Rattachés à ${user.email} : ${animals.length} animaux, ${count.weights} pesées, ${count.vaccinations} vaccins, ${count.photos} photos (${dated} datées, ${missing} fichiers absents).`);
