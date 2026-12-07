# Redesign Plan — Zeus reference (light, red/blue) — presentation only

Reference: operator-pasted Shuffle "Zeus" section (navbar + hero + mobile drawer).
Tokens per task spec Section 3; where spec and snippet disagree, snippet wins.

## Font check (Section 3 requirement)
- The reference's Tailwind config / stylesheet was **not** provided, and no
  `font-heading` definition exists in this repo (Tailwind v4, no config file).
- Per spec: do **not** guess silently. Temporary placeholder = system sans stack,
  flagged with `TODO(font)` in `apps/web/src/index.css` (`--font-heading`).
- **Operator action requested:** provide the template's font names (or its
  `tailwind.config.js`) so `--font-heading` and the body stack can be set exactly.
  Until then this is the single known deviation (see REDESIGN_REPORT.md).

## Frontend inventory (before this redesign)
- **Framework:** Vite + React 19 + TypeScript (strict), single-page app, no router.
- **Styling:** Tailwind CSS v4 via `@tailwindcss/vite` (CSS-first `@theme`, no
  tailwind.config.js, no component library — all markup is hand-written JSX).
- **Entry:** `index.html` → `src/main.tsx` → `src/App.tsx`; tokens/overrides in
  `src/index.css`.
- **Pages/routes:** one route (`/`). Sections: navbar, hero (stats), demo-identity
  picker, circles board, circle detail + create-circle form, how-it-works,
  on-chain read panel, activity/ledger, footer.
- **Shared components today:** `Avatar`, `Star`, `LogoMark` inside `App.tsx`;
  logic isolated in `src/lib/pool.ts` (state machine) and `src/lib/chain.ts`
  (RPC/Adena detection) — **both untouched by this redesign**.
- **Previous redesign (superseded):** dark Nightsable-style system (commit 4d8718d).
  This task's reference replaces it; dark classes are removed.

## Token mapping (old → new, exact spec classes, no hex in components)
- Primary buttons (Contribute / Release pot / Create / Read from chain):
  `inline-block px-6 py-4 text-sm font-medium leading-normal bg-red-400 hover:bg-red-300 text-white rounded transition duration-200`
- Secondary/outline (Join circle / Download ledger / hero "How it works"):
  `... hover:text-gray-700 rounded border` (same padding/type)
- Soft (navbar CTA): `bg-red-50 hover:bg-red-100 text-red-500`; drawer CTA text `red-300`, `font-semibold`
- Eyebrow: `font-semibold text-xs text-blue-400`; hero heading:
  `mt-8 mb-6 lg:mb-12 text-4xl lg:text-5xl font-semibold font-heading`
- Lead: wrapper `max-w-lg mb-6 lg:mb-12`, text `text-xl text-gray-500`
- Navbar: `flex justify-between items-center py-8 px-4 xl:px-10`; desktop list
  `hidden lg:flex lg:ml-auto lg:mr-12 lg:items-center lg:w-auto lg:space-x-12`
- Drawer: `w-5/6 max-w-sm`, backdrop `bg-gray-800 opacity-25`,
  panel `bg-white border-r`, link `block p-4 text-sm font-medium text-gray-900 hover:bg-gray-50 rounded`
- Inputs: `border rounded px-4 py-3 text-sm`, `focus:outline-none focus:border-red-400`
- Cards: `bg-white border rounded p-6`, **no shadows**, radius `rounded` everywhere
- Alpine → React: `mobileNavOpen` via `useState`; `:class` → conditional className;
  drawer closes on backdrop click, X click, and any drawer-link click.

## Migration steps (small commits)
1. This plan.
2. Tokens + primitives: `index.css` (`--font-heading` TODO placeholder),
   `src/components/ui.tsx` (`Button` ×3 variants, `TextField`, `Card`).
3. Layout shell + pages in `App.tsx`: Navbar, MobileDrawer, Hero, then sections
   (actor picker, circles, detail/form, how, chain panel, ledger, footer) —
   markup/classes only; all state, handlers, IDs and logic unchanged.
4. Verification + `REDESIGN_REPORT.md` (build, flows, drawer, responsive classes,
   screenshots at desktop width; note viewport limits).

## Out of scope
Copy changes (app copy kept), new routes/components beyond primitives, Alpine.js,
new assets (decorative dot slots stay empty per spec §4), font loading until the
operator supplies font names.
