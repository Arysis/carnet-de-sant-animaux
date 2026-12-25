<template>
  <div ref="box" class="box">
    <svg v-if="data" role="img" :aria-label="data.alt" :width="w" :height="h" :viewBox="`0 0 ${w} ${h}`" style="display: block; touch-action: pan-y"
      @pointermove="pick" @pointerdown="pick" @pointerleave="(e) => e.pointerType === 'mouse' && (active = null)">
      <g v-for="t in data.yt" :key="t.v"><line :x1="L" :x2="w - 6" :y1="t.y" :y2="t.y" stroke="#E6EEE6" /><text :x="L - 8" :y="t.y + 4" text-anchor="end">{{ t.l }}</text></g>
      <text v-for="t in data.xt" :key="t.x" :x="t.x" :y="h - 5" :text-anchor="t.a">{{ t.l }}</text>
      <path v-if="data.band" :d="data.band" fill="#CBE6CD" /><text v-if="data.band" class="note" :x="L + 6" y="18">Zone habituelle</text>
      <template v-if="data.goal"><path :d="`M${L} ${data.goal}H${w - 6}`" stroke="#1F5A23" stroke-width="2" stroke-dasharray="6 5" /><text class="note" :x="L + 6" :y="data.goal + 18">Objectif</text></template>
      <path :d="data.line" fill="none" stroke="#2E7D32" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
      <template v-if="data.dots.length < 40"><circle v-for="(d, i) in data.dots" :key="i" :cx="d.x" :cy="d.y" r="4.5" fill="#fff" stroke="#2E7D32" stroke-width="2.5" /></template>
      <template v-if="dot"><path :d="`M${dot.x} 8V${h - 30}`" stroke="#1F5A23" stroke-dasharray="3 4" /><circle :cx="dot.x" :cy="dot.y" r="6.5" fill="#2E7D32" stroke="#fff" stroke-width="2.5" /></template>
    </svg>
    <div v-if="dot" class="tip" :style="tip"><strong>{{ dot.kg }}</strong><span>{{ dot.day }}</span></div>
  </div>
</template>
<script setup>
import { computed, onMounted, onBeforeUnmount, ref } from 'vue';
import { months, shortMonth, shortDate, toUnit, weight, addInterval } from '@/lib/format.js';
import { referenceFor } from '@/lib/growth.js';
const p = defineProps({ weights: Array, unit: String, mode: String, goal: Number, birth: String, breed: String });
const box = ref(null), w = ref(320), h = computed(() => (w.value > 520 ? 290 : 240));
let ro;
onMounted(() => { ro = new ResizeObserver(([e]) => { w.value = Math.max(240, Math.floor(e.contentRect.width)); }); ro.observe(box.value); });
onBeforeUnmount(() => ro?.disconnect());
const L = 44;
function ticks(lo, hi) {
  const raw = (hi - lo) / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map((k) => k * mag).find((s) => s >= raw);
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step / 1e6; v += step) out.push(+v.toFixed(6));
  return out;
}
const data = computed(() => {
  const growth = p.mode === 'croissance';
  const src = p.weights.map((x) => ({ ...x, m: months(growth ? p.birth : p.weights[0].date, x.date), v: toUnit(x.weight_kg, p.unit) })).filter((x) => !growth || (x.m >= 0 && x.m <= 24.5));
  if (!src.length) return null;
  const ref_ = growth && referenceFor(p.breed);
  const goal = !growth && p.goal ? toUnit(p.goal, p.unit) : null;
  const k = p.unit === 'g' ? 1000 : 1;
  const x0 = growth ? (ref_ ? Math.min(2, src[0].m) : 0) : 0;
  let x1 = growth ? (ref_ ? 24 : Math.max(3, src.at(-1).m)) : src.at(-1).m;
  if (x1 - x0 < 0.1) x1 = x0 + 1;
  const vals = [...src.map((s) => s.v), ...(goal ? [goal] : []), ...(ref_ ? [0, 18 * k] : growth ? [0] : [])];
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = (hi - lo || hi * 0.2) * 0.15;
  hi += ref_ ? 0 : pad; if (!growth) lo = Math.max(0, lo - pad * (goal ? 1.6 : 1));
  const X = (m) => +(L + 6 + ((m - x0) / (x1 - x0)) * (w.value - L - 24)).toFixed(1);
  const Y = (v) => +(h.value - 30 - ((v - lo) / (hi - lo)) * (h.value - 42)).toFixed(1);
  const path = (a) => a.map(([m, v], i) => `${i ? 'L' : 'M'}${X(m)} ${Y(v)}`).join('');
  const n = Math.max(1, Math.min(w.value > 520 ? 5 : 2, Math.floor(x1 - x0)));
  const xt = growth
    ? (ref_ ? [2, 6, 12, 18, 24] : ticks(0, x1).filter((v) => Number.isInteger(v))).map((m, i, a) => ({ x: X(m), l: i === a.length - 1 ? `${m} mois` : String(m) }))
    : Array.from({ length: n + 1 }, (_, i) => { const m = (x1 * i) / n; return { x: X(m), l: shortMonth(addInterval(src[0].date, Math.round(m * 30.4375), 'jour')) }; });
  xt.forEach((t, i) => { t.a = i === xt.length - 1 && xt.length > 1 ? 'end' : i ? 'middle' : 'start'; if (t.a === 'end') t.x = Math.min(t.x + 10, w.value - 4); });
  return {
    yt: ticks(lo, hi).map((v) => ({ v, y: Y(v), l: String(+v.toFixed(2)).replace('.', ',') })), xt, goal: goal && Y(goal),
    line: path(src.map((s) => [s.m, s.v])), dots: src.map((s) => ({ x: X(s.m), y: Y(s.v), kg: weight(s.weight_kg, p.unit), day: shortDate(s.date) })),
    band: ref_ ? path(ref_.high.map(([m, v]) => [m, v * k])) + path([...ref_.low].reverse().map(([m, v]) => [m, v * k])).replace('M', 'L') + 'Z' : '',
    alt: `Poids de ${weight(src[0].weight_kg, p.unit)} le ${shortDate(src[0].date)} à ${weight(src.at(-1).weight_kg, p.unit)} le ${shortDate(src.at(-1).date)}`
  };
});

// Le point le plus proche du curseur ou du doigt, sans avoir à viser juste.
const active = ref(null);
const dot = computed(() => (active.value == null ? null : data.value?.dots[active.value] ?? null));
function pick(e) {
  const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
  const all = data.value.dots;
  active.value = all.reduce((best, d, i) => (Math.abs(d.x - x) < Math.abs(all[best].x - x) ? i : best), 0);
}
// L'étiquette reste dans le cadre, et passe sous le point quand il est tout en haut.
const tip = computed(() => {
  const { x, y } = dot.value, below = y < 72;
  return { left: `${Math.min(Math.max(x, 58), w.value - 58)}px`, top: `${below ? y + 14 : y - 14}px`, transform: `translate(-50%, ${below ? '0' : '-100%'})` };
});
</script>
<style scoped>.box { position: relative; } .tip { position: absolute; pointer-events: none; background: #1c2b1f; color: #fff; border-radius: 2px; padding: 6px 10px; display: flex; flex-direction: column; align-items: center; white-space: nowrap; font-size: 14px; line-height: 1.3; } .tip strong { font-size: 16px; }
text { font-size: 13px; fill: #536157; } .note { font-weight: 600; fill: #1f5a23; }</style>
