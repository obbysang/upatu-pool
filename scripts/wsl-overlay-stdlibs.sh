#!/bin/bash
export PATH="$HOME/.gno/bin:$PATH"
cd "$HOME/gno181" || exit 1
git sparse-checkout add gnovm/tests/stdlibs 2>&1 | tail -1
for d in gnovm/tests/stdlibs/*/; do
  name=$(basename "$d")
  mkdir -p "gnovm/stdlibs/$name"
  cp "$d"*.gno "gnovm/stdlibs/$name/" 2>/dev/null
  rm -f "gnovm/stdlibs/$name/"*_test.gno
done
ls gnovm/stdlibs/fmt gnovm/stdlibs/testing | head -20
export GNOROOT="$HOME/gno181"
cd /mnt/c/Users/Dravel/Music/upatu-pool/realm || exit 1
echo "=== gno test ==="
gno test . -v 2>&1 | tail -30
