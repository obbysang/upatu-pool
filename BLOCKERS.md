# Blockers

## B1 — Chrome browse relay (RESOLVED)
Initially `paired-offline`; reconnected during the session (v0.3.1, Chrome on this computer).
Used for docs/browser verification. No operator action needed.

## B2 — Testnet faucet requires a human CAPTCHA solve (ACTIVE, ~3 min human step)
- Fresh testnet-only key created in WSL: `g1j47f345e824pd9w2veqnlfx45p37lqw2ln893z` (key name `upatu`).
- Balance check on Onyx: empty (account not yet on chain).
- https://faucet.gno.land is a reCAPTCHA-gated web app; agents must not solve CAPTCHAs or bypass them.
- Exact operator step: HANDOFF.md step 1 (paste address, solve CAPTCHA, request drip), then step 2 (`scripts/deploy.ps1`).
- Everything downstream is ready: realm tested, deploy script written, frontend defaults point at this realm path, indexer exits cleanly until deployment and succeeds after.
- Nothing in the repo claims the realm is deployed until the gnoweb link loads.
