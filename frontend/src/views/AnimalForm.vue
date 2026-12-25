<template>
  <main class="page narrow"><nav><RouterLink :to="id ? `/animaux/${id}` : '/'" class="back">Annuler</RouterLink></nav><h1>{{ id ? `Modifier ${title}` : 'Nouvel animal' }}</h1><p v-if="error" class="error" role="alert">{{ error }}</p>
    <form v-if="ready" class="stack big-gap" @submit.prevent="save">
      <label v-if="!id" class="photo" :class="{ filled: preview }"><img v-if="preview" :src="preview" alt="Photo choisie" /><template v-else><svg aria-hidden="true" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 7h4l2-3h6l2 3h4v13H3z" /><circle cx="12" cy="13" r="4" /></svg><strong>Choisir sa photo</strong><span>Ou en prendre une maintenant</span></template><input type="file" accept="image/jpeg,image/png,image/webp" @change="choose" /></label>
      <p v-else class="soft">Pour changer son portrait, ouvre une photo dans sa galerie.</p>
      <div class="field"><label for="n">Son nom</label><input id="n" v-model="f.name" required maxlength="60" /></div>
      <div class="stack"><span id="sp" class="label">Son espèce</span><div class="chips" role="group" aria-labelledby="sp"><button v-for="s in SPECIES" :key="s" type="button" class="chip" :aria-pressed="species === s" @click="setSpecies(s)">{{ s }}</button></div><div v-if="species === 'Autre'" class="field"><label for="o">Laquelle ?</label><input id="o" v-model="f.species" maxlength="60" /></div></div>
      <div class="field"><label for="b">Sa race</label><input id="b" v-model="f.breed" maxlength="100" /></div>
      <div class="stack"><span id="sx" class="label">Son sexe</span><div class="chips" role="group" aria-labelledby="sx"><button v-for="[k, l] in [['M', 'Mâle'], ['F', 'Femelle'], ['', 'Je ne sais pas']]" :key="k" type="button" class="chip" :aria-pressed="(f.sex || '') === k" @click="f.sex = k">{{ l }}</button></div></div>
      <div class="field"><label for="d">Né le (même à peu près)</label><input id="d" v-model="f.birth_date" type="date" :max="today()" /></div>
      <div class="stack"><span id="un" class="label">Je le pèse en</span><div class="chips" role="group" aria-labelledby="un"><button v-for="[k, l] in [['kg', 'Kilos'], ['g', 'Grammes']]" :key="k" type="button" class="chip" :aria-pressed="f.default_weight_unit === k" @click="setUnit(k)">{{ l }}</button></div></div>
      <template v-if="id">
        <div class="field"><label for="g">Objectif de poids, en {{ f.default_weight_unit === 'g' ? 'grammes' : 'kg' }}</label><input id="g" v-model="f.weight_goal" inputmode="decimal" /></div><div v-if="f.weight_goal" class="field"><label for="gs">Début du suivi</label><input id="gs" v-model="f.weight_goal_since" type="date" /></div>
        <div class="field"><label for="al">Allergies</label><input id="al" v-model="f.allergies" maxlength="500" /></div><div class="field"><label for="st">Stérilisation</label><input id="st" v-model="f.neutered" maxlength="100" placeholder="Oui, en novembre 2022" /></div>
        <div class="field"><label for="mc">Numéro de puce</label><input id="mc" v-model="f.microchip_number" inputmode="numeric" maxlength="40" /></div><div class="field"><label for="no">Notes</label><textarea id="no" v-model="f.notes" maxlength="10000"></textarea></div>
        <div class="field"><label for="de">Date de décès</label><input id="de" v-model="f.death_date" type="date" :max="today()" /><span class="soft small">Son carnet et ses photos restent. Les rappels s’arrêtent.</span></div></template>
      <button class="btn main wide" :disabled="busy">{{ busy ? 'Un instant…' : id ? 'Enregistrer' : 'Créer son carnet' }}</button><button v-if="id" type="button" class="btn danger" :disabled="busy" @click="remove">Supprimer son carnet et ses photos</button>
    </form></main>
</template>
<script setup>
import { onBeforeUnmount, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { get, post, put, del } from '@/lib/api.js';
import { uploadPhotos } from '@/lib/photos.js';
import { today, plain } from '@/lib/format.js';
const SPECIES = ['Chien', 'Chat', 'Rat', 'Cochon d’Inde', 'Lapin', 'Autre'];
const route = useRoute(), router = useRouter(), id = route.params.id;
const f = reactive({ name: '', species: '', breed: '', sex: '', birth_date: '', death_date: '', default_weight_unit: 'kg', weight_goal: '', weight_goal_since: '', allergies: '', neutered: '', microchip_number: '', notes: '' });
const species = ref(''), title = ref(''), ready = ref(!id), busy = ref(false), error = ref(''), preview = ref(''); let file = null, goalKg = null;
const norm = (s) => (s || '').replace(/'/g, '’').trim().toLowerCase();
function setSpecies(s) { species.value = s; f.species = s === 'Autre' ? '' : s; if (!id && s !== 'Autre') f.default_weight_unit = ['Rat', 'Cochon d’Inde'].includes(s) ? 'g' : 'kg'; }
function setUnit(u) { if (u === f.default_weight_unit) return; f.default_weight_unit = u; if (goalKg) f.weight_goal = plain(goalKg, u); }
function choose(e) { file = e.target.files[0] || null; if (preview.value) URL.revokeObjectURL(preview.value); preview.value = file ? URL.createObjectURL(file) : ''; }
onBeforeUnmount(() => preview.value && URL.revokeObjectURL(preview.value));
if (id) get(`/animals/${id}`).then((a) => {
  for (const k of Object.keys(f)) f[k] = a[k] ?? '';
  f.default_weight_unit = a.default_weight_unit || 'kg'; goalKg = a.weight_goal_kg; f.weight_goal = plain(goalKg, f.default_weight_unit); title.value = a.name;
  species.value = a.species ? SPECIES.find((s) => norm(s) === norm(a.species)) || 'Autre' : ''; ready.value = true;
}, (e) => { error.value = e.message; });
let created = null;
async function save() {
  busy.value = true; error.value = '';
  try {
    if (f.weight_goal && !f.weight_goal_since) f.weight_goal_since = today();
    if (id) await put(`/animals/${id}`, f); else {
      created ??= (await post('/animals', f)).id;
      if (file) { const refused = await uploadPhotos(created, [file]); if (refused.length) { file = null; preview.value = ''; throw new Error('Cette photo n’est pas lisible. Choisis-en une autre, ou continue sans photo.'); } }
    }
    router.replace(`/animaux/${id || created}`);
  } catch (e) { error.value = e.message; window.scrollTo(0, 0); } finally { busy.value = false; }
}
async function remove() {
  if (!confirm(`Supprimer pour toujours le carnet et toutes les photos de ${title.value} ?`)) return;
  try { await del(`/animals/${id}`); router.replace('/'); } catch (e) { error.value = e.message; }
}
</script>
<style scoped>
.big-gap { gap: 24px; } .photo { position: relative; aspect-ratio: 4 / 3; border: 2px dashed var(--field); border-radius: 2px; background: var(--tint); color: var(--green-dark); cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; overflow: hidden; } .photo.filled { border: 0; } .photo img { width: 100%; height: 100%; object-fit: cover; } .photo input { position: absolute; inset: 0; opacity: 0; cursor: pointer; } .photo:focus-within { outline: 3px solid #66bb6a; outline-offset: 2px; }
</style>
