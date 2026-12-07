# Blockers

## B1 — Chrome browse relay offline (non-blocking)
Status at first check: `paired-offline`, relay up, extension reconnecting. Workaround used:
webfetch for docs + in-app browser tools. Operator action: none needed unless live-browser
verification is wanted — open Chrome with the browse extension enabled, then it can be retried.

## B2 — Testnet deployment needs a funded key (in progress, agent-attempted)
A fresh `gnokey` key can be generated locally (no operator secret needed for a *new* testnet key).
Remaining steps that may block: faucet rate-limit / CAPTCHA at https://faucet.gno.land.
Exact operator step if blocked: create/import key with `gnokey add upatu` (WSL), fund at the
faucet, then run `scripts/deploy.ps1` — see submission/HANDOFF.md. Nothing is claimed
"deployed" until the gnoweb link loads.
