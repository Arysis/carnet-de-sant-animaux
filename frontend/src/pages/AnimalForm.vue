<template>
  <div class="page">
    <div class="card">
      <h2 style="margin-top:0">{{ isEdit ? 'Edit Animal' : 'Add Animal' }}</h2>
      <form @submit.prevent="submit">
        <div class="form-row">
          <div>
            <div class="label">Name</div>
            <input class="input" v-model="form.name" required placeholder="Fido" />
          </div>
          <div>
            <div class="label">Breed</div>
            <input class="input" v-model="form.breed" placeholder="Labrador" />
          </div>
        </div>
        <div class="form-row" style="margin-top:8px">
          <div>
            <div class="label">Age</div>
            <input class="input" type="number" v-model.number="form.age" />
          </div>
          <div>
            <div class="label">Sex</div>
            <select class="select" v-model="form.sex">
              <option value="">—</option>
              <option value="M">Male</option>
              <option value="F">Female</option>
            </select>
          </div>
        </div>
        <div class="form-row" style="margin-top:8px">
          <div>
            <div class="label">Species</div>
            <input class="input" v-model="form.species" placeholder="Dog, Rat, Guinea pig, Cat..." />
          </div>
          <div>
            <div class="label">Default weight unit</div>
            <select class="select" v-model="form.default_weight_unit">
              <option value="kg">kg</option>
              <option value="g">g</option>
            </select>
          </div>
        </div>
        <div class="form-row" style="margin-top:8px">
          <div>
            <div class="label">Height (cm)</div>
            <input class="input" type="number" step="0.1" v-model.number="form.height_cm" />
          </div>
          <div>
            <div class="label">Weight (kg)</div>
            <input class="input" type="number" step="0.1" v-model.number="form.weight_kg" />
          </div>
        </div>
        <div class="form-row" style="margin-top:8px">
          <div>
            <div class="label">Birth date</div>
            <input class="input" type="date" v-model="form.birth_date" />
          </div>
          <div>
            <div class="label">Death date (if deceased)</div>
            <input class="input" type="date" v-model="form.death_date" />
          </div>
        </div>
        <div style="margin-top:8px">
          <div class="label">Microchip #</div>
          <input class="input" v-model="form.microchip_number" />
        </div>
        <div class="actions" style="margin-top:12px">
          <button class="btn primary" type="submit">{{ isEdit ? 'Save' : 'Create' }}</button>
          <button class="btn ghost" type="button" @click="$router.back()">Cancel</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getAnimal, createAnimal, updateAnimal } from '../api.js';

const route = useRoute();
const router = useRouter();
const idParam = route.params.id ? Number(route.params.id) : null;
const isEdit = computed(() => !!idParam && route.name === 'animal-edit');

const form = reactive({ name: '', age: null, sex: '', breed: '', height_cm: null, weight_kg: null, microchip_number: '', species: '', default_weight_unit: 'kg', birth_date: '', death_date: '' });

onMounted(async () => {
  if (isEdit.value) {
    const a = await getAnimal(idParam);
    Object.assign(form, a);
  }
});

const submit = async () => {
  if (isEdit.value) {
    await updateAnimal(idParam, form);
    router.push(`/animals/${idParam}`);
  } else {
    const created = await createAnimal(form);
    router.push(`/animals/${created.id}`);
  }
};
</script>
