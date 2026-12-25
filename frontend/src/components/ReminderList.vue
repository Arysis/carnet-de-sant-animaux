<template>
  <div class="stack">
    <div v-if="undo" class="card tint row" role="status"><span class="grow"><strong>{{ undo.name }} : noté aujourd’hui</strong></span><button class="btn text" @click="cancel">Annuler</button></div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <div v-for="r in urgent" :key="r.kind + r.id" class="card alert stack">
      <div class="row"><PetPhoto :photo-id="photo(r)" :name="r.animal" style="width: 48px; height: 48px" /><div class="grow"><strong>{{ title(r) }}</strong><br><span class="late">{{ r.days < 0 ? `En retard ${late(r.days)}` : 'Aujourd’hui' }}</span></div></div>
      <div class="actions"><button class="btn main" @click="done(r)">{{ r.care_kind === 'pesee' ? 'Peser' : 'C’est fait' }}</button>
        <span v-if="r.snoozed_until" class="small soft center">Je te le redis le {{ longDate(r.snoozed_until) }}</span><button v-else class="btn" @click="snooze(r)">Dans 3 jours</button></div>
    </div>
    <ul v-if="shown.length" class="list">
      <li v-for="r in shown" :key="r.kind + r.id"><RouterLink class="link-row" :to="editLink(r)"><span class="row grow"><PetPhoto :photo-id="photo(r)" :name="r.animal" style="width: 40px; height: 40px" /><span class="grow"><strong>{{ title(r) }}</strong><br><span class="soft small">{{ r.days > 300 ? longDate(r.due) : weekday(r.due) }}</span></span></span><span class="ok small" style="align-self: center; white-space: nowrap">{{ dayCount(r.days) }}</span></RouterLink></li>
    </ul>
    <button v-if="coming.length > 4" class="btn text" style="align-self: flex-start" @click="all = !all">{{ all ? 'Voir moins' : `Voir les ${coming.length} rappels` }}</button>
    <p v-if="!reminders.length" class="card soft">Aucun rappel pour le moment. Ajoute un vaccin ou un soin, et tu seras prévenu à temps.</p>
  </div>
</template>
<script setup>
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import PetPhoto from './PetPhoto.vue';
import { post, put } from '@/lib/api.js';
import { late, longDate, weekday, dayCount } from '@/lib/format.js';
const p = defineProps({ reminders: { type: Array, required: true }, animals: { type: Array, default: () => [] } });
const emit = defineEmits(['changed']);
const router = useRouter();
const all = ref(false), undo = ref(null), error = ref('');
const urgent = computed(() => p.reminders.filter((r) => r.days <= 0));
const coming = computed(() => p.reminders.filter((r) => r.days > 0));
const shown = computed(() => (all.value ? coming.value : coming.value.slice(0, 4)));
const photo = (r) => p.animals.find((a) => a.id === r.animal_id)?.photo_id ?? undefined;
const title = (r) => `${r.kind === 'vaccin' ? `Vaccin ${r.name}` : r.name} : ${r.animal}`;
const editLink = (r) => `/animaux/${r.animal_id}/${r.kind === 'vaccin' ? 'vaccins' : 'soins'}/${r.id}`;
async function run(fn) { error.value = ''; try { await fn(); emit('changed'); } catch (e) { error.value = e.message; } }
function done(r) {
  // Un vaccin refait a une nouvelle date de validité : on l'ajoute au lieu de deviner.
  if (r.kind === 'vaccin') return router.push({ path: '/ajouter', query: { animal: r.animal_id, type: 'vaccin', nom: r.name } });
  if (r.care_kind === 'pesee') return router.push({ path: '/ajouter', query: { animal: r.animal_id, type: 'pesee' } });
  run(async () => { const { previous } = await post(`/cares/${r.id}/done`); undo.value = previous; });
}
const cancel = () => run(async () => { await put(`/cares/${undo.value.id}`, undo.value); undo.value = null; });
const snooze = (r) => run(() => post(`/reminders/${r.kind}/${r.id}/snooze`));
</script>
<style scoped>.actions { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; align-items: center; } .center { text-align: center; } .link-row { align-items: center; }</style>
