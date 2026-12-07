# SPEC — Upatu Pool

## The Demo Path (the product; ~2 minutes)
1. **Land (15s):** Hero — "Save together. Get paid in turn. Every shilling on-chain." Live stats
   (circles, members, pot volume), clear badge: `Demo mode (local ledger)` or `Live · Onyx testnet`.
2. **Create a circle (20s):** Name "Nakuru Market Women 03", contribution 1 GNOT (1000000ugnot),
   max 6 members → circle appears in the grid with creator as member #1.
3. **Join (15s):** Switch/demo-join as 2–3 members (preset demo identities, clearly labelled).
   Roster fills; progress ring shows 3/6.
4. **Contribute (30s):** Each member contributes their round share. Per-member checkmarks flip,
   pot fills 0 → 100%, activity feed logs each contribution with address + amount.
5. **Payout (20s):** "Release pot to <next member>" unlocks only at 100% funded. Click →
   pot pays out to the next in queue, round increments, queue advances, feed logs the payout.
6. **Verify (10s):** Open the realm on gnoweb / run the Python indexer export → same circles,
   same order, straight from chain state. Download JSON/CSV ledger.

Everything else is optional polish.

## MVP (must-have)
- Realm: `CreateCircle`, `JoinCircle`, `Contribute`, `Payout`, `Render()`, views
  (`GetCircleCount`, `GetCircleSummary`), events on every mutation, `gno test` coverage.
- Frontend (Vite + React + TS + Tailwind v4, Shuffle-style dashboard patterns, original code):
  hero/stats, circle grid + detail panel (the entire demo path on one screen), create/join/
  contribute/payout actions, activity feed, ledger export (JSON download), localStorage persistence,
  honest mode badge (Local demo vs Live testnet), Adena presence detection (read-only).
- Live read path: when `VITE_REALM_PATH` is set, frontend fetches `vm/qrender` from the Onyx RPC
  and shows real chain render text in a "On-chain state" panel. Writes stay in demo mode unless
  the operator connects a wallet — labelled as such, never faked.
- Python indexer (`tools/indexer.py`, stdlib only): queries RPC `vm/qrender` + `vm/qeval_json`
  for the realm, writes `circles.json`. Runs with or without a deployment (errors cleanly).
- Deploy script (`scripts/deploy.{ps1,sh}`): gnokey addpkg to Onyx with correct chain-id/RPC.

## Stretch (only if ahead of schedule)
- `CloseCircle` (creator, only when no active pot), late-join guard tightening
- Per-circle member list page route
- Indexer CSV mode + tx-history via indexer GraphQL

## Architecture
```mermaid
flowchart LR
  UI[React + TS dApp<br/>apps/web] -->|local demo ledger| LS[(localStorage)]
  UI -->|vm/qrender read| RPC[Onyx testnet RPC<br/>rpc.latest.testnets.gno.land]
  RPC --> R[Realm: gno.land/r/&lt;addr&gt;/upatu<br/>Create/Join/Contribute/Payout]
  GNK[gnokey / Adena<br/>operator wallet] -->|MsgCall + ugnot| R
  IDX[Python indexer<br/>tools/indexer.py] -->|qrender/qeval_json| RPC
  IDX --> OUT[(circles.json export)]
```

## Data model (mirror in realm, TS and Python)
Circle { id, name, creator, contribution(ugnot int64), maxMembers, members[],
contributedThisRound bool[], roundPot, round, payoutIndex, active }
ActivityEvent { circleId, type: created|joined|contributed|payout, actor, amountUgnot, at }

## Env vars
`VITE_GNO_RPC` (default https://rpc.latest.testnets.gno.land:443)
`VITE_REALM_PATH` (empty = no live realm configured)
`VITE_CHAIN_ID` (default onyx-1)

## Out of scope
Real-money custody advice, M-Pesa on/off-ramp, interest/yield, credit scoring,
chat messaging, NFT receipts, governance voting. No mocked "live" data — demo mode is labelled.
