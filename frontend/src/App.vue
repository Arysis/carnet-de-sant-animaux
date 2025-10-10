<template>
  <div class="shell">
    <!-- Top header bar -->
    <header class="topbar">
      <div class="topbar-inner">
        <div class="left">
          <div class="logo" @click="$router.push('/')">Animaux</div>
        </div>
        <div class="right">
          <router-link to="/animals/new" class="btn pill light">
            <svg class="icon" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 5c.55 0 1 .45 1 1v5h5c.55 0 1 .45 1 1s-.45 1-1 1h-5v5c0 .55-.45 1-1 1s-1-.45-1-1v-5H6c-.55 0-1-.45-1-1s.45-1 1-1h5V6c0-.55.45-1 1-1z"/></svg>
            ajouter un animal
          </router-link>
          <div class="avatar-mini" title="Profil"></div>
        </div>
      </div>
    </header>

    <!-- Main content container with global sidebar -->
    <div class="page-layout">
      <SidebarMenu class="global-sidebar" />
      <main class="content">
        <router-view />
      </main>
    </div>

    <!-- Global footer -->
    <footer class="site-footer">
      <div class="site-footer-inner">
        <div class="links">
          <a href="#" @click.prevent>Entreprise</a>
          <a href="#" @click.prevent>Support</a>
          <a href="#" @click.prevent>Mentions légales</a>
        </div>
        <div class="icons">
          <span title="Version">v1.0</span>
        </div>
      </div>
    </footer>
  </div>
  
</template>

<script setup>
import SidebarMenu from './components/SidebarMenu.vue';
</script>

<style src="./assets/css/App.css"></style>
