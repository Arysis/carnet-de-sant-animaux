import * as webpush from 'web-push';
import db, { getSetting, setSetting } from './db.js';
import { listReminders, stageOf } from './reminders.js';
import { currentHour } from './dates.js';
import { bad } from './http.js';

function keys() {
  let k = getSetting('vapid');
  if (!k) { k = JSON.stringify(webpush.generateVAPIDKeys()); setSetting('vapid', k); }
  return JSON.parse(k);
}
const vapid = keys();
webpush.setVapidDetails(process.env.CONTACT || 'mailto:contact@example.com', vapid.publicKey, vapid.privateKey);
export const publicKey = vapid.publicKey;

// Le serveur n'écrit qu'aux services de notification des navigateurs, jamais à une adresse choisie par un visiteur.
const HOSTS = [/^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.push\.apple\.com$/, /\.notify\.windows\.com$/];
export function checkEndpoint(endpoint) {
  let u;
  try { u = new URL(endpoint); } catch { throw bad('Abonnement invalide'); }
  if (u.protocol !== 'https:' || u.port || !HOSTS.some((h) => h.test(u.hostname))) throw bad('Abonnement invalide');
  return u.href;
}

export async function sendTo(userId, payload) {
  const subs = db.prepare('SELECT * FROM push_subscriptions WHERE user_id = ?').all(userId);
  let sent = 0;
  for (const s of subs) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: JSON.parse(s.keys) }, JSON.stringify(payload), { TTL: 86400, timeout: 10000 });
      sent++;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').run(s.endpoint);
      else console.error('Notification non envoyée :', e.statusCode || e.message);
    }
  }
  return sent;
}

export function message(r) {
  const what = r.kind === 'vaccin' ? `Vaccin ${r.name}` : r.name;
  const when = r.days < 0 ? `En retard de ${-r.days} jour${r.days < -1 ? 's' : ''}`
    : r.days === 0 ? 'C’est aujourd’hui' : r.days === 1 ? 'C’est demain' : `Dans ${r.days} jours`;
  return { title: `${what} : ${r.animal}`, body: when, url: `/animaux/${r.animal_id}`, tag: `${r.kind}-${r.id}` };
}

export async function sendDueReminders(send = sendTo) {
  const mark = db.prepare('INSERT OR IGNORE INTO notifications_sent (kind, ref_id, due, stage) VALUES (?, ?, ?, ?)');
  const unmark = db.prepare('DELETE FROM notifications_sent WHERE kind = ? AND ref_id = ? AND due = ? AND stage = ?');
  const households = db.prepare('SELECT DISTINCT u.household_id AS id FROM users u JOIN push_subscriptions p ON p.user_id = u.id').all();
  for (const h of households) {
    const users = db.prepare('SELECT id FROM users WHERE household_id = ?').all(h.id);
    for (const r of listReminders(h.id)) {
      const stage = stageOf(r);
      if (!stage || r.snoozed_until || !mark.run(r.kind, r.id, r.due, stage).changes) continue;
      let sent = 0;
      for (const u of users) sent += await send(u.id, message(r));
      if (!sent) unmark.run(r.kind, r.id, r.due, stage); // on réessaiera à l'heure suivante
    }
  }
}

export function startScheduler() {
  let running = false;
  const tick = async () => {
    const h = currentHour();
    if (running || h < 9 || h >= 21) return; // pas de notification la nuit
    running = true;
    try { await sendDueReminders(); } catch (e) { console.error(e); } finally { running = false; }
  };
  setTimeout(tick, 10000).unref();
  setInterval(tick, 3600000).unref();
}
