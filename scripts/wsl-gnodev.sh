#!/bin/bash
export PATH="$HOME/.gno/bin:$PATH"
export GNOROOT="$HOME/gno181"
cd /mnt/c/Users/Dravel/Music/upatu-pool/realm || exit 1
exec gnodev .
