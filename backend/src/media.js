import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import sharp from 'sharp';
import exifr from 'exifr';
import { uploadsDir } from './db.js';
import { isDate } from './dates.js';

const tmpDir = path.join(uploadsDir, '.tmp');
const cacheDir = path.join(uploadsDir, '.cache');
fs.mkdirSync(tmpDir, { recursive: true });
fs.mkdirSync(cacheDir, { recursive: true });

export const upload = multer({ dest: tmpDir, limits: { fileSize: 200 * 1024 * 1024, files: 20 } });

const IMAGES = { jpeg: ['jpg', 'image/jpeg'], png: ['png', 'image/png'], webp: ['webp', 'image/webp'], gif: ['gif', 'image/gif'] };

// Le type est lu dans le fichier lui-même, pas dans son nom.
export async function identify(file) {
  try {
    const m = await sharp(file).metadata();
    if (IMAGES[m.format]) return { ext: IMAGES[m.format][0], mime: IMAGES[m.format][1] };
  } catch { /* pas une image lisible */ }
  const fd = await fs.promises.open(file, 'r');
  const b = Buffer.alloc(16);
  await fd.read(b, 0, 16, 0);
  await fd.close();
  if (b.toString('latin1', 4, 8) === 'ftyp') {
    const brand = b.toString('latin1', 8, 12);
    if (/^(heic|heix|hevc|mif1|msf1|avif)/.test(brand)) return null;
    return brand === 'qt  ' ? { ext: 'mov', mime: 'video/quicktime' } : { ext: 'mp4', mime: 'video/mp4' };
  }
  if (b.readUInt32BE(0) === 0x1a45dfa3) return { ext: 'webm', mime: 'video/webm' };
  return null;
}

export async function takenAt(file) {
  try {
    const x = await exifr.parse(file, { pick: ['DateTimeOriginal', 'CreateDate'], reviveValues: false });
    const d = String(x?.DateTimeOriginal || x?.CreateDate || '').slice(0, 10).replace(/:/g, '-');
    return isDate(d) ? d : null;
  } catch { return null; }
}

export async function store(tmp, ext) {
  const filename = `${crypto.randomUUID()}.${ext}`;
  await fs.promises.rename(tmp, path.join(uploadsDir, filename));
  return filename;
}

export const originalPath = (p) => path.join(uploadsDir, path.basename(p.filename));

const WIDTHS = { petit: 480, grand: 1800 };
// Versions allégées, sans les coordonnées GPS que les téléphones glissent dans les photos.
export async function variant(photo, size) {
  const out = path.join(cacheDir, `${photo.id}-${size}.webp`);
  if (fs.existsSync(out)) return out;
  const part = `${out}.${crypto.randomUUID()}`;
  await sharp(originalPath(photo)).rotate()
    .resize({ width: WIDTHS[size], height: WIDTHS[size] * 2, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 }).toFile(part);
  await fs.promises.rename(part, out);
  return out;
}

export function removeFiles(photo) {
  for (const f of [originalPath(photo), ...Object.keys(WIDTHS).map((s) => path.join(cacheDir, `${photo.id}-${s}.webp`))]) {
    fs.rmSync(f, { force: true });
  }
}
