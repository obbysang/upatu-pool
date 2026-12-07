#!/bin/bash
# Install gnomcp (gnoverse/gno-mcp) exactly as the operator specified.
# Script was read before running: downloads the release tarball, verifies
# sha256 against checksums.txt, installs the binary to ~/.local/bin.
curl -fsSL https://raw.githubusercontent.com/gnoverse/gno-mcp/main/scripts/install.sh | sh
echo "--- verify ---"
export PATH="$HOME/.local/bin:$PATH"
gnomcp version 2>&1 || true
ls -la "$HOME/.local/bin/gnomcp" 2>&1
