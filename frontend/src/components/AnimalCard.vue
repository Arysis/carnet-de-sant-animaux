<template>
  <div class="card clickable" @click="$router.push(`/animals/${animal.id}`)">
    <div class="row">
      <img v-if="animal.profile_url" :src="animal.profile_url" alt="profil" class="avatar" />
      <div>
        <h3 class="title">{{ animal.name }}</h3>
        <div class="sub-muted">{{ animal.breed || '—' }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  animal: { type: Object, required: true }
});
</script>

<style scoped src="@/assets/css/AnimalCard.css"></style>
