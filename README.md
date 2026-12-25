# Mes animaux, carnet de santé

Le carnet de santé gratuit de tous ses animaux, tenu par leur propriétaire : rappels de vaccins et de soins, courbe de poids,
antécédents et galerie photo. Application web installable (PWA), sur PC et téléphone.

- `backend/` : Node 22+, Express, SQLite. Sert aussi l'interface compilée.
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

Chaque envoi sur `main` (et `refonte` pendant les essais) lance les tests, publie l'image, sauvegarde la base et met le VPS à jour.
Si la nouvelle version ne répond pas, la précédente est remise. nginx ou Caddy déjà installés sont réutilisés, avec leur HTTPS.

À régler une fois, dans GitHub (Settings > Secrets and variables > Actions) :

| Nom | Type | Rôle |
| --- | --- | --- |
| `VPS_SSH_KEY` | secret | clé privée SSH, sans phrase de passe, autorisée sur le VPS (telle quelle, ou sur une ligne avec `base64 -w0`) |
| `VPS_HOST` | secret | adresse IP du VPS |
| `VPS_KNOWN_HOSTS` | secret, conseillé | sortie de `ssh-keyscan IP_DU_VPS` |
| `VPS_DOMAIN` | variable | par défaut `animaux.estebandimascio.fr`, avec un enregistrement DNS A vers le VPS |
| `NOUVEAU_CARNET` | variable | `1` pour une première mise en ligne sans anciennes données |
| `VPS_USER`, `VPS_PORT`, `ACME_EMAIL` | variables | facultatives (`root`, `22`) |

**Données de la première version** : avant la première mise en ligne, déposer `/root/backend.zip` (avec `data/` et `uploads/` à sa racine) sur le VPS.
Créer ensuite son compte sur le site, puis :

```sh
cd /opt/carnet-animaux && docker compose exec carnet node src/scripts/adopter.js adresse@mail.fr
```

Les 10 dernières copies de la base sont dans `data/sauvegardes`, sur le même serveur : les photos et une copie ailleurs restent à sauvegarder à part.
Sans GitHub : `docker compose up -d --build` à la racine, derrière un proxy HTTPS vers `127.0.0.1:4000`.

Mot de passe oublié : `npm run mot-de-passe -- adresse@mail.fr` (dans Docker : `cd /opt/carnet-animaux && docker compose exec carnet node src/scripts/mot-de-passe.js adresse@mail.fr`).

## À savoir

- Un compte appartient à un foyer. Un code d'invitation permet de partager les mêmes carnets.
- Les photos ne sont lisibles que par le foyer. Les versions affichées n'ont plus leurs coordonnées GPS.
- Rappels : un mois avant, une semaine avant, le jour même, puis tous les 3 jours, entre 9 h et 21 h.
- La zone de croissance du corgi (`frontend/src/lib/growth.js`) n'a pas de source vérifiée.
