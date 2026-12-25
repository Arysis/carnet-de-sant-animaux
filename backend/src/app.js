import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { sameOrigin, requireUser } from './auth.js';
import { HttpError } from './http.js';
import account from './routes/account.js';
import animals from './routes/animals.js';
import records from './routes/records.js';
import photos from './routes/photos.js';

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY));

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Content-Security-Policy',
    "default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
  next();
});
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api', sameOrigin, express.json({ limit: '200kb' }), (req, res, next) => { req.body ||= {}; res.setHeader('Cache-Control', 'no-store'); next(); });
app.use('/api/account', account);
app.use('/api', requireUser, animals, records, photos);
app.use('/api', (req, res, next) => next(new HttpError(404, 'Adresse inconnue')));

const dist = path.resolve(process.env.FRONT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'frontend', 'dist'));
if (fs.existsSync(dist)) {
  app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
  app.use(express.static(dist, { setHeaders: (res) => res.setHeader('Cache-Control', 'no-cache') }));
  app.get('*', (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(dist, 'index.html')); });
}

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.code === 'LIMIT_FILE_SIZE') err = new HttpError(413, 'Fichier trop lourd (200 Mo au maximum)');
  if (err.code === 'LIMIT_FILE_COUNT') err = new HttpError(413, '20 fichiers à la fois au maximum');
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Une erreur est survenue' : err.message });
});

export default app;
