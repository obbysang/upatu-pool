#!/bin/bash
grep -rn '"testing"' "$HOME/gno/gnovm/stdlibs/stdlibs.go" | head -5
grep -rn 'testing' "$HOME/gno/gnovm/stdlibs/gnowork.toml" 2>/dev/null | head -5
find "$HOME/gno/gnovm" -maxdepth 3 -type d -name testing 2>/dev/null
ls "$HOME/gno/gnovm/stdlibs/" | tail -20
