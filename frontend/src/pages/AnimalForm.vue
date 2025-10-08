<template>
  <div class="page">
    <div class="card">
      <h2 style="margin-top:0">{{ isEdit ? 'Modifier l\'animal' : 'Ajouter un animal' }}</h2>
      <form @submit.prevent="submit">
        <div class="form-row">
          <div>
            <div class="label">Nom</div>
            <input class="input" v-model="form.name" required placeholder="Fido" />
          </div>
          <div>
            <div class="label">Race</div>
            <input class="input" v-model="form.breed" placeholder="Labrador" />
          </div>
        </div>
        <div class="form-row" style="margin-top:8px">
          <div>
            <div class="label">Âge</div>
            <input class="input" type="number" v-model.number="form.age" />
          </div>
          <div>
            <div class="label">Sexe</div>
            <select class="select" v-model="form.sex">
              <option value="">—</option>
              <option value="M">Mâle</option>
              <option value="F">Femelle</option>
            </select>
          </div>
        </div>
        <div class="form-row" style="margin-top:8px">
          <div>
            <div class="label">Espèce</div>
            <input class="input" v-model="form.species" placeholder="Chien, Rat, Cochon d\'Inde, Chat..." />
          </div>
          <div>
            <div class="label">Unité de poids par défaut</div>
            <select class="select" v-model="form.default_weight_unit">
              <option value="kg">kg</option>
              <option value="g">g</option>
            </select>
          </div>
        </div>
        <div class="form-row" style="margin-top:8px">
          <div>
            <div class="label">Taille (cm)</div>
            <input class="input" type="number" step="0.1" v-model.number="form.height_cm" />
          </div>
          <div>
            <div class="label">Poids (kg)</div>
            <input class="input" type="number" step="0.1" v-model.number="form.weight_kg" />
          </div>
        </div>
        <div class="form-row" style="margin-top:8px">
          <div>
            <div class="label">Date de naissance</div>
            <input class="input" type="date" v-model="form.birth_date" />
          </div>
          <div>
            <div class="label">Date de décès (si applicable)</div>
            <input class="input" type="date" v-model="form.death_date" />
          </div>
        </div>
        <div style="margin-top:8px">
          <div class="label">N° de puce</div>
          <input class="input" v-model="form.microchip_number" />
        </div>
        <div class="actions" style="margin-top:12px">
          <button class="btn primary" type="submit">{{ isEdit ? 'Enregistrer' : 'Créer' }}</button>
          <button class="btn ghost" type="button" @click="$router.back()">Annuler</button>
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
