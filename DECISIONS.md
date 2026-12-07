# Decisions

- **Idea: Upatu Pool (chama realm)** — highest weighted score (9.0/10); intrinsic monthly repeat usage matches retention criteria; 4-function realm is buildable + testable in-session. See IDEA.md.
- **Name "Upatu Pool"** — no "Gno" prefix (disqualification rule); Swahili savings term, memorable, signals the Kenyan user without claiming official status.
- **Stack: Gno realm + TypeScript frontend + Python indexer** — Gno is mandatory; TS is fastest to a polished judge-facing UI (Vite/React/Tailwind); Python stdlib indexer is a genuine treasurer tool with zero install friction. Rust rejected: no benefit here, would slow the demo path.
- **Frontend styling: original code in Shuffle-style patterns** — shuffle.dev checked for component patterns (hero, stat cards, dashboard tables, pricing-style cards). No Shuffle code/assets copied (licensed product); layout language only.
- **Tailwind v4 via @tailwindcss/vite** — zero-config, modern, fast builds.
- **Local demo ledger mirrors realm state machine 1:1** — labelled "Local demo" in UI at all times. Live mode only claims what the RPC actually returns. Never fake deployed/live.
- **Realm uses documented stdlib APIs verbatim** — `unsafe.PreviousRealm().Address()` for caller, `unsafe.OriginSend()` for contribution check, `banker.NewBanker(banker.BankerTypeRealmSend, cur)` for payout, `chain.Emit` events, panic-before-mutation validation. Sources: docs.gno.land stdlibs/minisocial pages fetched this session.
- **WSL for Gno toolchain** — Windows installer unsupported per docs ("on Windows use WSL"); gno v1.8.1 installed in Ubuntu WSL, project accessed via /mnt/c.
- **No backend/DB service** — SPEC's demo path needs none; persistence = realm (chain) + localStorage (demo). A NestJS/Postgres layer would add deploy risk with zero demo value. Deviation from template stack, reasoned here.
- **Gas sizing from real txs** — CreateCircle needs ~2.49M gas: all call/deploy scripts use `-gas-wanted 5000000 -gas-fee 5000ugnot` (a 2M-wanted attempt simulation-failed out-of-gas on the local chain; caught and fixed).
- **Testnet deploy gated on human faucet step** — faucet is reCAPTCHA-protected; agent generated the key and everything downstream, operator solves the CAPTCHA (HANDOFF.md). No CAPTCHA bypass attempted.
- **agent-skills repo referenced** — operator supplied https://github.com/addyosmani/agent-skills.git; principles applied: frontend perf (single-bundle Vite, no heavy deps), accessibility (labels, focus states, contrast), production hardening checklist in SELF_REVIEW.
