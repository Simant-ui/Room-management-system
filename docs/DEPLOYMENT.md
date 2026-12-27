# RentSathi — Self-Hosted Ubuntu 24.04 VPS Deployment Guide

This guide walks through deploying RentSathi on a single **Ubuntu 24.04 LTS** VPS using Docker Compose, MongoDB (single-node replica set), Redis (`noeviction`), BullMQ background workers, local persistent file storage, Nginx, and Cloudflare Full (Strict) SSL.

> **Important Architecture Note**
> A single VPS and a single-node MongoDB replica set (`rs0`) support **multi-document ACID transactions**, **not high availability**. Always configure encrypted off-site backups and plan horizontal separation (dedicated DB/Redis/Worker/S3 nodes) as you scale.

## 1. Prerequisites
- Ubuntu 24.04 LTS VPS (recommended minimum: 2 vCPU, 4 GB RAM, 40 GB SSD)
- Domain `rentsathi.com` added to Cloudflare with DNS A records pointing to your VPS IP for:
  - `@`, `www`, `app`, `admin`, `tenant`, `rent`, `help`
- Cloudflare SSL/TLS mode set to **Full (Strict)** (never use Flexible SSL)
- Cloudflare Origin CA certificate generated and saved to:
  - `infrastructure/nginx/ssl/origin.crt`
  - `infrastructure/nginx/ssl/origin.key`

## 2. Quick Start Deployment
```bash
git clone YOUR_REPOSITORY_URL rentsathi
cd rentsathi
bash scripts/setup-vps.sh
nano .env   # Replace all CHANGE_ME secrets with strong random values
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml ps
bash scripts/health-check.sh
bash scripts/create-admin.sh
```

## 3. Generate Strong Secrets
```bash
openssl rand -base64 48   # AUTH_SECRET
openssl rand -base64 32   # BACKUP_ENCRYPTION_KEY / passwords
```

## 4. Firewall (UFW) & Security Checklist
Verify SSH key login works in a second terminal **before** enabling UFW or disabling SSH password login:
```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```
Only Nginx publishes ports `80` and `443`. MongoDB (`27017`), Redis (`6379`), the Next.js app (`3000`), and the BullMQ worker remain strictly inside private Docker networks.

## 5. Day-2 Operations
| Action | Command |
|---|---|
| View logs | `docker compose -f docker-compose.prod.yml logs -f` |
| Restart app | `docker compose -f docker-compose.prod.yml restart rentsathi-app` |
| Deploy update | `bash scripts/deploy.sh` |
| Manual backup | `bash scripts/backup.sh` |
| Restore DB | `bash scripts/restore.sh backups/daily/mongo_<ts>.archive.gz` |
| Health check | `bash scripts/health-check.sh` |
| Create Super Admin | `bash scripts/create-admin.sh` |
| Init DB indexes | `docker exec rentsathi-app npx tsx scripts/init-db.ts` |

Never run `docker compose down -v` in routine deployments — that deletes persistent MongoDB and Redis volumes!

## 6. Subdomain Routing
Single Next.js container routes by `Host` header:
- `rentsathi.com` → Public marketing site
- `www.rentsathi.com` → Redirect to `rentsathi.com`
- `app.rentsathi.com` → Owner dashboard (`/dashboard`)
- `admin.rentsathi.com` → Super Admin console (`/admin`, separate `__rs_admin_session` cookie)
- `tenant.rentsathi.com` → Tenant portal (`/tenant`)
- `rent.rentsathi.com` → Public rental marketplace (`/marketplace`)
- `help.rentsathi.com` → Help center (`/help`)

## 7. Automated Backups & Disaster Recovery
The `rentsathi-backup` container runs daily MongoDB dumps and storage archives, optionally encrypted with `BACKUP_ENCRYPTION_KEY` (AES-256-CBC). Always sync `backups/` to an encrypted off-site location (e.g., Backblaze B2, Cloudflare R2, or S3 via `rclone`) so a VPS failure does not cause data loss.
