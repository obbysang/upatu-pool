import { describe, expect, it } from 'vitest';
import { buildCall, humanTxError, parseCircleSummary, parseQevalInt, parseQevalString, parseTxResult } from './chain';

describe('qeval parsing', () => {
  it('parses int results', () => {
    expect(parseQevalInt('(2 int)')).toBe(2);
    expect(parseQevalInt('(-3 int)')).toBe(-3);
  });
  it('unwraps string results', () => {
    expect(parseQevalString('("hello world" string)')).toBe('hello world');
    expect(parseQevalString('("1|a|b" string)')).toBe('1|a|b');
  });
});

describe('parseCircleSummary', () => {
  it('parses the 12-field v2 summary', () => {
    const c = parseCircleSummary('1|Nakuru|g1abc|1000000|2|6|0|2|g1next|Active|100|1797278894');
    expect(c).toMatchObject({
      id: 1,
      name: 'Nakuru',
      creator: 'g1abc',
      contributionUgnot: 1000000,
      memberCount: 2,
      maxMembers: 6,
      round: 2,
      nextRecipient: 'g1next',
      state: 1,
      depositUgnot: 100,
      roundDeadlineUnix: 1797278894
    });
  });
  it('keeps pipes inside the name field intact', () => {
    const c = parseCircleSummary('2|Name | With Pipes|g1abc|5|1|2|0|1||Forming|0|0');
    expect(c.name).toBe('Name | With Pipes');
    expect(c.state).toBe(0);
  });
});

describe('Adena call building', () => {
  it('builds a MsgCall with ugnot send', () => {
    const req = buildCall('g1caller', 'gno.land/r/g1x/upatu/v2', {
      func: 'Contribute',
      args: ['1', '1000000'],
      sendUgnot: 1000000
    });
    expect(req.messages[0].value).toEqual({
      caller: 'g1caller',
      pkg_path: 'gno.land/r/g1x/upatu/v2',
      func: 'Contribute',
      send: '1000000ugnot',
      args: ['1', '1000000']
    });
    expect(req.gasWanted).toBeGreaterThan(0);
  });
  it('omits send when zero', () => {
    const req = buildCall('g1caller', 'gno.land/r/g1x/upatu/v2', { func: 'Payout', args: ['1'] });
    expect(req.messages[0].value.send).toBe('');
  });
  it('extracts tx hash and rejects failures', () => {
    expect(parseTxResult({ status: 'success', data: { hash: 'abc123' } })).toBe('abc123');
    expect(() => parseTxResult({ status: 'failure', message: 'rejected' })).toThrow(/rejected/);
    expect(() => parseTxResult({ status: 'success' })).toThrow(/no hash/i);
  });
  it('maps realm panics to human language', () => {
    expect(humanTxError('upatu: already contributed this round')).toMatch(/already paid/i);
    expect(humanTxError('upatu: not all members have contributed this round')).toMatch(/waiting/i);
    expect(humanTxError('upatu: round deadline has not passed')).toMatch(/deadline/i);
    expect(humanTxError('User rejected the request')).toMatch(/Nothing was sent/);
    expect(humanTxError('something else entirely')).toMatch(/failed/i);
  });
});
