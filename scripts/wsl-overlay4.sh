#!/bin/bash
export PATH="$HOME/.gno/bin:$PATH"
cd "$HOME/gno181" || exit 1
git clean -fd gnovm/stdlibs >/dev/null 2>&1
git checkout -- gnovm/stdlibs 2>/dev/null
git sparse-checkout add gnovm/tests/stdlibs 2>&1 | tail -1
ls gnovm/tests/stdlibs/testing/*.gno | head -3
ls gnovm/tests/stdlibs/fmt/*.gno | head -3
export GNOROOT="$HOME/gno181"
cd /mnt/c/Users/Dravel/Music/upatu-pool/realm || exit 1
echo "=== gno test (repo-native GNOROOT) ==="
gno test . -v 2>&1 | head -60
