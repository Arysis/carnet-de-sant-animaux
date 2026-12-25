<template>
  <main class="page narrow"><nav><BackLink to="/">Mes animaux</BackLink></nav><header><h1>{{ session.user.name }}</h1><p class="soft">{{ session.user.email }}</p></header><p v-if="error" class="error" role="alert">{{ error }}</p><p v-if="done" class="card tint" role="status"><strong>{{ done }}</strong></p>
    <section class="card stack"><h2>Rappels sur cet appareil</h2><p v-if="needsInstall()">Sur iPhone, installe d’abord l’app : bouton Partager, puis « Sur l’écran d’accueil ». Ouvre-la ensuite depuis son icône.</p><p v-else-if="!supported()">Ce navigateur ne gère pas les notifications.</p>
      <template v-else><p>{{ on ? 'Tu reçois une notification avant chaque échéance, puis tant que ce n’est pas fait.' : 'Reçois une notification au lieu d’un e-mail.' }}</p><button class="btn" :class="{ main: !on }" :disabled="busy" @click="toggle">{{ on ? 'Désactiver' : 'Activer les notifications' }}</button></template></section>
    <section v-if="install" class="card stack"><h2>Installer l’app</h2><p>Elle s’ouvre alors comme une vraie application, sur PC ou téléphone.</p><button class="btn main" @click="doInstall">Installer</button></section>
    <section class="card stack"><h2>Mon foyer</h2><p>{{ session.user.members.map((m) => m.name).join(', ') }}</p><template v-if="code"><p class="code">{{ code }}</p><p class="soft small">À saisir en créant un compte. Valable 7 jours, pour une personne, qui verra et modifiera tous tes carnets.</p></template><button v-else class="btn" :disabled="busy" @click="invite">Inviter quelqu’un</button></section>
    <form class="card stack" @submit.prevent="changePassword"><h2>Mot de passe</h2><div class="field"><label for="c">Actuel</label><input id="c" v-model="pw.current" type="password" required autocomplete="current-password" /></div><div class="field"><label for="p">Nouveau (10 caractères minimum)</label><input id="p" v-model="pw.password" type="password" required minlength="10" autocomplete="new-password" /></div><button class="btn" :disabled="busy">Changer</button></form>
    <section class="stack"><a class="btn" href="/api/account/export" download>Télécharger mes données</a><button class="btn" @click="logout">Se déconnecter</button></section>
    <details><summary class="soft">Supprimer mon compte</summary><form class="card stack" style="margin-top: 12px" @submit.prevent="removeAccount"><p>{{ session.user.members.length > 1 ? 'Ton compte sera supprimé. Les carnets restent pour les autres membres du foyer.' : 'Ton compte, tous les carnets et toutes les photos seront supprimés pour toujours.' }}</p><div class="field"><label for="dp">Ton mot de passe</label><input id="dp" v-model="delPw" type="password" required autocomplete="current-password" /></div><button class="btn danger" :disabled="busy">Supprimer pour toujours</button></form></details></main>
</template>
<script setup>
import { reactive, ref } from 'vue';
import BackLink from '@/components/BackLink.vue';
import { session, post, put, del } from '@/lib/api.js';
import { supported, needsInstall, isOn, turnOn, turnOff } from '@/lib/push.js';
import { install, doInstall } from '@/lib/install.js';
const on = ref(false), busy = ref(false), error = ref(''), done = ref(''), code = ref(''), pw = reactive({ current: '', password: '' }), delPw = ref('');
isOn().then((v) => { on.value = v; });
async function act(fn) { busy.value = true; error.value = ''; done.value = ''; try { await fn(); } catch (e) { error.value = e.message; window.scrollTo(0, 0); } finally { busy.value = false; } }
const toggle = () => act(async () => { if (on.value) await turnOff(); else await turnOn(); on.value = await isOn(); });
const invite = () => act(async () => { code.value = (await post('/account/invites')).code; });
const changePassword = () => act(async () => { await put('/account/password', pw); pw.current = pw.password = ''; done.value = 'Mot de passe changé'; window.scrollTo(0, 0); });
const leave = () => location.replace('/connexion');
const logout = () => act(async () => { await turnOff(); await post('/account/logout'); leave(); });
const removeAccount = () => act(async () => { await del('/account/me', { password: delPw.value }); leave(); });
</script>
<style scoped>.code { font: 700 32px var(--title); letter-spacing: 2px; } summary { cursor: pointer; min-height: 44px; display: flex; align-items: center; }</style>
