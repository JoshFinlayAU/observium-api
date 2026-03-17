#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo "=== obsapi deploy ==="
echo "install dir: ${SCRIPT_DIR}"

# check for node
if ! command -v node &>/dev/null; then
  echo "node not found, trying to install..."
  if command -v apt-get &>/dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt-get install -y nodejs
  elif command -v yum &>/dev/null; then
    curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
    sudo yum install -y nodejs
  elif command -v pacman &>/dev/null; then
    sudo pacman -S --noconfirm nodejs npm
  else
    echo "cant figure out your package manager, install node 20+ manually"
    exit 1
  fi
fi

echo "node $(node --version)"

# install pm2 globally if not present
if ! command -v pm2 &>/dev/null; then
  echo "installing pm2..."
  sudo npm install -g pm2
fi

echo "pm2 $(pm2 --version)"

# install deps
echo "installing dependencies..."
npm install --production

# setup env if needed
if [ ! -f .env ]; then
  echo "no .env found, copying from .env.example"
  cp .env.example .env
  echo ">>> EDIT .env WITH YOUR DB CREDENTIALS <<<"
fi

# setup initial api key if none exist
if [ ! -f api-keys.json ]; then
  echo "creating initial api key..."
  node bin/manage-keys.js add "default" --access ro
fi

# stop existing instance if running
pm2 delete obsapi 2>/dev/null || true

# start with pm2
echo "starting obsapi with pm2..."
pm2 start ecosystem.config.js

# save pm2 process list so it survives reboot
pm2 save

# setup pm2 startup if not already done
if ! pm2 startup 2>&1 | grep -q "already"; then
  echo ""
  echo ">>> to enable auto-start on boot, run the command pm2 startup gives you above <<<"
fi

echo ""
echo "=== deploy done ==="
echo "  pm2 status   - check status"
echo "  pm2 logs obsapi  - view logs"
echo "  pm2 restart obsapi - restart"
echo "  pm2 stop obsapi    - stop"
