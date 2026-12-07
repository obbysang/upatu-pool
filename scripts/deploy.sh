#!/bin/bash
# Deploy the upatu realm to the Onyx testnet (Linux/macOS/WSL).
# Prerequisites:
#   1. Gno toolchain installed (gno/gnokey) - see docs.gno.land/builders/install
#      On Windows, run this inside WSL Ubuntu.
#   2. A key named "upatu" with testnet funds (https://faucet.gno.land)
#      Create it once:  gnokey add upatu
# Usage:  bash scripts/deploy.sh
set -e
export PATH="$HOME/.gno/bin:$PATH"
export GNOROOT="${GNOROOT:-$HOME/gno181}"   # only needed for local gno test, not deploy
cd "$(dirname "$0")/../realm"

ADDR=$(gnokey list 2>/dev/null | grep -o 'addr: g1[0-9a-z]*' | head -1 | awk '{print $2}')
if [ -z "$ADDR" ]; then echo "No key found. Run: gnokey add upatu"; exit 1; fi
PKG="gno.land/r/$ADDR/upatu"
echo "Deploying to $PKG (Onyx testnet)..."
gnokey maketx addpkg \
  -pkgpath "$PKG" \
  -pkgdir . \
  -gas-fee 5000ugnot -gas-wanted 5000000 \
  -chainid onyx-1 -remote https://rpc.latest.testnets.gno.land:443 \
  upatu
echo ""
echo "Done. Realm (when enabled, ~seconds): https://latest.testnets.gno.land/r/$ADDR/upatu"
