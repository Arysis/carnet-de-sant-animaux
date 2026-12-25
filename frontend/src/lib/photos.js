import { post } from './api.js';
// Liste précise : c'est ce qui pousse l'iPhone à convertir ses photos HEIC en JPEG.
export const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,video/webm';
// Un fichier par envoi : une coupure de réseau ne fait pas tout recommencer.
export async function uploadPhotos(animalId, files) {
  const refused = [];
  for (const file of files) {
    const d = new FormData();
    d.append('photos', file);
    try { await post(`/animals/${animalId}/photos`, d); } catch (e) { if (e.status === 415) refused.push(file.name); else throw e; }
  }
  return refused;
}
