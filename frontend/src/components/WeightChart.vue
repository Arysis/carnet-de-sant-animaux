<template>
  <div class="card">
    <h3 style="margin-top:0">Évolution du poids</h3>
    <canvas ref="canvas" height="120"></canvas>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue';
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  Title,
  CategoryScale,
  Tooltip,
  Filler,
  Legend
} from 'chart.js';

Chart.register(LineController, LineElement, PointElement, LinearScale, Title, CategoryScale, Tooltip, Filler, Legend);

const props = defineProps({
  weights: { type: Array, default: () => [] }
});

const canvas = ref(null);
let chart;

const render = () => {
  const labels = props.weights.map(w => w.date);
  const data = props.weights.map(w => w.weight_kg);
  if (chart) chart.destroy();
  chart = new Chart(canvas.value, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Poids (kg)',
        data,
        borderColor: '#2e7d32',
        backgroundColor: 'rgba(46,125,50,0.15)',
        tension: 0.25,
        fill: true,
        pointRadius: 3
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: true } },
      scales: { y: { beginAtZero: false } }
    }
  });
};

onMounted(render);
watch(() => props.weights, render, { deep: true });
</script>

<style scoped>
.card { height: 280px; }
canvas { width: 100% !important; height: 220px !important; }
</style>
