# Demo Video Script — Upatu Pool (≤ 3:00, live testnet)

Pre-flight (operator, from HANDOFF prep): Adena on Onyx + funded; second wallet
(bob) ready; demo circle #1 already in Round 2 (contribute + payout lands live);
gnoweb tab + GnoScan tab open; a second circle in Round 2 past deadline ready for
the CloseRound shot (or do it on the local chain and say so). Rehearse the payout
click once. Label every shot "live on Onyx testnet" — never fake a transaction.

| Time | Shot | Voiceover |
|------|------|-----------|
| 0:00–0:20 | Hero, exploded core; market-chama story | "Wanjiru sells at the market every morning. Every week she puts the same amount into a chama with seven other women — when the pot reaches her, school fees get paid. The system runs on one notebook held by the treasurer. If she vanishes with the cash, or a member quietly stops paying, the group fights from memory." |
| 0:20–1:45 | LIVE: Connect Adena → open demo circle → second wallet joins via invite link → both contribute (preview card shown) → Release payout → balance change + GnoScan/gnoweb tx | "So we moved exactly one thing on-chain: who is in, who paid, and who is next. This is live on the Onyx testnet. I connect Adena, open the demo circle, and a second wallet joins from the invite link. Watch the preview: one GNOT, to the circle pot, fee capped, can't be reversed. Both members contribute — the realm checks the exact amount. Now anyone can release the pot, but the recipient was fixed when the queue was written. Paid — round two." |
| 1:45–2:15 | Same circle on gnoweb (`circle/1`): members, progress bar, deadline, txlinks. Then CloseRound on the overdue round + `user/<addr>` reputation | "Here's the same circle rendered by gnoweb itself. And when a member defaults: the deadline passes, anyone can close the round, the defaulter's deposit goes to the recipient — and their reputation page now shows the default forever." |
| 2:15–2:40 | Code tour: `p/rosca` (pure rules) → `r/upatu` (thin wrapper) → terminal/CI green | "Under the hood: pure economics in a reusable package, a thin realm owning state and coins, AVL-tree storage, and tests for every path — including defaults." |
| 2:40–3:00 | Hero again, mobile width; end card links | "Chamas repeat monthly by design — real members, real rounds, on Gno.land. Pull up a stool. Save together. Get paid in turn — with the notebook on-chain." |

End card (last 3 s): repo URL · realm URL · app URL (text overlay).
If the Adena popup misbehaves mid-take: cut to the gnoweb Actions-tab flow (also live, also signed) — never fake a transaction.
