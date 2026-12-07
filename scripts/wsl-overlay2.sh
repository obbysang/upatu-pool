#!/bin/bash
export PATH="$HOME/.gno/bin:$PATH"
cd "$HOME/gno181" || exit 1
# restore any stdlib dirs the first overlay touched
git checkout -- gnovm/stdlibs 2>/dev/null
# remove overlay-only dirs we added so the missing-only copy is clean
rm -rf gnovm/stdlibs/fmt gnovm/stdlibs/testing
for d in gnovm/tests/stdlibs/*/; do
  name=$(basename "$d")
  if [ ! -d "gnovm/stdlibs/$name" ]; then
    echo "overlay missing stdlib: $name"
    mkdir -p "gnovm/stdlibs/$name"
    cp "$d"*.gno "gnovm/stdlibs/$name/" 2>/dev/null
    rm -f "gnovm/stdlibs/$name/"*_test.gno
  fi
done
export GNOROOT="$HOME/gno181"
cd /mnt/c/Users/Dravel/Music/upatu-pool/realm || exit 1
echo "=== gno test ==="
gno test . -v 2>&1 | tail -30
