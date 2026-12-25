import { ref } from 'vue';
export const install = ref(null);
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); install.value = e; });
window.addEventListener('appinstalled', () => { install.value = null; });
export async function doInstall() { const e = install.value; install.value = null; await e?.prompt(); }
