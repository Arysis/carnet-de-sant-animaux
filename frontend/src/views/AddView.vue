<template>
  <main class="page narrow"><nav><RouterLink :to="back" class="back">Annuler</RouterLink></nav><h1>{{ editing ? 'Modifier' : 'Ajouter au carnet' }}</h1><p v-if="error" class="error" role="alert">{{ error }}</p>
    <form v-if="ready" class="stack big-gap" @submit.prevent="save">
      <template v-if="!editing"><section class="stack"><span class="label">Pour qui ?</span><div class="who"><button v-for="a in animals" :key="a.id" type="button" :aria-pressed="a.id === animalId" @click="animalId = a.id"><span class="ring"><PetPhoto :photo-id="a.photo_id ?? undefined" :name="a.name" style="width: 54px; height: 54px" /></span><span class="small">{{ a.name }}</span></button></div></section>
        <section class="stack"><span class="label">Quoi ?</span><div class="kinds"><button v-for="(l, k) in KINDS" :key="k" type="button" class="btn" :class="{ main: kind === k }" :aria-pressed="kind === k" @click="kind = k">{{ l }}</button></div></section></template>
      <section class="card stack">
        <template v-if="kind === 'pesee'"><div class="field"><label for="w">Poids en {{ unit === 'g' ? 'grammes' : 'kg' }}</label><input id="w" v-model="f.weight" class="big" inputmode="decimal" autocomplete="off" required /></div><p v-if="animal?.last_weight && !editing" class="soft small">Dernier poids : {{ weight(animal.last_weight, unit) }}</p></template>
        <template v-else-if="kind === 'vaccin'"><div class="field"><label for="v">Nom du vaccin</label><input id="v" v-model="f.vaccine_name" required maxlength="100" placeholder="Rage" /></div></template>
        <template v-else-if="kind === 'soin'"><div class="field"><label for="s">Quel soin ?</label><input id="s" v-model="f.name" required maxlength="100" placeholder="Vermifuge, griffes, traitement" /></div></template>
        <template v-else><div class="field"><label for="p">Que se passe-t-il ?</label><input id="p" v-model="f.title" required maxlength="200" placeholder="Il se gratte l’oreille" /></div>
          <div class="chips" role="group" aria-label="État"><button type="button" class="chip off-tint" :aria-pressed="f.ongoing" @click="f.ongoing = true">En cours</button><button type="button" class="chip off-tint" :aria-pressed="!f.ongoing" @click="f.ongoing = false">Guéri</button></div></template>
        <div class="field"><label for="d">{{ kind === 'soin' ? 'Fait le (vide si pas encore)' : kind === 'probleme' ? 'Depuis le' : 'Date' }}</label><input id="d" v-model="f.date" type="date" :max="today()" :required="kind !== 'soin'" @change="recompute" /></div>
        <template v-if="kind === 'vaccin'"><div class="field"><label for="u">Valable jusqu’au</label><input id="u" v-model="f.valid_until" type="date" :min="f.date" /></div><div class="chips"><button v-for="n in [1, 2, 3]" :key="n" type="button" class="chip off-tint" @click="f.valid_until = addInterval(f.date || today(), n, 'an')">{{ n }} an{{ n > 1 ? 's' : '' }}</button></div><p class="soft small">La date exacte est sur son passeport ou sa vignette.</p></template>
        <template v-if="kind === 'soin' || (kind === 'pesee' && !editing)"><div class="field"><label for="e">{{ kind === 'pesee' ? 'Me rappeler de le peser' : 'À refaire' }}</label><select id="e" v-model="freq" @change="recompute"><option value="">{{ kind === 'pesee' ? 'Ne rien changer' : 'Non' }}</option><option v-for="[v, l] in FREQ" :key="v" :value="v">{{ l }}</option></select></div></template>
        <div v-if="kind === 'soin'" class="field"><label for="n">Prochaine date</label><input id="n" v-model="f.next_due" type="date" /></div>
        <div v-if="kind !== 'pesee'" class="field"><label for="t">Notes</label><textarea id="t" v-model="f.notes" maxlength="2000"></textarea></div>
      </section>
      <button class="btn main wide" :disabled="busy || !animalId">Enregistrer</button><button v-if="editing" type="button" class="btn danger" :disabled="busy" @click="remove">Supprimer</button>
    </form></main>
</template>
<script setup>
import { computed, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import PetPhoto from '@/components/PetPhoto.vue';
import { get, post, put, del } from '@/lib/api.js';
import { today, addInterval, weight, plain } from '@/lib/format.js';
const KINDS = { pesee: 'Pesée', vaccin: 'Vaccin', soin: 'Soin', probleme: 'Problème' };
const TABLE = { pesee: 'weights', vaccin: 'vaccinations', soin: 'cares', probleme: 'events' };
const FROM_URL = { pesees: 'pesee', vaccins: 'vaccin', soins: 'soin', problemes: 'probleme' };
const route = useRoute(), router = useRouter();
const editing = computed(() => !!route.params.record);
const animals = ref([]), animalId = ref(null), full = ref(null), kind = ref('pesee'), freq = ref(''), ready = ref(false), busy = ref(false), error = ref('');
const f = reactive({ weight: '', vaccine_name: '', name: '', title: '', ongoing: true, date: today(), valid_until: '', next_due: '', notes: '', care_kind: 'soin' });
const FREQ = computed(() => { const l = [['1 semaine', 'Toutes les semaines'], ['2 semaine', 'Toutes les 2 semaines'], ['1 mois', 'Tous les mois'], ['3 mois', 'Tous les 3 mois'], ['6 mois', 'Tous les 6 mois'], ['1 an', 'Tous les ans']]; return !freq.value || l.some((x) => x[0] === freq.value) ? l : [...l, [freq.value, `Tous les ${freq.value.replace('jour', 'jours')}`]]; });
const animal = computed(() => animals.value.find((a) => a.id === animalId.value));
const unit = computed(() => (editing.value ? full.value : animal.value)?.default_weight_unit);
const back = computed(() => (route.params.id ? `/animaux/${route.params.id}` : route.query.animal ? `/animaux/${Number(route.query.animal)}` : '/'));
const interval = () => { const [n, u] = freq.value.split(' '); return freq.value ? { every_count: Number(n), every_unit: u } : { every_count: null, every_unit: null }; };
function recompute() { if (kind.value === 'soin' && freq.value) { const i = interval(); f.next_due = addInterval(f.date || today(), i.every_count, i.every_unit); } }
async function init() {
  try {
    if (editing.value) {
      kind.value = FROM_URL[route.params.table]; animalId.value = Number(route.params.id); full.value = await get(`/animals/${animalId.value}`);
      const r = full.value[TABLE[kind.value]].find((x) => x.id === Number(route.params.record));
      if (!r) throw new Error('Élément introuvable');
      Object.assign(f, { ...r, date: (kind.value === 'soin' ? r.last_done : r.date) || '', ongoing: !!r.ongoing, care_kind: r.kind, weight: plain(r.weight_kg, full.value.default_weight_unit), valid_until: r.valid_until || '', next_due: r.next_due || '', notes: r.notes || '' });
      if (r.every_count) freq.value = `${r.every_count} ${r.every_unit}`;
    } else {
      animals.value = (await get('/animals')).filter((a) => !a.death_date);
      if (!animals.value.length) return router.replace('/animaux/nouveau');
      animalId.value = animals.value.find((a) => a.id === Number(route.query.animal))?.id ?? (animals.value.length === 1 ? animals.value[0].id : null);
      if (KINDS[route.query.type]) kind.value = route.query.type;
      f.vaccine_name = String(route.query.nom || '');
    }
    ready.value = true;
  } catch (e) { error.value = e.message; }
}
const body = () => ({ pesee: { weight: f.weight, unit: unit.value, date: f.date }, vaccin: { vaccine_name: f.vaccine_name, date: f.date, valid_until: f.valid_until, notes: f.notes },
  soin: { kind: f.care_kind, name: f.name, last_done: f.date, next_due: f.next_due, ...interval(), notes: f.notes }, probleme: { title: f.title, date: f.date, ongoing: f.ongoing, notes: f.notes } })[kind.value];
async function act(fn) { busy.value = true; error.value = ''; try { await fn(); router.push(kind.value === 'pesee' ? `/animaux/${animalId.value}/poids` : `/animaux/${animalId.value}`); } catch (e) { error.value = e.message; window.scrollTo(0, 0); } finally { busy.value = false; } }
const save = () => act(async () => {
  if (editing.value) return put(`/${TABLE[kind.value]}/${route.params.record}`, body());
  await post(`/animals/${animalId.value}/${TABLE[kind.value]}`, body());
  if (kind.value === 'pesee' && freq.value) {
    const i = interval(), next = { kind: 'pesee', name: 'Peser', last_done: f.date, next_due: addInterval(f.date, i.every_count, i.every_unit), ...i };
    const old = (await get(`/animals/${animalId.value}`)).cares.find((c) => c.kind === 'pesee');
    await (old ? put(`/cares/${old.id}`, next) : post(`/animals/${animalId.value}/cares`, next));
  }
});
const remove = () => { if (confirm('Supprimer pour toujours ?')) act(() => del(`/${TABLE[kind.value]}/${route.params.record}`)); };
init();
</script>
<style scoped>
.big-gap { gap: 24px; } .kinds { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } .who { display: flex; flex-wrap: wrap; gap: 8px; } .who button { border: 0; background: none; padding: 0; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 4px; font-weight: 600; width: 72px; overflow-wrap: anywhere; }
.ring { border: 3px solid transparent; padding: 2px; } [aria-pressed='true'] .ring { border-color: var(--green); }
</style>
