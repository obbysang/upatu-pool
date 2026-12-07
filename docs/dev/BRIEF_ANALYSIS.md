# Brief Analysis — Gnome Tavern Hackathon

Source: hackathon brief pasted by operator (DoraHacks-hosted, organized by GnoLand (BVI) Limited).
Docs verified 2026-12-07 against docs.gno.land (getting-started, networks, stdlibs, realms, minisocial tutorial, query-state API).

## Event facts
- Name: Gnome Tavern (Gno.land builders hackathon)
- Organizer: GnoLand (BVI) Limited; host platform DoraHacks (host only, not sponsor)
- Submissions open: 2026-11-23 01:00 UTC · Close: 2026-12-18 01:00 UTC
- Judging: Dec 18–21 · Winners announced Dec 21 · KYC deadline Dec 22, 2026 · Prizes paid Dec 23–24
- Prize pool: $40,000 in GNOT (or USDC where legally required)
  - 1st: $2,000 · 2nd: $1,000 · 14× Builder Awards: $500 = $10,000 upfront
  - Retention pool up to $30,000: winners can earn up to 1× prize at month 3 + 2× at month 6
    (requires: live on mainnet, monthly releases/deployments, 50→100 unique addresses,
     500→1,500 direct realm-calling txs, 20→50 MAU, ≥1 external adoption, 200→500 community,
     ≥2 public updates/month; team-funded wallets excluded)

## Judging criteria (verbatim weights)
- Technical quality 40% — correct, clear code that works as described in the deployment
- User appeal 20% — something people would want to use/share, clear polished experience
- Creativity 20% — original idea or fresh take on what can be built on Gno.land
- Docs and demo 20% — clear README + demo clearly showing what the product does

## Mandatory submission requirements
1. Live deployment on Gno.land testnet + deployment link
2. Public code repository
3. Genuine Gno component (realm or package)
4. README explaining project + how to use
5. Demo video showing it working
6. Short description

## Disqualifiers / hard constraints
- No design mockups/slides/concepts only; no undeployed code; no project without a real Gno component
- **Project name may NOT use the "Gno" prefix or imply official Gno.land connection** → disqualification risk
- Duplicate/copied/mass-generated entries disqualified; plagiarism/manipulated usage numbers disqualified
- Pseudonymous OK; KYC (identity + W-9/W-8BEN) only for winners before payout
- Each project: one upfront prize only. Teams may submit multiple distinct projects.
- You keep full IP ownership (no equity/assignment/exclusivity)

## Network facts (verified from docs)
- Current testnet: Onyx, chain-id `onyx-1`, RPC `https://rpc.latest.testnets.gno.land:443` (alias → Onyx)
- Mainnet: `gnoland-1`, `https://rpc.gno.land:443`
- Testnet deploy: `gnokey maketx addpkg -pkgpath gno.land/r/<your-g1addr>/<realm> -pkgdir . ...`
- Realm namespace: address-based `gno.land/r/<g1…>/…` needs no registration; only owner can deploy there
- Faucet: https://faucet.gno.land (rate-limited per address)
- Local dev: `gnodev .` (hot reload, auto-funded keys, gnoweb at localhost:8888)
- Read-only queries: `vm/qrender`, `vm/qeval`, `vm/qeval_json`, `vm/qpkg_json` via ABCIQuery

## What sponsors want to see
- Realms that keep working on mainnet with real users (retention criteria are the tell)
- Deep, correct Gno: crossing functions, banker coin handling, events, Render()
- Adoption by other projects (composability) is explicitly rewarded at retention checkpoints
- Projects started before the program are eligible if they meet all requirements

## Prize-stacking map
Single-track event (no separate bounties). One project = one upfront prize max.
Strategy: pick one narrow realm, polish the demo path, aim at Builder Award tier with
1st/2nd upside via creativity + retention-ready metrics (repeat txs from real users).

## Environment facts (this machine, verified)
- Node v24 / npm 11 / Python 3.14 / git available on Windows host
- WSL Ubuntu present → Gno toolchain **successfully installed via WSL**: gno v1.8.1, gnokey, gnodev
- Chrome browse relay: paired but offline at first check (retry; fallback = webfetch + in-app browser)
- Frontend reference: shuffle.dev/components (Tailwind/React component patterns; we build original code in that style, no copied Shuffle assets)
