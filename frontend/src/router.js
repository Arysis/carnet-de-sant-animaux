import { createRouter, createWebHistory } from 'vue-router';
import { session, loadSession } from './lib/api.js';
import HomeView from './views/HomeView.vue';

const AnimalView = () => import('./views/AnimalView.vue'), AddView = () => import('./views/AddView.vue');
const AnimalForm = () => import('./views/AnimalForm.vue'), AuthView = () => import('./views/AuthView.vue');
const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: (to, from, saved) => saved || { top: 0 },
  routes: [
    { path: '/', component: HomeView },
    { path: '/connexion', component: AuthView, meta: { open: true } }, { path: '/inscription', component: AuthView, meta: { open: true } },
    { path: '/compte', component: () => import('./views/AccountView.vue') }, { path: '/ajouter', component: AddView },
    { path: '/animaux/nouveau', component: AnimalForm }, { path: '/animaux/:id(\\d+)/modifier', component: AnimalForm },
    { path: '/animaux/:id(\\d+)', component: AnimalView }, { path: '/animaux/:id(\\d+)/galerie', name: 'galerie', component: AnimalView },
    { path: '/animaux/:id(\\d+)/poids', component: () => import('./views/WeightView.vue') },
    { path: '/animaux/:id(\\d+)/:table(pesees|vaccins|soins|problemes)/:record(\\d+)', component: AddView },
    { path: '/:rest(.*)', redirect: '/' }
  ]
});
router.beforeEach(async (to) => {
  if (!session.loaded) await loadSession();
  if (!session.user && !to.meta.open) return { path: '/connexion', query: to.path === '/' ? {} : { suite: to.fullPath } };
  if (session.user && to.meta.open) return '/';
});
export default router;
