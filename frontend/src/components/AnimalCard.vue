<template>
  <div class="card" @click="$router.push(`/animals/${animal.id}`)" style="cursor:pointer">
    <div style="display:flex; gap:12px; align-items:center;">
      <img v-if="animal.profile_url" :src="animal.profile_url" alt="profile" class="avatar" />
      <div>
        <h3 style="margin:0 0 6px">{{ animal.name }}</h3>
        <div style="color:#6b7280">{{ animal.breed || '—' }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  animal: { type: Object, required: true }
});
</script>

<style scoped>
.avatar { width: 72px; height: 72px; object-fit: cover; border-radius: 12px; border: 1px solid #eee; }
</style>
