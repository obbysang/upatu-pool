# Submission Check: Upatu Pool (final gate, extended)
Date: 2026-12-07 | Network: onyx-1 | RPC: https://rpc.latest.testnets.gno.land:443 | Source: https://docs.gno.land/resources/gnoland-networks

| # | Requirement | Status | Evidence |
|---|-------------|--------|----------|
| 1 | Genuine Gno component | **PASS** | Pure package `gno.land/p/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/rosca/v2` (live, eval-verified) + realm `…/upatu/v3` (live, render-verified). `gno test ./p/rosca ./r/upatu` PASS (5 tests), `gno lint` clean, `gno fmt` clean. Realm imports the package for every rule decision. |
| 2 | Live testnet deployment + link | **PASS** | Deployed via gnomcp agent identity (signer `g1v9xnz…6ve2`): rosca tx `9db7558a…` h1696417; realm v1 tx `0fc5271e…` h1696436 (superseded, empty); realm v2 tx `3c9f5403…` h1696505 — all enabled by the chain approver. Gnoweb `https://latest.testnets.gno.land/r/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/upatu/v3` fetched HTTP 200 with live render (2 circles). Smoke cycle on-chain: CreateCircle h1696545 → JoinCircle h1696546 → Contribute h1696547/h1696548 → Payout h1696549 → demo circle CreateCircle h1696552. |
| 3 | Public repository | **BLOCKED (operator)** | No git remote exists; operator must create the public GitHub repo and push `master` (exact commands in `docs/dev/HANDOFF.md`). History was scrubbed pre-push (`git filter-repo`: leaked dev password + mnemonic fragment removed, verified 0 occurrences). ⚠️ Syntra license confirmation also gates the public push (HANDOFF P0-3). |
| 4 | README | **PASS** | Root README rewritten: live links (verified 200), try-in-2-minutes, API table, gnokey examples with live values (syntax proven on local chain + testnet smoke), run-locally, deploy-your-own, limitations, credits incl. license status, license, author. Every command except key-signed testnet writes was executed this audit (gno test/lint/fmt, npm build+test, indexer live run exit 0). |
| 5 | Demo video | **BLOCKED (operator)** | Script + shot list ready (`submission/VIDEO_SCRIPT.md`); recording is an operator step (voice) per HANDOFF. |
| 6 | Short description | **PASS** | `submission/SHORT_DESCRIPTION.md` (one-liner + ~150 words); full form in `submission/DORAHACKS_FORM.md`. |
| 7 | Name without "Gno" prefix / no false official branding | **PASS** | Project is "Upatu Pool" everywhere; README/footer disclaim official connection. |

## Fixes made since the previous gate (docs/dev/SUBMISSION_CHECK.md)
- History scrubbed (P0-1); repo restructured (P0-2); Syntra hero split into sections.
- Realm hardened to v2 (lifecycle/deadlines/defaults/deposits/reputation/avl) + pure `rosca` package.
- Frontend live-by-default via Adena; sandbox labelled fallback; indexer base64/ResponseBase bugs found by live run and fixed; CI added.
- Deployed rosca + upatu/v2 to Onyx and smoke-tested end-to-end on-chain.

## Blockers for operator (only these remain)
1. Confirm Syntra/motionuikit license terms (or approve hero rework) — gates public push.
2. Create public GitHub repo, push `master`, verify unauthenticated `git ls-remote`.
3. Host `apps/web/dist` (Vercel/Netlify free) with `VITE_GNO_RPC`/`VITE_REALM_PATH` env; paste URL into form.
4. Record demo video per script; paste URL.
5. Submit on DoraHacks before 2026-12-18 01:00 UTC; complete KYC by 2026-12-22 if winner.

## Links for the submission form
- Deployment: https://latest.testnets.gno.land/r/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/upatu/v3
- Package: https://latest.testnets.gno.land/p/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/rosca/v2
- Repo: OPERATOR (pending B2 above)
- App: OPERATOR (pending hosting above)
- Video: OPERATOR (pending recording above)
