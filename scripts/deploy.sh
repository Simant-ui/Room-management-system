#!/usr/bin/env bash
set -euo pipefail

LOCK_FILE="/tmp/rentsathi-deploy.lock"
exec 9>"${LOCK_FILE}"
if ! flock -n 9; then
  echo "[deploy] Another deployment is already running."
  exit 1
fi

echo "[deploy] Running pre-deployment backup..."
bash scripts/backup.sh || echo "[deploy] Warning: pre-deploy backup skipped or failed."

echo "[deploy] Pulling latest code and rebuilding app/worker containers..."
git pull --ff-only origin main
docker compose -f docker-compose.prod.yml build rentsathi-app rentsathi-worker
docker compose -f docker-compose.prod.yml up -d --no-deps rentsathi-app rentsathi-worker

echo "[deploy] Running health check..."
sleep 10
bash scripts/health-check.sh

echo "[deploy] Validating and reloading Nginx..."
docker exec rentsathi-nginx nginx -t
docker exec rentsathi-nginx nginx -s reload

echo "[deploy] Deployment succeeded."
