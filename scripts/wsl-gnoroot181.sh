#!/bin/bash
export PATH="$HOME/.gno/bin:$PATH"
if [ ! -d "$HOME/gno181/gnovm/stdlibs/testing" ]; then
  echo "cloning gno v1.8.1 stdlibs (sparse)..."
  git clone --depth 1 --branch v1.8.1 --filter=blob:none --sparse https://github.com/gnolang/gno "$HOME/gno181" || exit 1
  cd "$HOME/gno181" || exit 1
  git sparse-checkout set gnovm/stdlibs 2>&1 | tail -2
fi
ls "$HOME/gno181/gnovm/stdlibs/testing" 2>&1 | head -5
export GNOROOT="$HOME/gno181"
cd /mnt/c/Users/Dravel/Music/upatu-pool/realm || exit 1
echo "=== gno test ==="
gno test . -v 2>&1 | tail -30
