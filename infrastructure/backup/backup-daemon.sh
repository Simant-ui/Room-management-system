#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="/backups"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-30}"

mkdir -p "${BACKUP_DIR}/daily" "${BACKUP_DIR}/weekly"

run_backup() {
  local TIMESTAMP
  TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
  local MONGO_FILE="${BACKUP_DIR}/daily/mongo_${TIMESTAMP}.archive.gz"
  local STORAGE_FILE="${BACKUP_DIR}/daily/storage_${TIMESTAMP}.tar.gz"

  echo "[backup] Starting MongoDB dump at ${TIMESTAMP}..."
  mongodump \
    --host="rentsathi-mongodb:27017" \
    --username="${MONGO_INITDB_ROOT_USERNAME}" \
    --password="${MONGO_INITDB_ROOT_PASSWORD}" \
    --authenticationDatabase="admin" \
    --db="${MONGODB_DATABASE:-rentsathi}" \
    --archive="${MONGO_FILE}" \
    --gzip

  echo "[backup] Archiving /app/storage..."
  tar -czf "${STORAGE_FILE}" -C /app storage

  if [ -n "${BACKUP_ENCRYPTION_KEY:-}" ]; then
    echo "[backup] Encrypting archives with AES-256-CBC..."
    openssl enc -aes-256-cbc -salt -pbkdf2 -pass env:BACKUP_ENCRYPTION_KEY -in "${MONGO_FILE}" -out "${MONGO_FILE}.enc"
    openssl enc -aes-256-cbc -salt -pbkdf2 -pass env:BACKUP_ENCRYPTION_KEY -in "${STORAGE_FILE}" -out "${STORAGE_FILE}.enc"
    rm -f "${MONGO_FILE}" "${STORAGE_FILE}"
  fi

  echo "[backup] Pruning backups older than ${RETENTION_DAYS} days..."
  find "${BACKUP_DIR}/daily" -type f -mtime +"${RETENTION_DAYS}" -delete
  echo "[backup] Completed backup ${TIMESTAMP}."
}

echo "[backup] RentSathi backup daemon started (retention=${RETENTION_DAYS}d)."
while true; do
  run_backup || echo "[backup] ERROR: Backup run failed at $(date)" >&2
  # Sleep 24 hours
  sleep 86400
done
