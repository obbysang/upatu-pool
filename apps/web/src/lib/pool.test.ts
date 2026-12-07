import { describe, expect, it } from 'vitest';
import {
  StateActive,
  StateCancelled,
  StateCompleted,
  StateForming,
  cancelCircle,
  closeRound,
  contribute,
  createCircle,
  joinCircle,
  payout,
  seedState,
  startCircle,
  type PoolState
} from './pool';

function emptyState(): PoolState {
  return { circles: [], events: [], nextCircleId: 1, nextEventId: 1, rep: {} };
}

const base = { name: 'Test Chama', creatorId: 'wanjiru', contributionUgnot: 1000000, maxMembers: 2, depositUgnot: 100, roundDays: 7 };

describe('sandbox state machine (mirrors realm v2)', () => {
  it('create → join auto-starts → contribute → payout → completes with refunds', () => {
    const s = emptyState();
    const c = createCircle(s, base);
    expect(c.state).toBe(StateForming);
    joinCircle(s, c.id, 'otieno');
    expect(c.state).toBe(StateActive);
    contribute(s, c.id, 'wanjiru');
    expect(() => payout(s, c.id, 'wanjiru')).toThrow(/not all members/i);
    contribute(s, c.id, 'otieno');
    const r = payout(s, c.id, 'wanjiru');
    expect(r.recipient.name).toBe('Wanjiru');
    expect(r.pot).toBe(2000000);
    contribute(s, c.id, 'wanjiru');
    contribute(s, c.id, 'otieno');
    payout(s, c.id, 'otieno');
    expect(c.state).toBe(StateCompleted);
    expect(s.rep['wanjiru']).toEqual({ paidOnTime: 2, defaults: 0, completed: 1 });
  });

  it('rejects invalid params and double actions', () => {
    const s = emptyState();
    expect(() => createCircle(s, { ...base, name: ' ' })).toThrow();
    expect(() => createCircle(s, { ...base, contributionUgnot: 0 })).toThrow();
    expect(() => createCircle(s, { ...base, maxMembers: 51 })).toThrow();
    const c = createCircle(s, base);
    joinCircle(s, c.id, 'otieno');
    expect(() => joinCircle(s, c.id, 'achieng')).toThrow(/not forming/i);
    contribute(s, c.id, 'wanjiru');
    expect(() => contribute(s, c.id, 'wanjiru')).toThrow(/already/i);
  });

  it('manual start (creator, ≥2) and cancel refunds state', () => {
    const s = emptyState();
    const c = createCircle(s, { ...base, maxMembers: 4 });
    joinCircle(s, c.id, 'otieno');
    expect(() => startCircle(s, c.id, 'otieno')).toThrow(/creator/i);
    startCircle(s, c.id, 'wanjiru');
    expect(c.state).toBe(StateActive);

    const s2 = emptyState();
    const c2 = createCircle(s2, base);
    cancelCircle(s2, c2.id, 'wanjiru');
    expect(c2.state).toBe(StateCancelled);
  });

  it('closeRound after deadline flags defaults and forfeits deposits', () => {
    const s = emptyState();
    const c = createCircle(s, { ...base, roundDays: 1 });
    joinCircle(s, c.id, 'otieno');
    contribute(s, c.id, 'wanjiru');
    expect(() => closeRound(s, c.id, 'wanjiru')).toThrow(/deadline/i);
    c.roundDeadlineUnix = 1; // force past deadline (sandbox determinism)
    const r = closeRound(s, c.id, 'wanjiru');
    expect(r.defaults).toBe(1);
    expect(r.amount).toBe(1000000 + 100); // pot + forfeited deposit
    expect(s.rep['otieno'].defaults).toBe(1);
    expect(c.depositForfeited[1]).toBe(true);
  });

  it('seed state is active with one contribution', () => {
    const s = seedState();
    expect(s.circles[0].state).toBe(StateActive);
    expect(s.circles[0].contributed).toEqual([true, false, false]);
  });
});
