# Judge Q&A — the 15 hardest questions

**1. What is real vs mocked?**
Real: the Gno realm (all four functions, coin movement, events) — tested with `gno test` and executed as transactions on a local chain. The browser demo ledger is labelled "Local demo" everywhere and never presented as chain state; the chain panel shows raw RPC results/failures.

**2. Is it deployed on testnet?**
Deployment is scripted (`scripts/deploy.ps1|sh`, package path under the build key). The remaining step is faucet funding, which requires a human CAPTCHA solve — see `BLOCKERS.md`/`HANDOFF.md`. We will not claim a live link until it loads. (If you are reading this after the operator step, the link is in the submission form.)

**3. Why build a chama on a blockchain at all?**
Because the record-keeping is the failure point, and the fix needs neutrality + public verifiability, not throughput. A shared, append-only roster that no single member can rewrite solves the exact dispute pattern that kills groups.

**4. Why Gno instead of another chain?**
The hackathon is on Gno.land, and Gno's model fits: realms persist state automatically, crossing functions + banker give real coin handling without libraries, and `Render()` means the realm is legible in gnoweb with no infrastructure. Go-readable code also lowers the contributors' barrier.

**5. What stops a caller from stealing the pot?**
`Payout()` derives the recipient from `members[payoutIndex % len]` — the caller supplies only the circle ID. It also reverts unless every member's `contributed` flag is true and the pot equals the sum of shares.

**6. What if a member never pays?**
The round simply cannot pay out — the pot stays locked in the realm and the roster shows exactly who is outstanding. That's intentional: social enforcement (the group knows) plus a public record. A future version can add late penalties/close-out by creator vote; we scoped that out honestly (SPEC.md).

**7. What if someone joins mid-round to game the queue?**
Joining appends to the queue end and starts owing the current round (`contributed=false`). They cannot jump ahead of existing members, and payout requires their contribution too.

**8. Security model / audits?**
No audit claimed. Defensive design: validation before mutation everywhere (Gno panics revert), exact-amount check via `OriginSend`, no external calls, no admin keys, no upgrade path. The `gno test` suite covers create/join/contribute/payout/queue-advance.

**9. Gas/storage costs?**
Measured on local chain: CreateCircle ≈2.49M gas + ~252k ugnot storage deposit; Contribute ≈3.41M; Payout ≈2.82M (all at `-gas-wanted 5000000`). Per-round costs stay flat because state is overwritten, not appended (events are the history).

**10. Scalability?**
Circles are independent slices in one realm — reads (`GetCircleSummary`) are O(members), writes are O(1)-ish per call. At retention scale (hundreds of circles) this is fine; sharding by realm-per-association is the documented escape hatch.

**11. Why Python for the indexer?**
Zero-install for treasurers (stdlib only, one file), and it doubles as proof the realm's public views are genuinely machine-readable. The TS frontend could index too, but a CLI export is the artifact a group treasurer actually keeps.

**12. Business model?**
None claimed for the hackathon. Long-term: a flat per-circle creation fee in GNOT or a premium treasurer tier (exports, reminders). The retention prizes, not fees, are the near-term sustainability path.

**13. Competition / prior art?**
ROSCA apps exist on other chains and many are custodial apps with private databases. Differentiation here is the boring-but-critical part: non-custodial realm state, public queue, gnoweb-native rendering, and a local-demo path that mirrors the contract 1:1 so anyone can rehearse the rules before signing anything.

**14. Team-funded wallets / retention metrics?**
Retention criteria explicitly exclude team wallets. A chama's design (monthly rounds, N members × N txs per cycle) generates genuine multi-user activity without incentivised wash transactions — see SPEC.md mapping.

**15. Biggest risk?**
Testnet faucet access (human CAPTCHA) gating the public deployment link, and Adena UX for non-technical chama members. Mitigations shipped: one-command deploy script, browser demo that needs no wallet, and a gnoweb Actions-tab path that works today with gnokey/Adena.
