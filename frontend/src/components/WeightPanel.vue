<template>
  <div class="stack">
    <div class="row wrap between"><div><h2>{{ heading }}</h2><p v-if="sub" class="soft small">{{ sub }}</p></div>
      <div v-if="animal.birth_date && animal.weights.length > 1" class="chips" role="group" aria-label="Choisir la courbe"><button v-for="m in modes" :key="m.k" class="chip off-tint" :aria-pressed="mode === m.k" @click="mode = m.k">{{ m.l }}</button></div></div>
    <WeightChart v-if="points.length > 1" :key="mode" :weights="points" :unit="animal.default_weight_unit" :mode="mode" :goal="animal.weight_goal_kg" :birth="animal.birth_date" :breed="animal.breed" />
    <p v-else class="soft">{{ mode === 'croissance' ? 'Pas assez de pesées avant ses 2 ans pour tracer sa croissance.' : 'La courbe apparaît à partir de deux pesées.' }}</p>
  </div>
</template>
<script setup>
import { computed, ref } from 'vue';
import WeightChart from './WeightChart.vue';
import { weight, longDate, months } from '@/lib/format.js';
const p = defineProps({ animal: { type: Object, required: true } });
const mode = ref('suivi');
const modes = computed(() => [{ k: 'suivi', l: p.animal.weight_goal_kg ? 'Régime' : 'Évolution' }, { k: 'croissance', l: 'Croissance' }]);
const points = computed(() => {
  const a = p.animal;
  if (mode.value === 'croissance') return a.weights.filter((x) => { const m = months(a.birth_date, x.date); return m >= 0 && m <= 24.5; });
  const from = a.weight_goal_kg && a.weight_goal_since;
  const some = from ? a.weights.filter((x) => x.date >= from) : a.weights;
  return some.length > 1 ? some : a.weights;
});
const change = computed(() => (points.value.length > 1 ? Math.round((points.value.at(-1).weight_kg - points.value[0].weight_kg) * 1e5) / 1e5 : 0));
const heading = computed(() => {
  if (mode.value === 'croissance') return 'Sa croissance';
  const c = change.value, u = p.animal.default_weight_unit;
  return points.value.length < 2 ? 'Évolution' : !c ? 'Poids stable' : `${weight(Math.abs(c), u)} ${c < 0 ? 'perdus' : 'pris'}`;
});
const sub = computed(() => (points.value.length < 2 ? '' : mode.value === 'croissance' ? 'Pendant ses 2 premières années' : `Depuis le ${longDate(points.value[0].date)}`));
</script>
