#!/usr/bin/env bash
set -euo pipefail

echo "[health-check] Checking container status..."
docker compose -f docker-compose.prod.yml ps

echo "[health-check] Probing /api/health..."
docker exec rentsathi-app wget -qO- http://127.0.0.1:3000/api/health
echo ""

echo "[health-check] Probing /api/health/ready..."
docker exec rentsathi-app wget -qO- http://127.0.0.1:3000/api/health/ready
echo ""

echo "[health-check] All checks passed."
