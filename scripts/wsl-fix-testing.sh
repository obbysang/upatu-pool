#!/bin/bash
export PATH="$HOME/.gno/bin:$PATH"
cd "$HOME/gno181" || exit 1
git sparse-checkout add gnovm/tests/stdlibs/testing 2>&1 | tail -2
mkdir -p gnovm/stdlibs/testing
cp gnovm/tests/stdlibs/testing/*.gno gnovm/stdlibs/testing/ 2>/dev/null
rm -f gnovm/stdlibs/testing/*_test.gno
ls gnovm/stdlibs/testing | head
export GNOROOT="$HOME/gno181"
cd /mnt/c/Users/Dravel/Music/upatu-pool/realm || exit 1
echo "=== gno test ==="
gno test . -v 2>&1 | tail -30
