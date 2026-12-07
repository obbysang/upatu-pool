#!/bin/bash
# Smoke-exercises the realm with real transactions on the LOCAL gnodev chain.
# Prerequisites: scripts/dev.sh running; a funded local key (gnodev auto-funds
# keybase keys). Set UPATU_TESTNET_PW in your shell (never commit it) and
# UPATU_PKG if your realm path differs from the default build-key path.
export PATH="$HOME/.gno/bin:$PATH"
export GNOROOT="${GNOROOT:-$HOME/gno181}"
PKG="${UPATU_PKG:-gno.land/r/g1j47f345e824pd9w2veqnlfx45p37lqw2ln893z/upatu}"
REMOTE="tcp://127.0.0.1:26657"
PW() { printf '%s\n%s\n' "${UPATU_TESTNET_PW:?set UPATU_TESTNET_PW first}" "${UPATU_TESTNET_PW:?}"; }

echo "=== CreateCircle ==="
PW | gnokey maketx call -pkgpath "$PKG" -func CreateCircle \
  -args "Local Chain Chama" -args 1000000 -args 3 \
  -gas-fee 5000ugnot -gas-wanted 5000000 -chainid dev -remote "$REMOTE" \
  -insecure-password-stdin "${GNO_KEY_NAME:-upatu}" 2>&1 | tail -8

echo "=== qrender ==="
gnokey query vm/qrender -data "$PKG:" -remote "$REMOTE" 2>&1 | head -12
