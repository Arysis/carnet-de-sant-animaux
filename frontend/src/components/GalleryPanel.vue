<template>
  <div class="stack gap">
    <div class="row wrap between"><div v-if="years.length > 1" class="chips" role="group" aria-label="Choisir une année"><button v-for="y in ['Tout', ...years]" :key="y" class="chip" :aria-pressed="pick === y" @click="pick = y">{{ y }}</button></div><span v-else></span>
      <label class="btn main add" :class="{ busy }">{{ busy ? 'Envoi en cours…' : 'Ajouter des photos' }}<input type="file" multiple :accept="ACCEPT" :disabled="busy" @change="send" /></label></div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <section v-if="story.length && pick === 'Tout'" class="stack"><h2>Son histoire</h2><ul class="list"><li v-for="(s, i) in story" :key="i" class="row top"><span class="soft when">{{ shortMonth(s.date) }}</span><span class="grow"><strong>{{ s.title }}</strong><template v-if="s.notes"><br><span class="pre">{{ s.notes }}</span></template></span></li></ul></section>
    <p v-if="!animal.photos.length" class="card soft">Pas encore de photo. La première deviendra son portrait.</p>
    <section v-for="g in groups" :key="g.key"><h2 class="mt">{{ cap(monthYear(g.key + '-01')) }}</h2>
      <div class="grid" :class="{ lead: g.items.length >= 4 && !isVideo(g.items[0]) }"><button v-for="p in g.items" :key="p.id" :aria-label="p.caption || `Ouvrir la photo du ${longDate(p.date)}`" @click="show(p)"><span v-if="isVideo(p)" class="video"><svg aria-hidden="true" width="44" height="44" viewBox="0 0 24 24" fill="#1F5A23"><path d="M7 4l13 8-13 8z" /></svg>Vidéo</span><img v-else :src="photoUrl(p.id)" alt="" loading="lazy" /></button></div></section>
    <dialog ref="box" aria-label="Photo" @close="open = null" @click.self="box.close()" @keydown.left="move(-1)" @keydown.right="move(1)">
      <div v-if="open" class="view"><div class="media"><video v-if="isVideo(open)" :key="open.id" :src="photoUrl(open.id, 'original')" controls playsinline></video><img v-else :src="photoUrl(open.id, 'grand')" :alt="open.caption || `Photo de ${animal.name}`" /></div>
        <div class="row between"><button class="btn" :disabled="index <= 0" @click="move(-1)">Précédente</button><button class="btn" :disabled="index >= list.length - 1" @click="move(1)">Suivante</button><button class="btn" @click="box.close()">Fermer</button></div>
        <form class="stack" @submit.prevent="save"><div class="field"><label for="cap">Légende</label><input id="cap" v-model="f.caption" maxlength="200" @keydown.stop /></div>
          <div class="field"><label for="dt">Prise le{{ open.date_guessed ? ' (date d’ajout, à corriger)' : '' }}</label><input id="dt" v-model="f.date" type="date" required @keydown.stop /></div>
          <p v-if="dialogError" class="error" role="alert">{{ dialogError }}</p>
          <div class="row wrap"><button class="btn main">Enregistrer</button><button v-if="!isVideo(open) && !open.is_profile" type="button" class="btn outline" @click="act(() => post(`/photos/${open.id}/profile`))">En faire son portrait</button><button type="button" class="btn danger" @click="remove">Supprimer</button></div></form></div>
    </dialog>
  </div>
</template>
<script setup>
import { computed, nextTick, reactive, ref } from 'vue';
import { post, put, del, photoUrl } from '@/lib/api.js';
import { ACCEPT, uploadPhotos } from '@/lib/photos.js';
import { cap, monthYear, longDate, shortMonth, year } from '@/lib/format.js';
const props = defineProps({ animal: { type: Object, required: true } });
const emit = defineEmits(['changed']);
const pick = ref('Tout'), busy = ref(false), error = ref(''), dialogError = ref(''), box = ref(null), open = ref(null), f = reactive({ caption: '', date: '' });
const isVideo = (p) => (p.mime_type || '').startsWith('video/');
const years = computed(() => [...new Set(props.animal.photos.map((p) => year(p.date)))]);
const list = computed(() => props.animal.photos.filter((p) => pick.value === 'Tout' || year(p.date) === pick.value));
const groups = computed(() => { const m = new Map(); for (const p of list.value) { const k = p.date.slice(0, 7); if (!m.has(k)) m.set(k, []); m.get(k).push(p); } return [...m].map(([key, items]) => ({ key, items })); });
const index = computed(() => list.value.findIndex((p) => p.id === open.value?.id));
const story = computed(() => { const a = props.animal; return !a.death_date ? [] : [a.birth_date && { date: a.birth_date, title: 'Sa naissance' }, ...[...a.events].reverse(), { date: a.death_date, title: 'Son départ' }].filter(Boolean); });
async function show(p) { open.value = p; dialogError.value = ''; f.caption = p.caption || ''; f.date = p.date; await nextTick(); if (!box.value.open) box.value.showModal(); }
const move = (n) => { const p = list.value[index.value + n]; if (p) show(p); };
async function act(fn) { dialogError.value = ''; try { await fn(); box.value.close(); emit('changed'); } catch (e) { dialogError.value = e.message; } }
const save = () => act(() => put(`/photos/${open.value.id}`, f));
const remove = () => { if (confirm('Supprimer cette photo pour toujours ?')) act(() => del(`/photos/${open.value.id}`)); };
async function send(e) {
  const files = [...e.target.files]; e.target.value = '';
  if (!files.length) return;
  busy.value = true; error.value = '';
  try { const refused = await uploadPhotos(props.animal.id, files); if (refused.length) error.value = `Format non lisible : ${refused.join(', ')}`; } catch (x) { error.value = x.message; } finally { busy.value = false; emit('changed'); }
}
</script>
<style scoped>
.gap { gap: 24px; } .mt { margin-bottom: 10px; } .top { align-items: flex-start; } .when { flex: 0 0 92px; }
.add { position: relative; } .add input { position: absolute; inset: 0; opacity: 0; cursor: pointer; width: 100%; } .add:focus-within { outline: 3px solid #66bb6a; outline-offset: 2px; } .busy { opacity: .6; }
.grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; } .grid button { border: 0; padding: 0; border-radius: 2px; overflow: hidden; cursor: pointer; background: #d9e4da; aspect-ratio: 1; } .grid img { width: 100%; height: 100%; object-fit: cover; display: block; }
.lead button:first-child { grid-column: 1 / -1; aspect-ratio: 3 / 2; } .video { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; font-weight: 600; color: var(--green-dark); }
dialog { width: min(900px, 100vw); max-width: none; max-height: 100dvh; border: 0; border-radius: 2px; padding: 16px; background: var(--bg); color: var(--ink); } dialog::backdrop { background: rgb(10 25 12 / .8); } .view { display: flex; flex-direction: column; gap: 16px; } .media { background: #1c2b1f; display: flex; justify-content: center; } .media img, .media video { max-width: 100%; max-height: 62dvh; display: block; }
@media (min-width: 900px) { .grid { grid-template-columns: repeat(6, minmax(0, 1fr)); } .lead button:first-child { grid-column: span 2; grid-row: span 2; aspect-ratio: auto; } }
</style>
