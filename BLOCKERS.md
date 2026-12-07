# Blockers — operator action required

The submission is **NOT complete** until B1 and B2 are done. Exact steps below;
nothing here needs guessing. (B3 is a decision, B4 is submission polish.)

## B1 — Fresh funded key + testnet deployment (Check 2) · ~10 min

Why a fresh key: an early build key's password was committed in dev scripts
(history commits `d558cca`, `2ce6016`). That key is testnet-only and unfunded —
**abandon it, do not fund it.** The full 24-word mnemonic was never committed
(verified by history search); scripts now read the password from your shell env.

1. Create your key in WSL Ubuntu (mnemonic prints in YOUR terminal — save it offline;
   never paste it into chat, code, or commits):
   ```bash
   wsl -d Ubuntu
   export PATH="$HOME/.gno/bin:$PATH"
   gnokey add <your-key-name>
   gnokey list   # note your g1… address
   ```
2. Fund it: https://faucet.gno.land → Onyx/latest testnet → paste your address →
   solve the reCAPTCHA → request. **Amount needed: ≥ 2 GNOT (2,000,000 ugnot)**
   (~10 KB package storage deposit at 100 ugnot/byte + gas + smoke calls).
   Verify: `gnokey query bank/balances/<your-addr> -remote https://rpc.latest.testnets.gno.land:443`
3. Point the realm at your address before deploying:
   - `realm/gnomod.toml`: `module = "gno.land/r/<your-addr>/upatu"`
   - `apps/web/src/lib/chain.ts`: `DEFAULT_REALM_PATH` to the same path
   - README links / submission form: `https://latest.testnets.gno.land/r/<your-addr>/upatu`
4. Deploy:
   ```bash
   GNO_KEY_NAME=<your-key-name> bash scripts/deploy.sh
   ```
   (Windows PowerShell: `$env:GNO_KEY_NAME="<your-key-name>"; .\scripts\deploy.ps1`)
5. Verify (the same queries used in SUBMISSION_CHECK.md Check 2):
   ```bash
   gnokey query vm/qfile --data "gno.land/r/<your-addr>/upatu" -remote https://rpc.latest.testnets.gno.land:443
   gnokey query vm/qrender --data "gno.land/r/<your-addr>/upatu:" -remote https://rpc.latest.testnets.gno.land:443
   python tools/indexer.py --realm gno.land/r/<your-addr>/upatu
   ```
   Then run the README's CreateCircle → Contribute (`-send 1000000ugnot`) → Payout
   sequence as the on-chain smoke test, and update SUBMISSION_CHECK.md rows 2/4 to PASS.

## B2 — Public GitHub repository (Check 3) · ~5 min

There is currently **no git remote** (verified: `git remote -v` is empty), so the
repo cannot be pushed from here. Create an empty **public** repo named `upatu-pool`
on GitHub, then:
```powershell
cd C:\Users\Dravel\Music\upatu-pool
git remote add origin https://github.com/<your-user>/upatu-pool.git
git add -A && git commit -m "Gatekeeper pass: SUBMISSION_CHECK + README/deploy fixes" -ErrorAction SilentlyContinue
git push -u origin master
git ls-remote https://github.com/<your-user>/upatu-pool.git   # must print HEAD without auth
```
Then fill the repo URL into `submission/SUBMISSION_FORM.md` and SUBMISSION_CHECK.md.

## B3 — Secret-in-history decision (Check 3, needs operator approval to rewrite)

Found by history scan (`git log -S`):
- Testnet dev-key password string in scripts — commits `d558cca`, `2ce6016`
  (removed from HEAD: scripts now use the `UPATU_TESTNET_PW` env var).
- Three mnemonic words in HANDOFF.md — commit `2ce6016` (redacted in HEAD).
- Full 24-word mnemonic: **never committed** (searched for later word sequences, no hits).
- `.env` files: none committed (only placeholder `.env.example`); `node_modules`
  filenames matched "private" patterns (false positives, untracked since `1d21cbb`).

Recommended: accept with B1's fresh key (old key stays unfunded/abandoned) and
optionally rewrite history with `git filter-repo` **only with your explicit approval**
— not done unilaterally. If you ever reuse that old key for real funds, rotate it first.

## B4 — Frontend URL + demo video (submission completeness, HANDOFF.md steps 3+5)

Host `apps/web/dist` publicly (e.g. Netlify Drop) and record the ≤3-min demo per
`submission/VIDEO_SHOTLIST.md`; paste both URLs into the submission form.
