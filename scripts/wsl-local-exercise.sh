#!/bin/bash
# Exercises the realm with real txs on the local gnodev chain (chainid dev).
export PATH="$HOME/.gno/bin:$PATH"
export GNOROOT="$HOME/gno181"
PKG="gno.land/r/g1j47f345e824pd9w2veqnlfx45p37lqw2ln893z/upatu"
REMOTE="tcp://127.0.0.1:26657"
PW() { printf '%s\n%s\n' "${UPATU_TESTNET_PW:?set UPATU_TESTNET_PW first}" "${UPATU_TESTNET_PW:?}"; }

echo "=== CreateCircle ==="
PW | gnokey maketx call -pkgpath "$PKG" -func CreateCircle \
  -args "Local Chain Chama" -args 1000000 -args 3 \
  -gas-fee 5000ugnot -gas-wanted 5000000 -chainid dev -remote "$REMOTE" \
  -insecure-password-stdin upatu 2>&1 | tail -15

echo "=== Contribute (circle 1, 1000000ugnot) ==="
PW | gnokey maketx call -pkgpath "$PKG" -func Contribute \
  -args 1 -args 1000000 -send 1000000ugnot \
  -gas-fee 5000ugnot -gas-wanted 5000000 -chainid dev -remote "$REMOTE" \
  -insecure-password-stdin upatu 2>&1 | tail -15

echo "=== Payout (circle 1) ==="
PW | gnokey maketx call -pkgpath "$PKG" -func Payout \
  -args 1 \
  -gas-fee 5000ugnot -gas-wanted 5000000 -chainid dev -remote "$REMOTE" \
  -insecure-password-stdin upatu 2>&1 | tail -15

echo "=== qrender ==="
gnokey query vm/qrender -data "$PKG:" -remote "$REMOTE" 2>&1 | head -25
