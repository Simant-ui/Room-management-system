#!/usr/bin/env bash
set -euo pipefail

if [ -f .env ]; then
  set -a
  source .env
  set +a
fi

TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_DIR="./backups/daily"
mkdir -p "${BACKUP_DIR}"

echo "[backup] Dumping MongoDB database '${MONGODB_DATABASE:-rentsathi}'..."
docker exec rentsathi-mongodb mongodump \
  --username="${MONGO_INITDB_ROOT_USERNAME}" \
  --password="${MONGO_INITDB_ROOT_PASSWORD}" \
  --authenticationDatabase="admin" \
  --db="${MONGODB_DATABASE:-rentsathi}" \
  --archive \
  --gzip > "${BACKUP_DIR}/mongo_${TIMESTAMP}.archive.gz"

echo "[backup] Archiving ./storage..."
tar -czf "${BACKUP_DIR}/storage_${TIMESTAMP}.tar.gz" storage

echo "[backup] Saved to ${BACKUP_DIR}/*_${TIMESTAMP}.*"
