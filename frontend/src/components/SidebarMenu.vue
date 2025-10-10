<template>
  <aside class="sidebar">
    <nav class="sidebar-inner">
      <router-link to="/" class="sb-home sb-item">Accueil</router-link>
      <div class="sb-title">CARNETS DE SANTÉ</div>
      <div class="sb-list">
        <router-link v-for="a in animalsSorted" :key="a.id" :to="`/animals/${a.id}`" class="sb-item">
          {{ a.name }} <span class="muted">({{ a.species || '—' }})</span>
        </router-link>
      </div>
    </nav>
  </aside>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { listAnimals } from '../api.js';

const animals = ref([]);
const load = async () => { animals.value = await listAnimals(); };

onMounted(load);

const animalsSorted = computed(() => {
  return [...animals.value].sort((a, b) => a.name.localeCompare(b.name));
});
</script>

<style scoped src="@/assets/css/SidebarMenu.css"></style>
