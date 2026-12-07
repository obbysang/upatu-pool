# Self Review — harsh judge mode

Scored against the brief's criteria (Technical 40 / Appeal 20 / Creativity 20 / Docs+Demo 20).

| Criterion | Score | Evidence / gap |
|---|---|---|
| Technical quality (40%) | 7/10 | Realm logic is correct and tested (`gno test` PASS) and executed as real txs on a local chain (heights 3/5/7, coin events). Gap: public testnet deployment pending faucet funding (human CAPTCHA) — the single biggest deduction until the link is live. Frontend builds strict-TS clean; indexer runs and fails honestly pre-deploy. |
| User appeal (20%) | 8/10 | Demo path is completable in <1 min with no wallet; seeded circle so the first screen is never empty; roster/queue/pot legible at a glance. Gap: wallet write-path (Adena signing) not wired in-app yet — judges must use gnoweb Actions/gnokey for on-chain writes. |
| Creativity (20%) | 8/10 | Chamas are a fresh, culturally grounded take for Gno.land — no other likely entry is a rotating savings protocol with a public payout queue. Gap: concept is simple by design (that's the point, but a judge wanting DeFi-complexity may underrate it). |
| Docs & demo (20%) | 8/10 | README (quick-start ≤5 commands, architecture, deploy steps), pitch script (3/1/0.5 min), deck, shot list, Q&A, form answers. Gap: demo *video* not yet recorded — operator step, shot list ready. Screenshots captured for both frontends. |

Weighted ≈ **7.6/10**. The only sub-7 item is the deployment link; fixing it is a ~10-minute human step (HANDOFF.md).

## Mandatory-requirements checklist
- [x] Genuine Gno component (realm in `realm/`, tests pass)
- [x] Public-repo-ready (git history from this session; push = operator step)
- [ ] **Live testnet deployment link — BLOCKED on faucet CAPTCHA (human). Script + key ready.**
- [x] README explaining project + how to use
- [ ] Demo video — shot list ready, recording = operator step
- [x] Short description (submission form)
- [x] Name has no "Gno" prefix / no official-connection branding ("Upatu Pool")
- [x] No fake live data (demo mode labelled in UI, README, pitch, form)

## Integrity checks run
- `gno test . -v` PASS in WSL (gno v1.8.1, GNOROOT=gno181 sparse trees)
- Local-chain txs: CreateCircle h3, Contribute h5 (1,000,000 ugnot user→realm), Payout h7 (realm→member), qrender Round 2
- Browser: full demo path clicked through (contribute×2 → release → payout log, Round 2), 0 console errors, screenshot saved
- `npm run build` clean (tsc strict + vite), dist ≈247 kB JS / 77 kB gzip
- `python -m py_compile tools/indexer.py` OK; live run against Onyx RPC returns clean exit-2 "not deployed yet" (pre-deploy), as designed
