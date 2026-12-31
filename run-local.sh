#!/usr/bin/env zsh
set -euo pipefail

SCRIPT_DIR="${0:A:h}"
cd "$SCRIPT_DIR"

# 1. Gunakan Node.js sistem jika tersedia, atau gunakan portable runtime di .local-node
if command -v node >/dev/null 2>&1 && command -v npm >/dev/null 2>&1; then
  echo "✓ Menggunakan Node.js sistem: $(command -v node) ($(node --version))"
elif [[ -x "$SCRIPT_DIR/.local-node/bin/node" ]]; then
  export PATH="$SCRIPT_DIR/.local-node/bin:$PATH"
  echo "✓ Menggunakan portable Node.js lokal: $(node --version)"
else
  ARCH="$(uname -m)"
  if [[ "$ARCH" == "arm64" ]]; then
    NODE_DIST="node-v22.14.0-darwin-arm64"
  else
    NODE_DIST="node-v22.14.0-darwin-x64"
  fi
  echo "⬇ Mengunduh portable Node.js LTS ($NODE_DIST)..."
  mkdir -p "$SCRIPT_DIR/.local-node"
  curl -fsSL "https://nodejs.org/dist/v22.14.0/${NODE_DIST}.tar.gz" \
    | tar -xz -C "$SCRIPT_DIR/.local-node" --strip-components=1
  export PATH="$SCRIPT_DIR/.local-node/bin:$PATH"
  echo "✓ Portable Node.js siap: $(node --version)"
fi

# 2. Instal dependensi jika node_modules belum ada
if [[ ! -d "$SCRIPT_DIR/node_modules" ]]; then
  echo "📦 Menginstal dependensi npm..."
  npm install
fi

# 3. Jalankan Vite local development server
echo "🚀 Menjalankan Project Management Dashboard — Kode Kilat Digital di http://localhost:5173 ..."
exec npm run dev -- --host localhost --port 5173
