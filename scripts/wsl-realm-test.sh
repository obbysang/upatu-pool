#!/bin/bash
export PATH="$HOME/.gno/bin:$PATH"
cd /mnt/c/Users/Dravel/Music/upatu-pool/realm || exit 1
echo "=== gno fmt ==="
gno fmt ./...
echo "=== gno lint ==="
gno lint ./... 2>&1 | head -50
echo "=== gno test ==="
gno test . -v 2>&1 | tail -40
