# Handoff — what Obed must do (in order, with times)

## ⚠️ LICENSE BLOCKER (P0-3) — resolve before the repo goes public
The Syntra hero's geometry/CSS were copied verbatim from motionuikit (operator-supplied).
License research (2026-12-07): no public license found — GitHub search finds only an
unrelated copy with `license: null`; motionuikit.com is unreachable. **Do not push this
repo public until you confirm the source license** (purchase receipt / terms from where
you obtained the component). If it doesn't permit redistribution, the hero must be
reworked into our own design first (the extracted primitives in
`src/components/ui/primitives.tsx` and the page sections are ours; only
`src/components/ui/syntra-hero.tsx` + `src/components/ui/syntra/*` are copied).
Reply with the license terms or the source URL and this block comes off.

Only humans-only steps remain. Everything else is built, tested and documented.

## 1. Create your own key and fund it at the faucet (~5 min, needs you for the CAPTCHA)
> Security note (from the gatekeeper audit, SUBMISSION_CHECK.md): an early build key's
> password was committed to this repo's history in dev scripts. That key is testnet-only
> and unfunded — **abandon it; do not fund it.** Create a fresh key that only you control:
- In WSL Ubuntu: `gnokey add <your-key-name>` — it prints a 24-word mnemonic; save it
  offline yourself. Never paste the mnemonic or password into chat, code, or commits.
- Go to https://faucet.gno.land → pick Onyx/latest testnet → paste your `g1…` address
  (from `gnokey list`) → solve the reCAPTCHA → request. You need ≥ 2 GNOT (2,000,000 ugnot).
- Point the realm at your address: set `module` in `realm/gnomod.toml` to
  `gno.land/r/<your-addr>/upatu`, and update `DEFAULT_REALM_PATH` in
  `apps/web/src/lib/chain.ts` (plus the links in README.md / submission form) to match.

## 2. Deploy the realm (~5 min)
```powershell
$env:GNO_KEY_NAME = "<your-key-name>"   # if not using the default key name "upatu"
powershell -File scripts\deploy.ps1
```
(WSL Ubuntu + gno toolchain are already installed on this machine; the script uses them.
Or run the literal `gnokey maketx addpkg` command in README.md "Deploying".)
Verify: open https://latest.testnets.gno.land/r/<your-addr>/upatu (canonical host:
https://onyx.testnets.gno.land/r/<your-addr>/upatu)
Then smoke-test: `python tools/indexer.py` should now succeed and print the Render() listing.
Optional: with gnokey, CreateCircle → Contribute (with `-send 1000000ugnot`) → Payout on testnet.

## 3. Put the frontend on a public URL (~5 min)
- Option A (fastest): drag `apps/web/dist` onto Netlify Drop (netlify.com/drop).
- Option B: Vercel/Railway import of this repo (build: `npm install && npm run build`, output `apps/web/dist`).
- The built app already defaults to the Onyx RPC + this realm path, so no env config is needed.

## 4. Push the public repo (~3 min)
```powershell
cd C:\Users\Dravel\Music\upatu-pool
git remote add origin https://github.com/<you>/upatu-pool.git   # create the empty repo first
git push -u origin master
```

## 5. Record the demo video (~15 min)
Follow `submission/VIDEO_SHOTLIST.md` exactly (≤3 min). If you record after step 2, show the testnet gnoweb page in shot 6; if before, say "local devnet" on camera. Paste the URL into `submission/SUBMISSION_FORM.md` and the root `README.md`.

## 6. Submit on DoraHacks (~10 min)
Copy from `submission/SUBMISSION_FORM.md`: name, description, deployment link (step 2), repo URL (step 4), video (step 5). Deadline: **2026-12-18 01:00 UTC**. KYC for winners closes 2026-12-22.

## Useful restart commands (this machine)
- Local chain + gnoweb: `wsl -d Ubuntu -- bash /mnt/c/Users/Dravel/Music/upatu-pool/scripts/wsl-gnodev.sh` → http://localhost:8888
- Realm tests: `wsl -d Ubuntu -- bash /mnt/c/Users/Dravel/Music/upatu-pool/scripts/wsl-overlay4.sh`
- Frontend dev: `npm run dev --prefix apps/web`
- Indexer: `python tools/indexer.py`
