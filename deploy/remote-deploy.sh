#!/usr/bin/env bash
# Mise en ligne sur le VPS, lancée par .github/workflows/deploy.yml via SSH (repris de montage_video).
# Lit deploy.env (posé à côté, supprimé aussitôt) : IMAGE, DOMAIN, ACME_EMAIL, REGISTRY_USER, REGISTRY_TOKEN.
# Peut être relancé sans risque. Ne touche jamais aux autres sites du serveur.
set -euo pipefail
trap 'echo "::error::Arrêt inattendu à la ligne $LINENO de remote-deploy.sh"' ERR

HERE="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
source "$HERE/deploy.env"
rm -f "$HERE/deploy.env"

APP_DIR=/opt/carnet-animaux
SUDO=""
if [ "$(id -u)" -ne 0 ]; then SUDO="sudo -n"; fi
fail() { echo "::error::$*"; exit 1; }
value() { $SUDO sed -n "s/^$1=//p" "$APP_DIR/.env" 2>/dev/null | tail -n 1 || true; }
active() { systemctl is-active --quiet "$1" 2>/dev/null; }

command -v docker >/dev/null 2>&1 || { curl -fsSL https://get.docker.com | $SUDO sh; }
$SUDO docker compose version >/dev/null 2>&1 || { $SUDO apt-get update -y && $SUDO apt-get install -y docker-compose-plugin; }

# ------------------------------------------------------------ Fichiers et port
$SUDO mkdir -p "$APP_DIR"
$SUDO cp "$HERE/compose.yml" "$APP_DIR/compose.yml"
previous="$(value IMAGE)"
WEB_PORT="$(value WEB_PORT)"
if [ -z "$WEB_PORT" ]; then
  # Premier port libre à partir de 3200, gardé ensuite.
  WEB_PORT=3200
  while [ -n "$($SUDO ss -ltnH "( sport = :$WEB_PORT )")" ]; do WEB_PORT=$((WEB_PORT + 1)); done
fi
write_env() { printf 'IMAGE=%s\nDOMAIN=%s\nWEB_PORT=%s\n' "$1" "$DOMAIN" "$WEB_PORT" | $SUDO tee "$APP_DIR/.env" >/dev/null; }

# ------------------------------------------------------------ Proxy déjà en place
listeners="$($SUDO ss -ltnpH '( sport = :80 or sport = :443 )' || true)"
docker_proxy="$($SUDO docker ps --format '{{.Names}} {{.Ports}}' | grep -E ':(80|443)->' || true)"
if active nginx; then PROXY=nginx
elif active caddy; then PROXY=caddy
elif [ -z "$listeners" ] || [[ "$docker_proxy" == carnet-animaux-caddy* ]]; then PROXY=none
else PROXY=other; fi
echo "Proxy : $PROXY. Port de l'app : $WEB_PORT"
profile=()
[ "$PROXY" = none ] && profile=(--profile caddy)
compose() { (cd "$APP_DIR" && $SUDO docker compose "${profile[@]}" "$@"); }

# ------------------------------------------------------------ Image, sauvegarde, anciennes données
if [ -n "$previous" ] && [ -n "$(compose ps --status running -q carnet 2>/dev/null)" ]; then
  compose exec -T carnet node src/scripts/sauvegarder.js
fi
write_env "$IMAGE"
printf '%s' "$REGISTRY_TOKEN" | $SUDO docker login ghcr.io -u "$REGISTRY_USER" --password-stdin >/dev/null
compose pull --quiet || { $SUDO docker logout ghcr.io >/dev/null; [ -n "$previous" ] && write_env "$previous"; fail "Image introuvable : $IMAGE"; }
$SUDO docker logout ghcr.io >/dev/null

# Première mise en ligne : reprend backend.zip (data/ et uploads/ de l'ancienne app).
abort() { if [ -n "$previous" ]; then write_env "$previous"; fi; fail "$*"; }
state="$(compose run --rm -T --no-deps carnet sh -c 'if [ -e /donnees/data/animaux.sqlite ]; then echo base; else echo vide; fi' | tr -d '\r' | tail -n 1 || true)"
echo "Données sur le serveur : $state"
if [ "$state" = vide ] && [ "${NOUVEAU_CARNET:-}" != 1 ]; then
  ZIP="$($SUDO find /root /home /tmp -maxdepth 3 -type f -iname '*backend*.zip' -printf '%T@ %p\n' 2>/dev/null | sort -rn | head -n 1 | cut -d' ' -f2- || true)"
  [ -n "$ZIP" ] || abort "backend.zip introuvable dans /root, /home ou /tmp. Dépose-le, puis relance. Pour partir d'un carnet vide : variable NOUVEAU_CARNET=1."
  echo "Reprise de $ZIP"
  command -v unzip >/dev/null 2>&1 || { $SUDO apt-get update -y && $SUDO apt-get install -y unzip; }
  old="$($SUDO mktemp -d)"
  $SUDO unzip -q "$ZIP" -x '*node_modules/*' -d "$old" || true # avertissement sans gravité s'il n'y a pas de node_modules
  base="$($SUDO find "$old" -type f -path '*/data/animaux.sqlite' | head -n 1 || true)"
  root="${base%/data/animaux.sqlite}"
  if [ -z "$base" ] || ! $SUDO test -d "$root/uploads"; then $SUDO rm -rf "$old"; abort "$ZIP ne contient pas data/animaux.sqlite et uploads/."; fi
  compose run --rm -T --no-deps -u root -v "$root:/ancien:ro" carnet \
    sh -c 'test ! -e /donnees/data/animaux.sqlite && cp -r /ancien/uploads /donnees/ && cp -r /ancien/data /donnees/ && chown -R node:node /donnees'
  $SUDO rm -rf "$old"
  echo "::notice::Données reprises. Il reste à les rattacher à ton compte (voir le README), puis à supprimer $ZIP."
elif [ "$state" != vide ] && [ "$state" != base ]; then
  abort "Impossible de lire les données du serveur."
fi

# ------------------------------------------------------------ Démarrage, retour arrière si ça ne répond pas
healthy() {
  for _ in $(seq 1 30); do
    curl -fsS --max-time 3 "http://127.0.0.1:$WEB_PORT/api/health" >/dev/null 2>&1 && return 0
    sleep 2
  done
  return 1
}
compose up -d || true
if ! healthy; then
  compose logs --tail 60 carnet || true
  if [ -n "$previous" ] && [ "$previous" != "$IMAGE" ]; then
    write_env "$previous"
    compose up -d
    fail "La nouvelle version ne démarre pas : la précédente est remise."
  fi
  fail "L'app ne répond pas sur le port $WEB_PORT."
fi
echo "L'app répond."
$SUDO docker image prune -f >/dev/null

# ------------------------------------------------------------ Domaine et HTTPS
server_ip="$(curl -fsS -4 --max-time 5 https://api.ipify.org || hostname -I | awk '{print $1}')"
dns_ip="$(getent ahostsv4 "$DOMAIN" | awk 'NR==1{print $1}' || true)"
dns_ok=1
if [ "$dns_ip" != "$server_ip" ]; then
  dns_ok=0
  echo "::warning::$DOMAIN ne pointe pas encore vers ce serveur : ajoute l'enregistrement DNS A, puis relance le workflow."
fi
case "$PROXY" in
  nginx)
    if [ -d /etc/nginx/sites-available ]; then
      conf="/etc/nginx/sites-available/$DOMAIN"; link="/etc/nginx/sites-enabled/$DOMAIN"
    else
      conf="/etc/nginx/conf.d/$DOMAIN.conf"; link=""
    fi
    # Écrit une seule fois : certbot y ajoute ensuite le HTTPS.
    if ! $SUDO test -f "$conf"; then
      $SUDO tee "$conf" >/dev/null <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;

    client_max_body_size 210m;
    proxy_read_timeout 300s;
    proxy_request_buffering off;

    location / {
        proxy_pass http://127.0.0.1:$WEB_PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
EOF
      [ -n "$link" ] && $SUDO ln -sf "$conf" "$link"
    fi
    $SUDO nginx -t || { [ -n "$link" ] && $SUDO rm -f "$link"; fail "Configuration nginx refusée : le site n'est pas activé, les autres ne changent pas."; }
    $SUDO systemctl reload nginx
    if [ "$dns_ok" = 1 ] && ! $SUDO test -d "/etc/letsencrypt/live/$DOMAIN"; then
      if ! command -v certbot >/dev/null 2>&1 || ! $SUDO certbot plugins 2>/dev/null | grep -q nginx; then
        $SUDO apt-get update -y && $SUDO apt-get install -y certbot python3-certbot-nginx
      fi
      mail=(--register-unsafely-without-email)
      [ -n "${ACME_EMAIL:-}" ] && mail=(-m "$ACME_EMAIL")
      $SUDO certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos --redirect "${mail[@]}"
    fi
    ;;
  caddy)
    if ! $SUDO grep -qF "$DOMAIN {" /etc/caddy/Caddyfile; then
      $SUDO cp /etc/caddy/Caddyfile "$APP_DIR/Caddyfile.avant"
      printf '\n%s {\n\treverse_proxy 127.0.0.1:%s\n}\n' "$DOMAIN" "$WEB_PORT" | $SUDO tee -a /etc/caddy/Caddyfile >/dev/null
      if ! $SUDO caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile; then
        $SUDO cp "$APP_DIR/Caddyfile.avant" /etc/caddy/Caddyfile
        fail "Configuration Caddy refusée : l'ancienne est remise."
      fi
    fi
    $SUDO systemctl reload caddy
    ;;
  none) ;;
  other) fail "L'app tourne sur 127.0.0.1:$WEB_PORT, mais ton proxy n'est ni nginx ni Caddy installés sur le serveur : ${docker_proxy:-$listeners}. Ajoute-lui $DOMAIN." ;;
esac
echo "En ligne : https://$DOMAIN"
