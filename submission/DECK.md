# Deck — Upatu Pool (markdown; convert to PDF/PPTX if the platform requires)

## Slide 1 — Title
**Upatu Pool**
Save together. Get paid in turn. Every payment in public.
Rotating savings circles (chamas) on Gno.land · Gnome Tavern submission
Obed Kimeli Sang, Nairobi

## Slide 2 — The problem
- Chamas move real money weekly across Kenya/East Africa — and keep their records in one person's notebook.
- "Who has paid this round?" disputes and treasurer risk are the #1 way groups break.
- WhatsApp threads are screenshots, not a ledger. Nobody can audit them.

## Slide 3 — The insight
The social rules already work. Only the record-keeping is broken.
Move exactly one thing on-chain: roster + contributions + payout queue.

## Slide 4 — The product
- Create a circle (fixed share, max seats) → join → contribute each round → at 100% funded, anyone triggers payout to the next member in queue.
- Screenshot: `submission/demo-after-payout.jpeg`
- The payer, the amount and the next in line are visible to every member, always.

## Slide 5 — Demo
Live cycle in ~40 seconds: create → join ×2 → pay ×3 → release pot → Round 2.
The same state renders on gnoweb from the realm itself (`submission/gnoweb-local-chain.jpeg`).

## Slide 6 — How it works (Gno depth)
- Realm: `CreateCircle / JoinCircle / Contribute / Payout`, `Render()`, indexer views.
- Contribute verifies `OriginSend` == fixed share in ugnot.
- Payout (RealmSend banker) only at 100% funded; recipient = queue position, caller cannot redirect.
- Events on every mutation. `gno test` covers the full cycle (and caught two frame-scoping bugs).

## Slide 7 — Stack
- Gno realm (source of truth for money + queue)
- TypeScript/React/Tailwind dApp — labelled local demo mirrors the realm 1:1; live reads via Onyx RPC `vm/qrender`
- Python stdlib indexer — treasurer-grade export (`circles.json`) straight from chain state

## Slide 8 — Why it retains (fits the judges' own criteria)
A chama is monthly, multi-user, multi-tx by construction: unique addresses, direct realm calls,
MAU and repeat rounds are the product working as intended — not growth hacks.

## Slide 9 — Roadmap
Wallet write-path in-app (Adena) → mainnet deploy → first real 8-person circle → multi-circle groups for market associations → CSV/treasurer reports.

## Slide 10 — Ask / close
"Pull up a stool. Save together. Get paid in turn — and let the chain hold the notebook."
Repo + live realm + demo video linked in the submission form.
