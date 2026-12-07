# Handoff — what Obed must do (in order, with times)

Only humans-only steps remain. Everything else is built, tested and documented.

## 1. Fund the testnet key at the faucet (~3 min, needs you for the CAPTCHA)
- Address: `g1j47f345e824pd9w2veqnlfx45p37lqw2ln893z`
- Go to https://faucet.gno.land → pick Onyx/latest testnet → paste the address → solve the reCAPTCHA → request.
- Save the mnemonic shown when the key was created this session (it was printed in the build transcript: 24 words starting "***REDACTED***…"). The key lives in WSL Ubuntu at `~/.config/gno` (key name `upatu`, password used in-session: `***REDACTED-DEV-PASSWORD***` — rotate/move to your own wallet if you prefer, and update `realm/gnomod.toml` + the default in `apps/web/src/lib/chain.ts` if you deploy under a different address).

## 2. Deploy the realm (~5 min)
```powershell
powershell -File scripts\deploy.ps1
```
(WSL Ubuntu + gno toolchain are already installed on this machine; the script uses them.)
Verify: open https://latest.testnets.gno.land/r/g1j47f345e824pd9w2veqnlfx45p37lqw2ln893z/upatu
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
