# Progress

Budget: brief deadline 2026-12-18 01:00 UTC. Build session 2026-12-07.
Phases: 1 Intelligence 5% · 2 Ideation 5% · 3 Spec 5% · 4 Build 55% · 5 Polish 10% · 6 Pitch 20%

## Done
- [x] Phase 1: BRIEF_ANALYSIS.md (brief + docs.gno.land verified: networks, stdlibs, realms, minisocial, query API; shuffle.dev patterns reviewed)
- [x] Phase 2: IDEA.md (12 ideas scored, winner Upatu Pool 9.0/10)
- [x] Phase 3: SPEC.md (demo path, MVP vs stretch, architecture, out-of-scope)
- [x] Toolchain: Gno v1.8.1 + gnokey + gnodev installed in WSL Ubuntu ✅

## In progress
- [x] Phase 4: realm (create/join/contribute/payout/render/tests) → `gno test` ✅ PASS (2026-12-07, WSL gno v1.8.1; two frame-scoping bugs found+fixed by the test: PreviousRealm behind helper, SetRealm behind helper)
- [ ] Phase 4: frontend vertical slice (full demo path) → deploy preview
- [ ] Python indexer, deploy script
- [ ] Testnet deployment attempt (fresh key + faucet)

## Cut / deferred
- CloseCircle, member pages, CSV indexer mode → stretch list in SPEC.md

## Checkpoints
- CP1 (25%): realm tests green in WSL
- CP2 (50%): demo path works end-to-end in browser
- CP3 (75%): build + indexer + submission assets drafted
