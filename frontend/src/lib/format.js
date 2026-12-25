const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => iso(new Date());
const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const valid = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const fmt = (s, o) => (valid(s) ? new Intl.DateTimeFormat('fr-FR', o).format(parse(s)) : s || '');
export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');

export const longDate = (s) => fmt(s, { day: 'numeric', month: 'long', year: 'numeric' });
export const shortDate = (s) => fmt(s, { day: 'numeric', month: 'short', year: 'numeric' });
export const monthYear = (s) => fmt(s, { month: 'long', year: 'numeric' });
export const shortMonth = (s) => fmt(s, { month: 'short', year: 'numeric' });
export const weekday = (s) => cap(fmt(s, { weekday: 'long', day: 'numeric', month: 'long' }));
export const year = (s) => (s || '').slice(0, 4);

export function addInterval(date, count, unit) {
  const d = parse(date);
  if (unit === 'jour') d.setDate(d.getDate() + count);
  else if (unit === 'semaine') d.setDate(d.getDate() + 7 * count);
  else {
    const day = d.getDate();
    d.setDate(1); d.setMonth(d.getMonth() + count * (unit === 'an' ? 12 : 1));
    d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  }
  return iso(d);
}
export const months = (a, b) => (parse(b) - parse(a)) / 86400000 / 30.4375;

export function age(birth, end) {
  if (!valid(birth)) return '';
  const a = parse(birth), b = valid(end) ? parse(end) : new Date();
  let m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() - (b.getDate() < a.getDate() ? 1 : 0);
  if (m < 0) return '';
  if (m === 0) { const j = Math.floor((b - a) / 86400000); return `${j} jour${j > 1 ? 's' : ''}`; }
  const y = Math.floor(m / 12); m %= 12;
  const ys = y ? `${y} an${y > 1 ? 's' : ''}` : '';
  return y >= 5 || !m ? ys || `${m} mois` : [ys, `${m} mois`].filter(Boolean).join(' et ');
}

const number = (n, d) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: d }).format(n);
export const toUnit = (kg, unit) => (unit === 'g' ? kg * 1000 : kg);
export const weight = (kg, unit) => (kg == null ? '' : `${number(toUnit(kg, unit), unit === 'g' ? 0 : 2)}\u00a0${unit === 'g' ? 'g' : 'kg'}`);
export const delta = (kg, unit) => `${kg > 0 ? '+' : kg < 0 ? '−' : ''}${number(Math.abs(toUnit(kg, unit)), unit === 'g' ? 0 : 2)}`;
export const plain = (kg, unit) => (kg == null ? '' : String(Math.round(toUnit(kg, unit) * 1000) / 1000).replace('.', ','));

export const dayCount = (n) => (n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : `${n} jours`);
export const late = (n) => `depuis ${-n} jour${n < -1 ? 's' : ''}`;
export const every = (c) => {
  if (!c.every_count) return '';
  const f = c.every_unit === 'semaine' || false;
  const plural = { jour: 'jours', semaine: 'semaines', mois: 'mois', an: 'ans' }[c.every_unit];
  return c.every_count === 1 ? (f ? 'Toutes les semaines' : `Tous les ${plural}`) : `${f ? 'Toutes' : 'Tous'} les ${c.every_count} ${plural}`;
};
// Sur les petites cartes : les années seules dès 1 an.
export const shortAge = (birth) => age(birth).split(' et ')[0];
