# DoraHacks submission — Upatu Pool (pre-filled)

> Copy each answer into the form. Fields marked OPERATOR need the human steps in
> `docs/dev/HANDOFF.md` first (repo URL, app URL, video URL).

## Project name
Upatu Pool

## Short description (≤ 1–2 sentences)
Upatu Pool puts East Africa's chama savings circles on Gno.land: the roster, contributions, deadlines and payout queue live in a realm anyone can verify, with on-chain savings reputation for people with no bank credit file.

## Longer description (~150 words)
A chama (rotating savings and credit association) is how millions of people save: members chip in the same amount each round and take turns receiving the whole pot. Upatu Pool moves that trusted little system on-chain. A pure Gno package (`rosca`) holds the economics — validation, pot math, deadline rules — and a thin realm owns the state and the ugnot: circles move Forming → Active → Completed (or Cancelled), joins close at start, deposits are held and forfeited only on default, and overdue rounds can be closed by anyone with defaulters flagged. Every address accumulates a portable reputation (rounds paid on time, defaults, circles completed) across all circles. The React app transacts for real via Adena by default, reads state with `qeval`, and keeps a clearly labelled sandbox for visitors without a wallet. Judges can join the open demo circle on gnoweb or in the app and complete a round in minutes.

## Live deployment link (testnet)
https://latest.testnets.gno.land/r/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/upatu/v3
Package: https://latest.testnets.gno.land/p/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/rosca/v2

## App URL
OPERATOR: paste deployed frontend URL after hosting `apps/web/dist` (HANDOFF step).

## Public repository
OPERATOR: paste GitHub repo URL after creating it and pushing `master` (HANDOFF step). License blocker (Syntra) must be resolved/confirmed before pushing public — see HANDOFF P0-3.

## Demo video
OPERATOR: paste video URL after recording per `submission/VIDEO_SCRIPT.md`.

## Inspiration
In Nakuru, Wanjiru's savings group keeps its only record in the treasurer's notebook. Chamas are trusted, monthly, and millions-strong — but "who has paid this round?" is settled by memory and WhatsApp screenshots. We asked: what if the notebook itself were a smart contract everyone can audit?

## What it does
Upatu Pool is a rotating savings circle (chama) protocol on Gno.land. A creator starts a circle (fixed contribution, seat limit, optional security deposit, round length in days); it auto-starts when full or earlier via StartCircle. Members contribute the same ugnot share each round — the realm verifies the exact coins sent. At 100% funded anyone can Payout() to the next member in join-order queue (the caller cannot redirect it); after the round deadline anyone can CloseRound(), which flags defaulters in their cross-circle reputation and forfeits their deposits to the recipient. Every address builds portable reputation: rounds paid on time, defaults, circles completed. The React dApp (Adena-signed writes, qeval reads, Swahili/English toggle) and a Python indexer sit on top; Render() routes serve the whole product inside gnoweb with prefilled txlinks.

## How we built it
- **Pure package `gno.land/p/<addr>/rosca`:** validation, AllPaid/PotFor/NextRecipient/DeadlinePassed/ProgressBasisPoints — no state, no banker. Table-driven tests.
- **Realm `gno.land/r/<addr>/upatu/v3`:** AVL-tree storage for circles and reputations, lifecycle states, deposit accounting, events on every transition, Render routes (`""`, `circle/<id>`, `user/<addr>`) with txlink action links. `gno test` covers full lifecycle, manual start/cancel refunds, and the deadline/default/deposit path.
- **Frontend (TypeScript):** live-by-default via Adena (`AddEstablish`/`GetAccount`/`DoContract`), qeval state reads, labelled Sandbox mirror of the same state machine, lazy-loaded hero.
- **Indexer (Python stdlib):** count/ids/summaries over RPC → `circles.json`, with fixture tests.
- Deploy note: Onyx parks new packages until its approver enables them (~minutes); both this project's packages are live (heights 1696417+).

## Challenges we ran into
- Panics inside crossing functions are unrecoverable in the `gno test` harness, so guard rules were factored into the pure package where they are fully testable — a cleaner architecture that fell out of a real constraint.
- TM2 JSON-RPC carries query data as base64 and payloads under `response.ResponseBase.Data` — found by running the indexer against the live realm, not by reading docs.
- Package-path rules: the package clause must match a path segment, so upgrades use versioned subpaths (`upatu/v2`, like `avl/v0`); underscores in segments are rejected.
- Release-binary `GNOROOT` stdlib layout (stdlibs split between `gnovm/stdlibs` and `gnovm/tests/stdlibs`) needed a sparse checkout to run `gno test` in WSL/CI.

## Accomplishments we're proud of
- A complete, hardened ROSCA lifecycle verified three ways: `gno test`, real transactions on a local chain, and a full create→join→contribute→payout smoke cycle on the live Onyx testnet (heights 1696545–1696552) plus a public demo circle anyone can join.
- Honest demo/live separation, then a frontend whose default path is genuinely live.

## What we learned
Gno's caller/realm model is precise about frames (PreviousRealm must be read in the crossing function itself), and its package/realm split rewards pushing rules into pure packages. The test harness shaped the architecture for the better.

## What's next
Mainnet deployment, first real circle of eight in Nakuru, session-approved wallet UX, CSV treasurer exports. Chamas repeat monthly by construction — the retention profile (unique users, direct realm txs, MAU) is the product working as intended.

## Built with
Gno (realm + pure package), TypeScript, React, Vite, Tailwind CSS v4, Motion, lucide-react, Python (stdlib indexer), Adena/GnoConnect txlinks, gnokey/gnodev, gnomcp.
