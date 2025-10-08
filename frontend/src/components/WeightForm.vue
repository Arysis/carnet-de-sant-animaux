<template>
  <div class="card">
    <div style="display:flex; align-items:center; justify-content:space-between;">
      <h3 style="margin:0">Ajouter un poids</h3>
      <button class="btn ghost" @click="showList = !showList" :aria-expanded="showList" aria-controls="weights-table">
        <span v-if="showList">▾ Masquer la liste</span>
        <span v-else>▸ Afficher la liste</span>
      </button>
    </div>
    <form @submit.prevent="add">
      <div class="form-row">
        <div>
          <div class="label">Date</div>
          <input class="input" type="date" v-model="form.date" />
        </div>
        <div>
          <div class="label">Poids</div>
          <div style="display:flex; gap:8px; align-items:center;">
            <input class="input" type="number" step="0.01" v-model.number="form.weight" required />
            <select class="select" v-model="form.weight_unit" style="max-width:90px">
              <option value="kg">kg</option>
              <option value="g">g</option>
            </select>
          </div>
        </div>
      </div>
      <div class="actions" style="margin-top:10px">
        <button class="btn primary" type="submit">Ajouter</button>
      </div>
    </form>

    <table class="table" id="weights-table" style="margin-top:12px" v-show="showList">
      <thead>
        <tr>
          <th>Date</th>
          <th>Poids</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="w in weights" :key="w.id">
          <td>{{ w.date }}</td>
          <td>{{ formatWeight(w) }}</td>
          <td><button class="btn ghost" @click="remove(w.id)">Supprimer</button></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { listWeights, addWeight, deleteWeight } from '../api.js';

const props = defineProps({
  animalId: { type: Number, required: true },
  defaultUnit: { type: String, default: 'kg' }
});

const weights = ref([]);
const showList = ref(true);
const form = ref({ date: '', weight: null, weight_unit: 'kg' });

const load = async () => {
  weights.value = await listWeights(props.animalId);
};

const add = async () => {
  if (form.value.weight == null) return;
  await addWeight(props.animalId, form.value);
  form.value = { date: '', weight: null, weight_unit: props.defaultUnit || 'kg' };
  await load();
};

const remove = async (id) => {
  await deleteWeight(id);
  await load();
};

onMounted(load);

onMounted(() => {
  form.value.weight_unit = (props.defaultUnit || 'kg');
});

const formatWeight = (w) => {
  const unit = w.weight_unit || 'kg';
  if (unit === 'g') {
    // Stored as kg; convert to g for display if unit was g
    return `${Math.round((w.weight_kg || 0) * 1000)} g`;
  }
  return `${Number(w.weight_kg || 0).toFixed(2)} kg`;
};
</script>
