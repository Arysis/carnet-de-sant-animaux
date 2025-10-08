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
            <svg class="icon" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="margin-right:6px"><path d="M12 5c.55 0 1 .45 1 1v5h5c.55 0 1 .45 1 1s-.45 1-1 1h-5v5c0 .55-.45 1-1 1s-1-.45-1-1v-5H6c-.55 0-1-.45-1-1s.45-1 1-1h5V6c0-.55.45-1 1-1z"/></svg>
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

<style>
:root {
  --primary: #2e7d32;
  --accent: #66bb6a;
  --bg: #f5f7f9;
  --text: #1f2937;
  --topbar-h: 58px;
  --topbar-f: 40px;
}
* { box-sizing: border-box; }
body, html, #app { margin: 0; height: 100%; background: var(--bg); color: var(--text); font-family: Inter, system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif; }
.shell { min-height: 100vh; display: flex; flex-direction: column; }
.container { max-width: 1100px; margin: 0 auto; padding: 0 16px; }
.content { flex: 1 0 auto; padding: 0; }

.page-layout { display: grid; grid-template-columns: 260px 1fr; gap: 12px; flex: 1 1 auto; padding: 0; }
.global-sidebar { position: sticky; top: var(--topbar-h); height: calc(100vh - var(--topbar-h)); }

/* Topbar */
.topbar { background: var(--primary); color: #fff; position: sticky; top: 0; z-index: 20; }
.topbar-inner { width: 100%; padding: 10px 16px; display:flex; align-items:center; justify-content:space-between; }
.topbar .logo { font-weight: 700; font-size: 18px; letter-spacing: .2px; cursor: pointer; }
.topbar .main-nav { display:flex; gap: 14px; }
.topbar .main-nav a { color: #e6ffed; text-decoration: none; padding: 6px 8px; border-radius: 6px; }
.topbar .main-nav a.router-link-active { background: rgba(255,255,255,0.15); }
.topbar .right { display:flex; align-items:center; gap: 10px; }
.topbar .avatar-mini { width: 28px; height: 28px; border-radius: 999px; background: #e6ffe9; border: 2px solid rgba(255,255,255,0.6); }

.card { background: white; border-radius: 12px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
.grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
.grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.grid-5 { display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px; }
.full-span { grid-column: 1 / -1; }
.btn { padding: 8px 12px; border-radius: 8px; border: none; cursor: pointer; }
.btn.primary { background: var(--primary); color: white; }
.btn.ghost { background: transparent; border: 1px solid #e5e7eb; }
.btn.pill { border-radius: 999px; padding: 8px 14px; }
.btn.light { background: #e6ffed; color: #1f4723; border: 1px solid rgba(255,255,255,0.6); }
.input, .select, .textarea { width: 100%; padding: 10px 12px; border: 1px solid #e5e7eb; border-radius: 8px; }
.label { font-size: 12px; color: #6b7280; margin-bottom: 4px; }
.form-row { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }

.table { width: 100%; border-collapse: collapse; }
.table th, .table td { padding: 8px; border-bottom: 1px solid #eee; text-align: left; }
.table th { background: #fafafa; }

.photo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 12px; }
.photo { position: relative; border-radius: 8px; overflow: hidden; border: 1px solid #eee; }
.photo img { width: 100%; display: block; }
.badge { position: absolute; top: 6px; left: 6px; background: var(--accent); color: white; font-size: 12px; padding: 2px 6px; border-radius: 999px; }
.actions { display: flex; gap: 8px; margin-top: 8px; }

.avatar-round { width: 96px; height: 96px; border-radius: 999px; object-fit: cover; border: 3px solid #6bd37b; background: #f8fafc; }

/* Footer at the very bottom */
.site-footer { margin-top: auto; background: linear-gradient(90deg, #e0f2e9, #e6f7ff); }
.site-footer-inner { width: 100%; padding: 10px 16px; display:flex; align-items:center; justify-content:space-between; }
.site-footer .links a { color: #1f2937; margin-right: 12px; font-size: 13px; text-decoration: none; }
.site-footer .icons { color: #1f2937; font-size: 13px; }
</style>
