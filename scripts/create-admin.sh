#!/usr/bin/env bash
set -euo pipefail
docker exec -it rentsathi-app npx tsx scripts/create-admin.ts
