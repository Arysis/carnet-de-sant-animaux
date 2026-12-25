<template>
  <div class="card stack"><h2>Vaccins et soins</h2>
    <ul v-if="items.length" class="plain"><li v-for="i in items" :key="i.key"><RouterLink :to="i.to" class="link-row"><span class="grow"><strong>{{ i.name }}</strong><br><span class="soft small">{{ i.sub }}</span></span><span class="small right" :class="i.late ? 'late' : 'ok'">{{ i.a }}<br>{{ i.b }}</span></RouterLink></li></ul>
    <p v-else class="soft">Rien de noté pour le moment.</p>
    <button v-if="old.length" class="btn text" style="align-self: flex-start" @click="more = !more">{{ more ? 'Masquer les anciens vaccins' : `Anciens vaccins (${old.length})` }}</button>
    <ul v-if="more" class="plain"><li v-for="v in old" :key="v.id"><RouterLink :to="`/animaux/${animal.id}/vaccins/${v.id}`" class="link-row"><span>{{ v.vaccine_name }}</span><span class="soft small">{{ shortDate(v.date) }}</span></RouterLink></li></ul>
  </div>
</template>
<script setup>
import { computed, ref } from 'vue';
import { shortDate, late, every, today } from '@/lib/format.js';
const p = defineProps({ animal: { type: Object, required: true } });
const more = ref(false);
const split = computed(() => { const seen = new Set(), cur = [], old = []; for (const v of p.animal.vaccinations) { const k = v.vaccine_name.trim().toLowerCase(); (seen.has(k) ? old : cur).push(v); seen.add(k); } return { cur, old }; });
const old = computed(() => split.value.old);
const days = (d) => Math.round((Date.parse(d) - Date.parse(today())) / 86400000);
const items = computed(() => {
  const dead = p.animal.death_date;
  const status = (due, label) => { if (!due || dead) return { a: '', b: '' }; const n = days(due); return n < 0 ? { late: true, a: 'En retard', b: late(n) } : { a: label, b: shortDate(due) }; };
  return [
    ...split.value.cur.map((v) => ({ key: `v${v.id}`, to: `/animaux/${p.animal.id}/vaccins/${v.id}`, name: v.vaccine_name, sub: `Fait le ${shortDate(v.date)}`, ...(v.valid_until || dead ? status(v.valid_until, 'Valable jusqu’au') : { a: 'Ajouter', b: 'la validité' }) })),
    ...p.animal.cares.map((c) => ({ key: `c${c.id}`, to: `/animaux/${p.animal.id}/soins/${c.id}`, name: c.name, sub: every(c) || (c.last_done ? `Fait le ${shortDate(c.last_done)}` : 'Une seule fois'), ...status(c.next_due, 'Prochain') }))
  ];
});
</script>
