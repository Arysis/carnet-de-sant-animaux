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

<style scoped>
.sidebar { position: sticky; top: var(--topbar-h, 58px); align-self: start; height: calc(100vh - var(--topbar-h, 58px) - var(--topbar-f, 40px)); background: #fff; border-right: 1px solid #e5e7eb; }
.sidebar-inner { padding: 8px; display: flex; flex-direction: column; height: 100%; }
.sb-title { font-size: 12px; color:#6b7280; margin: 10px 10px 8px; font-weight:700; letter-spacing: .3px; }
.sb-list { display:flex; flex-direction: column; gap: 2px; overflow:auto; padding: 0 6px 6px; }
.sb-item { position: relative; display:block; padding: 8px 10px 8px 26px; border-radius: 8px; text-decoration: none; color: inherit; font-size: 14px; }
.sb-item::before { content: ''; position: absolute; left: 10px; top: 50%; transform: translateY(-50%); width: 6px; height: 6px; background:#9ca3af; border-radius: 999px; }
.sb-item:hover { background: #f3f4f6; }
.sb-item.router-link-active { background: #eef2ff; border-left: 3px solid var(--primary); }
.sb-item.router-link-active::before { background: var(--primary); }
.sb-home { margin: 4px 6px 6px; border: 1px solid #e5e7eb; }
.muted { color:#6b7280; font-size: 12px; }

@media (max-width: 900px) {
  .sidebar { position: static; height: auto; border-right: none; }
}
</style>
