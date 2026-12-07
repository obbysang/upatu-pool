# Submission Form — pre-written answers (copy into DoraHacks)

> Fields marked `OPERATOR:` need a human link/decision before submitting. Everything else is final copy.

## Project name
Upatu Pool

## Short description (one line)
Rotating savings circles (chamas) on Gno.land: roster, contributions and payout queue as public, verifiable realm state.

## Live deployment link (testnet)
OPERATOR: after faucet funding + `scripts/deploy.ps1`, paste:
https://latest.testnets.gno.land/r/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/upatu
(Fix the address segment to the deployed key's address if you deploy under your own key — see HANDOFF.md step 1–2. Do not submit claiming this link until it loads.)

## Public repository
OPERATOR: paste the GitHub repo URL after pushing (HANDOFF.md step 4).

## Demo video
OPERATOR: paste video URL after recording (shot list: submission/VIDEO_SHOTLIST.md). Until recorded, judges can run the exact same path locally (README quick-start) and via the screenshots in submission/.

## Inspiration
In Nakuru, Wanjiru's savings group keeps its only record in the treasurer's notebook. Chamas are trusted, monthly, and millions-strong — but "who has paid this round?" is settled by memory and WhatsApp screenshots. We asked: what if the notebook itself were a smart contract everyone can audit?

## What it does
Upatu Pool is a rotating savings circle (chama) protocol on Gno.land. A creator starts a circle with a fixed contribution and seat limit, becoming member #1 in the payout queue. Members join and contribute the same ugnot share each round; contributions are checked against the coins actually sent. When every member has paid, anyone can trigger Payout() — the pot (real ugnot, moved by the realm) goes to the next member in the queue, and the round advances. Roster, per-round payment status and the queue are readable by anyone via Render()/qeval, and every mutation emits a chain event. A React/TypeScript dApp mirrors the state machine (clearly labelled local demo) and reads live realm state over RPC; a Python indexer exports all circles for treasurers.

## How we built it
- **Realm (Gno):** `CreateCircle`, `JoinCircle`, `Contribute`, `Payout` crossing functions using documented stdlib APIs — `unsafe.PreviousRealm()` for the caller, `OriginSend()` amount verification, `banker.BankerTypeRealmSend` for payouts, `chain.Emit` events. Validated before mutation (panics revert cleanly). `Render()` serves gnoweb Markdown; `GetCircleSummary()` gives indexers a stable one-line view. Covered by `gno test` (full cycle incl. queue advancement) and exercised with real transactions on a local `gnodev` chain.
- **Frontend (TypeScript):** Vite + React + Tailwind CSS. The demo ledger in `apps/web/src/lib/pool.ts` mirrors the realm logic function-for-function and is labelled "Local demo" in the UI; the on-chain panel reads `vm/qrender` from the Onyx RPC and reports failures honestly.
- **Indexer (Python, stdlib only):** `tools/indexer.py` queries `vm/qeval`/`vm/qrender` and exports `circles.json`.
- Toolchain note: built in WSL Ubuntu with gno v1.8.1; `scripts/wsl-*.sh` document the `GNOROOT` stdlib-tree fix needed by the release binary (gnovm/stdlibs + gnovm/tests/stdlibs).

## Challenges we ran into
- Two frame-scoping traps in Gno that tests caught immediately: calling `PreviousRealm()` behind a same-realm helper makes the realm itself look like the user, and `testing.SetRealm` inside a test helper is discarded with the helper's frame. Both are documented in the realm source.
- The prebuilt `gno` binary expects a `GNOROOT` checkout; the stdlib tree is split across `gnovm/stdlibs` and `gnovm/tests/stdlibs` (fmt/testing live in the latter). Repo-native layout (both trees present) fixed `gno test`.
- Gas: creation needs ~2.5M gas; `-gas-wanted 5000000 -gas-fee 5000ugnot` is what the deploy/call scripts use.

## Accomplishments we're proud of
- A complete money cycle (create → join → contribute → payout) verified three ways: `gno test`, real `MsgCall` transactions with coin movements and events on a local chain, and the browser demo path driven end-to-end (contribute ×2 → pot release → Round 2, zero console errors).
- Honest demo/live separation in the UI — judges never have to wonder what is simulated.

## What we learned
Gno's caller/realm model is precise about frames: who "called" you depends on exactly where you ask. Writing the tests first with two users made that impossible to miss.

## What's next
Adena wallet write-path in the dApp, mainnet deployment, first real circle, circle close-out and CSV treasurer exports. Chamas repeat monthly by construction, which maps directly onto the Builder Retention criteria (unique users, direct realm txs, MAU).

## Built with
Gno (realm), TypeScript, React, Vite, Tailwind CSS, Python (stdlib), gnokey/gnodev, WSL Ubuntu.
