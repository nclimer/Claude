#!/usr/bin/env bash
# One-shot VPS bootstrap for Ubuntu 22.04 / 24.04
# Run as root or with sudo: bash setup.sh
set -euo pipefail

echo "==> Installing Docker Engine..."
apt-get update -y
apt-get install -y ca-certificates curl gnupg lsb-release

install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
  | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
chmod a+r /etc/apt/keyrings/docker.gpg

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] \
  https://download.docker.com/linux/ubuntu \
  $(lsb_release -cs) stable" \
  > /etc/apt/sources.list.d/docker.list

apt-get update -y
apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

systemctl enable --now docker
echo "==> Docker installed: $(docker --version)"

echo "==> Adding current user to docker group (re-login required)..."
usermod -aG docker "${SUDO_USER:-$USER}" || true

echo "==> Opening firewall ports (80, 443)..."
if command -v ufw &>/dev/null; then
  ufw allow 80/tcp
  ufw allow 443/tcp
  echo "UFW rules added."
fi

echo ""
echo "==> Done! Next steps:"
echo ""
echo "  1. cd chi-app/deploy"
echo "  2. cp .env.example .env && nano .env    # fill in your domain + secrets"
echo "  3. JWT_SECRET=\$(grep JWT_SECRET .env | cut -d= -f2) bash generate-keys.sh"
echo "     # paste ANON_KEY and SERVICE_ROLE_KEY into .env"
echo "  4. docker compose up -d"
echo "  5. Open https://\$DOMAIN in your browser"
echo ""
echo "  Run the schema.sql in Supabase Studio (http://vps-ip:3001) after first boot."
