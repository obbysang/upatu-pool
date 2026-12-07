# Demo Video Script — Upatu Pool (≤ 3:00)

Pre-flight (operator): frontend deployed URL open in Chrome with Adena installed and
switched to Onyx testnet, funded from the faucet; second wallet (bob) ready in a
second profile/window; gnoweb realm tab open; terminal ready for `gno test`.
Label every shot honestly ("live on Onyx testnet"). One-take target: rehearse the
payout click once before recording.

| Time | Shot | Voiceover |
|------|------|-----------|
| 0:00–0:20 | Hero (exploded core), slow push-in | "In Nakuru, Wanjiru sells produce at the market every morning. Every week she puts the same amount into a chama with seven other women — when the pot reaches her, school fees get paid. The whole system runs on one notebook, owned by the treasurer. When the notebook is wrong, the group fights." |
| 0:20–1:50 | LIVE on testnet: Connect Adena → show address + balance → create circle (or open the pre-made demo circle) → second wallet joins → both contribute → Payout → balance change + GnoScan tx page | "So we moved exactly one thing on-chain: the roster, who paid, and who is next. This is live on the Onyx testnet. I connect Adena, create a circle — one GNOT each, a small deposit held against default. A second wallet joins; the circle starts. We both contribute. The realm checks the exact ugnot amount before it counts a payment. Now anyone can release the pot — but the recipient is fixed by the queue, encoded in the realm, not chosen by the caller. There: paid, round two, and here's the transaction on GnoScan." |
| 1:50–2:20 | Same circle on gnoweb (`circle/1`): members table, progress bar, deadline, txlinks. Then `user/<addr>` reputation page | "And here's the same circle rendered by gnoweb itself, straight from realm state — no server in between. Every address also builds a savings reputation here: rounds paid on time, defaults, circles completed. That's a credit history for people the banks never scored." |
| 2:20–2:45 | Code tour: `p/rosca` (pure rules) → `r/upatu` (thin stateful wrapper) → terminal `gno test` passing | "Under the hood it's split the way Gno teaches: pure economics in a reusable package other projects can import, and a thin realm that owns state and coin movement. Five tests cover the full lifecycle, defaults and deposit forfeits — all passing." |
| 2:45–3:00 | Back to hero / app on mobile width | "Chamas repeat monthly by design — real members, real rounds, on Gno.land. Pull up a stool. Save together. Get paid in turn." |

End card (last 3 s, text overlay): repo URL · realm URL · app URL.
If Adena live-connect misbehaves mid-take: cut to the gnoweb Actions tab flow (also live, also signed) — never fake a transaction.
