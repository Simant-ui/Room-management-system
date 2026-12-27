#!/usr/bin/env bash
set -euo pipefail

echo "[mongo-init] Waiting for MongoDB to accept connections..."
HOST="rentsathi-mongodb:27017"
ROOT_USER="${MONGO_INITDB_ROOT_USERNAME}"
ROOT_PASS="${MONGO_INITDB_ROOT_PASSWORD}"
APP_DB="${MONGODB_DATABASE:-rentsathi}"
APP_USER="${MONGODB_APP_USERNAME}"
APP_PASS="${MONGODB_APP_PASSWORD}"
RS_NAME="${MONGODB_REPLICA_SET:-rs0}"

mongosh --host "${HOST}" -u "${ROOT_USER}" -p "${ROOT_PASS}" --authenticationDatabase admin --eval "
try {
  const status = rs.status();
  print('Replica set already initialized: ' + status.set);
} catch (e) {
  print('Initializing single-node replica set: ${RS_NAME}');
  rs.initiate({
    _id: '${RS_NAME}',
    members: [{ _id: 0, host: '${HOST}' }]
  });
}
"

echo "[mongo-init] Waiting for PRIMARY election..."
sleep 5

mongosh --host "${HOST}" -u "${ROOT_USER}" -p "${ROOT_PASS}" --authenticationDatabase admin --eval "
const appDb = db.getSiblingDB('${APP_DB}');
if (!appDb.getUser('${APP_USER}')) {
  appDb.createUser({
    user: '${APP_USER}',
    pwd: '${APP_PASS}',
    roles: [{ role: 'readWrite', db: '${APP_DB}' }]
  });
  print('Created application database user: ${APP_USER}');
} else {
  print('Application database user already exists: ${APP_USER}');
}
"

echo "[mongo-init] Initialization complete. (Note: single-node replica set enables transactions, not HA.)"
