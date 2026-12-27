#!/usr/bin/env bash
set -euo pipefail

echo "=============================================="
echo " RentSathi — Ubuntu 24.04 VPS Interactive Setup"
echo "=============================================="

if [ -f /etc/os-release ]; then
  . /etc/os-release
  echo "Detected OS: ${PRETTY_NAME}"
fi

echo "Hardware summary:"
nproc | xargs -I{} echo "  CPU Cores: {}"
free -h | awk '/^Mem:/ {print "  RAM: " $2 " (Available: " $7 ")"}'
df -h / | awk 'NR==2 {print "  Disk (/): " $2 " (Available: " $4 ")"}'

read -r -p "Install Docker Engine & Compose plugin if missing? (y/N): " INSTALL_DOCKER
if [[ "${INSTALL_DOCKER}" =~ ^[Yy]$ ]]; then
  sudo apt-get update -y
  sudo apt-get install -y ca-certificates curl gnupg ufw fail2ban unattended-upgrades openssl
  if ! command -v docker >/dev/null 2>&1; then
    curl -fsSL https://get.docker.com | sudo sh
    sudo usermod -aG docker "$USER"
  fi
fi

mkdir -p storage/public/{property-images,unit-images,profile-photos}
mkdir -p storage/private/{tenant-documents,citizenship-documents,rental-agreements,payment-proofs,maintenance-attachments,invoices,receipts,reports,temp}
mkdir -p backups/daily backups/weekly infrastructure/nginx/ssl infrastructure/mongodb

if [ ! -f infrastructure/mongodb/mongo-keyfile ]; then
  echo "Generating MongoDB replica-set keyfile..."
  openssl rand -base64 756 > infrastructure/mongodb/mongo-keyfile
  chmod 400 infrastructure/mongodb/mongo-keyfile
fi

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example. Edit it with strong secrets before starting services!"
fi

echo ""
echo "Firewall reminder (DO NOT apply blindly before verifying SSH keys):"
echo "  sudo ufw allow OpenSSH"
echo "  sudo ufw allow 80/tcp"
echo "  sudo ufw allow 443/tcp"
echo "  sudo ufw enable"
echo ""
echo "Next steps:"
echo "  1. Place Cloudflare Origin CA certs at infrastructure/nginx/ssl/origin.crt and origin.key"
echo "  2. Update .env with generated secrets (openssl rand -base64 48)"
echo "  3. Run: docker compose -f docker-compose.prod.yml up -d --build"
echo "  4. Run: bash scripts/create-admin.sh"
