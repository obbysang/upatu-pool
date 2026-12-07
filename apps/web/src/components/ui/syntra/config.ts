// ───── components/motionuikit/sections/syntra/config.ts ─────
// The dials: everything a designer is likely to tune lives here, in plain units.
// Content swapped for Upatu Pool (see SYNTRA_INTEGRATION.md); geometry/timings untouched.

export const EASE = [0.22, 1, 0.36, 1] as const

export const COPY = {
  eyebrow: 'Rotating savings circles, on-chain',
  headline: ['Save together.', 'Get paid in turn.', 'Every payment'],
  accentWord: 'verified.',
  body: 'Create a circle, invite your members, and let a Gno realm hold the roster, contributions and payout queue — so everyone can verify every round.',
  primaryCta: 'Start a circle',
  secondaryCta: 'See how it works'
}

export const NAV_LINKS = [
  { label: 'Circles', href: '#circles' },
  { label: 'How it works', href: '#how' },
  { label: 'On-chain state', href: '#chain' },
  { label: 'Ledger', href: '#ledger' }
]

export const METRICS = [
  { value: '4', label: 'On-chain functions', icon: 'workflow' },
  { value: '100%', label: 'Funded before payout', icon: 'shield' },
  { value: '50', label: 'Max members per circle', icon: 'users' }
] as const

export const MOTION = {
  // Vertical drift of the core, in px of the 1000-unit artboard. Larger = more bob.
  floatDistance: 10,

  // Seconds for one float cycle. Larger = calmer.
  floatSeconds: 6.5,

  // Maximum tilt of the core toward the cursor, in degrees. Keep under ~4.
  tiltDegrees: 3.5,

  // How far the rings and dots slide against the core, in px. 0 = no depth.
  ringParallax: 12,
  backdropParallax: 5,

  // Seconds for one lap of the inner (clockwise) and outer (counter-clockwise) orbit. Larger = stiller.
  orbitSeconds: [70, 95],

  // How visible the orbits and their beads stay while the stack is open. 0 = gone, 1 = unchanged.
  orbitOpenOpacity: 0.15
}

export const ARTBOARD = 1000

/**
 * The exploded view: bottom to top: data enters at the bottom plate and leaves as outcomes at the top. Each stage
 * names the apps shown on its card (see stage-card-body.tsx) and its own icon.
 * Upatu Pool stages have no third-party app integrations, so `apps` is empty (omitted per Phase 2).
 */
export const STAGES = [
  {
    title: 'Circle Setup',
    items: ['Fixed share', 'Member seats', 'Payout queue'],
    apps: [],
    icon: 'sources',
    side: 'right'
  },
  {
    title: 'Member Contributions',
    items: ['Join circle', 'Pay your share', 'Every round'],
    apps: [],
    icon: 'context',
    side: 'left'
  },
  {
    title: 'Realm Verification',
    items: ['Exact ugnot check', 'Queue guard', 'Chain events'],
    apps: [],
    side: 'right',
    main: true
  },
  {
    title: 'Payout Release',
    items: ['Full pot', 'Next in queue', 'Round advances'],
    apps: [],
    icon: 'automation',
    side: 'left'
  },
  {
    title: 'Treasurer Records',
    items: ['Ledger export', 'Indexer report', 'Public roster'],
    apps: [],
    icon: 'outcomes',
    side: 'right'
  }
] as const

export type Stage = (typeof STAGES)[number]

// The AI layer is the main one: its card carries a "Main layer" tag and its apps on a row of their own.
export const isMain = (stage: Stage) => 'main' in stage && stage.main

export const EXPLODE = {
  // Spring that drives the whole reveal. Lower stiffness = slower, softer; higher damping = less settle.
  spring: { stiffness: 105, damping: 25, mass: 1 },

  // Distance between neighbouring plates once apart, in artboard units. Larger = a taller stack.
  gap: 94,

  // How far the AI plate rides above the rest of the stack, in artboard units.
  aiLift: 12,

  // Height of the top plate's face when apart. Raise to move the whole stack down.
  topPlateY: 230,

  // Later plates start a beat behind the AI plate. 0 = all move together; ~0.1 = a clear ripple.
  stagger: 0.05,

  /**
   * Size of each plate when apart, bottom to top, as a fraction of its stacked size.
   * Chosen so every plate's corner sits about the same distance from the centre, which gives
   * every card-to-plate connector the same length. Kept under 1 at the bottom so they clear the cards.
   */
  scales: [0.63, 0.62, 0.7, 1.07, 1.06]
}

/**
 * The stage cards, positioned in percentages of the visual's width per side. The inner edge
 * (edge + width) must clear the opened plates' corners (see EXPLODE.scales); a negative edge
 * overhangs the visual, which only the left side has room for, so it holds the longest title.
 */
export const STAGE_CARDS = {
  left: { edge: -2, width: 31 },
  right: { edge: 0, width: 29 },

  /**
   * Cards only show while the stack is open. They start this many px toward the core and ease
   * out to this many px past their spot.
   */
  restInset: 10,
  outward: 2,

  // Seconds for a bead to run from a card to its plate while the stack is open.
  beadSeconds: 1.6
}


