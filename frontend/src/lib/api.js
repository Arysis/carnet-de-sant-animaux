import { reactive } from 'vue';

export const session = reactive({ user: null, loaded: false });

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export async function api(method, url, body) {
  const form = body instanceof FormData;
  let r;
  try {
    r = await fetch(`/api${url}`, { method, body: form ? body : body && JSON.stringify(body), headers: body && !form ? { 'Content-Type': 'application/json' } : {} });
  } catch { throw new ApiError(0, 'Pas de connexion. Réessaie dans un instant.'); }
  const data = await r.json().catch(() => ({}));
  if (r.status === 401) session.user = null;
  if (!r.ok) throw new ApiError(r.status, data.error || (r.status === 413 ? 'Fichier trop lourd' : 'Le serveur ne répond pas. Réessaie dans un instant.'));
  return data;
}
export const get = (u) => api('GET', u);
export const post = (u, b) => api('POST', u, b);
export const put = (u, b) => api('PUT', u, b);
export const del = (u, b) => api('DELETE', u, b);

export async function loadSession() {
  try { session.user = await get('/account/me'); session.loaded = true; } catch (e) { if (e.status === 401) session.loaded = true; else throw e; }
}
export const photoUrl = (id, size = 'petit') => `/api/photos/${id}/${size}`;
