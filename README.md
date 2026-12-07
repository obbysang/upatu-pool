# Upatu Pool

![License](https://img.shields.io/badge/license-MIT-blue) ![Testnet](https://img.shields.io/badge/testnet-onyx--1-orange) ![Gno](https://img.shields.io/badge/gno-0.9-purple)

**Save together. Get paid in turn. Every payment in public.**

Rotating savings circles (chamas) on Gno.land: the roster, contributions, round deadlines and payout queue live in a realm anyone can verify — and every member builds a portable on-chain savings reputation.

## Live links

- **App:** frontend build in `apps/web/dist` — public URL pending operator deploy (see `docs/dev/HANDOFF.md`); locally via `npm run preview`
- **Realm (gnoweb):** https://latest.testnets.gno.land/r/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/upatu/v3
- **Pure package:** https://latest.testnets.gno.land/p/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/rosca/v2
- **Demo video:** pending operator recording — script in `submission/VIDEO_SCRIPT.md`
- **Chain:** Onyx testnet (`onyx-1`), RPC `https://rpc.latest.testnets.gno.land:443`

> Independent builders' project for the Gnome Tavern hackathon. Not official Gno.land branding and not endorsed by GnoLand (BVI) Limited.

![Exploded hero](submission/syntra-exploded.jpeg)

_The live app's hero: hover/tap the core to explode it into the five stages of a round._

## What a chama is

A chama (rotating savings and credit association, ROSCA) is a savings group where members chip in the same amount each round and take turns receiving the whole pot — standardized savings groups alone reached two million people in Africa (CARE), and Brazil's consórcio system reported over five million active users in 2015 (Banco Central do Brasil). The social rules are simple and trusted; the record-keeping usually isn't — one treasurer's notebook decides who paid. Upatu Pool moves exactly that record on-chain: roster, payments, deadlines and payout order become public realm state, defaulters are flagged with forfeited deposits, and honest savers accumulate a reputation no bank ever gave them.

## Try it in 2 minutes

1. Install [Adena](https://adena.app) and switch it to the **Onyx testnet** (`onyx-1`).
2. Fund it from the [faucet](https://faucet.gno.land) (paste your `g1…` address).
3. Open the [realm on gnoweb](https://latest.testnets.gno.land/r/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/upatu/v3) and join **Circle #2 "Open Demo Circle — join us"** (100 ugnot deposit, 1 GNOT/round) — or open the frontend and use the same circle from there. No wallet? The app's **Sandbox** mode rehearses the identical rules locally.

## How it works

```mermaid
flowchart LR
  U[Member wallet<br/>Adena] -->|MsgCall + ugnot| R[Realm r/upatu/v3<br/>state, coins, events]
  R -->|pure rules| P[Package p/rosca<br/>validation + payout math]
  UI[React app] -->|Adena DoContract| U
  UI -->|vm/qeval reads| RPC[Onyx RPC]
  RPC --> R
  IDX[Python indexer] -->|vm/qeval + qrender| RPC
  GW[gnoweb Render + txlinks] --> R
```

Lifecycle: **Forming → Active → Completed** (+ Cancelled while forming). A circle auto-starts when full, or earlier via `StartCircle` (creator, ≥2 members). Joins close once Active. Each round has a deadline: pay in full and `Payout` releases the pot to the next member in join order; miss the deadline and anyone can `CloseRound` — defaulters are flagged, their deposits forfeit to the recipient, and the collected pot still pays out. Deposits (optional, set at creation) refund on completion or cancellation. Per-address reputation (paid-on-time / defaults / completed) accumulates across all circles in `avl.Tree` storage.

## Realm API

| Function | Args | Send | Effect |
|---|---|---|---|
| `CreateCircle` | `name, contribution, maxMembers, deposit, roundDays` | deposit ugnot | New circle (Forming); creator is member #1 |
| `JoinCircle` | `circleID` | deposit ugnot | Join a forming circle; auto-starts when full |
| `StartCircle` | `circleID` | — | Creator starts early (≥2 members) |
| `CancelCircle` | `circleID` | — | Creator cancels a forming circle; deposits refunded |
| `Contribute` | `circleID, amount` | exactly contribution ugnot | Pays this round's share; on-time reputation +1 |
| `Payout` | `circleID` | — | All paid → pot to next in queue; completes circle at the end |
| `CloseRound` | `circleID` | — | After deadline: flags defaulters, forfeits deposits, pays collected pot |
| `GetCircleCount` / `GetCircleIDs` / `GetCircleSummary` / `GetCircleMembers` / `GetCircleContributed` / `GetReputation` | views | — | Machine-readable state for frontends/indexers |

Render routes: `""` home (stats, open/active circles, txlinks) · `circle/<id>` (members table, progress bar, deadline, action txlinks) · `user/<addr>` (reputation).

### gnokey examples (live values)

```bash
PKG="gno.land/r/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/upatu/v3"
RPC="https://rpc.latest.testnets.gno.land:443"

gnokey query vm/qrender -data "$PKG:" -remote "$RPC"
gnokey query vm/qeval -data "$PKG.GetCircleSummary(1)" -remote "$RPC"

gnokey maketx call -pkgpath "$PKG" -func CreateCircle \
  -args "Nakuru Market Women 03" -args 1000000 -args 6 -args 100 -args 7 \
  -send 100ugnot -gas-fee 10000ugnot -gas-wanted 10000000 \
  -chainid onyx-1 -remote "$RPC" <your-key>

gnokey maketx call -pkgpath "$PKG" -func Contribute -args 2 -args 1000000 \
  -send 1000000ugnot -gas-fee 10000ugnot -gas-wanted 10000000 \
  -chainid onyx-1 -remote "$RPC" <your-key>
```

## Run locally

```bash
# Toolchain (Linux/macOS or WSL Ubuntu on Windows)
curl -fsSL https://raw.githubusercontent.com/gnolang/gno/master/misc/install.sh | sh
export PATH="$HOME/.gno/bin:$PATH"
export GNOROOT="$HOME/gno181"   # a gno checkout with stdlibs (see scripts in docs/dev history)

# Realm + package tests, lint, format
gno fmt ./p/... ./r/... && gno lint ./p/... ./r/... && gno test ./p/rosca ./r/upatu -v

# Local chain + gnoweb (http://localhost:8888)
bash scripts/dev.sh

# Frontend (live mode reads the deployed realm; sandbox needs no wallet)
cd apps/web && npm ci && npm run build && npm test

# Indexer (exports live circles to circles.json)
python tools/indexer.py
```

## Deploy your own

1. `gnokey add <your-key>` — save the mnemonic yourself, offline. Never commit it.
2. Fund ≥ 2 GNOT from https://faucet.gno.land (package ~10 KB storage deposit + calls).
3. Set `module` in `p/rosca/gnomod.toml` and `r/upatu/gnomod.toml` to your address (`gno.land/p/<addr>/rosca`, `gno.land/r/<addr>/upatu/v3` — versioned subpaths are the upgrade path; deployed realms are immutable) and update the rosca import in `r/upatu/*.gno`.
4. Deploy **package first, then realm** (the realm imports it):
   `bash scripts/deploy.sh` (deploys both), or literal `gnokey maketx addpkg` for each path.
5. Frontend: set `VITE_GNO_RPC` / `VITE_REALM_PATH`, `npm run build`, host `apps/web/dist` on any static HTTPS host.

## Design decisions & limitations (honest)

- **Live by default, sandbox labelled.** The app transacts via Adena against the deployed realm; the localStorage sandbox is a labelled rehearsal fallback only.
- **Deposits are simple.** Optional per-circle deposit, refunded on completion/cancel, forfeited to the recipient on default. No partial forfeits, no interest.
- **Deadlines use block time** (`time.Now()` unix). Late contributions still count toward the pot but not as "on time" reputation.
- **No oracle, no M-Pesa bridge, no yield.** Pure ugnot ROSCA mechanics; Swahili/English toggle covers core UI strings only.
- **Crowd-tested failure mode:** calling panicking crossing functions from `gno test` is unrecoverable in the harness, so guard rules live in the pure `rosca` package with table-driven tests and realm tests pin the happy paths + predicates (documented in the test file).
- On Onyx, new packages sit **parked** until the chain approver enables them (~minutes); reads/calls report not-found meanwhile.

Smoke-test evidence on Onyx (heights 1697770–1697775): CreateCircle → JoinCircle → StartCircle → Contribute ×2 → Payout on the demo circle, which anyone can join as member #3.

## Roadmap

Mainnet deployment, Adena session approvals, circle close-out voting, CSV treasurer exports, more languages, and the first real market-women's circle in Nakuru.

## Credits

- **Syntra hero component:** geometry, CSS and motion copied from the motionuikit "Syntra" component supplied by the operator — **license confirmation pending** (see `docs/dev/HANDOFF.md` P0-3 blocker; repo must not go public until resolved or the hero is reworked).
- Gno stdlib patterns follow the official docs (minisocial tutorial, stdlib reference, avl/txlink packages). Frontend libraries are MIT (React, Vite, Tailwind CSS, Motion, lucide-react).

## License

MIT — see `LICENSE`.

## Author

Obed Kimeli Sang (Lead Software Engineer, Nairobi), with autonomous-agent assistance. Design decisions and audit history live in `docs/dev/`.
