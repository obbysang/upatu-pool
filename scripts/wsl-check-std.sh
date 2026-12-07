#!/bin/bash
ls "$HOME/gno/gnovm/stdlibs" | head -40
echo "--- testing dir ---"
ls "$HOME/gno/gnovm/stdlibs/testing" 2>&1 | head
echo "--- chain ---"
ls "$HOME/gno/gnovm/stdlibs/chain" 2>&1 | head
