#!/bin/bash
# Smoke-exercises the v2 realm with real transactions on the LOCAL gnodev chain.
# Prerequisites: scripts/dev.sh running in another terminal; keys "upatu" and
# "bob" in your gnokey keybase (gnodev auto-funds keybase keys at startup).
# Set UPATU_TESTNET_PW in your shell (never commit it) and UPATU_PKG if needed.
export PATH="$HOME/.gno/bin:$PATH"
export GNOROOT="${GNOROOT:-$HOME/gno181}"
PKG="${UPATU_PKG:-gno.land/r/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/upatu/v2}"
REMOTE="tcp://127.0.0.1:26657"
PW() { printf '%s\n%s\n' "${UPATU_TESTNET_PW:?set UPATU_TESTNET_PW first}" "${UPATU_TESTNET_PW:?}"; }
call() { # key func send args...
  local key=$1 func=$2 snd=$3; shift 3
  local args=(); for a in "$@"; do args+=(-args "$a"); done
  local sendflag=(); if [ -n "$snd" ]; then sendflag=(-send "$snd"); fi
  PW | gnokey maketx call -pkgpath "$PKG" -func "$func" "${args[@]}" "${sendflag[@]}" \
    -gas-fee 10000ugnot -gas-wanted 10000000 -chainid dev -remote "$REMOTE" \
    -insecure-password-stdin "$key" 2>&1 | grep -E "^(OK|--|\(|TX HASH)" | head -4
}

echo "=== CreateCircle (deposit 100ugnot, 7-day rounds) ==="
call upatu CreateCircle 100ugnot "Local V2 Chama" 1000000 2 100 7
echo "=== JoinCircle bob (auto-starts at 2 members) ==="
call bob JoinCircle 100ugnot 1
echo "=== Contribute x2 ==="
call upatu Contribute 1000000ugnot 1 1000000
call bob Contribute 1000000ugnot 1 1000000
echo "=== Payout ==="
call upatu Payout "" 1
echo "=== Render routes ==="
gnokey query vm/qrender -data "$PKG:" -remote "$REMOTE" 2>&1 | head -12
gnokey query vm/qrender -data "$PKG:circle/1" -remote "$REMOTE" 2>&1 | head -16
