// Toutes les dates du carnet sont des chaînes AAAA-MM-JJ, à l'heure de Paris.
const TZ = process.env.TZ_CARNET || 'Europe/Paris';

export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
export const currentHour = () =>
  Number(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hourCycle: 'h23' }).format(new Date()));

export function isDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !isNaN(d) && d.toISOString().slice(0, 10) === s;
}

// L'ancienne app acceptait aussi JJ/MM/AAAA.
export function normalizeDate(s) {
  const m = typeof s === 'string' && s.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  const iso = m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : s;
  return isDate(iso) ? iso : null;
}

export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

export function addInterval(date, count, unit) {
  const [y, m, d] = date.split('-').map(Number);
  if (unit === 'jour' || unit === 'semaine') {
    return new Date(Date.UTC(y, m - 1, d + count * (unit === 'semaine' ? 7 : 1))).toISOString().slice(0, 10);
  }
  const months = m - 1 + count * (unit === 'an' ? 12 : 1);
  const last = new Date(Date.UTC(y, months + 1, 0)).getUTCDate(); // 31 janvier + 1 mois = 28 février
  return new Date(Date.UTC(y, months, Math.min(d, last))).toISOString().slice(0, 10);
}
