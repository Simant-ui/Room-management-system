#!/usr/bin/env bash
set -euo pipefail

ARCHIVE="${1:-}"
if [ -z "${ARCHIVE}" ] || [ ! -f "${ARCHIVE}" ]; then
  echo "Usage: bash scripts/restore.sh <path-to-mongo.archive.gz>"
  exit 1
fi

echo "WARNING: This will restore MongoDB from ${ARCHIVE}."
read -r -p "Type RESTORE to confirm: " CONFIRM
if [ "${CONFIRM}" != "RESTORE" ]; then
  echo "Aborted."
  exit 0
fi

set -a
source .env
set +a

docker exec -i rentsathi-mongodb mongorestore \
  --username="${MONGO_INITDB_ROOT_USERNAME}" \
  --password="${MONGO_INITDB_ROOT_PASSWORD}" \
  --authenticationDatabase="admin" \
  --archive \
  --gzip \
  --drop < "${ARCHIVE}"

echo "[restore] Completed restore from ${ARCHIVE}."
