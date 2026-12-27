# RentSathi — Self-Hosted VPS Rent Management SaaS

Complete, production-ready Rent Management SaaS platform built with **Next.js App Router**, **TypeScript**, **MongoDB (replica set)**, **Redis**, **BullMQ**, **Nginx**, and **Docker Compose** — designed for **zero lock-in** self-hosted Ubuntu 24.04 VPS deployment.

## Architecture Overview
- `rentsathi-nginx` — Reverse proxy (only public ports `80` / `443`), TLS termination, rate limiting, security headers
- `rentsathi-app` — Next.js 15 standalone server (frontend + API routes + hostname-based subdomain routing)
- `rentsathi-worker` — Continuous BullMQ background worker (`Asia/Kathmandu` timezone billing, reminders, cleanup)
- `rentsathi-mongodb` — MongoDB 7.0 single-node replica set (`rs0`) for ACID multi-document transactions
- `rentsathi-mongo-init` — One-shot idempotent replica set & app user initializer
- `rentsathi-redis` — Redis 7.4 with `noeviction` policy for BullMQ queues, caching, rate limits, and distributed locks
- `rentsathi-backup` — Automated daily encrypted MongoDB + persistent file storage backups

## Quick Start
```bash
git clone YOUR_REPOSITORY_URL rentsathi
cd rentsathi
bash scripts/setup-vps.sh
cp .env.example .env
nano .env
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f
```

See [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) for full VPS security, Cloudflare Full (Strict) SSL, backup/restore, and troubleshooting instructions.
