<template>
  <div class="home-layout">
    <!-- Main content: grouped by species -->
    <section class="main">
      <div class="section-title-wrap">
        <h2 class="welcome-title">Bienvenue dans votre famille d'animaux !</h2>
      </div>
      <div v-for="section in orderedSections" :key="section.key" class="section">
        <div class="section-head" @click="toggle(section.key)" role="button" tabindex="0">
          <span class="chev" :class="{ open: !collapsed[section.key] }">▾</span>
          <h3 class="section-title">{{ section.title }}</h3>
        </div>
        <div class="section-underline"></div>
        <div class="card-row" v-show="!collapsed[section.key]">
          <div v-for="a in grouped[section.key] || []" :key="a.id" class="pet-card" @click="$router.push(`/animals/${a.id}`)">
            <div class="circle">
              <img :src="a.profile_url || placeholder"
                   :srcset="(a.profile_url ? srcSetFor(a.profile_url, 120) : null)"
                   sizes="120px"
                   alt="avatar"
                   width="120" height="120"
                   loading="lazy" decoding="async" />
            </div>
            <div class="pet-name">{{ a.name }}</div>
            <div class="pet-sub">{{ a.species || '—' }}</div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
<script setup>
import { onMounted, ref, computed } from 'vue';
import { listAnimals } from '../api.js';

const animals = ref([]);
const placeholder = 'https://via.placeholder.com/96x96.png?text=Pet';

const speciesOf = (a) => {
  const s = (a.species || '').trim();
  return s.length ? s : 'Inconnu';
  };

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
  const w1 = Math.round(Number(base) || 120);
  const w2 = w1 * 2;
  const w3 = w1 * 3;
  return `${withWidth(url, w1)} 1x, ${withWidth(url, w2)} 2x, ${withWidth(url, w3)} 3x`;
};

const stripAccents = (str) => str.normalize('NFD').replace(/\p{Diacritic}/gu, '');
const norm = (str) => stripAccents(String(str || '')).toLowerCase().trim();
const titleCase = (str) => {
  if (!str) return '';
  return String(str).toLowerCase().replace(/(^|\s|[-_/])([a-zà-ÿ])/g, (m, p1, p2) => p1 + p2.toUpperCase());
};

// Simple Levenshtein for small strings
function lev(a, b) {
  a = norm(a); b = norm(b);
  const m = a.length, n = b.length;
  if (m === 0) return n; if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1, // deletion
        dp[i][j - 1] + 1, // insertion
        dp[i - 1][j - 1] + cost // substitution
      );
    }
  }
  return dp[m][n];
}

// Group animals by near-equal species; key and title are identical canonical labels
const grouped = computed(() => {
  const sections = []; // { normKey, label }
  const groups = {};   // label -> animals[]
  for (const a of animals.value) {
    const labelRaw = speciesOf(a);
    const nkey = norm(labelRaw);
    // find existing section within small distance or inclusion
    let found = sections.find(s => {
      const d = lev(nkey, s.normKey);
      return d <= 2 || nkey.includes(s.normKey) || s.normKey.includes(nkey);
    });
    if (!found) {
      found = { normKey: nkey, label: titleCase(labelRaw) || 'Inconnu' };
      sections.push(found);
      groups[found.label] = [];
    }
    groups[found.label].push(a);
  }
  return groups;
});

const orderedSections = computed(() => {
  const keys = Object.keys(grouped.value).sort((a, b) => a.localeCompare(b));
  return keys.map(k => ({ key: k, title: k }));
});

const load = async () => {
  animals.value = await listAnimals();
};

onMounted(load);

const animalsSorted = computed(() => {
  return [...animals.value].sort((a, b) => a.name.localeCompare(b.name));
});

// collapse state per species
const collapsed = ref({});
const toggle = (key) => {
  collapsed.value[key] = !collapsed.value[key];
};
</script>

<style scoped src="../assets/css/AnimalList.css"></style>
