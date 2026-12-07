#!/bin/bash
# Creates a throwaway Onyx-TESTNET-only key in WSL (no real funds ever).
# The password comes from YOUR shell env — never commit it:
#   export UPATU_TESTNET_PW='your-chosen-password'
#   wsl -d Ubuntu -- bash /mnt/c/Users/Dravel/Music/upatu-pool/scripts/wsl-key.sh
export PATH="$HOME/.gno/bin:$PATH"
: "${UPATU_TESTNET_PW:?set UPATU_TESTNET_PW in your shell first (never commit it)}"
printf '%s\n%s\n' "$UPATU_TESTNET_PW" "$UPATU_TESTNET_PW" | gnokey add upatu -insecure-password-stdin || true
echo "--- keys ---"
gnokey list
