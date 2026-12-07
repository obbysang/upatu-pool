# Short description — Upatu Pool

## One-liner
Upatu Pool puts East Africa's chama savings circles on Gno.land: the roster, contributions, deadlines and payout queue live in a realm anyone can verify, with on-chain savings reputation for people with no bank credit file.

## ~150 words
A chama (rotating savings and credit association) is how millions of people save: members chip in the same amount each round and take turns receiving the whole pot. Upatu Pool moves that trusted little system on-chain. A pure Gno package (`rosca`) holds the economics — validation, pot math, deadline rules — and a thin realm owns the state and the ugnot: circles move Forming → Active → Completed (or Cancelled), joins close at start, deposits are held and forfeited only on default, and overdue rounds can be closed by anyone with defaulters flagged. Every address accumulates a portable reputation (rounds paid on time, defaults, circles completed) across all circles. The React app transacts for real via Adena by default, reads state with `qeval`, and keeps a clearly labelled sandbox for visitors without a wallet. Judges can join the open demo circle on gnoweb or in the app and complete a round in minutes.
