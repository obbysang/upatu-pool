# Deploy the upatu realm to the Onyx testnet from Windows (via WSL Ubuntu).
# Prerequisites: WSL Ubuntu + Gno toolchain (see docs.gno.land/builders/install),
# a gnokey key named "upatu" funded from https://faucet.gno.land.
# Usage (PowerShell):  powershell -File scripts\deploy.ps1
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$wslRoot = ($root -replace '\\', '/') -replace '^([A-Z]):', { "/" + $_.Groups[1].Value.ToLower() }
Write-Host "Deploying via WSL from $wslRoot ..."
wsl -d Ubuntu -- bash "$wslRoot/scripts/deploy.sh"
