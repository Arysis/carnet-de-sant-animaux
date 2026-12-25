<template><RouterLink :to="to" class="back"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7" /></svg><slot /></RouterLink></template>
<script setup>defineProps({ to: { type: [String, Object], required: true } });</script>
