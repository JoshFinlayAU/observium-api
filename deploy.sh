#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo "=== ktxapi deploy ==="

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
  node bin/manage-keys.js add "default"
fi

# install systemd service if systemctl available
if command -v systemctl &>/dev/null; then
  echo "installing systemd service..."
  sudo cp ktxapi.service /etc/systemd/system/ktxapi.service

  # update paths in service file
  sudo sed -i "s|/opt/ktxapi|${SCRIPT_DIR}|g" /etc/systemd/system/ktxapi.service

  sudo systemctl daemon-reload
  sudo systemctl enable ktxapi
  echo "service installed. start with: sudo systemctl start ktxapi"
else
  echo "no systemd found, run manually with: npm start"
fi

echo "=== deploy done ==="
