# Submission Check: Upatu Pool
Date: 2026-12-07
Network: onyx-1 (Onyx / Test17) | RPC: https://rpc.latest.testnets.gno.land:443 | Source: https://docs.gno.land/resources/gnoland-networks (fetched this audit)

## Network facts (Step 0 — from official docs, fetched 2026-12-07)
- Current testnet: **Onyx (Test17)**, chain-id `onyx-1`
  (source: https://docs.gno.land/resources/gnoland-networks)
- RPC: `https://rpc.latest.testnets.gno.land:443` (alias → `https://rpc.onyx.testnets.gno.land:443`)
- Gnoweb base: `https://latest.testnets.gno.land` (redirects to canonical `https://onyx.testnets.gno.land` — observed in audit fetch)
- Faucet: https://faucet.gno.land
- CLI: gno/gnokey **v1.8.1** (verified in-environment: `gno version`, `gnokey version`); module file format `gnomod.toml` (`gno = "0.9"`)
- Hackathon rules applied: project name must not use the "Gno" prefix or imply official connection → project is named **Upatu Pool**; address-based realm namespace needs no registration.

| # | Requirement | Status | Evidence |
|---|-------------|--------|----------|
| 1 | Genuine Gno component | **PASS** | Realm at `gno.land/r/g1j47f345e824pd9w2veqnlfx45p37lqw2ln893z/upatu` (`realm/gnomod.toml`); files: `upatu.gno` (5963 B, Create/Join/Contribute/Payout + views + events), `render.gno` (Render), `upatu_test.gno`. `gno lint ./...` clean (no findings); `gno test . -v` → `--- PASS: TestCreateJoinContributePayout (0.01s)`, `ok . 2.01s` (audit rerun, WSL). Core logic (money movement, queue) lives in the realm; the TS frontend only mirrors it in a labelled demo. Also exercised as real txs on a local gnodev chain earlier this session (heights 3/5/7). |
| 2 | Live testnet deploy | **BLOCKED** | **Not deployed** — proof: `gnokey query vm/qfile --data "gno.land/r/g1j47f…/upatu"` → `package "…" is not available`; `vm/qrender` → `package not found`; balance query → `height: 0, data: ""` (unfunded); gnoweb URL fetch → **404** (redirects to onyx.testnets.gno.land). RPC itself answers (queries execute), so this is a funding blocker, not a network error. Fix prepared: B1 in BLOCKERS.md (fresh operator key + ≥2 GNOT faucet drip + `scripts/deploy.sh`). |
| 3 | Public repo | **BLOCKED** | No git remote exists (`git remote -v` empty) → cannot be public or pushed from here. Local HEAD `b9edc99` (+ this audit's fix commits), working tree clean after commit. Secret scan of full history: no `.env` secrets (only placeholder `.env.example`), full mnemonic never committed; ⚠️ early dev-key **password** present in history (`d558cca`, `2ce6016`) and a 3-word mnemonic fragment (`2ce6016`) — removed from HEAD, history rewrite NOT done without operator approval (see BLOCKERS B3). LICENSE (MIT) added this audit. Fix prepared: BLOCKERS B2 exact remote/push commands. |
| 4 | README | **BLOCKED (content complete; link pending Check 2)** | Section checklist after this audit's fixes: name+one-liner ✓, problem/what-it-does ✓, deployment link + package path (current testnet values) ✓*, gnokey examples per function (Create/Join/Contribute/Payout/qrender/qeval, copy-pasteable) ✓, local run (install + test + gnodev) ✓, literal `addpkg` deploy command with placeholders ✓, on-chain vs off-chain architecture ✓, repo structure ✓, team ✓, license ✓. Commands tested: `gno fmt/lint/test` PASS, `npm run build` PASS, `python tools/indexer.py` exits 2 pre-deploy as documented. Links tested: docs.gno.land ✓, faucet ✓ (200), gnoweb realm URL ✗ 404 — dead **only because Check 2 is blocked**; becomes valid the moment B1 deploys. |

\* Link uses current values (`latest.testnets.gno.land`, chain-id `onyx-1`) but the
realm is not deployed yet, so it currently 404s — hence BLOCKED, not PASS.

## Fixes made (this audit)
- **LICENSE** added (MIT) — was missing (Check 3).
- **README:** literal `gnokey maketx addpkg` command with key/chain placeholders; per-function `maketx call` examples (CreateCircle, JoinCircle, Contribute with `-send`, Payout) + `qrender`/`qeval` reads, syntax proven on the local chain earlier this session; toolchain install line; explicit on-chain vs off-chain architecture paragraph; License section.
- **Secrets hygiene:** dev-key password removed from HEAD scripts (`UPATU_TESTNET_PW` env var in `wsl-key.sh`, `wsl-local-exercise.sh`); mnemonic fragment redacted from HANDOFF.md; `deploy.sh` now takes `GNO_KEY_NAME` and resolves that key's address (fresh-key procedure documented in BLOCKERS B1 instead of funding the exposed-password key).
- **Env/toolchain:** sparse `GNOROOT` checkout completed (`examples/gno.land/p/nt/*`, `r/demo`) so `gno fmt` runs clean (exit 0) — environment-only fix, no repo code change.
- **gnomcp installed** per operator command (`curl …/gnoverse/gno-mcp/main/scripts/install.sh | sh`, script read first: sha256-verified download): binary `gnomcp 0.13.1` at `~/.local/bin/gnomcp` in WSL (checksum OK). OpenCode wiring is manual by design (config snippet printed by installer; not auto-applied).
- Re-ran all runnable README commands: `gno fmt` ✓, `gno lint` ✓ (clean), `gno test` ✓ PASS, `npm run build` ✓, `python tools/indexer.py` ✓ (clean exit 2 pre-deploy, as documented).

## Blockers for operator
See `BLOCKERS.md` — B1 fresh key + faucet (≥2 GNOT) + deploy, B2 create/push public
GitHub repo, B3 secret-history decision, B4 frontend URL + demo video.
**Submission is NOT complete until B1 + B2 are done**; then re-run the Check 2
queries in BLOCKERS B1 step 5 and flip rows 2–4 to PASS with that output.

## Links for the submission form
- Deployment: https://latest.testnets.gno.land/r/<your-addr>/upatu — **PENDING B1** (currently 404; path shown with the build key's address in README until the operator's fresh key replaces it)
- Repo: **PENDING B2** (no remote yet)
