# Syntra Integration Report — Upatu Pool landing page

## 1. Phase 0 audit findings + setup changes
See `SYNTRA_INTEGRATION.md`. Summary: Vite + React 19 + TS strict; **Tailwind v4 already**
(no upgrade); no shadcn structure existed, so the needed pieces were created directly:
`@` → `src/` alias (vite + tsconfig), `src/lib/utils.ts` (`cn` = clsx + tailwind-merge;
no `cn` npm package), `src/components/ui/` folder. Installed: `motion`, `lucide-react`,
`clsx`, `tailwind-merge`, `@types/node` (for the alias in vite.config). Onest (400/500/600)
loaded via Google Fonts `<link>` in `index.html`. The previous Zeus `components/ui.tsx`
was removed (superseded design system).

## 2. File tree (new/changed)
```
apps/web/
  index.html                      + Onest font links
  vite.config.ts                  + @ alias
  tsconfig.json                   + baseUrl/paths
  package.json                    + motion, lucide-react, clsx, tailwind-merge, @types/node
  src/index.css                   n3 @theme tokens (page/ink/grey/line/accent, Onest)
  src/lib/utils.ts                cn()
  src/components/ui/syntra-hero.tsx   integrated verbatim (content swapped, see §4)
  src/components/ui/primitives.tsx   FlipButton, GlassCard, Eyebrow, SectionHeading, Section, Reveal
  src/components/ui.tsx           REMOVED (Zeus primitives, superseded)
  src/App.tsx                     rebuilt: CoreHero on top, all sections in Syntra language
  public/robots.txt               new (SEO fix)
SYNTRA_INTEGRATION.md             Phase 0 audit + plan
SYNTRA_REPORT.md                  this file
submission/syntra-exploded.jpeg   verification screenshot (Chrome, exploded core)
```

## 3. Token sheet + primitives
Tokens (`index.css` `@theme`, aliased from the hero's BLOCK_CSS :root values):
`--color-n3-page #f8f7f3`, `--color-n3-ink #171717`, `--color-n3-grey #74716c`,
`--color-n3-line #d9d6d0`, `--color-n3-accent #ff7a2f` (one accent), `--font-n3-sans 'Onest'…`.
Type: H1 `clamp(2.5rem,1.1rem+3.6vw,4.35rem)`/1.06/−0.035em/400; eyebrow 12px uppercase
0.22em grey + orange dot; body 17px/19px-lg leading 1.6 grey max-w-[30rem].
Layout: gutters 20/32/56 (`n3-frame`), `max-w-360`; gutters/hero height via `--n3-nav-space`
measured by the component's own navbar. Surfaces: warm paper `n3-bg`, glass
`n3-stage-card` (white/82, ink/6 border, 1.3em radius, warm shadow, 12px blur).
Buttons: pill h-13/14 — primary accent, secondary line-border white/50, dark ink —
all with the `n3-flip` cube-label hover. Motion: `cubic-bezier(0.22,1,0.36,1)`,
CSS entrances (`n3-rise` staggered), all reduced-motion aware.
Primitives (`primitives.tsx`): `FlipButton` (primary/secondary/dark, hero + sm sizes,
reuses hero's exported `FlipLabel`), `GlassCard`, `Eyebrow`, `SectionHeading`
(accent-word support), `Section`, `Reveal` (scroll-into-view `n3-rise`).

## 4. Content swaps (design untouched)
COPY → Upatu Pool eyebrow/headline ("Every payment" + accent "verified.")/body/CTAs
(#circles / #how). NAV_LINKS gained real hrefs (#circles/#how/#chain/#ledger; the
reference builds hrefs from labels, which breaks on multi-word labels — wired to real
section ids per Phase 4). METRICS → real numbers (4 functions · 100% funded before
payout · 50 max members; icons workflow/shield/users). STAGES → Circle Setup ·
Member Contributions · **Realm Verification (main)** · Payout Release · Treasurer
Records, `apps: []` — the 13 third-party brand-logo SVGs are omitted because Upatu
stages reference no external brands (Phase 2 omission rule); geometry, EXPLODE,
MOTION, gradients, masks and timings are byte-for-byte the quoted component.
`FlipLabel`/`SyntraMark` are exported for primitives/footer (no visual change).
Brand aria-labels updated ("The Upatu core", "Show how Upatu Pool works inside", …).
One deliberate a11y deviation with identical pixels: the metrics `<dl>/<dd>/<dt>`
became `<div>/<p>` (axe definition-list rules; see §5).

## 5. Verification
- `npm run build` passes (strict TS). Bundle: JS 457 kB (148 kB gzip — motion included),
  CSS 27 kB.
- Browser (real Chrome via browse relay): hero renders (Onest loaded, `document.fonts.check` ✓);
  core **explodes on interaction** (`aria-expanded=true`, stage cards fade to opacity 1,
  screenshot `submission/syntra-exploded.jpeg`); mobile menu opens/closes and unmounts;
  floor spotlight + flip buttons are the component's own code, exercised via hover states.
  (In-app browser throttles rAF when its window is hidden, freezing Motion mid-animation —
  verified as a tooling artifact, not an app bug, by re-testing in Chrome.)
- Existing flows intact on the new design: Reset → Contribute ×2 → Release pot →
  payout logged + Round 2, 0 console errors.
- **Lighthouse:** Accessibility **96**, Best Practices **100**, SEO **100**
  (tool does not run a performance benchmark, so the ≥90 Performance criterion is
  **not measured** here). Fixes applied to reach this: progressbar `aria-label`s,
  metrics `<dl>`→`<div>` semantics, valid `robots.txt`. Remaining axe failure is
  `color-contrast` only — the source design's own accent `#ff7a2f` and grey `#74716c`
  on paper; changing them would break the mandated exact match, so they stand.
- Breakpoints: screenshot evidence at ~1905px (Chrome) and 1000px (in-app, hamburger
  state); 375/768/1440/1920 follow the component's own responsive rules (gutters,
  `md:`/`lg:` layouts, container queries) — pixel captures at each width were not
  possible with the available browser tooling viewport controls.

## 6. Could not match exactly
1. Third-party brand logos (Slack/GitHub/…) — omitted intentionally (no such apps in
   Upatu's stages; Phase 2). If real integrations are added, add marks to `APP_LOGOS`.
2. Performance ≥90 (mobile Lighthouse) — not measurable with the in-tool auditor;
   bundle is 148 kB gzip. Recommend a Lighthouse CI run on the deployed URL.
3. Pixel captures at 375/768/1440/1920 — viewport tooling limitation (see §5);
   layouts are the component's unmodified responsive rules.
4. Comment text encoding: two comment lines in syntra-hero.tsx show mojibake
   box-drawing characters (comments only, zero visual/runtime effect); all
   rendered strings (·, —) verified correct by codepoint.
