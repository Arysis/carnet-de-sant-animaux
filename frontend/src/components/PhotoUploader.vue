<template>
  <div class="photo-uploader">
    <div class="header">
      <h3 class="title">Photos et vidéos</h3>
      <div class="actions">
        <input ref="fileInput" type="file" multiple accept="image/*,video/*" @change="onFiles" class="hidden-input" />
        <button class="btn upload-btn" type="button" @click="fileInput && fileInput.click()" aria-label="Ajouter une image">Ajouter une image</button>
      </div>
    </div>

    <!-- Empty state -->
    <p v-if="photos.length === 0" class="empty-state">Aucun média pour le moment. Importez des images ou des vidéos pour commencer.</p>

    <!-- Responsive single-row strip of thumbnails that fits the card width -->
    <div v-else class="thumb-strip" ref="strip" @click="openAlbum" role="button" aria-label="Ouvrir l'album photo">
      <div v-for="(p, idx) in visiblePhotos" :key="p.id" class="thumb small">
        <template v-if="isVideo(p)">
          <div class="thumb video">
            <div class="play-icon">▶</div>
          </div>
        </template>
        <template v-else>
          <img :src="p.url"
               :srcset="srcSetFor(p.url, thumbSize)"
               :sizes="thumbSize + 'px'"
               :alt="p.original_name || 'photo'"
               :width="thumbSize" :height="thumbSize"
               loading="lazy" decoding="async" />
        </template>
        <div v-if="p.is_profile" class="badge">Profil</div>
        <div v-if="idx === visiblePhotos.length - 1 && extraCount > 0" class="badge-count">+{{ extraCount }}</div>
      </div>
    </div>

    <!-- Modal Album -->
    <div v-if="showAlbum && photos.length >= 1" class="modal" @click.self="showAlbum = false">
      <div class="modal-content">
        <div class="modal-header">
          <h3>Album</h3>
          <button class="btn ghost" @click="showAlbum = false">Fermer</button>
        </div>
        <div class="photo-grid">
          <div class="photo" v-for="(p, i) in photos" :key="p.id" @click="openViewer(i)">
            <template v-if="isVideo(p)">
              <video :src="p.url" controls preload="metadata" playsinline class="video-el"></video>
            </template>
            <template v-else>
              <img :src="p.url"
                   :alt="p.original_name || 'photo'"
                   loading="lazy" decoding="async" />
            </template>
            <div v-if="p.is_profile" class="badge">Profil</div>
            <div class="actions photo-actions">
              <button class="btn ghost" @click.prevent="makeProfile(p)">Définir comme profil</button>
              <button class="btn ghost" @click.prevent="removePhoto(p)">Supprimer</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Full-screen Viewer (Lightbox) -->
    <div v-if="showViewer" class="viewer-modal" @click.self="closeViewer" @keyup.esc="closeViewer" tabindex="0" ref="viewerRoot">
      <button class="viewer-close btn ghost" @click="closeViewer" aria-label="Fermer">✕</button>
      <button class="viewer-nav prev btn ghost" @click.stop="prev" aria-label="Précédent">‹</button>
      <div class="viewer-content">
        <template v-if="current && isVideo(current)">
          <video :src="current.url" controls autoplay playsinline class="viewer-media"></video>
        </template>
        <template v-else>
          <img :src="current && current.url"
               :alt="current && (current.original_name || 'photo')"
               class="viewer-media" />
        </template>
      </div>
      <button class="viewer-nav next btn ghost" @click.stop="next" aria-label="Suivant">›</button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch, onBeforeUnmount, nextTick } from 'vue';
import { listPhotos, uploadPhotos, setProfilePhoto, deletePhoto } from '../api.js';

const props = defineProps({
  animalId: { type: Number, required: true }
});

const photos = ref([]);
const fileInput = ref(null);
const showAlbum = ref(false);
const strip = ref(null);
const stripWidth = ref(0);
const thumbSize = ref(130); // will be synced with CSS var
const gapSize = ref(8);     // will be synced with CSS var

// Responsive visible count based on width and CSS variables for thumb size and gap
const maxPerRow = computed(() => {
  const t = Number(thumbSize.value) || 130;
  const g = Number(gapSize.value) || 8;
  if (!stripWidth.value) return 1;
  return Math.max(1, Math.floor((stripWidth.value + g) / (t + g)));
});

const visiblePhotos = computed(() => photos.value.slice(0, maxPerRow.value));
const extraCount = computed(() => Math.max(photos.value.length - maxPerRow.value, 0));

const openAlbum = () => { if (photos.value.length >= 1) showAlbum.value = true; };

// Viewer (lightbox) state
const showViewer = ref(false);
const currentIndex = ref(0);
const viewerRoot = ref(null);
const current = computed(() => photos.value[currentIndex.value] || null);

const openViewer = (index) => {
  currentIndex.value = index;
  showViewer.value = true;
  // focus to capture Esc
  requestAnimationFrame(() => viewerRoot.value && viewerRoot.value.focus());
};
const closeViewer = () => { showViewer.value = false; };
const prev = () => {
  if (!photos.value.length) return;
  currentIndex.value = (currentIndex.value - 1 + photos.value.length) % photos.value.length;
};
const next = () => {
  if (!photos.value.length) return;
  currentIndex.value = (currentIndex.value + 1) % photos.value.length;
};

// Detect if a media record is a video.
// Prefer `mime_type` if present (backend stores it on upload). Fallback to file extension.
const isVideo = (p) => {
  const mt = (p && p.mime_type) ? String(p.mime_type) : '';
  if (mt && mt.toLowerCase().startsWith('video/')) return true;
  const name = (p && (p.original_name || p.filename || ''))?.toString().toLowerCase();
  return /\.(mp4|webm|ogg|mov|m4v|avi|mkv)$/.test(name);
};

// Build a srcset string using a width parameter (?w=) appended to URLs.
// If your backend uses another query key (e.g., ?width=), replace 'w' accordingly.
const withWidth = (url, w) => {
  try {
    const u = new URL(url, window.location.origin);
    u.searchParams.set('w', String(w));
    return u.toString();
  } catch {
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}w=${w}`;
  }
};
const srcSetFor = (url, base) => {
  const w1 = Math.round(Number(base) || 100);
  const w2 = w1 * 2;
  const w3 = w1 * 3;
  return `${withWidth(url, w1)} 1x, ${withWidth(url, w2)} 2x, ${withWidth(url, w3)} 3x`;
};

const load = async () => {
  photos.value = await listPhotos(props.animalId);
  await nextTick();
  updateStripWidth();
};

watch(() => props.animalId, () => { load(); });

const onFiles = async (e) => {
  const files = e.target.files;
  if (!files || files.length === 0) return;
  await uploadPhotos(props.animalId, files);
  fileInput.value.value = '';
  await load();
};

const makeProfile = async (p) => {
  await setProfilePhoto(p.id);
  await load();
};

const removePhoto = async (p) => {
  await deletePhoto(p.id);
  await load();
};

let ro;
const updateStripWidth = () => {
  if (!strip.value) { stripWidth.value = 0; return; }
  // Prefer closest container width
  let el = strip.value;
  // Walk up until we hit the photo-uploader or a card
  while (el && !el.classList?.contains('photo-uploader') && !el.classList?.contains('card')) {
    el = el.parentElement;
  }
  const w = (el?.getBoundingClientRect().width || strip.value.getBoundingClientRect().width || 0);
  stripWidth.value = Math.max(0, Math.floor(w));
};

const readCssSizes = () => {
  if (!strip.value) return;
  const root = strip.value.closest('.photo-uploader') || strip.value;
  const cs = getComputedStyle(root);
  const t = parseInt(cs.getPropertyValue('--thumb'));
  const g = parseInt(cs.getPropertyValue('--gap'));
  if (!Number.isNaN(t)) thumbSize.value = t;
  if (!Number.isNaN(g)) gapSize.value = g;
};
const onResize = () => { updateStripWidth(); readCssSizes(); };
onMounted(() => {
  load();
  // Initial measurement so we don't default to 1
  onResize();
  // Observe width changes
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(onResize);
    if (strip.value) ro.observe(strip.value);
  }
  // Also listen to window resize as a safety net
  window.addEventListener('resize', onResize);
});

onBeforeUnmount(() => {
  if (ro && strip.value) ro.unobserve(strip.value);
  window.removeEventListener('resize', onResize);
});
</script>

<style scoped src="@/assets/css/PhotoUploader.css"></style>
