<template>
  <main class="page">
    <header class="row between"><div><h1>Mes animaux</h1><p class="soft">{{ weekday(today()) }}</p></div>
      <div class="row"><RouterLink v-if="alive.length" to="/ajouter" class="btn main pc-only">Ajouter au carnet</RouterLink><RouterLink to="/compte" class="btn tint-btn" aria-label="Mon compte">{{ session.user.name[0].toUpperCase() }}</RouterLink></div></header>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <template v-if="animals">
      <section v-if="!animals.length" class="card stack start"><h2>Commence par ton premier animal</h2><p>Une photo, son nom, son espèce : son carnet est prêt.</p><RouterLink to="/animaux/nouveau" class="btn main">Ajouter un animal</RouterLink></section>
      <div v-else class="cols home">
        <section><div class="stack"><h2>Prochains rappels</h2><RouterLink v-for="a in undated" :key="a.id" :to="`/animaux/${a.id}`" class="card alert todo"><strong>Vaccins de {{ a.name }} : dates à compléter</strong><br>Ajoute « valable jusqu’au » pour recevoir les rappels.</RouterLink><ReminderList :reminders="reminders" :animals="animals" @changed="load" /></div></section>
        <div>
          <section class="stack"><h2>Leurs carnets</h2>
            <div class="grid"><RouterLink v-for="(a, i) in alive" :key="a.id" :to="`/animaux/${a.id}`" class="pet-card" :class="{ first: i === 0 }"><PetPhoto :photo-id="a.photo_id ?? undefined" :name="a.name" :size="i ? 'petit' : 'grand'" class="ph" />
              <span class="info"><span class="grow"><strong class="name">{{ a.name }}</strong><span class="soft small">{{ [a.breed || a.species, shortAge(a.birth_date)].filter(Boolean).join(', ') }}</span></span><strong class="num">{{ weight(a.last_weight, a.default_weight_unit) }}</strong></span></RouterLink></div>
            <RouterLink to="/animaux/nouveau" class="btn outline">Ajouter un animal</RouterLink></section>
          <section v-if="gone.length" class="stack memory"><h2>En souvenir</h2><RouterLink v-for="a in gone" :key="a.id" :to="`/animaux/${a.id}/galerie`" class="row gone"><PetPhoto :photo-id="a.photo_id ?? undefined" :name="a.name" style="width: 64px; height: 64px" /><span><strong class="name">{{ a.name }}</strong><span class="soft">{{ [a.species, [year(a.birth_date), year(a.death_date)].filter(Boolean).join(' à ')].filter(Boolean).join(', ') }}</span></span></RouterLink></section>
        </div>
      </div>
      <RouterLink v-if="alive.length" to="/ajouter" class="btn main wide phone-only sticky">Ajouter au carnet</RouterLink>
    </template>
  </main>
</template>
<script setup>
import { computed, ref } from 'vue';
import PetPhoto from '@/components/PetPhoto.vue';
import ReminderList from '@/components/ReminderList.vue';
import { get, session } from '@/lib/api.js';
import { weekday, today, weight, year, shortAge } from '@/lib/format.js';
const animals = ref(null), reminders = ref([]), error = ref('');
const undated = computed(() => (animals.value || []).filter((a) => a.undated_vaccines));
const alive = computed(() => (animals.value || []).filter((a) => !a.death_date)), gone = computed(() => (animals.value || []).filter((a) => a.death_date));
async function load() { try { [animals.value, reminders.value] = await Promise.all([get('/animals'), get('/reminders')]); error.value = ''; } catch (e) { error.value = e.message; } }
load();
</script>
<style scoped>
.todo { color: inherit; text-decoration: none; } .start { align-items: flex-start; } .tint-btn { width: 48px; padding: 0; background: var(--tint); color: var(--green-dark); font-weight: 700; }
.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.pet-card { background: #fff; color: inherit; text-decoration: none; border-radius: 2px; } .pet-card:hover .name { color: var(--green); } .ph { width: 100%; aspect-ratio: 1; }
.first { grid-column: 1 / -1; } .first .ph { aspect-ratio: 16 / 10; } .info { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 12px; padding: 10px 12px 14px; }
.name { display: block; font: 600 19px/1.25 var(--title); } .memory { border-top: 1px solid var(--line); padding-top: 20px; } .gone { color: inherit; text-decoration: none; }
.sticky { position: sticky; bottom: calc(12px + env(safe-area-inset-bottom)); box-shadow: 0 0 0 8px var(--bg); }
@media (min-width: 900px) { .grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } .first { grid-column: span 3; display: flex; align-items: center; } .first .ph { width: 300px; aspect-ratio: 4 / 3; } .first .info { flex: 1; padding: 0 28px; } .first .name { font-size: 30px; } .first .num { font: 600 28px var(--title); } }
</style>
