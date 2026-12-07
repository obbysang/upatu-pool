// Read-only chain access. Writes happen via Adena/gnokey against the realm;
// this module never signs anything and never pretends demo state is chain state.

export const DEFAULT_RPC = 'https://rpc.latest.testnets.gno.land:443';
export const DEFAULT_REALM_PATH =
  'gno.land/r/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/upatu/v2';

export function rpcUrl(): string {
  return import.meta.env.VITE_GNO_RPC || DEFAULT_RPC;
}

export function realmPath(): string {
  return import.meta.env.VITE_REALM_PATH || DEFAULT_REALM_PATH;
}

function toHex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): string {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex;
  const bytes = new Uint8Array(clean.match(/.{1,2}/g)?.map((h) => parseInt(h, 16)) ?? []);
  return new TextDecoder().decode(bytes);
}

/** Calls vm/qrender for `path` ('' = realm home) via ABCIQuery. Throws with a readable message on failure. */
export async function fetchRealmRender(path = ''): Promise<string> {
  const pkg = realmPath();
  const payload = {
    jsonrpc: '2.0',
    id: 1,
    method: 'abci_query',
    params: { path: 'vm/qrender', data: toHex(`${pkg}:${path}`), prove: false },
  };
  const res = await fetch(rpcUrl(), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`RPC returned HTTP ${res.status}`);
  const json = (await res.json()) as {
    result?: { response?: { value?: string; log?: string } };
    error?: { message?: string };
  };
  if (json.error) throw new Error(json.error.message || 'RPC error');
  const valueHex = json.result?.response?.value;
  const log = json.result?.response?.log;
  if (log) throw new Error(log.slice(0, 300));
  if (!valueHex) throw new Error('Empty response from RPC. Is the realm deployed at this path yet?');
  return fromHex(valueHex);
}

export function hasAdena(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.adena);
}
