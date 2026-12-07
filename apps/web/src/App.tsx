import { useEffect, useMemo, useState } from 'react';
import {
  PERSONAS,
  UGNOT_PER_GNOT,
  contribute,
  createCircle,
  formatGnot,
  isFullyFunded,
  joinCircle,
  nextRecipient,
  payout,
  personaById,
  seedState,
  type Circle,
  type PoolState,
} from './lib/pool';
import { fetchRealmRender, hasAdena, realmPath, rpcUrl } from './lib/chain';

const STORAGE_KEY = 'upatu-pool-v1';

function loadState(): PoolState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as PoolState;
  } catch {
    /* fall through to seed */
  }
  return seedState();
}

function Avatar({ personId, size = 'md' }: { personId: string; size?: 'sm' | 'md' }) {
  const p = personaById(personId);
  const cls = size === 'sm' ? 'h-7 w-7 text-[11px]' : 'h-9 w-9 text-sm';
  return (
    <span
      title={`${p.name} (${p.address})`}
      className={`${p.color} ${cls} inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white`}
    >
      {p.name.slice(0, 1)}
    </span>
  );
}

export default function App() {
  const [state, setState] = useState<PoolState>(loadState);
  const [selectedId, setSelectedId] = useState<number>(() => loadState().circles[0]?.id ?? 1);
  const [actorId, setActorId] = useState('wanjiru');
  const [notice, setNotice] = useState<string>('');
  const [error, setError] = useState<string>('');

  // create-circle form
  const [newName, setNewName] = useState('');
  const [newContribution, setNewContribution] = useState('1');
  const [newMax, setNewMax] = useState('6');

  // on-chain panel
  const [chainText, setChainText] = useState<string>('');
  const [chainError, setChainError] = useState<string>('');
  const [chainLoading, setChainLoading] = useState(false);
  const [adena] = useState(hasAdena);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage unavailable - demo still works in-memory */
    }
  }, [state]);

  const selected: Circle | undefined =
    state.circles.find((c) => c.id === selectedId) ?? state.circles[0];

  const stats = useMemo(() => {
    const members = new Set(state.circles.flatMap((c) => c.memberIds)).size;
    const volume = state.circles.reduce((a, c) => a + c.totalPaidOutUgnot + c.roundPotUgnot, 0);
    const payouts = state.events.filter((e) => e.type === 'payout').length;
    return { circles: state.circles.length, members, volume, payouts };
  }, [state]);

  function run(fn: (s: PoolState) => string, okMsg?: string) {
    setError('');
    setNotice('');
    setState((prev) => {
      const next: PoolState = JSON.parse(JSON.stringify(prev)) as PoolState;
      try {
        const msg = fn(next);
        if (okMsg) setNotice(okMsg);
        else if (msg) setNotice(msg);
        return next;
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Something went wrong.');
        return prev;
      }
    });
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const gnot = Number(newContribution);
    const max = Number(newMax);
    if (!Number.isFinite(gnot) || gnot <= 0) {
      setError('Contribution must be a positive amount of GNOT.');
      return;
    }
    run((s) => {
      const c = createCircle(s, {
        name: newName,
        creatorId: actorId,
        contributionUgnot: Math.round(gnot * UGNOT_PER_GNOT),
        maxMembers: max,
      });
      setSelectedId(c.id);
      return `Circle #${c.id} created. ${personaById(actorId).name} is member #1 and first in the payout queue.`;
    });
  }

  function handleJoin(circleId: number) {
    run((s) => {
      joinCircle(s, circleId, actorId);
      const c = s.circles.find((x) => x.id === circleId)!;
      return `${personaById(actorId).name} joined circle #${circleId} (${c.memberIds.length}/${c.maxMembers}).`;
    });
  }

  function handleContribute(circleId: number, personId: string) {
    run((s) => {
      contribute(s, circleId, personId);
      const c = s.circles.find((x) => x.id === circleId)!;
      const who = personaById(personId).name;
      return isFullyFunded(c)
        ? `${who} paid. Pot is now ${formatGnot(c.roundPotUgnot)} - payout unlocked.`
        : `${who} paid ${formatGnot(c.contributionUgnot)}. Pot: ${formatGnot(c.roundPotUgnot)}.`;
    });
  }

  function handlePayout(circleId: number) {
    run((s) => {
      const r = payout(s, circleId, actorId);
      return `Pot of ${formatGnot(r.pot)} paid to ${r.recipient.name}. Next round started - queue advanced.`;
    });
  }

  async function refreshChain() {
    setChainLoading(true);
    setChainError('');
    try {
      const text = await fetchRealmRender('');
      setChainText(text);
    } catch (e) {
      setChainText('');
      setChainError(
        `${e instanceof Error ? e.message : 'RPC request failed.'} ` +
          `Live reads use ${rpcUrl()} - if the realm is not deployed yet, this panel stays empty by design.`,
      );
    } finally {
      setChainLoading(false);
    }
  }

  function downloadLedger() {
    const payload = {
      app: 'Upatu Pool',
      mode: 'local-demo-ledger (mirrors realm/upatu.gno; not chain state)',
      exportedAt: new Date().toISOString(),
      circles: state.circles,
      events: state.events,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'upatu-ledger.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  function resetDemo() {
    const fresh = seedState();
    setState(fresh);
    setSelectedId(fresh.circles[0].id);
    setNotice('Demo reset to the seeded circle.');
    setError('');
  }

  const funded = selected ? isFullyFunded(selected) : false;
  const next = selected && selected.memberIds.length ? nextRecipient(selected) : null;

  return (
    <div className="min-h-screen">
      {/* ---------- Nav ---------- */}
      <header className="sticky top-0 z-10 border-b border-orange-900/10 bg-[#faf6ef]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <a href="#top" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-600 text-lg font-black text-white">U</span>
            <span className="text-lg font-extrabold tracking-tight">Upatu Pool</span>
          </a>
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex" aria-label="Primary">
            <a className="hover:text-orange-700" href="#circles">Circles</a>
            <a className="hover:text-orange-700" href="#how">How it works</a>
            <a className="hover:text-orange-700" href="#chain">On-chain state</a>
            <a className="hover:text-orange-700" href="#ledger">Ledger</a>
          </nav>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-300">
              Local demo ledger
            </span>
            <span
              title={adena ? 'Adena wallet detected in this browser' : 'No Adena wallet detected - install Adena to transact on-chain'}
              className={`hidden rounded-full px-3 py-1 text-xs font-bold ring-1 sm:inline-block ${adena ? 'bg-emerald-100 text-emerald-900 ring-emerald-300' : 'bg-stone-100 text-stone-600 ring-stone-300'}`}
            >
              {adena ? 'Adena detected' : 'No wallet detected'}
            </span>
          </div>
        </div>
      </header>

      {/* ---------- Hero ---------- */}
      <section id="top" className="border-b border-orange-900/10 bg-[#1a1512] text-[#faf6ef]">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <p className="text-sm font-bold tracking-widest text-orange-400 uppercase">Rotating savings circles · chama, on-chain</p>
          <h1 className="mt-3 max-w-3xl text-4xl leading-tight font-extrabold md:text-5xl">
            Save together. Get paid in turn. Every payment in public.
          </h1>
          <p className="mt-4 max-w-2xl text-base text-stone-300 md:text-lg">
            A chama usually lives in one person's notebook. Upatu Pool puts the roster,
            contributions and payout queue into a Gno.land realm anyone can verify -
            so "who has paid this round?" stops being a WhatsApp argument.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#circles" className="rounded-xl bg-orange-600 px-5 py-3 font-bold text-white hover:bg-orange-500">
              Open a circle
            </a>
            <a href="#how" className="rounded-xl bg-white/10 px-5 py-3 font-bold ring-1 ring-white/25 hover:bg-white/20">
              How it works
            </a>
          </div>
          <dl className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              ['Circles', String(stats.circles)],
              ['Members (demo)', String(stats.members)],
              ['Volume handled', formatGnot(stats.volume)],
              ['Payouts released', String(stats.payouts)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                <dt className="text-xs font-bold tracking-wide text-stone-400 uppercase">{label}</dt>
                <dd className="mt-1 text-2xl font-extrabold">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs text-stone-400">
            Figures above describe this browser's demo ledger only. Live chain state is in the
            "On-chain state" panel below and in gnoweb once deployed.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-10">
        {notice && (
          <div role="status" className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 font-medium text-emerald-900 ring-1 ring-emerald-300">
            {notice}
          </div>
        )}
        {error && (
          <div role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 font-medium text-red-900 ring-1 ring-red-300">
            {error}
          </div>
        )}

        {/* ---------- Actor picker ---------- */}
        <section aria-label="Demo identity" className="mb-8 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-bold">Acting as (demo identities):</span>
            {PERSONAS.map((p) => (
              <button
                key={p.id}
                onClick={() => setActorId(p.id)}
                aria-pressed={actorId === p.id}
                className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${
                  actorId === p.id ? 'bg-[#1a1512] text-white ring-[#1a1512]' : 'bg-stone-50 ring-stone-300 hover:bg-stone-100'
                }`}
              >
                <Avatar personId={p.id} size="sm" /> {p.name}
              </button>
            ))}
            <span className="text-xs text-stone-500">These are labelled demo personas for the local ledger - not real wallets.</span>
            <button onClick={resetDemo} className="ml-auto text-sm font-semibold text-orange-700 underline">
              Reset demo
            </button>
          </div>
        </section>

        {/* ---------- Circles board ---------- */}
        <section id="circles" className="scroll-mt-20">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-2xl font-extrabold">Circles</h2>
            <p className="text-sm text-stone-500">Select a circle, then join / contribute / release the pot below.</p>
          </div>

          {state.circles.length === 0 ? (
            <div className="rounded-2xl bg-white p-8 text-center ring-1 ring-stone-200">
              <p className="font-bold">No circles yet.</p>
              <p className="mt-1 text-sm text-stone-500">Create the first one with the form - it takes ten seconds.</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {state.circles.map((c) => {
                const paidCount = c.contributed.filter(Boolean).length;
                const pct = c.memberIds.length ? Math.round((paidCount / c.memberIds.length) * 100) : 0;
                const isSel = selected?.id === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    aria-pressed={isSel}
                    className={`rounded-2xl bg-white p-5 text-left shadow-sm ring-2 ${
                      isSel ? 'ring-orange-600' : 'ring-stone-200 hover:ring-orange-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-extrabold">#{c.id} {c.name}</h3>
                      <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-bold">Round {c.round}</span>
                    </div>
                    <p className="mt-1 text-sm text-stone-500">
                      {formatGnot(c.contributionUgnot)} each · {c.memberIds.length}/{c.maxMembers} members
                    </p>
                    <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-stone-200" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                      <div className="h-full bg-orange-600" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-2 text-sm font-semibold">
                      {paidCount}/{c.memberIds.length} paid · Pot {formatGnot(c.roundPotUgnot)}
                    </p>
                    <div className="mt-3 flex items-center gap-1.5">
                      {c.memberIds.map((m) => <Avatar key={m} personId={m} size="sm" />)}
                      {nextRecipient(c) && (
                        <span className="ml-2 text-xs font-semibold text-stone-500">Next: {nextRecipient(c).name}</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* ---------- Selected circle detail (the demo path) ---------- */}
        {selected && (
          <section aria-label="Circle detail" className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold">#{selected.id} {selected.name}</h2>
                  <p className="mt-1 text-sm text-stone-500">
                    {formatGnot(selected.contributionUgnot)} per member per round · Round {selected.round} ·
                    Total paid out {formatGnot(selected.totalPaidOutUgnot)}
                  </p>
                </div>
                {selected.memberIds.length < selected.maxMembers && (
                  <button
                    onClick={() => handleJoin(selected.id)}
                    className="rounded-xl bg-[#1a1512] px-4 py-2 text-sm font-bold text-white hover:bg-stone-800"
                  >
                    Join as {personaById(actorId).name}
                  </button>
                )}
              </div>

              <ol className="mt-5 space-y-2">
                {selected.memberIds.map((m, i) => {
                  const p = personaById(m);
                  const isNext = next && next.id === m;
                  return (
                    <li key={m} className="flex flex-wrap items-center gap-3 rounded-xl bg-stone-50 px-3 py-2 ring-1 ring-stone-200">
                      <Avatar personId={m} size="sm" />
                      <span className="font-bold">{p.name}</span>
                      {isNext && <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-bold text-orange-900">next payout</span>}
                      {i === 0 && <span className="text-xs text-stone-400">creator</span>}
                      <span className="ml-auto">
                        {selected.contributed[i] ? (
                          <span className="font-bold text-emerald-700">Paid ✓</span>
                        ) : (
                          <button
                            onClick={() => handleContribute(selected.id, m)}
                            className="rounded-lg bg-orange-600 px-3 py-1.5 text-sm font-bold text-white hover:bg-orange-500"
                          >
                            Contribute {formatGnot(selected.contributionUgnot)}
                          </button>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-6 border-t border-stone-200 pt-5">
                {funded ? (
                  <>
                    <p className="font-semibold text-emerald-800">
                      Fully funded - pot of {formatGnot(selected.roundPotUgnot)} ready for {next?.name}.
                    </p>
                    <button
                      onClick={() => handlePayout(selected.id)}
                      className="mt-3 w-full rounded-xl bg-emerald-600 px-5 py-3 font-extrabold text-white hover:bg-emerald-500"
                    >
                      Release pot to {next?.name}
                    </button>
                    <p className="mt-2 text-xs text-stone-500">
                      On-chain, Payout() fixes the recipient from the queue - the caller cannot redirect it.
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-stone-500">
                    Payout unlocks automatically when every member has paid this round
                    ({selected.contributed.filter(Boolean).length}/{selected.memberIds.length} so far).
                  </p>
                )}
              </div>
            </div>

            {/* Create form */}
            <form onSubmit={handleCreate} className="h-fit rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200">
              <h2 className="text-lg font-extrabold">Start a circle</h2>
              <label className="mt-4 block text-sm font-bold" htmlFor="cname">Circle name</label>
              <input
                id="cname"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Eldoret Teachers 01"
                required
                maxLength={64}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2.5 focus:border-orange-600 focus:ring-2 focus:ring-orange-200 focus:outline-none"
              />
              <label className="mt-4 block text-sm font-bold" htmlFor="camt">Contribution per round (GNOT)</label>
              <input
                id="camt"
                type="number"
                step="any"
                min="0.000001"
                value={newContribution}
                onChange={(e) => setNewContribution(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2.5 focus:border-orange-600 focus:ring-2 focus:ring-orange-200 focus:outline-none"
              />
              <label className="mt-4 block text-sm font-bold" htmlFor="cmax">Max members (2-50)</label>
              <input
                id="cmax"
                type="number"
                min={2}
                max={50}
                value={newMax}
                onChange={(e) => setNewMax(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2.5 focus:border-orange-600 focus:ring-2 focus:ring-orange-200 focus:outline-none"
              />
              <p className="mt-3 text-sm text-stone-500">
                Creator: <strong>{personaById(actorId).name}</strong> (member #1, first in queue)
              </p>
              <button type="submit" className="mt-4 w-full rounded-xl bg-orange-600 px-5 py-3 font-extrabold text-white hover:bg-orange-500">
                Create circle
              </button>
            </form>
          </section>
        )}

        {/* ---------- How it works ---------- */}
        <section id="how" className="mt-14 scroll-mt-20">
          <h2 className="text-2xl font-extrabold">How it works</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-4">
            {[
              ['1 · Create', 'A member starts a circle: fixed contribution, max seats. They become member #1 in the payout queue.'],
              ['2 · Join', 'Others take free seats. The roster is realm state - visible to everyone, editable by no one.'],
              ['3 · Contribute', 'Each round, every member pays the same ugnot amount. Paid members tick off in public.'],
              ['4 · Payout', 'At 100% funded, anyone can trigger Payout(). The pot goes to the next member in queue. Round advances.'],
            ].map(([title, body]) => (
              <div key={title} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
                <h3 className="font-extrabold text-orange-700">{title}</h3>
                <p className="mt-2 text-sm text-stone-600">{body}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 max-w-3xl text-sm text-stone-600">
            The rules above are enforced by the Gno realm (<code className="rounded bg-stone-200 px-1">CreateCircle</code>,{' '}
            <code className="rounded bg-stone-200 px-1">JoinCircle</code>,{' '}
            <code className="rounded bg-stone-200 px-1">Contribute</code>,{' '}
            <code className="rounded bg-stone-200 px-1">Payout</code>) - this page's local demo
            mirrors them 1:1 so judges can drive the{' '}
            <a className="font-semibold text-orange-700 underline" href="#circles">full cycle</a> without a wallet first.
          </p>
        </section>

        {/* ---------- On-chain panel ---------- */}
        <section id="chain" className="mt-14 scroll-mt-20 rounded-2xl bg-[#1a1512] p-6 text-[#faf6ef]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold">On-chain state (live read)</h2>
              <p className="mt-1 text-sm text-stone-300">
                Realm: <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs">{realmPath()}</code>
              </p>
              <p className="text-sm text-stone-400">RPC: {rpcUrl()} · read-only via vm/qrender</p>
            </div>
            <button
              onClick={refreshChain}
              disabled={chainLoading}
              className="rounded-xl bg-orange-600 px-4 py-2.5 font-bold text-white hover:bg-orange-500 disabled:opacity-60"
            >
              {chainLoading ? 'Reading…' : 'Read from chain'}
            </button>
          </div>
          {chainError && <p role="alert" className="mt-4 rounded-xl bg-red-950 px-4 py-3 text-sm text-red-200 ring-1 ring-red-800">{chainError}</p>}
          {chainText ? (
            <pre className="mt-4 max-h-96 overflow-auto rounded-xl bg-black/40 p-4 text-sm whitespace-pre-wrap ring-1 ring-white/10">{chainText}</pre>
          ) : (
            !chainError && (
              <p className="mt-4 text-sm text-stone-300">
                Nothing fetched yet. Hit "Read from chain" - before deployment this honestly reports
                that the realm cannot be read at this path yet. Deployment steps: see{' '}
                <code className="rounded bg-white/10 px-1">scripts/deploy.ps1</code> in the repo.
              </p>
            )
          )}
        </section>

        {/* ---------- Ledger / activity ---------- */}
        <section id="ledger" className="mt-14 scroll-mt-20">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-extrabold">Activity &amp; ledger</h2>
            <button onClick={downloadLedger} className="rounded-xl bg-[#1a1512] px-4 py-2.5 font-bold text-white hover:bg-stone-800">
              Download ledger (JSON)
            </button>
          </div>
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-stone-200">
            {state.events.length === 0 ? (
              <p className="p-6 text-sm text-stone-500">No activity yet. Create or join a circle above.</p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {state.events.slice(0, 25).map((e) => {
                  const p = personaById(e.actorId);
                  const label =
                    e.type === 'created'
                      ? 'created circle'
                      : e.type === 'joined'
                        ? 'joined circle'
                        : e.type === 'contributed'
                          ? `contributed ${formatGnot(e.amountUgnot)}`
                          : `received payout of ${formatGnot(e.amountUgnot)}`;
                  return (
                    <li key={e.id} className="flex items-center gap-3 px-4 py-3">
                      <Avatar personId={p.id} size="sm" />
                      <span className="text-sm">
                        <strong>{p.name}</strong> {label} · <span className="text-stone-500">circle #{e.circleId}</span>
                      </span>
                      <span className="ml-auto rounded-full bg-stone-100 px-2 py-0.5 text-xs font-bold text-stone-600">
                        {e.type}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <p className="mt-3 text-sm text-stone-500">
            Treasurers on-chain: <code className="rounded bg-stone-200 px-1">python tools/indexer.py</code> exports
            the same circles straight from the realm over RPC.
          </p>
        </section>
      </main>

      <footer className="border-t border-orange-900/10 bg-white/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-stone-500">
          <p><strong className="text-stone-800">Upatu Pool</strong> - community savings circles on Gno.land testnet. Not official Gno.land branding; an independent builders' project.</p>
          <p>
            <a className="font-semibold text-orange-700 underline" href={realmPath() ? `https://latest.testnets.gno.land/r/${realmPath().replace('gno.land/r/', '')}` : '#chain'} target="_blank" rel="noreferrer">
              View realm on gnoweb
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
