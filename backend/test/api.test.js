import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import Database from 'better-sqlite3';
import sharp from 'sharp';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'carnet-'));
Object.assign(process.env, { DATA_DIR: path.join(dir, 'data'), UPLOADS_DIR: path.join(dir, 'uploads'), LIMITE_CONNEXION: '1000' });
fs.mkdirSync(process.env.DATA_DIR); fs.mkdirSync(process.env.UPLOADS_DIR);

// Une base telle que l'ancienne app l'a laissée.
const old = new Database(path.join(process.env.DATA_DIR, 'animaux.sqlite'));
old.exec(fs.readFileSync(new URL('./ancien-schema.sql', import.meta.url), 'utf8'));
old.exec(`INSERT INTO animals (name, breed, species, birth_date, antecedents, notes) VALUES ('Ancien', 'Welsh Corgi Pembroke', 'Chien', '14/03/2022', 'otite', 'note'), ('Vieux rat', NULL, 'Rat', NULL, NULL, NULL);
  INSERT INTO weights (animal_id, date, weight_kg) VALUES (1, '01/02/2025', 12.5), (1, '2025-03-01', 12.8), (2, '2025-03-01', 0.312);
  INSERT INTO vaccinations (animal_id, vaccine_name, date) VALUES (1, 'Rage', '2025-01-01');
  INSERT INTO photos (animal_id, filename, is_profile) VALUES (1, 'vieille.jpg', 1);`);
old.close();
const jpeg = (d) => sharp({ create: { width: 900, height: 600, channels: 3, background: '#2e7d32' } }).withExif({ IFD2: { DateTimeOriginal: d } }).jpeg().toBuffer();
fs.writeFileSync(path.join(process.env.UPLOADS_DIR, 'vieille.jpg'), await jpeg('2023:08:12 10:00:00'));

const { default: app } = await import('../src/app.js');
const { db } = await import('../src/db.js');
const { today, addInterval } = await import('../src/dates.js');
const { sendDueReminders, checkEndpoint } = await import('../src/push.js');
let server, base;
before(() => new Promise((r) => { server = app.listen(0, () => { base = `http://localhost:${server.address().port}`; r(); }); }));
after(() => { server.close(); db.close(); fs.rmSync(dir, { recursive: true, force: true }); });

function client() {
  let cookie = '';
  return async (method, url, body, headers = {}) => {
    const form = body instanceof FormData;
    const r = await fetch(base + url, { method, body: form ? body : body && JSON.stringify(body), headers: { ...(body && !form ? { 'Content-Type': 'application/json' } : {}), cookie, ...headers } });
    const set = r.headers.getSetCookie()[0];
    if (set) cookie = set.split(';')[0];
    const json = (r.headers.get('content-type') || '').includes('json');
    return { status: r.status, body: json ? await r.json() : Buffer.from(await r.arrayBuffer()), type: r.headers.get('content-type') };
  };
}
const a = client(), b = client(), c = client();
const account = (n) => ({ name: n, email: `${n}@test.fr`, password: 'motdepasse-long' });
let dog;

test('la migration garde tout et fait une copie avant', () => {
  assert.ok(fs.readdirSync(process.env.DATA_DIR).some((f) => f.startsWith('avant-migration')));
  assert.equal(db.prepare('SELECT COUNT(*) n FROM animals').get().n, 2);
  assert.equal(db.prepare('SELECT antecedents FROM animals WHERE id = 1').get().antecedents, 'otite');
});

test('inscription, et rien sans connexion', async () => {
  assert.equal((await a('GET', '/api/animals')).status, 401);
  assert.equal((await a('POST', '/api/account/signup', { ...account('a'), password: 'court' })).status, 400);
  assert.equal((await a('POST', '/api/account/signup', account('a'))).status, 201);
  assert.equal((await b('POST', '/api/account/signup', account('b'))).status, 201);
  assert.equal((await client()('POST', '/api/account/signup', account('A'))).status, 409);
  assert.equal((await client()('POST', '/api/account/login', { email: 'a@test.fr', password: 'mauvais-mot' })).status, 401);
  assert.deepEqual((await a('GET', '/api/animals')).body, []); // les anciens animaux ne vont à personne tout seuls
});

test('adopter rattache les anciens animaux et date les photos', async () => {
  const out = execFileSync('node', ['src/scripts/adopter.js', 'a@test.fr'], { cwd: new URL('..', import.meta.url), env: process.env }).toString();
  assert.match(out, /2 animaux, 3 pesées, 1 vaccins, 1 photos \(1 datées, 0/);
  const x = (await a('GET', '/api/animals/1')).body;
  assert.deepEqual([x.birth_date, x.weights[0].date, x.photos[0].date], ['2022-03-14', '2025-02-01', '2023-08-12']);
  assert.equal((await a('GET', '/api/photos/1/petit')).type, 'image/webp');
  assert.deepEqual((await a('GET', '/api/animals')).body.map((y) => y.undated_vaccines), [1, 0]);
});

test('un autre foyer ne voit ni ne modifie rien', async () => {
  for (const [m, u, d] of [['GET', '/api/animals/1'], ['PUT', '/api/animals/1', { name: 'x' }], ['DELETE', '/api/animals/1'], ['POST', '/api/animals/1/weights', { weight: 1, date: today() }],
    ['DELETE', '/api/weights/1'], ['PUT', '/api/vaccinations/1', { vaccine_name: 'x', date: today() }], ['GET', '/api/photos/1/petit'], ['GET', '/api/photos/1/original'], ['DELETE', '/api/photos/1'], ['POST', '/api/reminders/vaccin/1/snooze', {}]]) {
    assert.equal((await b(m, u, d)).status, 404, `${m} ${u}`);
  }
  assert.equal((await a('DELETE', '/api/animals/1', null, { origin: 'https://mechant.example' })).status, 403);
  assert.equal((await fetch(`${base}/uploads/vieille.jpg`)).headers.get('content-type')?.startsWith('image/') ?? false, false);
});

test('rappels : vaccin remplacé, soin répété, report, pesée', async () => {
  dog = (await a('POST', '/api/animals', { name: 'Nougat', species: 'Chien', default_weight_unit: 'kg', weight_goal: '13,0' })).body.id;
  const u = `/api/animals/${dog}`;
  await a('POST', `${u}/vaccinations`, { vaccine_name: 'Rage', date: '2024-01-01', valid_until: '2025-01-01' });
  assert.equal((await a('GET', u)).body.reminders.length, 1);
  await a('POST', `${u}/vaccinations`, { vaccine_name: 'rage ', date: today(), valid_until: addInterval(today(), 1, 'an') });
  const r = (await a('GET', u)).body.reminders;
  assert.equal(r.length, 1); assert.ok(r[0].days >= 365);
  const care = (await a('POST', `${u}/cares`, { name: 'Vermifuge', next_due: today(), every_count: 3, every_unit: 'mois' })).body.id;
  assert.equal((await a('POST', `/api/cares/${care}/done`)).body.next_due, addInterval(today(), 3, 'mois'));
  assert.equal((await a('POST', `/api/reminders/soin/${care}/snooze`)).body.until, addInterval(today(), 3, 'jour'));
  const w = (await a('POST', `${u}/cares`, { kind: 'pesee', name: 'Peser', next_due: '2025-01-01', every_count: 1, every_unit: 'semaine' })).body.id;
  assert.equal((await a('POST', `${u}/weights`, { weight: '13,6', unit: 'kg', date: today() })).status, 201);
  const x = (await a('GET', u)).body;
  assert.equal(x.cares.find((k) => k.id === w).next_due, addInterval(today(), 1, 'semaine'));
  assert.equal(x.weights[0].weight_kg, 13.6); assert.equal(x.weight_goal_kg, 13);
  assert.equal((await a('POST', `${u}/weights`, { weight: 'abc', date: today() })).status, 400);
  assert.equal((await a('POST', `${u}/weights`, { weight: 1, date: '2026-02-31' })).status, 400);
  assert.equal(addInterval('2026-01-31', 1, 'mois'), '2026-02-28');
});

test('photos : type vérifié, première photo en portrait, date de prise de vue', async () => {
  const f = new FormData();
  f.append('photos', new Blob([await jpeg('2024:08:15 09:00:00')]), 'été.jpg');
  f.append('photos', new Blob(['<script>alert(1)</script>']), 'faux.jpg');
  const r = await a('POST', `/api/animals/${dog}/photos`, f);
  assert.equal(r.status, 201); assert.equal(r.body.added.length, 1); assert.deepEqual(r.body.refused, ['faux.jpg']);
  const x = (await a('GET', `/api/animals/${dog}`)).body;
  assert.equal(x.photos[0].date, '2024-08-15'); assert.equal(x.photo_id, r.body.added[0]);
  assert.equal(fs.readdirSync(path.join(process.env.UPLOADS_DIR, '.tmp')).length, 0);
});

test('invitation : un code, une fois, même foyer', async () => {
  const { code } = (await a('POST', '/api/account/invites')).body;
  assert.equal((await c('POST', '/api/account/signup', { ...account('c'), code: code.toLowerCase() })).status, 201);
  assert.equal((await c('GET', '/api/animals')).body.length, 3);
  assert.equal((await client()('POST', '/api/account/signup', { ...account('d'), code })).status, 400);
});

test('notifications : une seule fois par étape, jamais pour un animal décédé', async () => {
  assert.throws(() => checkEndpoint('https://192.168.1.1/x')); assert.throws(() => checkEndpoint('https://fcm.googleapis.com.mechant.fr/x'));
  assert.equal((await a('POST', '/api/account/push', { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: 'x', auth: 'y' } })).status, 201);
  await a('POST', `/api/animals/${dog}/cares`, { name: 'Griffes', next_due: today() });
  const got = []; const send = async (u, m) => { got.push(m); return 1; };
  await sendDueReminders(send); const n = got.length;
  assert.ok(got.some((m) => m.title === 'Griffes : Nougat')); await sendDueReminders(send); assert.equal(got.length, n);
  await a('PUT', `/api/animals/${dog}`, { name: 'Nougat', death_date: today() });
  assert.equal((await a('GET', `/api/animals/${dog}`)).body.reminders.length, 0);
});

test('supprimer un compte garde le carnet tant qu’un membre reste', async () => {
  assert.equal((await a('DELETE', '/api/account/me', { password: 'faux' })).status, 400);
  assert.equal((await a('DELETE', '/api/account/me', { password: 'motdepasse-long' })).status, 200);
  assert.equal((await a('GET', '/api/animals')).status, 401);
  assert.equal((await c('GET', '/api/animals')).body.length, 3);
  assert.equal((await c('DELETE', '/api/account/me', { password: 'motdepasse-long' })).status, 200);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM animals').get().n, 0);
  assert.deepEqual(fs.readdirSync(process.env.UPLOADS_DIR).filter((f) => !f.startsWith('.')), []);
});
