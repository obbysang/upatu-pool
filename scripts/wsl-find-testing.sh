#!/bin/bash
cd "$HOME/gno181" || exit 1
git ls-tree -r --name-only HEAD | grep -E "testing/" | grep -E "stdlibs|gnovm/tests" | head -20
echo "--- dirs named testing ---"
git ls-tree -r --name-only HEAD | grep -E "/testing/" | head -20
