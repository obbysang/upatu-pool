#!/bin/bash
export PATH="$HOME/.gno/bin:$PATH"
cd "$HOME/gno181" || exit 1
git clean -fd gnovm/stdlibs >/dev/null 2>&1
git checkout -- gnovm/stdlibs 2>/dev/null
ls gnovm/stdlibs/strings/
for name in fmt testing; do
  mkdir -p "gnovm/stdlibs/$name"
  cp gnovm/tests/stdlibs/$name/*.gno "gnovm/stdlibs/$name/" 2>/dev/null
  rm -f "gnovm/stdlibs/$name/"*_test.gno
done
export GNOROOT="$HOME/gno181"
cd /mnt/c/Users/Dravel/Music/upatu-pool/realm || exit 1
echo "=== gno test ==="
gno test . -v 2>&1 | tail -30
