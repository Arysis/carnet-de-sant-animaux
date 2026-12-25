<template>
  <main class="page narrow"><nav><BackLink :to="`/animaux/${route.params.id}`">{{ a?.name || 'Retour' }}</BackLink></nav><p v-if="error" class="error" role="alert">{{ error }}</p>
    <template v-if="a"><header><h1>Poids</h1><template v-if="last"><p class="huge">{{ weight(last.weight_kg, unit) }}</p><p class="soft">Pesé le {{ longDate(last.date) }}</p></template></header>
      <section v-if="last" class="card"><WeightPanel :animal="a" /></section>
      <section v-if="goal" class="card tint stack"><div class="row between"><strong>{{ goal.text }}</strong><span>Objectif {{ weight(a.weight_goal_kg, unit) }}</span></div><div class="bar" role="img" :aria-label="`${goal.pct} % du chemin fait`"><div :style="{ width: goal.pct + '%' }"></div></div></section>
      <section v-if="last" class="stack"><h2>Pesées</h2><ul class="list num"><li v-for="w in rows" :key="w.id"><RouterLink :to="`/animaux/${a.id}/pesees/${w.id}`" class="link-row"><span>{{ longDate(w.date) }}</span><span><strong>{{ weight(w.weight_kg, unit) }}</strong> <span v-if="w.d != null" class="soft">{{ delta(w.d, unit) }}</span></span></RouterLink></li></ul></section>
      <RouterLink v-if="!a.death_date" :to="`/ajouter?animal=${a.id}&type=pesee`" class="btn main wide">Ajouter une pesée</RouterLink></template></main>
</template>
<script setup>
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import BackLink from '@/components/BackLink.vue';
import WeightPanel from '@/components/WeightPanel.vue';
import { get } from '@/lib/api.js';
import { weight, longDate, delta } from '@/lib/format.js';
const route = useRoute(), a = ref(null), error = ref('');
const unit = computed(() => a.value.default_weight_unit), last = computed(() => a.value.weights.at(-1));
const rows = computed(() => a.value.weights.map((w, i, l) => ({ ...w, d: i ? Math.round((w.weight_kg - l[i - 1].weight_kg) * 1e5) / 1e5 : null })).reverse());
const goal = computed(() => {
  const g = a.value.weight_goal_kg;
  if (!g || !last.value) return null;
  const from = a.value.weights.find((w) => w.date >= (a.value.weight_goal_since || '')) || a.value.weights[0];
  const total = from.weight_kg - g, rest = last.value.weight_kg - g;
  const reached = total === 0 || rest === 0 || Math.sign(rest) !== Math.sign(total);
  return { text: reached ? 'Objectif atteint' : `Encore ${weight(Math.abs(rest), unit.value)}`, pct: reached ? 100 : Math.max(0, Math.min(100, Math.round((1 - rest / total) * 100))) };
});
get(`/animals/${route.params.id}`).then((x) => { a.value = x; }, (e) => { error.value = e.message; });
</script>
<style scoped>.huge { font: 600 52px/1.1 var(--title); margin-top: 10px; } .bar { height: 12px; background: #fff; } .bar div { height: 12px; background: var(--green); }</style>
