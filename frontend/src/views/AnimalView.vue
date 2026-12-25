<template>
  <main class="page">
    <nav class="row between"><BackLink to="/">Mes animaux</BackLink><RouterLink v-if="a" :to="`/animaux/${a.id}/modifier`" class="btn text phone-only">Modifier</RouterLink></nav>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <template v-if="a">
      <header class="head"><PetPhoto :photo-id="a.photo_id ?? undefined" :name="a.name" size="grand" :alt="`Photo de ${a.name}`" :class="['portrait', { twice: gallery && !a.death_date }]" />
        <div class="grow"><h1>{{ a.name }}</h1><p class="soft">{{ a.death_date ? [cap(monthYear(a.birth_date)), monthYear(a.death_date)].filter(Boolean).join(' à ') : [a.breed || a.species, { M: 'mâle', F: 'femelle' }[a.sex], age(a.birth_date)].filter(Boolean).join(', ') }}</p></div>
        <div class="row pc-only"><RouterLink :to="`/animaux/${a.id}/modifier`" class="btn">Modifier</RouterLink><RouterLink v-if="!a.death_date" :to="`/ajouter?animal=${a.id}`" class="btn main">Ajouter au carnet</RouterLink></div></header>
      <nav class="tabs" :aria-label="a.name"><RouterLink :to="`/animaux/${a.id}`" :class="{ on: !gallery }" :aria-current="gallery ? null : 'page'">Carnet</RouterLink><RouterLink :to="`/animaux/${a.id}/galerie`" :class="{ on: gallery }" :aria-current="gallery ? 'page' : null">Galerie</RouterLink></nav>
      <GalleryPanel v-if="gallery" :animal="a" @changed="load" />
      <template v-else>
        <div class="cols animal">
          <div>
            <section v-if="hasFacts" class="card tint stack phone-only"><h2>À savoir</h2><FactList :animal="a" /></section>
            <section class="card stack"><div class="row between"><h2>Poids<template v-if="last"> : {{ weight(last, unit) }}</template></h2><RouterLink :to="`/animaux/${a.id}/poids`"><strong>Détails</strong></RouterLink></div>
              <p v-if="toGo" class="ok">{{ toGo }}</p><WeightPanel v-if="a.weights.length" :animal="a" /><p v-else class="soft">Aucune pesée pour le moment.</p></section>
            <section class="phone-only"><CarePanel :animal="a" /></section>
            <section class="stack"><div class="row wrap between"><h2>Antécédents</h2><div v-if="a.events.length" class="chips" role="group" aria-label="Trier les antécédents"><button v-for="x in ['Tout', 'En cours', 'Guéri']" :key="x" class="chip" :aria-pressed="filter === x" @click="filter = x">{{ x }}</button></div></div>
              <ul v-if="events.length" class="list"><li v-for="e in events" :key="e.id"><RouterLink :to="`/animaux/${a.id}/problemes/${e.id}`" class="link-row"><span class="grow"><strong>{{ e.title }}</strong><span v-if="e.ongoing" class="late small"> En cours</span><br><span class="pre">{{ e.notes }}</span></span><span class="soft small nowrap">{{ shortMonth(e.date) }}</span></RouterLink></li></ul>
              <p v-else class="card soft">{{ a.events.length ? 'Rien dans cette catégorie.' : 'Aucun problème noté.' }}</p></section>
            <section v-if="a.antecedents || a.treatments || a.notes" class="card stack"><h2>Notes</h2>
              <div v-if="a.antecedents"><strong>Antécédents (ancien carnet)</strong><p class="pre">{{ a.antecedents }}</p></div><div v-if="a.treatments"><strong>Traitements (ancien carnet)</strong><p class="pre">{{ a.treatments }}</p></div><p v-if="a.notes" class="pre">{{ a.notes }}</p></section>
          </div>
          <div class="pc-only"><section v-if="hasFacts" class="card tint stack"><h2>À savoir</h2><FactList :animal="a" /></section><section><CarePanel :animal="a" /></section>
            <section v-if="a.photos.length" class="card stack"><div class="row between"><h2>Dernières photos</h2><RouterLink :to="`/animaux/${a.id}/galerie`"><strong>Tout voir</strong></RouterLink></div><div class="thumbs"><RouterLink v-for="p in images.slice(0, 6)" :key="p.id" :to="`/animaux/${a.id}/galerie`"><img :src="photoUrl(p.id)" :alt="p.caption || `Photo de ${a.name}`" loading="lazy" /></RouterLink></div></section></div>
        </div>
        <RouterLink v-if="!a.death_date" :to="`/ajouter?animal=${a.id}`" class="btn main wide phone-only">Ajouter au carnet</RouterLink>
      </template>
    </template>
  </main>
</template>
<script setup>
import { computed, h, ref, watch } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import BackLink from '@/components/BackLink.vue';
import PetPhoto from '@/components/PetPhoto.vue';
import WeightPanel from '@/components/WeightPanel.vue';
import CarePanel from '@/components/CarePanel.vue';
import GalleryPanel from '@/components/GalleryPanel.vue';
import { get, photoUrl } from '@/lib/api.js';
import { age, cap, monthYear, shortMonth, weight } from '@/lib/format.js';
const route = useRoute(), a = ref(null), error = ref(''), filter = ref('Tout');
const gallery = computed(() => route.name === 'galerie');
const unit = computed(() => a.value.default_weight_unit);
const last = computed(() => a.value.weights.at(-1)?.weight_kg ?? a.value.weight_kg);
const toGo = computed(() => { const g = a.value.weight_goal_kg, d = g && last.value ? last.value - g : 0; return !g || !last.value || a.value.death_date ? '' : d > 0.0005 ? `Encore ${weight(d, unit.value)} à perdre` : d < -0.0005 ? `Encore ${weight(-d, unit.value)} à prendre` : 'Objectif atteint'; });
const events = computed(() => a.value.events.filter((e) => filter.value === 'Tout' || !!e.ongoing === (filter.value === 'En cours')));
const images = computed(() => a.value.photos.filter((p) => !(p.mime_type || '').startsWith('video/')));
const facts = (x) => [['Allergies', x.allergies], ['Stérilisé', x.neutered], ['Puce', x.microchip_number], ['Taille', x.height_cm && `${String(x.height_cm).replace('.', ',')} cm`]].filter((f) => f[1]);
const hasFacts = computed(() => facts(a.value).length > 0);
const FactList = (p) => h('dl', { class: 'facts' }, facts(p.animal).flatMap(([t, v]) => [h('dt', t), h('dd', v)]));
FactList.props = ['animal'];
async function load() { try { a.value = await get(`/animals/${route.params.id}`); error.value = ''; } catch (e) { error.value = e.message; } }
watch(() => route.params.id, (id) => id && load(), { immediate: true });
</script>
<style scoped>
.head { display: flex; flex-direction: column; gap: 16px; } .portrait { width: 100%; aspect-ratio: 4 / 3; } .nowrap { white-space: nowrap; }
.thumbs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; } .thumbs img { width: 100%; aspect-ratio: 1; object-fit: cover; display: block; border-radius: 2px; }
@media (max-width: 899px) { .twice { display: none; } }
@media (min-width: 900px) { .head { flex-direction: row; align-items: center; gap: 24px; } .portrait { width: 240px; } h1 { font-size: 48px; } }
</style>
