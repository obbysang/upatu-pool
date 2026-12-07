// Pure state machine mirroring realm r/upatu/upatu.gno (v2) 1:1.
// The realm is the source of truth on-chain; this local ledger exists so the
// demo path works instantly in a browser without a wallet ("Sandbox" mode).
// The UI labels it sandbox at all times - it never claims to be live chain state.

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
  { id: 'baraka', name: 'Baraka', address: 'demo…bara6', color: 'bg-amber-600' }
];

export const StateForming = 0;
export const StateActive = 1;
export const StateCompleted = 2;
export const StateCancelled = 3;

export function stateName(state: number): string {
  switch (state) {
    case StateActive:
      return 'Active';
    case StateCompleted:
      return 'Completed';
    case StateCancelled:
      return 'Cancelled';
    default:
      return 'Forming';
  }
}

export interface Circle {
  id: number;
  name: string;
  creatorId: string;
  contributionUgnot: number;
  maxMembers: number;
  depositUgnot: number;
  roundDays: number;
  state: number;
  memberIds: string[]; // payout queue order
  contributed: boolean[]; // parallel to memberIds, current round
  depositPaid: boolean[];
  depositForfeited: boolean[];
  roundPotUgnot: number;
  round: number;
  payoutIndex: number;
  roundDeadlineUnix: number; // 0 while forming
  totalPaidOutUgnot: number;
}

export type EventType = 'created' | 'joined' | 'started' | 'cancelled' | 'contributed' | 'payout' | 'round-closed';

export interface ActivityEvent {
  id: number;
  circleId: number;
  type: EventType;
  actorId: string;
  amountUgnot: number;
  at: string;
}

export interface PoolState {
  circles: Circle[];
  events: ActivityEvent[];
  nextCircleId: number;
  nextEventId: number;
  rep: Record<string, { paidOnTime: number; defaults: number; completed: number }>;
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
    at: new Date().toISOString()
  });
  state.events = state.events.slice(0, 80);
}

function repOf(state: PoolState, personId: string) {
  if (!state.rep[personId]) state.rep[personId] = { paidOnTime: 0, defaults: 0, completed: 0 };
  return state.rep[personId];
}

function nowUnix(): number {
  return Math.floor(Date.now() / 1000);
}

function setDeadline(c: Circle) {
  c.roundDeadlineUnix = nowUnix() + c.roundDays * 86400;
}

function activate(state: PoolState, c: Circle) {
  c.state = StateActive;
  setDeadline(c);
  log(state, 'started', c.id, c.creatorId, 0);
}

function completeCircle(state: PoolState, c: Circle) {
  c.state = StateCompleted;
  for (const m of c.memberIds) repOf(state, m).completed += 1;
}

function advanceRound(state: PoolState, c: Circle) {
  c.contributed = c.contributed.map(() => false);
  c.roundPotUgnot = 0;
  c.payoutIndex += 1;
  if (c.payoutIndex >= c.memberIds.length) {
    completeCircle(state, c);
    return;
  }
  c.round += 1;
  setDeadline(c);
}

export function seedState(): PoolState {
  const s: PoolState = { circles: [], events: [], nextCircleId: 1, nextEventId: 1, rep: {} };
  const c = createCircle(s, {
    name: 'Nakuru Market Women 03',
    creatorId: 'wanjiru',
    contributionUgnot: 1 * UGNOT_PER_GNOT,
    maxMembers: 3,
    depositUgnot: 0,
    roundDays: 7
  });
  joinCircle(s, c.id, 'otieno');
  joinCircle(s, c.id, 'achieng'); // fills the circle -> auto-starts
  contribute(s, c.id, 'wanjiru');
  return s;
}

// Mirrors CreateCircle in upatu.gno (deposit send checked on-chain; sandbox just records it)
export function createCircle(
  state: PoolState,
  input: { name: string; creatorId: string; contributionUgnot: number; maxMembers: number; depositUgnot: number; roundDays: number }
): Circle {
  const name = input.name.trim();
  if (!name) throw new Error('Circle name is empty.');
  if (name.length > 64) throw new Error('Circle name too long (max 64).');
  if (input.contributionUgnot <= 0) throw new Error('Contribution must be positive.');
  if (input.maxMembers < 2 || input.maxMembers > 20) throw new Error('Max members must be between 2 and 20.');
  if (input.depositUgnot < 0) throw new Error('Deposit cannot be negative.');
  if (input.roundDays < 1 || input.roundDays > 365) throw new Error('Round days must be between 1 and 365.');
  const circle: Circle = {
    id: state.nextCircleId++,
    name,
    creatorId: input.creatorId,
    contributionUgnot: input.contributionUgnot,
    maxMembers: input.maxMembers,
    depositUgnot: input.depositUgnot,
    roundDays: input.roundDays,
    state: StateForming,
    memberIds: [input.creatorId],
    contributed: [false],
    depositPaid: [true],
    depositForfeited: [false],
    roundPotUgnot: 0,
    round: 1,
    payoutIndex: 0,
    roundDeadlineUnix: 0,
    totalPaidOutUgnot: 0
  };
  state.circles.push(circle);
  log(state, 'created', circle.id, input.creatorId, 0);
  return circle;
}

// Mirrors JoinCircle in upatu.gno
export function joinCircle(state: PoolState, circleId: number, personId: string) {
  const c = findCircle(state, circleId);
  if (c.state !== StateForming) throw new Error('Circle is not forming (already started or closed).');
  if (c.memberIds.includes(personId)) throw new Error(`${personaById(personId).name} is already a member.`);
  if (c.memberIds.length >= c.maxMembers) throw new Error('Circle is full.');
  c.memberIds.push(personId);
  c.contributed.push(false);
  c.depositPaid.push(true);
  c.depositForfeited.push(false);
  log(state, 'joined', circleId, personId, 0);
  if (c.memberIds.length >= c.maxMembers) activate(state, c);
}

// Mirrors StartCircle in upatu.gno
export function startCircle(state: PoolState, circleId: number, personId: string) {
  const c = findCircle(state, circleId);
  if (personId !== c.creatorId) throw new Error('Only the creator can start the circle.');
  if (c.state !== StateForming) throw new Error('Circle is not forming.');
  if (c.memberIds.length < 2) throw new Error('At least 2 members are needed to start.');
  activate(state, c);
}

// Mirrors CancelCircle in upatu.gno
export function cancelCircle(state: PoolState, circleId: number, personId: string) {
  const c = findCircle(state, circleId);
  if (personId !== c.creatorId) throw new Error('Only the creator can cancel the circle.');
  if (c.state !== StateForming) throw new Error('Only a forming circle can be cancelled.');
  c.state = StateCancelled;
  log(state, 'cancelled', circleId, personId, 0);
}

// Mirrors Contribute in upatu.gno
export function contribute(state: PoolState, circleId: number, personId: string) {
  const c = findCircle(state, circleId);
  if (c.state !== StateActive) throw new Error('Circle is not active.');
  const idx = c.memberIds.indexOf(personId);
  if (idx < 0) throw new Error(`${personaById(personId).name} is not a member of this circle.`);
  if (c.contributed[idx]) throw new Error('Already contributed this round.');
  c.contributed[idx] = true;
  c.roundPotUgnot += c.contributionUgnot;
  if (nowUnix() <= c.roundDeadlineUnix) repOf(state, personId).paidOnTime += 1;
  log(state, 'contributed', circleId, personId, c.contributionUgnot);
}

export function nextRecipient(c: Circle): Persona {
  return personaById(c.memberIds[c.payoutIndex % c.memberIds.length]);
}

export function isFullyFunded(c: Circle): boolean {
  return c.memberIds.length > 0 && c.contributed.every(Boolean);
}

export function deadlinePassed(c: Circle, nowSeconds = nowUnix()): boolean {
  return c.roundDeadlineUnix > 0 && nowSeconds >= c.roundDeadlineUnix;
}

// Mirrors Payout in upatu.gno
export function payout(state: PoolState, circleId: number, actorId: string) {
  const c = findCircle(state, circleId);
  if (c.state !== StateActive) throw new Error('Circle is not active.');
  if (!isFullyFunded(c)) throw new Error('Not all members have contributed this round.');
  const recipient = nextRecipient(c);
  const pot = c.roundPotUgnot;
  c.totalPaidOutUgnot += pot;
  log(state, 'payout', circleId, recipient.id, pot);
  advanceRound(state, c);
  return { recipient, pot, triggeredBy: actorId };
}

// Mirrors CloseRound in upatu.gno (sandbox deadline may be forced by tests via roundDeadlineUnix)
export function closeRound(state: PoolState, circleId: number, actorId: string) {
  const c = findCircle(state, circleId);
  if (c.state !== StateActive) throw new Error('Circle is not active.');
  if (!deadlinePassed(c)) throw new Error('Round deadline has not passed.');
  let forfeitTotal = 0;
  let defaults = 0;
  c.memberIds.forEach((m, i) => {
    if (c.contributed[i]) return;
    defaults += 1;
    repOf(state, m).defaults += 1;
    if (c.depositUgnot > 0 && c.depositPaid[i] && !c.depositForfeited[i]) {
      c.depositForfeited[i] = true;
      c.depositPaid[i] = false;
      forfeitTotal += c.depositUgnot;
    }
  });
  const recipient = nextRecipient(c);
  const amount = c.roundPotUgnot + forfeitTotal;
  c.totalPaidOutUgnot += amount;
  log(state, 'round-closed', circleId, recipient.id, amount);
  advanceRound(state, c);
  return { recipient, amount, defaults, triggeredBy: actorId };
}
