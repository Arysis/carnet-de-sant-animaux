<template>
  <span class="pet" :style="{ background: tint }"><img v-if="photoId && !failed" :src="photoUrl(photoId, size)" :alt="alt" loading="lazy" @error="failed = true" /><span v-else aria-hidden="true">{{ (name || '?').trim()[0]?.toUpperCase() }}</span></span>
</template>
<script setup>
import { computed, ref, watch } from 'vue';
import { photoUrl } from '@/lib/api.js';
const p = defineProps({ photoId: Number, name: String, size: { type: String, default: 'petit' }, alt: { type: String, default: '' } });
const failed = ref(false);
watch(() => p.photoId, () => { failed.value = false; });
const tints = ['#CBE6CD', '#D9E4DA', '#C3D9C6', '#E2E9CF', '#D3E6DF'];
const tint = computed(() => tints[[...(p.name || '')].reduce((s, c) => s + c.charCodeAt(0), 0) % tints.length]);
</script>
