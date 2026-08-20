#!/usr/bin/env bash
# Actualizar después de git push (ejecutar EN EL VPS)
set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/econopharma}"
cd "$APP_DIR"

echo "==> git pull"
git pull

echo "==> npm install + build"
npm install
npm run server:install
npm run build

echo "==> reiniciar API"
pm2 restart econopharma-api || pm2 start deploy/vps/ecosystem.config.cjs

echo "==> OK — $(date)"
