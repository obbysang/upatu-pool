# Upatu Pool — rotating savings circles on Gno.land

**Save together. Get paid in turn. Every payment in public.**

Upatu Pool puts a chama (a rotating savings group, used by millions of people across East
Africa) into a Gno realm. The roster, who has paid this round, and who gets paid next are
public realm state that anyone can verify — instead of living in one treasurer's notebook
or a WhatsApp thread.

> Independent builders' project for the Gnome Tavern hackathon. Not official Gno.land
> branding and not endorsed by GnoLand (BVI) Limited.

## Live links

- **Realm (Onyx testnet):** https://latest.testnets.gno.land/r/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/upatu
  *(deployment pending testnet faucet funding for the key below — see "Deploying" and `BLOCKERS.md`; the realm passes `gno test` and runs unchanged on a local `gnodev` chain)*
- **Frontend:** static build in `apps/web/dist` (React + TypeScript + Tailwind). Demo mode is
  labelled in the UI; chain reads go to the Onyx RPC (`vm/qrender`).
- **Demo video:** see `submission/VIDEO_SHOTLIST.md` (recording script; operator records — link to be added here)

## How it works

A circle has a fixed contribution (in ugnot, e.g. 1 GNOT = 1,000,000 ugnot) and a max seat
count. Members contribute once per round; when **every** member has paid, anyone can trigger
`Payout()`, which sends the whole pot to the next member in the queue (fixed by the realm —
the caller cannot redirect it) and advances the round.

```
CreateCircle(name, contributionUgnot, maxMembers)  -> creator is member #1, first in queue
JoinCircle(circleId)                               -> takes a free seat, appended to queue
Contribute(circleId, amount)                       -> must send exactly the share in ugnot
Payout(circleId)                                   -> only at 100% funded; pays next in queue
Render(path) / GetCircleSummary(id)                -> gnoweb page + indexer-friendly views
```

Every mutation emits a chain event (`CircleCreated`, `MemberJoined`, `Contribution`,
`Payout`). Money movement uses the documented banker APIs only:
`OriginSend()` is checked on contribution and `BankerTypeRealmSend` performs the payout.

## Repository map

| Path | What |
|---|---|
| `realm/` | The Gno realm: `upatu.gno` (logic), `render.gno` (gnoweb Markdown), `upatu_test.gno`, `gnomod.toml` |
| `apps/web/` | React + TypeScript + Tailwind dApp (Vite). Local demo ledger mirrors the realm 1:1 and is labelled as demo; the "On-chain state" panel reads the live realm via RPC |
| `tools/indexer.py` | Python (stdlib-only) indexer: exports all circles from the realm to `circles.json` for treasurers/auditors |
| `scripts/` | `deploy.sh` / `deploy.ps1` (Onyx testnet `addpkg`), WSL dev helpers (`wsl-*.sh`) |
| `submission/` | Pitch script, deck, video shot list, submission-form answers, judge Q&A |

## Quick start (≤5 commands)

```bash
# 1. Realm tests (Linux/macOS or WSL; needs GNOROOT pointing at a gno checkout for stdlibs)
cd realm && gno fmt ./... && gno lint ./... && gno test . -v

# 2. Local chain + gnoweb at http://localhost:8888
gnodev .

# 3. Frontend (demo path works with no wallet)
cd ../apps/web && npm install && npm run build   # or: npm run dev

# 4. Indexer (needs the realm deployed; errors cleanly until then)
python tools/indexer.py
```

On Windows, run the Gno commands inside WSL Ubuntu (the toolchain installer supports
Windows via WSL): `wsl -d Ubuntu -- bash /mnt/c/Users/Dravel/Music/upatu-pool/scripts/wsl-realm-test.sh`
— adjust the path to your clone. The helper scripts in `scripts/wsl-*.sh` document every
WSL workaround used during development (including the release-binary `GNOROOT` quirk).

## Deploying to the Onyx testnet (chain-id `onyx-1`)

Current testnet facts (docs.gno.land/resources/gnoland-networks): Onyx, chain-id
`onyx-1`, RPC `https://rpc.latest.testnets.gno.land:443`, gnoweb
`https://latest.testnets.gno.land` (canonical host `onyx.testnets.gno.land`), faucet
https://faucet.gno.land.

1. Install the toolchain (Linux/macOS or WSL Ubuntu on Windows):
   `curl -fsSL https://raw.githubusercontent.com/gnolang/gno/master/misc/install.sh | sh`
   then `export PATH="$HOME/.gno/bin:$PATH"`.
2. Create **your own** key — never commit its mnemonic or password:
   `gnokey add <keyname>` (save the 24-word mnemonic yourself, offline).
   Fund it at https://faucet.gno.land (paste the `g1…` address from `gnokey list`).
   You need ≥ 2 GNOT (2,000,000 ugnot): the ~10 KB package locks ~100 ugnot/byte of
   storage deposit at deploy, plus gas for the smoke-test calls below.
3. Point the module at your address: set `module` in `realm/gnomod.toml` to
   `gno.land/r/<your-addr>/upatu` (and update `DEFAULT_REALM_PATH` in
   `apps/web/src/lib/chain.ts` to match).
4. Deploy (or run `scripts/deploy.ps1` / `bash scripts/deploy.sh`, which do the same):

   ```bash
   cd realm
   gnokey maketx addpkg \
     -pkgpath "gno.land/r/<your-addr>/upatu" \
     -pkgdir . \
     -gas-fee 5000ugnot -gas-wanted 5000000 \
     -chainid onyx-1 -remote https://rpc.latest.testnets.gno.land:443 \
     <keyname>
   ```

5. Verify and call it (wait a few seconds after `addpkg` for the package to enable):

   ```bash
   PKG="gno.land/r/<your-addr>/upatu"
   RPC="-remote https://rpc.latest.testnets.gno.land:443"

   # Read state (gnoweb page is https://latest.testnets.gno.land/r/<your-addr>/upatu)
   gnokey query vm/qrender -data "$PKG:" $RPC

   # Create a circle: name, contribution in ugnot, max members
   gnokey maketx call -pkgpath "$PKG" -func CreateCircle \
     -args "Nakuru Market Women 03" -args 1000000 -args 6 \
     -gas-fee 5000ugnot -gas-wanted 5000000 -chainid onyx-1 $RPC <keyname>

   # Join circle #1 (second member)
   gnokey maketx call -pkgpath "$PKG" -func JoinCircle -args 1 \
     -gas-fee 5000ugnot -gas-wanted 5000000 -chainid onyx-1 $RPC <keyname2>

   # Contribute circle #1's share — must attach exactly the contribution
   gnokey maketx call -pkgpath "$PKG" -func Contribute \
     -args 1 -args 1000000 -send 1000000ugnot \
     -gas-fee 5000ugnot -gas-wanted 5000000 -chainid onyx-1 $RPC <keyname>

   # Payout circle #1 (only works once every member has contributed)
   gnokey maketx call -pkgpath "$PKG" -func Payout -args 1 \
     -gas-fee 5000ugnot -gas-wanted 5000000 -chainid onyx-1 $RPC <keyname>

   # Machine-readable view for tools/indexers
   gnokey query vm/qeval -data "$PKG.GetCircleSummary(1)" $RPC
   ```

   The same calls are available via Adena on the realm page's **Actions** tab.

## Architecture

**On-chain (source of truth):** the Gno realm — circle state, ugnot balances in the realm
account, queue logic, events. **Off-chain:** the browser demo mirror (labelled local
ledger, holds no funds and signs nothing), the read-only RPC panel, and the Python
indexer. Nothing off-chain can move money or rewrite circle state.

```mermaid
flowchart LR
  UI[React + TS dApp<br/>apps/web] -->|local demo ledger, labelled| LS[(localStorage)]
  UI -->|vm/qrender read| RPC[Onyx testnet RPC<br/>rpc.latest.testnets.gno.land]
  RPC --> R[Realm: gno.land/r/&lt;addr&gt;/upatu<br/>Create / Join / Contribute / Payout]
  GNK[gnokey or Adena<br/>member wallet] -->|MsgCall + ugnot| R
  IDX[Python indexer<br/>tools/indexer.py] -->|qeval / qrender| RPC
  IDX --> OUT[(circles.json)]
```

## Design notes & honesty

- **Demo vs live is explicit in the UI.** The browser demo uses clearly labelled demo
  personas and a local ledger that mirrors the realm's state machine. It never claims to be
  chain state; the chain panel shows exactly what the RPC returns (including failure before
  deployment).
- Two real bugs were caught by `gno test` during development and are documented in-code:
  `unsafe.PreviousRealm()` must be called directly in crossing functions (not behind a
  same-realm helper), and `testing.SetRealm` is frame-local in tests.
- Frontend styling follows modern dashboard patterns (the team reviewed shuffle.dev's
  component library for layout inspiration); all code and assets in this repo are original.

## What's next

- Adena wallet write-path in the dApp (sign Contribute/Payout on-chain from the UI)
- Circle close-out, per-circle pages, CSV export in the indexer
- Mainnet deployment + first real circles (the retention plan: monthly rounds = recurring
  on-chain activity by construction)

## Team & credits

Built by **Obed Kimeli Sang** (Lead Software Engineer, Nairobi) with autonomous-agent
assistance; all design decisions are logged in `DECISIONS.md`. Gno stdlib patterns follow
the official docs (minisocial tutorial, stdlib reference). Third-party dependencies are
MIT-licensed (React, Vite, Tailwind CSS).

## License

MIT — see `LICENSE`.
