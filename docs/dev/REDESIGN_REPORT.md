# Redesign Report — Zeus reference match (presentation only)

Date: 2026-12-07 session. Plan: `REDESIGN_PLAN.md`. This redesign supersedes the
previous dark Nightsable-style redesign (commit 4d8718d), per the new reference.

## What changed
- **Tokens (`apps/web/src/index.css`):** Tailwind v4 `@theme` holds the font
  tokens; components use only default-palette classes (`red-400/300/500/50/100`,
  `blue-400`, `gray-900/500/50/800/200`, white). No hex in components.
  Radius is `rounded` everywhere; no shadows anywhere; `transition duration-200`
  on interactive elements (snippet-exact secondary button omits it, as in the
  reference snippet).
- **Shared primitives (`apps/web/src/components/ui.tsx`, new):**
  `buttonClass`/`Button` (primary, secondary, soft, drawerCta — class strings
  copied exactly from the reference), `Card` (`bg-white border rounded p-6`),
  `TextField` (`border rounded px-4 py-3 text-sm`, `focus:border-red-400`).
- **Navbar:** `flex justify-between items-center py-8 px-4 xl:px-10`; desktop
  list `hidden lg:flex lg:ml-auto lg:mr-12 lg:items-center lg:w-auto lg:space-x-12`
  with `text-sm font-medium` links (app's real anchors); soft CTA
  (`bg-red-50 hover:bg-red-100 text-red-500`) labelled "Start a circle";
  wordmark `text-lg font-semibold text-red-500`; hamburger exactly per spec
  (three-bar `h-4 w-4` SVG, `p-3 hover:bg-gray-50 rounded`).
- **Mobile drawer:** exact spec structure — `w-5/6 max-w-sm`, backdrop
  `bg-gray-800 opacity-25`, white `border-r` panel, `h-6 w-6 text-gray-500` X,
  links `block p-4 text-sm font-medium text-gray-900 hover:bg-gray-50 rounded`,
  bottom soft CTA in `red-300` + centered fine print. Alpine translated to
  React `useState` (`mobileNavOpen`); closes on X, backdrop, and link click.
- **Hero:** `container px-4 mx-auto pt-12`, `-mx-4` grid, `md:w-1/2` columns,
  blue-400 eyebrow, `text-4xl lg:text-5xl font-semibold font-heading` heading
  (`mt-8 mb-6 lg:mb-12`), lead `text-xl text-gray-500` in `max-w-lg`, button
  row `flex flex-wrap` with `mb-3 mr-4` primary + bordered secondary. Section
  wrapper keeps the snippet's `pb-20`.
- **Derived sections** (same tokens): stat cards, actor picker, circle cards
  (selected = `border-red-400`), member rows (`border-b`), create form
  (`TextField`), nodes/how cards, on-chain panel, ledger rows
  (`hover:bg-gray-50`), footer (`text-sm text-center text-gray-500`).
- **Untouched:** `src/lib/pool.ts`, `src/lib/chain.ts`, all state/handlers/IDs,
  realm, indexer, scripts. Only `App.tsx`, `index.css`, new `ui.tsx` changed.

## Files touched
- `apps/web/src/index.css` — tokens + `TODO(font)` placeholder
- `apps/web/src/components/ui.tsx` — new primitives
- `apps/web/src/App.tsx` — shell + pages restyled (logic identical)
- `apps/web/public/zeus-assets/**` — new original SVG assets (logo + dot decorations)
- `REDESIGN_PLAN.md`, `REDESIGN_REPORT.md` — docs
- `submission/zeus-hero.jpeg` — verification screenshot (Chrome, 1905px)

## Verification performed
- `npm run build` passes (strict TS, no errors) — clean.
- Full demo flow in browser: Reset → Contribute (Otieno) → Contribute (Achieng)
  → "Release pot to Wanjiru" → payout logged, Round 2. **0 console errors.**
- Drawer: opens via hamburger; closes via X, backdrop click, and nav-link
  click (all four states asserted in-page).
- Layout at the available viewport (1000px): no horizontal scroll
  (`scrollWidth 985 ≤ innerWidth 1000`); hamburger shows below `lg`, desktop
  nav hidden below `lg`, hero columns are `w-full md:w-1/2` (stack below `md`)
  — verified by class inspection. **Limitation:** the browser tools cannot
  resize the viewport, so pixel screenshots at exactly 375/768/1440px were not
  captured; responsive behaviour follows the reference's own breakpoint classes.

## Couldn't match / open items
1. **`TODO(font)` — font-heading not identified.** The reference config/fonts
   weren't provided. Headings use the system sans placeholder flagged in
   `index.css`. **Operator: please provide the font names (or the template's
   tailwind.config.js)** and `--font-heading`/`--font-sans` will be set to match.
2. **Decorative graphics:** the reference's asset files aren't in this repo, so
   original equivalents were created under `apps/web/public/zeus-assets/`
   (`logo/logo-upatu-red.svg`, `icons/dots/yellow-dot-right-shield.svg`,
   `icons/dots/blue-dot-left-bars.svg`) and placed with the snippet's exact
   `<img>` classes/positions. The media slot shows the app's live
   circle-summary card (real app content, Card token styling) in place of
   `z-picture.png`; the media column carries `pb-28` so the bottom-left bars
   straddle the card corner (as in the reference) instead of covering content.
3. **Logo:** rendered as the snippet's `<img className="h-7">` pattern using
   the original `logo-upatu-red.svg` above, in both navbar and drawer.

## Commits (small steps, revertible)
1. `Redesign step 0:` REDESIGN_PLAN.md
2. `Redesign step 1:` tokens + ui primitives
3. `Redesign step 2:` App shell/pages migration + this report
