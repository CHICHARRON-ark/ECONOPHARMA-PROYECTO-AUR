#!/usr/bin/env bash
# Instalación inicial en Ubuntu/Debian (ejecutar EN EL VPS como usuario con sudo)
# Uso:
#   curl -fsSL ... | bash   (después de subir al repo)
#   o: bash deploy/vps/install-once.sh
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/CHICHARRON-ark/ECONOPHARMA-PROYECTO-AUR.git}"
APP_DIR="${APP_DIR:-/var/www/econopharma}"
DOMAIN="${DOMAIN:-}"
DB_NAME="${DB_NAME:-econopharma}"
DB_USER="${DB_USER:-econopharma}"

echo "==> Econopharma — instalación VPS"
echo "    Repo: $REPO_URL"
echo "    App:  $APP_DIR"

if [[ -z "${DB_PASS:-}" ]]; then
  read -rsp "Contraseña MySQL para usuario $DB_USER: " DB_PASS
  echo
fi

if [[ -z "${JWT_SECRET:-}" ]]; then
  JWT_SECRET=$(openssl rand -hex 48 2>/dev/null || node -e "console.log(require('crypto').randomBytes(48).toString('hex'))")
fi

echo "==> Paquetes del sistema..."
sudo apt-get update -qq
sudo apt-get install -y nginx mysql-server git curl

if ! command -v node >/dev/null 2>&1 || [[ "$(node -v | cut -d. -f1 | tr -d v)" -lt 20 ]]; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

if ! command -v pm2 >/dev/null 2>&1; then
  sudo npm install -g pm2
fi

echo "==> MySQL — base y usuario..."
sudo mysql -e "CREATE DATABASE IF NOT EXISTS ${DB_NAME} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
sudo mysql -e "CREATE USER IF NOT EXISTS '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASS}';"
sudo mysql -e "GRANT ALL PRIVILEGES ON ${DB_NAME}.* TO '${DB_USER}'@'localhost';"
sudo mysql -e "FLUSH PRIVILEGES;"

echo "==> Clonar proyecto..."
sudo mkdir -p "$(dirname "$APP_DIR")"
if [[ ! -d "$APP_DIR/.git" ]]; then
  sudo git clone "$REPO_URL" "$APP_DIR"
else
  echo "    (ya existe, git pull)"
  sudo git -C "$APP_DIR" pull
fi
sudo chown -R "$USER:$USER" "$APP_DIR"

cd "$APP_DIR"
mysql -u "$DB_USER" -p"$DB_PASS" "$DB_NAME" < server/sql/schema.sql

echo "==> Dependencias y build..."
npm install
npm run server:install
npm run build

# CORS: dominio o IP del servidor
if [[ -n "$DOMAIN" ]]; then
  CORS="https://${DOMAIN},https://www.${DOMAIN}"
  SERVER_NAMES="$DOMAIN www.$DOMAIN"
else
  PUBLIC_IP=$(curl -4 -s ifconfig.me || hostname -I | awk '{print $1}')
  CORS="http://${PUBLIC_IP}"
  SERVER_NAMES="_"
  echo "    Sin DOMAIN: acceso por IP http://${PUBLIC_IP}/#/"
fi

echo "==> server/.env"
cat > server/.env <<EOF
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=${DB_USER}
DB_PASSWORD=${DB_PASS}
DB_NAME=${DB_NAME}
JWT_SECRET=${JWT_SECRET}
PORT=3001
CORS_ORIGINS=${CORS}
ENABLE_HSTS=false
NODE_ENV=production
EOF
chmod 600 server/.env

echo "==> PM2"
pm2 delete econopharma-api 2>/dev/null || true
pm2 start deploy/vps/ecosystem.config.cjs
pm2 save
sudo env PATH="$PATH" pm2 startup systemd -u "$USER" --hp "$HOME" | tail -1 | bash || true

echo "==> NGINX"
sudo cp deploy/vps/nginx-site.conf /etc/nginx/sites-available/econopharma
if [[ -n "$DOMAIN" ]]; then
  sudo sed -i "s/TU_DOMINIO/${DOMAIN}/g" /etc/nginx/sites-available/econopharma
else
  sudo sed -i 's/server_name TU_DOMINIO www.TU_DOMINIO;/server_name _;/' /etc/nginx/sites-available/econopharma
fi
sudo ln -sf /etc/nginx/sites-available/econopharma /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx

sudo ufw allow OpenSSH 2>/dev/null || true
sudo ufw allow 'Nginx Full' 2>/dev/null || true
echo "y" | sudo ufw enable 2>/dev/null || true

echo ""
echo "============================================"
echo " LISTO"
if [[ -n "$DOMAIN" ]]; then
  echo " Sitio:  http://${DOMAIN}/#/"
  echo " HTTPS:  sudo certbot --nginx -d ${DOMAIN} -d www.${DOMAIN}"
else
  echo " Sitio:  http://${PUBLIC_IP}/#/"
  echo " Login:  http://${PUBLIC_IP}/#/login"
fi
echo " API:    curl http://127.0.0.1:3001/api/health"
echo " Usuario inventario (seed): econopharma / ume1977"
echo "============================================"
