// Live-chain access: read-only ABCI queries for state, Adena for writes.
// Nothing here signs with a stored key — Adena (the user's wallet) signs.
// The sandbox demo in pool.ts is separate and labelled; this module only
// ever talks to the configured RPC / wallet.

export const DEFAULT_RPC = 'https://rpc.latest.testnets.gno.land:443';
export const DEFAULT_REALM_PATH = 'gno.land/r/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/upatu/v3';
export const CHAIN_ID = 'onyx-1';

export function rpcUrl(): string {
  return import.meta.env.VITE_GNO_RPC || DEFAULT_RPC;
}

export function realmPath(): string {
  return import.meta.env.VITE_REALM_PATH || DEFAULT_REALM_PATH;
}

/* TM2 JSON-RPC carries ABCI query data and responses as base64 (not hex). */
function toBase64(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function fromBase64(b64: string): string {
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** One ABCIQuery round-trip. Returns the decoded value string; throws readable errors. */
export async function abciQuery(path: string, data = ''): Promise<string> {
  const payload = {
    jsonrpc: '2.0',
    id: 1,
    method: 'abci_query',
    params: { path, data: toBase64(data), prove: false }
  };
  const res = await fetch(rpcUrl(), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error(`RPC returned HTTP ${res.status}`);
  const json = (await res.json()) as {
    result?: {
      response?: {
        ResponseBase?: { Data?: string; Log?: string };
        Data?: string;
        Value?: string;
        value?: string;
        log?: string;
      };
    };
    error?: { message?: string };
  };
  if (json.error) throw new Error(json.error.message || 'RPC error');
  // TM2 nests the payload under response.ResponseBase.{Data,Log}.
  const resp = json.result?.response;
  const log = resp?.ResponseBase?.Log ?? resp?.log;
  if (log) throw new Error(log.slice(0, 300));
  const valueB64 = resp?.ResponseBase?.Data ?? resp?.Data ?? resp?.Value ?? resp?.value;
  return valueB64 ? fromBase64(valueB64) : '';
}

/** Calls vm/qrender for `path` ('' = realm home). */
export async function fetchRealmRender(path = ''): Promise<string> {
  const text = await abciQuery('vm/qrender', `${realmPath()}:${path}`);
  if (!text) throw new Error('Empty response from RPC. Is the realm deployed at this path yet?');
  return text;
}

/** vm/qeval of an expression in the realm package, raw typed output. */
export async function qeval(expr: string): Promise<string> {
  return abciQuery('vm/qeval', `${realmPath()}.${expr}`);
}

export function parseQevalInt(raw: string): number {
  const m = raw.trim().match(/-?\d+/);
  if (!m) throw new Error(`Unexpected qeval int output: ${raw.slice(0, 80)}`);
  return parseInt(m[0], 10);
}

/** Strips the `("..." string)` wrapper qeval puts around string results. */
export function parseQevalString(raw: string): string {
  const s = raw.trim();
  const start = s.indexOf('"');
  const end = s.lastIndexOf('"');
  if (start < 0 || end <= start) return s;
  return s
    .slice(start + 1, end)
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, '\\');
}

export const CircleStateForming = 0;
export const CircleStateActive = 1;
export const CircleStateCompleted = 2;
export const CircleStateCancelled = 3;

export interface LiveCircle {
  id: number;
  name: string;
  creator: string;
  contributionUgnot: number;
  memberCount: number;
  maxMembers: number;
  roundPotUgnot: number;
  round: number;
  nextRecipient: string;
  state: number;
  depositUgnot: number;
  roundDeadlineUnix: number;
  members: string[];
  contributed: boolean[];
}

/** Parses one GetCircleSummary pipe line (name may itself contain pipes). */
export function parseCircleSummary(line: string): LiveCircle {
  const parts = line.split('|');
  if (parts.length < 12) throw new Error(`Malformed circle summary: ${line.slice(0, 80)}`);
  const tail = parts.slice(-10); // creator..deadline after the name field(s)
  const name = parts.slice(1, parts.length - 10).join('|');
  const [creator, contribution, members, maxMembers, pot, round, next, state, deposit, deadline] = [
    tail[0],
    Number(tail[1]),
    Number(tail[2]),
    Number(tail[3]),
    Number(tail[4]),
    Number(tail[5]),
    tail[6],
    tail[7],
    Number(tail[8]),
    Number(tail[9])
  ];
  const stateMap: Record<string, number> = {
    Forming: CircleStateForming,
    Active: CircleStateActive,
    Completed: CircleStateCompleted,
    Cancelled: CircleStateCancelled
  };
  return {
    id: Number(parts[0]),
    name,
    creator,
    contributionUgnot: contribution,
    memberCount: members,
    maxMembers,
    roundPotUgnot: pot,
    round,
    nextRecipient: next,
    state: stateMap[state] ?? CircleStateForming,
    depositUgnot: deposit,
    roundDeadlineUnix: deadline,
    members: [],
    contributed: []
  };
}

/** Full live read: count → ids → summaries → members/contributed flags. */
export async function fetchLiveCircles(): Promise<LiveCircle[]> {
  const count = parseQevalInt(await qeval('GetCircleCount()'));
  if (count === 0) return [];
  const idsRaw = parseQevalString(await qeval('GetCircleIDs()'));
  const ids = idsRaw
    .split(',')
    .map((s) => parseInt(s.trim(), 10))
    .filter((n) => Number.isFinite(n));
  const circles: LiveCircle[] = [];
  for (const id of ids) {
    const summary = parseCircleSummary(parseQevalString(await qeval(`GetCircleSummary(${id})`)));
    const membersRaw = parseQevalString(await qeval(`GetCircleMembers(${id})`));
    const flagsRaw = parseQevalString(await qeval(`GetCircleContributed(${id})`));
    summary.members = membersRaw ? membersRaw.split(',').filter(Boolean) : [];
    summary.contributed = flagsRaw ? flagsRaw.split(',').map((s) => s.trim() === '1') : [];
    circles.push(summary);
  }
  return circles;
}

export interface Reputation {
  address: string;
  paidOnTime: number;
  defaults: number;
  completed: number;
}

export async function fetchReputation(address: string): Promise<Reputation> {
  const raw = parseQevalString(await qeval(`GetReputation("${address}")`));
  const parts = raw.split('|');
  return {
    address: parts[0] ?? address,
    paidOnTime: Number(parts[1] ?? 0),
    defaults: Number(parts[2] ?? 0),
    completed: Number(parts[3] ?? 0)
  };
}

/** ugnot balance on the configured RPC (0 when the account has no record there). */
export async function fetchBalanceUgnot(address: string): Promise<number> {
  const raw = await abciQuery(`bank/balances/${address}`, '');
  const m = raw.match(/"amount"\s*:\s*"?(\d+)"?/);
  return m ? Number(m[1]) : 0;
}

// ── Adena (injected provider; verified against live integrations) ──────────

interface AdenaContractMessage {
  type: '/vm.m_call';
  value: { caller: string; pkg_path: string; func: string; send: string; args: string[] };
}

interface AdenaContractRequest {
  messages: AdenaContractMessage[];
  gasFee: number;
  gasWanted: number;
  memo: string;
}

interface AdenaTxResult {
  status?: string;
  code?: number;
  message?: string;
  type?: string;
  data?: { hash?: string; txhash?: string; address?: string };
  hash?: string;
  address?: string;
}

interface AdenaProvider {
  AddEstablish?: (appName: string) => Promise<unknown>;
  AddEstablishConnection?: (appName: string) => Promise<unknown>;
  GetAccount: () => Promise<AdenaTxResult>;
  DoContract: (req: AdenaContractRequest) => Promise<AdenaTxResult>;
  GetNetwork?: () => Promise<unknown>;
}

declare global {
  interface Window {
    adena?: AdenaProvider;
  }
}

export function hasAdena(): boolean {
  return typeof window !== 'undefined' && Boolean(window.adena);
}

/** Connects Adena and returns the active address. Throws readable errors. */
export async function connectAdena(): Promise<string> {
  const adena = window.adena;
  if (!adena) throw new Error('Adena wallet not detected. Install it from https://adena.app, then connect.');
  if (typeof adena.AddEstablish === 'function') await adena.AddEstablish('Upatu Pool');
  else if (typeof adena.AddEstablishConnection === 'function') await adena.AddEstablishConnection('Upatu Pool');
  const res = await adena.GetAccount();
  const address = res.data?.address ?? res.address;
  if (!address) throw new Error('Adena returned no account. Unlock Adena and try again.');
  return address;
}

/**
 * Best-effort network hint from the wallet itself, if it exposes one.
 * Returns null when the provider does not report a network (common) — the
 * balance probe on our RPC is the authoritative wrong-network signal.
 */
export async function adenaNetworkHint(): Promise<string | null> {
  const adena = window.adena;
  if (!adena || typeof adena.GetNetwork !== 'function') return null;
  try {
    const v: unknown = await adena.GetNetwork();
    return typeof v === 'string' ? v : JSON.stringify(v);
  } catch {
    return null;
  }
}

export interface CallParams {
  func: string;
  args: string[];
  sendUgnot?: number;
}

/** Builds the Adena DoContract request for one realm call (pure, testable). */
export function buildCall(caller: string, pkgPath: string, call: CallParams): AdenaContractRequest {
  return {
    messages: [
      {
        type: '/vm.m_call',
        value: {
          caller,
          pkg_path: pkgPath,
          func: call.func,
          send: call.sendUgnot && call.sendUgnot > 0 ? `${call.sendUgnot}ugnot` : '',
          args: call.args
        }
      }
    ],
    gasFee: 1000000,
    gasWanted: 10000000,
    memo: `Upatu Pool: ${call.func}`
  };
}

/** Extracts a tx hash from an Adena result, or throws its error message. */
export function parseTxResult(res: AdenaTxResult): string {
  if (res.status === 'failure' || res.status === 'error' || res.type === 'TRANSACTION_REJECTED' || (typeof res.code === 'number' && res.code !== 0)) {
    throw new Error(res.message || res.type || 'Transaction was rejected');
  }
  const hash = res.data?.hash ?? res.data?.txhash ?? res.hash ?? '';
  if (!hash) throw new Error('Transaction cancelled or no hash returned by Adena');
  return hash;
}

/** Signs + broadcasts one realm call via Adena; returns the tx hash. */
export async function callViaAdena(caller: string, call: CallParams): Promise<string> {
  const adena = window.adena;
  if (!adena) throw new Error('Adena wallet not detected. Install it from https://adena.app');
  const res = await adena.DoContract(buildCall(caller, realmPath(), call));
  return parseTxResult(res);
}

/** Tx hashes are shown as text; the link goes to the realm page (verified live).
 *  GnoScan's /tx route does not resolve Onyx txs server-side, so we don't deep-link it. */
export function gnoscanTxUrl(_hash: string): string {
  return `https://latest.testnets.gno.land/r/${realmPath().replace('gno.land/r/', '')}`;
}
