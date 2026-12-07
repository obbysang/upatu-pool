// Pure state machine mirroring realm/upatu.gno 1:1.
// The realm is the source of truth on-chain; this local ledger exists so the
// demo path works instantly in a browser without a wallet. The UI labels it
// "Local demo" at all times - it never claims to be live chain state.

export interface Persona {
  id: string;
  name: string;
  address: string; // clearly-labelled demo identity, not a real wallet
  color: string;
}

export const PERSONAS: Persona[] = [
  { id: 'wanjiru', name: 'Wanjiru', address: 'demo…wanj1', color: 'bg-orange-600' },
  { id: 'otieno', name: 'Otieno', address: 'demo…otie2', color: 'bg-emerald-600' },
  { id: 'achieng', name: 'Achieng', address: 'demo…achi3', color: 'bg-sky-600' },
  { id: 'kamau', name: 'Kamau', address: 'demo…kama4', color: 'bg-violet-600' },
  { id: 'muthoni', name: 'Muthoni', address: 'demo…muth5', color: 'bg-rose-600' },
  { id: 'baraka', name: 'Baraka', address: 'demo…bara6', color: 'bg-amber-600' },
];

export interface Circle {
  id: number;
  name: string;
  creatorId: string;
  contributionUgnot: number;
  maxMembers: number;
  memberIds: string[]; // payout queue order
  contributed: boolean[]; // parallel to memberIds, current round
  roundPotUgnot: number;
  round: number;
  payoutIndex: number;
  totalPaidOutUgnot: number;
  active: boolean;
}

export type EventType = 'created' | 'joined' | 'contributed' | 'payout';

export interface ActivityEvent {
  id: number;
  circleId: number;
  type: EventType;
  actorId: string;
  amountUgnot: number;
  at: string; // ISO string (display only in demo mode)
}

export interface PoolState {
  circles: Circle[];
  events: ActivityEvent[];
  nextCircleId: number;
  nextEventId: number;
}

export const UGNOT_PER_GNOT = 1_000_000;

export function formatGnot(ugnot: number): string {
  const g = ugnot / UGNOT_PER_GNOT;
  return Number.isInteger(g) ? `${g} GNOT` : `${g.toFixed(6).replace(/0+$/, '').replace(/\.$/, '')} GNOT`;
}

export function personaById(id: string): Persona {
  return PERSONAS.find((p) => p.id === id) ?? PERSONAS[0];
}

function findCircle(state: PoolState, circleId: number): Circle {
  const c = state.circles.find((x) => x.id === circleId);
  if (!c) throw new Error('Circle not found.');
  return c;
}

function log(state: PoolState, type: EventType, circleId: number, actorId: string, amountUgnot: number) {
  state.events.unshift({
    id: state.nextEventId++,
    circleId,
    type,
    actorId,
    amountUgnot,
    at: new Date().toISOString(),
  });
  state.events = state.events.slice(0, 80);
}

export function seedState(): PoolState {
  const s: PoolState = { circles: [], events: [], nextCircleId: 1, nextEventId: 1 };
  const c = createCircle(s, {
    name: 'Nakuru Market Women 03',
    creatorId: 'wanjiru',
    contributionUgnot: 1 * UGNOT_PER_GNOT,
    maxMembers: 6,
  }, { quiet: true });
  joinCircle(s, c.id, 'otieno');
  joinCircle(s, c.id, 'achieng');
  contribute(s, c.id, 'wanjiru');
  return s;
}

// Mirrors CreateCircle in upatu.gno
export function createCircle(
  state: PoolState,
  input: { name: string; creatorId: string; contributionUgnot: number; maxMembers: number },
  opts: { quiet?: boolean } = {},
): Circle {
  const name = input.name.trim();
  if (!name) throw new Error('Circle name is empty.');
  if (name.length > 64) throw new Error('Circle name too long (max 64).');
  if (input.contributionUgnot <= 0) throw new Error('Contribution must be positive.');
  if (input.maxMembers < 2 || input.maxMembers > 50) throw new Error('Max members must be between 2 and 50.');
  const circle: Circle = {
    id: state.nextCircleId++,
    name,
    creatorId: input.creatorId,
    contributionUgnot: input.contributionUgnot,
    maxMembers: input.maxMembers,
    memberIds: [input.creatorId],
    contributed: [false],
    roundPotUgnot: 0,
    round: 1,
    payoutIndex: 0,
    totalPaidOutUgnot: 0,
    active: true,
  };
  state.circles.push(circle);
  if (!opts.quiet) log(state, 'created', circle.id, input.creatorId, 0);
  return circle;
}

// Mirrors JoinCircle in upatu.gno
export function joinCircle(state: PoolState, circleId: number, personId: string) {
  const c = findCircle(state, circleId);
  if (!c.active) throw new Error('Circle is closed.');
  if (c.memberIds.includes(personId)) throw new Error(`${personaById(personId).name} is already a member.`);
  if (c.memberIds.length >= c.maxMembers) throw new Error('Circle is full.');
  c.memberIds.push(personId);
  c.contributed.push(false);
  log(state, 'joined', circleId, personId, 0);
}

// Mirrors Contribute in upatu.gno (amount = fixed share; chain also checks ugnot sent)
export function contribute(state: PoolState, circleId: number, personId: string) {
  const c = findCircle(state, circleId);
  if (!c.active) throw new Error('Circle is closed.');
  const idx = c.memberIds.indexOf(personId);
  if (idx < 0) throw new Error(`${personaById(personId).name} is not a member of this circle.`);
  if (c.contributed[idx]) throw new Error('Already contributed this round.');
  c.contributed[idx] = true;
  c.roundPotUgnot += c.contributionUgnot;
  log(state, 'contributed', circleId, personId, c.contributionUgnot);
}

export function nextRecipient(c: Circle): Persona {
  return personaById(c.memberIds[c.payoutIndex % c.memberIds.length]);
}

export function isFullyFunded(c: Circle): boolean {
  return c.memberIds.length > 0 && c.contributed.every(Boolean);
}

// Mirrors Payout in upatu.gno
export function payout(state: PoolState, circleId: number, actorId: string) {
  const c = findCircle(state, circleId);
  if (!c.active) throw new Error('Circle is closed.');
  if (c.memberIds.length === 0) throw new Error('Circle has no members.');
  if (!isFullyFunded(c)) throw new Error('Not all members have contributed this round.');
  const recipient = nextRecipient(c);
  const pot = c.roundPotUgnot;
  c.totalPaidOutUgnot += pot;
  c.roundPotUgnot = 0;
  c.contributed = c.contributed.map(() => false);
  c.payoutIndex += 1;
  log(state, 'payout', circleId, recipient.id, pot);
  c.round += 1;
  return { recipient, pot, triggeredBy: actorId };
}
