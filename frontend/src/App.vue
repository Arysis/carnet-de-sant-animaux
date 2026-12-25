<template>
  <main v-if="offline" class="page narrow"><h1>Pas de connexion</h1><p>Ton carnet est en ligne. Vérifie ton réseau, puis réessaie.</p><button class="btn main" @click="retry">Réessayer</button></main>
  <RouterView v-else-if="session.user || route.meta.open" />
</template>
<script setup>
import { ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { session } from '@/lib/api.js';
const router = useRouter(), route = useRoute(), offline = ref(false);
router.onError(() => { offline.value = true; });
const retry = () => location.reload();
// Session expirée pendant l'utilisation : retour à la connexion.
watch(() => session.user, (u, before) => { if (!u && before && !router.currentRoute.value.meta.open) router.replace({ path: '/connexion', query: { suite: router.currentRoute.value.fullPath } }); });
</script>
