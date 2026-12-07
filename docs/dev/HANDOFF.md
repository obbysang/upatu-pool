# Handoff — operator clicks only (updated 2026-12-07)

Everything code-side is done and committed. The realm + package are **live on Onyx**
(signer: gnomcp agent key `g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2`). What remains
needs your accounts/licence/voice. Deadline: **2026-12-18 01:00 UTC** (internal 2026-12-16 23:59 EAT).

## ⚠️ 1. Syntra licence — confirm before anything goes public (5 min)
The hero (`apps/web/src/components/ui/syntra-hero.tsx` + `syntra/*`) was copied verbatim
from the motionuikit "Syntra" component you supplied. I could find **no public licence**
(GitHub search: one copy with `license: null`; motionuikit.com unreachable).
- ✅ If you bought/have rights that permit public redistribution: tell me the source/terms,
  I add the attribution to README Credits + file header, blocker done.
- ❌ If not permitted: say so and I rework the hero into our own design (tokens/primitives
  in `components/ui/primitives.tsx` are ours and stay) before any public push.

## 2. Create the public GitHub repo and push (5 min)
Create an empty **public** repo named `upatu-pool`, then:
```powershell
cd C:\Users\Dravel\Music\upatu-pool
git remote add origin https://github.com/<your-user>/upatu-pool.git
git push -u origin master
git ls-remote https://github.com/<your-user>/upatu-pool.git   # must print a hash, no auth prompt
```
CI (`.github/workflows/ci.yml`) runs on push — check the Actions tab is green.

## 3. Host the frontend (5 min)
Drag `apps/web` onto Netlify Drop (or import the repo in Vercel):
- Build command: `npm run build` · Publish dir: `apps/web/dist` · Node 24
- Env: `VITE_GNO_RPC=https://rpc.latest.testnets.gno.land:443`
  `VITE_REALM_PATH=gno.land/r/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/upatu/v3`
Paste the URL into `submission/DORAHACKS_FORM.md` + README "Live links".

## 4. Record the demo video (15 min)
Follow `submission/VIDEO_SCRIPT.md` exactly (≤3 min, live testnet, one take if rehearsed).
Prepare: Adena on Onyx + faucet funds; second wallet ready; gnoweb tab open.
Paste the video URL into the form + README.

## 5. Submit (10 min)
Copy fields from `submission/DORAHACKS_FORM.md` into DoraHacks. Double-check:
deployment URL loads, repo is public, video plays. Submit before **2026-12-18 01:00 UTC**.
If you win: KYC by **2026-12-22**.

## Optional / later
- **Default-path evidence (after 2026-12-09 ~23:00 EAT):** demo circle #1 (v3) round-2 deadline passes (bob does not contribute); close it:
  `gnokey maketx call -pkgpath gno.land/r/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/upatu/v3 -func CloseRound -args 1 -gas-fee 10000ugnot -gas-wanted 10000000 -chainid onyx-1 -remote https://rpc.latest.testnets.gno.land:443 <your-funded-key>`
  Then record the tx hash in `docs/dev/FINAL_CHECK.md` (the agent can also do this via gnomcp on request).
- Mainnet deploy after the hackathon: same addpkg flow on `gnoland-1` with a funded mainnet key.
