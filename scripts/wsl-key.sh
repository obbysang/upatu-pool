#!/bin/bash
# Creates a throwaway Onyx-TESTNET-only key in WSL (no real funds ever).
# Run: wsl -d Ubuntu -- bash /mnt/c/Users/Dravel/Music/upatu-pool/scripts/wsl-key.sh
export PATH="$HOME/.gno/bin:$PATH"
printf '***REDACTED-DEV-PASSWORD***\n***REDACTED-DEV-PASSWORD***\n' | gnokey add upatu -insecure-password-stdin || true
echo "--- keys ---"
gnokey list
