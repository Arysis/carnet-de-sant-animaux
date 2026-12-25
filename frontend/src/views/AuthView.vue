<template>
  <main class="page narrow">
    <header class="stack"><img src="/icon.svg" alt="" width="64" height="64" /><h1>Le carnet de santé de tes animaux</h1><p class="soft">Vaccins, poids, antécédents et photos, au même endroit. Gratuit.</p></header>
    <nav class="tabs" aria-label="Connexion"><RouterLink to="/connexion" :class="{ on: !signup }">Se connecter</RouterLink><RouterLink to="/inscription" :class="{ on: signup }">Créer un compte</RouterLink></nav>
    <form class="stack" @submit.prevent="submit">
      <div v-if="signup" class="field"><label for="name">Ton prénom</label><input id="name" v-model="f.name" required maxlength="60" autocomplete="given-name" /></div>
      <div class="field"><label for="email">Adresse e-mail</label><input id="email" v-model="f.email" type="email" required autocomplete="email" /></div>
      <div class="field"><label for="pw">Mot de passe{{ signup ? ' (10 caractères minimum)' : '' }}</label><input id="pw" v-model="f.password" type="password" required :minlength="signup ? 10 : null" :autocomplete="signup ? 'new-password' : 'current-password'" /></div>
      <div v-if="signup" class="field"><label for="code">Code d’invitation, si on t’en a donné un</label><input id="code" v-model="f.code" autocomplete="off" autocapitalize="characters" /></div>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button class="btn main wide" :disabled="busy">{{ signup ? 'Créer mon compte' : 'Se connecter' }}</button>
    </form>
  </main>
</template>
<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { post, loadSession } from '@/lib/api.js';
const route = useRoute(), router = useRouter();
const signup = computed(() => route.path === '/inscription');
const f = reactive({ name: '', email: '', password: '', code: '' }), error = ref(''), busy = ref(false);
watch(signup, () => { error.value = ''; });
async function submit() {
  busy.value = true; error.value = '';
  try {
    await post(signup.value ? '/account/signup' : '/account/login', f); await loadSession();
    const next = String(route.query.suite || '/');
    router.replace(/^\/(?!\/)/.test(next) ? next : '/');
  } catch (e) { error.value = e.message; } finally { busy.value = false; }
}
</script>
