#!/bin/bash
# Local devnet: gnodev serves the realm at http://localhost:8888 (gnoweb).
# Prerequisites: Gno toolchain in WSL (docs.gno.land/builders/install) and a
# GNOROOT checkout (see docs/dev/SYNTRA_INTEGRATION.md history / README).
# Usage: bash scripts/dev.sh
export PATH="$HOME/.gno/bin:$PATH"
export GNOROOT="${GNOROOT:-$HOME/gno181}"
cd "$(dirname "$0")/../realm" || exit 1
exec gnodev .
