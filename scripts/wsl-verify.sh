#!/bin/bash
# Gatekeeper evidence: Check 1 (lint/test) + Check 2 (on-chain queries)
export PATH="$HOME/.gno/bin:$PATH"
export GNOROOT="$HOME/gno181"
PKG="gno.land/r/g1j47f345e824pd9w2veqnlfx45p37lqw2ln893z/upatu"
RPC="https://rpc.latest.testnets.gno.land:443"
ADDR="g1j47f345e824pd9w2veqnlfx45p37lqw2ln893z"

cd /mnt/c/Users/Dravel/Music/upatu-pool/realm || exit 1
echo "=== files ==="; ls -la
echo "=== gnomod.toml ==="; cat gnomod.toml
echo "=== gno fmt ==="; gno fmt ./... 2>&1 | tail -3
echo "=== gno lint ==="; gno lint ./... 2>&1 | tail -10
echo "=== gno test ==="; gno test . -v 2>&1 | tail -10

echo "=== balance (Onyx) ==="
gnokey query bank/balances/$ADDR -remote "$RPC" 2>&1 | head -5
echo "=== vm/qfile (deployment check) ==="
gnokey query vm/qfile --data "$PKG" -remote "$RPC" 2>&1 | head -20
echo "=== vm/qrender (deployment check) ==="
gnokey query vm/qrender --data "$PKG:" -remote "$RPC" 2>&1 | head -20
echo "=== CLI versions ==="
gno version; gnokey version
