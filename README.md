# Mes animaux, carnet de santé

Le carnet de santé gratuit de tous ses animaux, tenu par leur propriétaire : rappels de vaccins et de soins, courbe de poids,
antécédents et galerie photo. Application web installable (PWA), sur PC et téléphone.

- `backend/` : Node 20+, Express, SQLite. Sert aussi l'interface compilée.
- `frontend/` : Vue 3, Vite.

## Lancer

```sh
cd frontend && npm ci && npm run build
cd ../backend && npm ci && npm start      # http://localhost:4000
```

Pour développer : `npm run dev` dans `backend/` et dans `frontend/` (http://localhost:5173). Tests : `npm test` dans `backend/`.

## Reprendre la base de la première version

1. Copier l'ancien `backend/data/` et l'ancien `backend/uploads/` à la même place.
2. Lancer l'app. La base est complétée sans rien supprimer, après une copie `data/avant-migration-….sqlite`.
3. Créer son compte dans l'app, puis rattacher les anciens animaux :

```sh
cd backend && npm run adopter -- adresse@mail.fr
```

La commande affiche le nombre d'animaux, de pesées, de vaccins et de photos repris, et retrouve la date de prise de vue des photos.

## Mettre en ligne

`docker compose up -d --build`, derrière un proxy **HTTPS** (Caddy, nginx) vers `127.0.0.1:4000`.
Sans HTTPS, ni la connexion, ni l'installation, ni les notifications ne fonctionnent.
Les variables sont décrites dans `backend/.env.example`. À sauvegarder : `data/` et `uploads/` (volume `carnet`).

Mot de passe oublié : `npm run mot-de-passe -- adresse@mail.fr` (dans Docker : `docker compose exec carnet node src/scripts/mot-de-passe.js adresse@mail.fr`).

## À savoir

- Un compte appartient à un foyer. Un code d'invitation permet de partager les mêmes carnets.
- Les photos ne sont lisibles que par le foyer. Les versions affichées n'ont plus leurs coordonnées GPS.
- Rappels : un mois avant, une semaine avant, le jour même, puis tous les 3 jours, entre 9 h et 21 h.
- La zone de croissance du corgi (`frontend/src/lib/growth.js`) n'a pas de source vérifiée.
