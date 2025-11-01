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
  weights: { type: Array, default: () => [] },
  birthDate: { type: String, required: true },
  breed: { type: String, default: '' }
});

const canvas = ref(null);
let chart;
const refMin = { 2: 2, 3: 3.63, 4: 4, 5: 5.2, 6: 6.5, 7: 7.8, 8: 8.2, 9: 8.9, 10: 9.8, 11: 10.4, 12: 11, 24: 11.6};
const refMax = { 2: 4.5, 3: 6.72, 4: 9.6, 5: 12.09, 6: 13.1, 7: 14.8, 8: 15.56, 9: 16.16, 10: 16.3, 11: 16.5, 12: 16.6, 24: 17};


const render = () => {
  const sorted = [...props.weights].sort((a, b) => new Date(a.date) - new Date(b.date));
  const animalPoints = sorted.map(w => ({ x: monthsBetween(props.birthDate, w.date), y: w.weight_kg }));

  const isCorgi = (props.breed || '').trim().toLowerCase() === 'welsh corgi pembroke';

  let minRefMonth, maxRefMonth, minLine = [], maxLine = [], yMin, yMax;
  if (isCorgi) {
    const refKeys = Array.from(new Set([
      ...Object.keys(refMin).map(Number),
      ...Object.keys(refMax).map(Number)
    ])).sort((a, b) => a - b);
    minRefMonth = refKeys[0];
    maxRefMonth = refKeys[refKeys.length - 1];

    const linspace = (start, end, step = 0.1) => {
      const arr = [];
      for (let x = start; x <= end + 1e-9; x += step) arr.push(Number(x.toFixed(1)));
      return arr;
    };
    const refX = linspace(minRefMonth, maxRefMonth, 0.1);
    minLine = refX.map(x => ({ x, y: valueAtMonth(refMin, x) }));
    maxLine = refX.map(x => ({ x, y: valueAtMonth(refMax, x) }));

    yMin = Math.floor(Math.min(...minLine.map(p => p.y)));
    yMax = Math.ceil(Math.max(...maxLine.map(p => p.y)));
  }

  if (chart) chart.destroy();
  chart = new Chart(canvas.value, {
    type: 'line',
    data: {
      datasets: [
        // Afficher min/max/zone uniquement pour Welsh Corgi Pembroke
        ...(isCorgi ? [{
          label: 'Courbe min',
          data: minLine,
          parsing: false,
          borderColor: '#1976d2',
          borderWidth: 1,
          pointRadius: 0,
          tension: 0.25,
          fill: false
        }, {
          label: 'Courbe max',
          data: maxLine,
          parsing: false,
          borderColor: '#1976d2',
          borderWidth: 1,
          pointRadius: 0,
          tension: 0.25,
          fill: false
        }, {
          label: 'Zone cible',
          data: maxLine,
          fill: { target: 0 },
          backgroundColor: 'rgba(25,118,210,0.15)',
          borderColor: 'rgba(0,0,0,0)',
          pointRadius: 0,
          parsing: false,
          tension: 0.25
        }] : []),
        {
          label: 'Poids (kg)',
          data: animalPoints,
          parsing: false,
          borderColor: '#2e7d32',
          backgroundColor: 'rgba(46,125,50,0.15)',
          tension: 0.25,
          fill: false,
          pointRadius: 3
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: true } },
      scales: {
        x: {
          type: 'linear',
          title: { display: true, text: 'Âge (mois)' },
          ...(isCorgi && minRefMonth != null && maxRefMonth != null ? { min: minRefMonth, max: maxRefMonth } : {})
        },
        y: {
          ...(isCorgi && yMin != null && yMax != null ? { min: yMin, max: yMax } : {})
        }
      }
    }
  });
};

onMounted(render);
watch(() => props.weights, render, { deep: true });
watch(() => props.birthDate, render);
watch(() => props.breed, render);

function monthsBetween(startISO, endISO) {
  const s = new Date(startISO);
  const e = new Date(endISO);
  const years = e.getFullYear() - s.getFullYear();
  const months = e.getMonth() - s.getMonth();
  const days = e.getDate() - s.getDate();
  let m = years * 12 + months + days / 30.4375; // approx jour->mois
  return Math.max(0, m);
}

// Interpolation linéaire dans une table {mois: valeur}
function valueAtMonth(table, m) {
  const keys = Object.keys(table).map(k => Number(k)).sort((a, b) => a - b);
  if (m <= keys[0]) return table[keys[0]];
  if (m >= keys[keys.length - 1]) return table[keys[keys.length - 1]];
  const i = keys.findIndex(k => k >= m);
  const k1 = keys[i - 1];
  const k2 = keys[i];
  const v1 = table[k1];
  const v2 = table[k2];
  const t = (m - k1) / (k2 - k1);
  return v1 + t * (v2 - v1);
}
</script>

<style scoped src="@/assets/css/WeightChart.css"></style>
