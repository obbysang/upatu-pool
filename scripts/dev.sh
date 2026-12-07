#!/bin/bash
# Local devnet: gnodev loads p/rosca + r/upatu; gnoweb at http://localhost:8888.
# Prerequisites: Gno toolchain in WSL (docs.gno.land/builders/install) and a
# GNOROOT checkout with stdlibs/examples (see README "Run locally").
# Usage: bash scripts/dev.sh
export PATH="$HOME/.gno/bin:$PATH"
export GNOROOT="${GNOROOT:-$HOME/gno181}"
cd "$(dirname "$0")/.." || exit 1
exec gnodev ./p/rosca ./r/upatu
