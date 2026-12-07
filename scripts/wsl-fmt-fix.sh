#!/bin/bash
export PATH="$HOME/.gno/bin:$PATH"
export GNOROOT="$HOME/gno181"
cd "$HOME/gno181" || exit 1
git sparse-checkout add examples/gno.land/p/nt/ufmt examples/gno.land/p/nt/testutils examples/gno.land/r/demo 2>&1 | tail -1
cd /mnt/c/Users/Dravel/Music/upatu-pool/realm || exit 1
echo "=== gno fmt ==="; gno fmt ./... 2>&1 | tail -3; echo "fmt-exit=$?"
echo "=== gno lint ==="; gno lint ./... 2>&1 | tail -5; echo "lint done"
