#!/bin/bash
# Deploy the upatu realm to the Onyx testnet (Linux/macOS/WSL).
# Prerequisites:
#   1. Gno toolchain installed (gno/gnokey) - see docs.gno.land/builders/install
#      On Windows, run this inside WSL Ubuntu.
#   2. A funded key (https://faucet.gno.land) whose address matches the
#      module path in realm/gnomod.toml. Create it once:  gnokey add <keyname>
# Usage:  GNO_KEY_NAME=<keyname> bash scripts/deploy.sh   (default key name: upatu)
set -e
export PATH="$HOME/.gno/bin:$PATH"
export GNOROOT="${GNOROOT:-$HOME/gno181}"   # only needed for local gno test, not deploy
cd "$(dirname "$0")/../realm"

KEY_NAME="${GNO_KEY_NAME:-upatu}"
ADDR=$(gnokey list 2>/dev/null | grep -E "^[0-9]+\. ${KEY_NAME} " | grep -o 'addr: g1[0-9a-z]*' | head -1 | awk '{print $2}')
if [ -z "$ADDR" ]; then echo "Key '${KEY_NAME}' not found. Run: gnokey add ${KEY_NAME}"; exit 1; fi
PKG="gno.land/r/$ADDR/upatu"
echo "Deploying key '${KEY_NAME}' ($ADDR) to $PKG (Onyx testnet, chain-id onyx-1)..."
gnokey maketx addpkg \
  -pkgpath "$PKG" \
  -pkgdir . \
  -gas-fee 5000ugnot -gas-wanted 5000000 \
  -chainid onyx-1 -remote https://rpc.latest.testnets.gno.land:443 \
  "$KEY_NAME"
echo ""
echo "Done. Realm (when enabled, ~seconds): https://latest.testnets.gno.land/r/$ADDR/upatu"
