# Idea Selection — Gnome Tavern

Operator: Obed Kimeli Sang (Nairobi). One-agent build. Deadline 2026-12-18 01:00 UTC.

## Candidate ideas scored (1–10, weighted: fit 30% / buildability 20% / demo wow 15% / deep Gno 15% / real user 10% / novelty 10%)

| # | Idea | Fit | Build | Wow | Gno depth | User | Novelty | Weighted | Verdict |
|---|------|-----|-------|-----|-----------|------|---------|----------|---------|
| 1 | **Upatu Pool — on-chain chama (rotating savings circle) realm + dApp** | 9 | 9 | 9 | 9 | 10 | 8 | **9.0** | ✅ WINNER |
| 2 | TavernTasks — bounty escrow board for hackathon tasks | 9 | 7 | 8 | 9 | 7 | 6 | 7.7 | Strong, but escrow disputes add risk |
| 3 | SiloReceipt — grain-storage receipt NFTs (GRC721) for farmers | 8 | 6 | 8 | 8 | 10 | 9 | 7.9 | Great story, NFT+oracle scope too big |
| 4 | SignalBoard — builder project registry + endorsements | 8 | 10 | 5 | 6 | 6 | 4 | 6.9 | Safe but reads as "another forum" |
| 5 | ClanVote — DAO voting for groups | 7 | 9 | 5 | 7 | 6 | 4 | 6.6 | Generic governance |
| 6 | MarketStall — mini marketplace listings + escrow | 8 | 5 | 7 | 8 | 8 | 5 | 6.8 | Too big for window |
| 7 | QuizTavern — on-chain trivia game with pots | 7 | 8 | 9 | 6 | 6 | 7 | 7.1 | Fun, weak retention story |
| 8 | LoopFund — recurring split-payment links | 7 | 6 | 6 | 8 | 7 | 6 | 6.7 | Needs scheduling infra |
| 9 | StampCard — loyalty stamps as tokens | 6 | 9 | 5 | 6 | 5 | 5 | 6.1 | Low appeal |
| 10 | RentPool — housemate rent splitter | 7 | 8 | 6 | 8 | 7 | 6 | 7.0 | Narrower than chama |
| 11 | FormBuilder on-chain surveys with rewards | 6 | 7 | 5 | 5 | 5 | 4 | 5.6 | Weak |
| 12 | GistChain — anonymous confession board | 6 | 9 | 6 | 5 | 4 | 6 | 6.0 | Novelty content risk |

Ideas 1 and 3 draw on the East-African unfair advantage (chamas move real money in Kenya;
post-harvest grain loss is the operator's home turf). Idea 1 wins on buildability: 4 crossing
functions, no NFTs/oracles/dispute flows, and every retention metric (unique addresses, direct
realm txs, MAU, repeat monthly activity) maps 1:1 onto normal chama behaviour.

## Winner: Upatu Pool

- **One-liner:** Rotating savings circles (chamas) whose roster, contributions and payout
  order are public, tamper-proof realm state on Gno.land — anyone can verify who paid, who is next.
- **User:** A savings-group treasurer / member in Nairobi (e.g. "Wanjiru's 8-women chama
  saving KES-equivalent weekly for school fees and stock"). The paper notebook / WhatsApp
  thread is the current system of record — lost, forgeable, only the treasurer can check it.
- **Problem (concrete):** Chamas are how millions of Kenyans save, but records live in one
  person's notebook. Disputes over "who has paid this round" and quiet treasurer risk kill
  groups. The roster and payout queue deserve a neutral, shared ledger.
- **Solution:** A Gno realm (`upatu`) holding circles: create → join → contribute ugnot each
  round → when all members paid, anyone can trigger payout of the pot to the next member in
  the queue. Every step emits an event and is readable via `Render()`/`qeval`. A polished
  TypeScript dApp mirrors the same state machine locally for instant demoing and talks to the
  live realm via RPC when deployed; a Python indexer exports circle history for treasurers.
- **Why now:** Gnome Tavern rewards live testnet realms with real repeat usage — a chama is
  intrinsically monthly, multi-user and multi-tx, exactly the retention profile judges set.
- **Why this tech:** Gno realm = the actual money/state logic (banker coin moves, not mock
  balances); React+TS frontend for judge-grade polish; Python stdlib indexer as the
  treasurer-facing tool other groups/projects can reuse (adoption criterion).
- **Prizes targeted:** 1st/2nd via wow+creativity; Builder Awards as base case. Retention:
  circles recur monthly by design.
- **Naming:** "Upatu" (Swahili savings-group term) — no "Gno" prefix, no implied official link. ✅ rules-safe.

## Top 3 risks + mitigations
1. **Testnet deploy blocked** (key/faucet) → toolchain already works in WSL; generate a fresh
   dev key, use faucet; if faucet blocks, `gnodev` local chain + deploy script are the fallback
   and BLOCKERS.md records the exact operator step. Never claim deployed unless the link works.
2. **Coin-handling bugs in realm** → follow documented stdlib APIs exactly (OriginSend check,
   BankerTypeRealmSend payout), cover create→join→contribute→payout with `gno test`, iterate
   in WSL before any deploy.
3. **Scope creep in UI** → demo path is 4 actions on one screen; everything else is a stretch
   feature logged in DECISIONS.md.
