<template>
  <div class="page" v-if="animal">
    <div class="card" style="margin: 16px 16px 16px 0; display:flex; gap:16px; align-items:center;">
      <img v-if="animal.profilePhoto"
           :src="animal.profilePhoto.url"
           :srcset="srcSetFor(animal.profilePhoto.url, 96)"
           sizes="96px"
           class="avatar" width="96" height="96" loading="lazy" decoding="async" />
      <div style="flex:1">
        <h2 style="margin:0 0 6px">{{ animal.name }}</h2>
        <div style="color:#6b7280">{{ animal.species ? animal.species + (animal.breed ? ' • ' + animal.breed : '') : (animal.breed || '—') }}</div>
        <div style="margin-top:6px; display:flex; gap:12px; flex-wrap:wrap; font-size:14px; color:#374151;">
          <div><strong>Sex:</strong> {{ animal.sex || '—' }}</div>
          <div v-if="animal.birth_date"><strong>Birth:</strong> {{ formatDate(animal.birth_date) }}</div>
          <div v-if="animal.death_date"><strong>Death:</strong> {{ formatDate(animal.death_date) }}</div>
          <div v-if="ageText"><strong>Age:</strong> {{ ageText }}</div>
        </div>
      </div>
      <div class="actions">
        <router-link class="btn ghost" :to="`/animals/${animal.id}/edit`">Edit</router-link>
        <button class="btn ghost" @click="removeAnimal">Delete</button>
      </div>
    </div>

    <div class="card" style="margin: 16px 16px 16px 0; display:flex; gap:16px; align-items:center;">
      <PhotoUploader :animalId="animal.id" />
    </div>
    <!-- Three cards in a row -->
    <div class="grid-2">
      <MedicalHistory v-model="medicalModel" @save="saveMedical" />
      <VaccinationForm :animalId="animal.id" />
    </div>

    <!-- Full-width weight chart below the three cards -->
    <div class="card full-span" style="margin-top:16px">
      <WeightChart :weights="animal.weights" />
    </div>

    <div class="card" style="margin-top:16px">
      <h3 style="margin-top:0">Weights</h3>
      <WeightForm :animalId="animal.id" :defaultUnit="animal.default_weight_unit || 'kg'" />
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getAnimal, updateAnimal, deleteAnimal } from '../api.js';
import PhotoUploader from '../components/PhotoUploader.vue';
import WeightChart from '../components/WeightChart.vue';
import VaccinationForm from '../components/VaccinationForm.vue';
import WeightForm from '../components/WeightForm.vue';
import MedicalHistory from '../components/MedicalHistory.vue';

const route = useRoute();
const router = useRouter();
const id = computed(() => Number(route.params.id));
const animal = ref(null);

// Build a srcset string using a width parameter (?w=) appended to URLs.
// If your backend uses another query key (e.g., ?width=), replace 'w' accordingly.
const withWidth = (url, w) => {
  try {
    const u = new URL(url, window.location.origin);
    u.searchParams.set('w', String(w));
    return u.toString();
  } catch {
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}w=${w}`;
  }
};
const srcSetFor = (url, base) => {
  const w1 = Math.round(Number(base) || 96);
  const w2 = w1 * 2;
  const w3 = w1 * 3;
  return `${withWidth(url, w1)} 1x, ${withWidth(url, w2)} 2x, ${withWidth(url, w3)} 3x`;
};

const load = async () => {
  animal.value = await getAnimal(id.value);
};

const medicalModel = computed({
  get() { return { antecedents: animal.value?.antecedents || '', treatments: animal.value?.treatments || '', notes: animal.value?.notes || '' }; },
  set(v) {
    if (animal.value) Object.assign(animal.value, v);
  }
});

const saveMedical = async () => {
  await updateAnimal(id, {
    antecedents: animal.value.antecedents,
    treatments: animal.value.treatments,
    notes: animal.value.notes,
  });
  await load();
};

const removeAnimal = async () => {
  if (!confirm('Delete this animal?')) return;
  await deleteAnimal(id.value);
  router.push('/');
};

onMounted(load);
watch(() => route.params.id, () => {
  load();
});

const formatDate = (d) => {
  if (!d) return '';
  // handle YYYY-MM-DD or DD/MM/YYYY
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) {
    return d;
  }
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(d)) {
    const [dd, mm, yyyy] = d.split('/');
    return `${yyyy}-${mm.padStart(2,'0')}-${dd.padStart(2,'0')}`;
  }
  return d;
};

const ageText = computed(() => {
  const a = animal.value;
  if (!a || !a.birth_date) return '';
  const start = new Date(formatDate(a.birth_date));
  const end = new Date(a.death_date ? formatDate(a.death_date) : Date.now());
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return '';
  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();
  if (days < 0) {
    months -= 1;
    // Rough adjust; exact day count not critical for display
    days += 30;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return '';
  if (years === 0 && months === 0) return `${days}d`;
  if (years === 0) return `${months}mo`;
  if (months === 0) return `${years}y`;
  return `${years}y ${months}mo`;
});
</script>

<style scoped>
.avatar { width: 96px; height: 96px; object-fit: cover; border-radius: 12px; border: 1px solid #eee; }
</style>
