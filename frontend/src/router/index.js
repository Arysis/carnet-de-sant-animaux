import { createRouter, createWebHistory } from 'vue-router';
import AnimalList from '../components/AnimalList.vue';
import AnimalDetail from '../pages/AnimalDetail.vue';
import AnimalForm from '../pages/AnimalForm.vue';

const routes = [
  { path: '/', name: 'home', component: AnimalList },
  { path: '/animals/new', name: 'animal-new', component: AnimalForm },
  { path: '/animals/:id', name: 'animal-detail', component: AnimalDetail, props: true },
  { path: '/animals/:id/edit', name: 'animal-edit', component: AnimalForm, props: true },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
