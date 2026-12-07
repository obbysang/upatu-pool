# Syntra Integration — Phase 0 audit + plan

## Phase 0 findings (before writing code)
- **Framework:** Vite + React 19 + TypeScript (strict), single-page app, no router.
  Entry `index.html` → `src/main.tsx` → `src/App.tsx` (one monolith: navbar/hero is
  inside App; sections: hero+stats, demo-identity picker, circles board, circle
  detail + create form, how-it-works, on-chain panel, ledger, footer).
- **Tailwind:** v4 already (`@tailwindcss/vite`, CSS-first `@theme`) — the Syntra
  component's v4-only syntax (`text-(color:…)`, `max-w-360`, `h-13`, `@container`)
  works as-is. No upgrade needed.
- **shadcn:** not initialised (no `components.json`, no `@/` alias, no `lib/utils`).
  Rather than running the full shadcn CLI (it would scaffold its own component set
  and config unrelated to this hero), the pieces the component actually needs were
  created directly, which is what the CLI would produce for this purpose:
  - `@` → `src/` alias (vite `resolve.alias` + tsconfig `paths`)
  - `src/lib/utils.ts` with `cn` (clsx + tailwind-merge) — the quoted
    `import { cn } from 'cn'` is fixed to `@/lib/utils`; no `cn` npm package.
  - `src/components/ui/` folder created (shadcn convention) for `syntra-hero.tsx`
    and primitives. The previous Zeus `src/components/ui.tsx` file is removed in
    the migration step (name conflict with the folder).
- **Dependencies installed:** `motion` (provides `motion/react`), `lucide-react`,
  `clsx`, `tailwind-merge`.
- **Font:** Onest 400/500/600 loaded via Google Fonts `<link>` in `index.html`
  (the component's `GOOGLE_FONTS_URL` const is unused, per Phase 1.4 for non-Next).
- **Logic untouched:** `src/lib/pool.ts`, `src/lib/chain.ts`, realm, indexer.

## Content mapping (operator's bracketed context was unfilled — filled from the app)
- Mark/wordmark: four-leaf mark kept (no LOGO_SVG supplied), wordmark "upatu pool".
- Eyebrow: "Rotating savings circles, on-chain"
- Headline: "Save together." / "Get paid in turn." / "Every payment" + accent "verified."
- Body: "Create a circle, invite your members, and let a Gno realm hold the roster, contributions and payout queue — so everyone can verify every round."
- CTAs: primary "Start a circle" → #circles; secondary "See how it works" → #how
- Nav: Circles #circles · How it works #how · On-chain state #chain · Ledger #ledger; Log in → #circles; Get Started → #circles
- Metrics (real, provable): 4 · On-chain functions (Workflow) · 100% · Funded before payout (ShieldCheck) · 50 · Max members per circle (Users)
- Stages (bottom→top, #3 main): Circle Setup · Member Contributions · **Realm Verification (main)** · Payout Release · Treasurer Records — with Upatu items; `apps: []` (no third-party brand integrations to show; Phase 2 allows omission, so the 13 brand-logo SVGs are not carried over)

## Steps
0. This audit + setup (deps, alias, cn, font, tokens).
1. `src/components/ui/syntra-hero.tsx` — verbatim structure/CSS/geometry/motion,
   markdown escapes cleaned, `cn` import fixed, content swapped per above,
   `FlipLabel` exported for primitives (no visual change), brand aria-labels
   updated to Upatu Pool, nav hrefs wired to real section ids.
2. Primitives in `src/components/ui/primitives.tsx` (FlipButton, GlassCard,
   Eyebrow, SectionHeading) + `@theme` n3 tokens in `index.css`.
3. App.tsx rebuilt: Syntra navbar/hero on top, every section below re-expressed
   in the same tokens/primitives; all handlers/ids/logic preserved.
4. Verify (build, flows, drawer, hover-explode, breakpoints, reduced-motion)
   + SYNTRA_REPORT in REDESIGN_REPORT.md update.
