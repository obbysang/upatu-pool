#!/bin/bash
export PATH="$HOME/.gno/bin:$PATH"
if [ ! -d "$HOME/gno/gnovm/stdlibs" ]; then
  echo "cloning gno stdlibs (sparse)..."
  git clone --depth 1 --filter=blob:none --sparse https://github.com/gnolang/gno "$HOME/gno" || exit 1
  cd "$HOME/gno" || exit 1
  git sparse-checkout set gnovm/stdlibs examples/gno.land/p/nt/ufmt examples/gno.land/p/nt/testutils 2>&1 | tail -3
fi
export GNOROOT="$HOME/gno"
cd /mnt/c/Users/Dravel/Music/upatu-pool/realm || exit 1
echo "=== gno fmt ==="
gno fmt ./... 2>&1 | tail -5
echo "=== gno lint ==="
gno lint ./... 2>&1 | head -30
echo "=== gno test ==="
gno test . -v 2>&1 | tail -30
