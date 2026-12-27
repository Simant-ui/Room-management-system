#!/usr/bin/env bash
set -euo pipefail

# Safe application-only rollback. NEVER automatically restores an old database backup.
TAG="${1:-}"
if [ -z "${TAG}" ]; then
  echo "Usage: bash scripts/rollback.sh <previous-image-tag>"
  echo "Note: Database backups are NOT auto-restored to prevent destroying newer customer transactions."
  exit 1
fi

echo "[rollback] Rolling back application image to tag: ${TAG}..."
APP_IMAGE_TAG="${TAG}" docker compose -f docker-compose.prod.yml up -d --no-deps rentsathi-app rentsathi-worker
bash scripts/health-check.sh
