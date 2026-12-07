#!/bin/bash
cd "$HOME/gno181" || exit 1
git ls-tree -r --name-only HEAD | grep -E "stdlibs/fmt/" | head -10
echo "--- sparse list ---"
git sparse-checkout list
echo "--- local stdlibs dirs ---"
ls gnovm/stdlibs/
