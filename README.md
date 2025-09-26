# Animaux - Pet Health Record (Carnet de santé)

A full-stack application to manage your pets' health records.

- Backend: Node.js + Express + SQLite (file uploads with Multer)
- Frontend: Vue 3 + Vite + Chart.js

## Project Structure

```
animaux/
├─ backend/
│  ├─ package.json
│  ├─ src/
│  │  ├─ server.js
│  │  ├─ db.js
│  │  ├─ schema.sql
│  │  ├─ routes/
│  │  │  ├─ animals.js
│  │  │  ├─ weights.js
│  │  │  ├─ vaccinations.js
│  │  │  └─ photos.js
│  │  └─ middleware/
│  │     └─ upload.js
│  └─ uploads/ (auto-created at runtime)
└─ frontend/
   ├─ package.json
   ├─ index.html
   ├─ vite.config.js
   └─ src/
      ├─ main.js
      ├─ App.vue
      ├─ api.js
      ├─ router/
      │  └─ index.js
      ├─ components/
      │  ├─ AnimalCard.vue
      │  ├─ AnimalList.vue
      │  ├─ PhotoUploader.vue
      │  ├─ WeightChart.vue
      │  ├─ VaccinationForm.vue
      │  ├─ WeightForm.vue
      │  └─ MedicalHistory.vue
      └─ pages/
         ├─ AnimalDetail.vue
         └─ AnimalForm.vue
```

## Prerequisites

- Node.js 18+

## Setup Instructions

1) Backend setup

- Open a terminal in the `backend/` folder and install dependencies:

```
npm install
```

- Start the backend (dev):

```
npm run dev
```

The backend will run at http://localhost:4000 and create `backend/data/animaux.sqlite` and the `backend/uploads/` folder if missing.

2) Frontend setup

- Open another terminal in the `frontend/` folder and install dependencies:

```
npm install
```

- Start the frontend dev server:

```
npm run dev
```

The frontend runs at http://localhost:5173 (or similar). It proxies API requests to the backend.

## Environment

- Default ports: Backend 4000, Frontend 5173
- You can change backend port with `PORT` env var.

## Notes

- File uploads are stored under `backend/uploads/` and served at `/uploads/<filename>` by the backend.
- Profile photos are managed via the Photos API; one photo can be marked as profile and will display in the animal list.

## API Overview (brief)

- Animals: `/api/animals` (GET, POST), `/api/animals/:id` (GET, PUT, DELETE)
- Weights: `/api/animals/:id/weights` (GET, POST), `/api/weights/:weightId` (PUT, DELETE)
- Vaccinations: `/api/animals/:id/vaccinations` (GET, POST), `/api/vaccinations/:vaccinationId` (PUT, DELETE)
- Photos: `/api/animals/:id/photos` (GET, POST multipart form-data), `/api/photos/:photoId/profile` (POST), `/api/photos/:photoId` (DELETE)

See code for exact request/response shapes.
