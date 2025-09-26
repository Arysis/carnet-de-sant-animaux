import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import fs from 'fs';

import './db.js';
import animalsRouter from './routes/animals.js';
import weightsRouter from './routes/weights.js';
import vaccinationsRouter from './routes/vaccinations.js';
import photosRouter from './routes/photos.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Serve static uploads
app.use('/uploads', express.static(uploadsDir));

// API routes
app.use('/api/animals', animalsRouter);
app.use('/api', weightsRouter); // contains /animals/:id/weights and /weights/:weightId
app.use('/api', vaccinationsRouter); // contains /animals/:id/vaccinations and /vaccinations/:id
app.use('/api', photosRouter); // contains /animals/:id/photos and photo actions

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal Server Error' });
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
