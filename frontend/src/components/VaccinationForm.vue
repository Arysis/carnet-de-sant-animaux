<template>
  <div class="card">
    <h3 style="margin-top:0">Vaccinations</h3>
    <form @submit.prevent="add">
      <div class="form-row">
        <div>
          <div class="label">Vaccin</div>
          <input class="input" v-model="form.vaccine_name" placeholder="Rage" required />
        </div>
        <div>
          <div class="label">Date</div>
          <input class="input" type="date" v-model="form.date" required />
        </div>
      </div>
      <div style="margin-top:8px">
        <div class="label">Notes</div>
        <input class="input" v-model="form.notes" placeholder="Notes facultatives" />
      </div>
      <div class="actions" style="margin-top:10px">
        <button class="btn primary" type="submit">Ajouter une vaccination</button>
      </div>
    </form>

    <table class="table" style="margin-top:12px">
      <thead>
        <tr>
          <th>Vaccin</th>
          <th>Date</th>
          <th>Notes</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="v in vaccinations" :key="v.id">
          <td>{{ v.vaccine_name }}</td>
          <td>{{ v.date }}</td>
          <td>{{ v.notes }}</td>
          <td><button class="btn ghost" @click="remove(v.id)">Supprimer</button></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { listVaccinations, addVaccination, deleteVaccination } from '../api.js';

const props = defineProps({
  animalId: { type: Number, required: true }
});

const vaccinations = ref([]);
const form = ref({ vaccine_name: '', date: '', notes: '' });

const load = async () => {
  vaccinations.value = await listVaccinations(props.animalId);
};

const add = async () => {
  await addVaccination(props.animalId, form.value);
  form.value = { vaccine_name: '', date: '', notes: '' };
  await load();
};

const remove = async (id) => {
  await deleteVaccination(id);
  await load();
};

onMounted(load);
</script>
