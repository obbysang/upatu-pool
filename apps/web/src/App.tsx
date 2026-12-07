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
import { Button, Card, TextField, buttonClass } from './components/ui';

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

const NAV_LINKS: Array<[string, string]> = [
  ['Circles', '#circles'],
  ['How it works', '#how'],
  ['On-chain state', '#chain'],
  ['Ledger', '#ledger'],
];

export default function App() {
  // React equivalent of the reference's Alpine `mobileNavOpen` state.
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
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
        ? `${who} paid. Pot is now ${formatGnot(c.roundPotUgnot)} — payout unlocked.`
        : `${who} paid ${formatGnot(c.contributionUgnot)}. Pot: ${formatGnot(c.roundPotUgnot)}.`;
    });
  }

  function handlePayout(circleId: number) {
    run((s) => {
      const r = payout(s, circleId, actorId);
      return `Pot of ${formatGnot(r.pot)} paid to ${r.recipient.name}. Next round started — queue advanced.`;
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
          `Live reads use ${rpcUrl()} — if the realm is not deployed yet, this panel stays empty by design.`,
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
  const heroCircle = selected ?? state.circles[0];
  const heroPct = heroCircle
    ? Math.round((heroCircle.contributed.filter(Boolean).length / Math.max(1, heroCircle.memberIds.length)) * 100)
    : 0;

  return (
    <div className="bg-white text-gray-900">
      {/* ================= Reference section: navbar + hero + drawer ================= */}
      <section id="top" className="pb-20">
        <nav className="flex justify-between items-center py-8 px-4 xl:px-10">
          <a className="text-lg font-semibold" href="#top">
            <img className="h-7" src="/zeus-assets/logo/logo-upatu-red.svg" alt="Upatu Pool" width="auto" />
          </a>
          <div className="lg:hidden">
            <button
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="flex items-center p-3 hover:bg-gray-50 rounded"
              aria-label="Open navigation menu"
              aria-expanded={mobileNavOpen}
            >
              <svg className="block h-4 w-4" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                <title>Mobile menu</title>
                <path d="M0 3h20v2H0V3zm0 6h20v2H0V9zm0 6h20v2H0v-2z"></path>
              </svg>
            </button>
          </div>
          <ul className="hidden lg:flex lg:ml-auto lg:mr-12 lg:items-center lg:w-auto lg:space-x-12">
            {NAV_LINKS.map(([label, href]) => (
              <li key={label}>
                <a className="text-sm font-medium" href={href}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <div className="hidden lg:block">
            <a className={buttonClass('soft')} href="#circles">
              Start a circle
            </a>
          </div>
        </nav>

        {/* Hero */}
        <div className="container px-4 mx-auto pt-12">
          <div className="flex flex-wrap items-center -mx-4">
            <div className="w-full md:w-1/2 px-4 mb-6 md:mb-0">
              <span className="font-semibold text-xs text-blue-400">Rotating savings circles · chama, on-chain</span>
              <h2 className="mt-8 mb-6 lg:mb-12 text-4xl lg:text-5xl font-semibold font-heading">
                Save together. Get paid in turn.
              </h2>
              <div className="max-w-lg mb-6 lg:mb-12">
                <p className="text-xl text-gray-500">
                  A chama usually lives in one person's notebook. Upatu Pool puts the roster,
                  contributions and payout queue into a Gno.land realm anyone can verify — so
                  "who has paid this round?" stops being a WhatsApp argument.
                </p>
              </div>
              <div className="flex flex-wrap">
                <a className={buttonClass('primary', 'mb-3 mr-4')} href="#circles">
                  Open a circle
                </a>
                <a className={buttonClass('secondary', 'mb-3')} href="#how">
                  How it works
                </a>
              </div>
            </div>
            <div className="relative w-full md:w-1/2 px-4 pb-28">
              <img className="hidden lg:block lg:absolute top-0 right-0 z-10 lg:mt-28" src="/zeus-assets/icons/dots/yellow-dot-right-shield.svg" alt="" />
              <div className="relative">
              {heroCircle ? (
                <Card>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-blue-400">Upatu Card</span>
                    <span className="bg-red-50 text-red-500 text-xs font-semibold rounded px-2 py-1">
                      Round {heroCircle.round}
                    </span>
                  </div>
                  <h3 className="mt-6 text-lg font-semibold">
                    #{heroCircle.id} {heroCircle.name}
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {formatGnot(heroCircle.contributionUgnot)} each · {heroCircle.memberIds.length}/
                    {heroCircle.maxMembers} members
                  </p>
                  <div
                    className="mt-6 h-2 overflow-hidden rounded bg-red-50"
                    role="progressbar"
                    aria-valuenow={heroPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div className="h-full bg-red-400 rounded" style={{ width: `${heroPct}%` }} />
                  </div>
                  <div className="mt-6 flex items-end justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Pot this round</p>
                      <p className="text-4xl font-semibold font-heading">{formatGnot(heroCircle.roundPotUgnot)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-500">Next payout</p>
                      <p className="text-lg font-semibold">{nextRecipient(heroCircle).name}</p>
                    </div>
                  </div>
                  <div className="mt-6 flex items-center gap-1.5">
                    {heroCircle.memberIds.map((m) => (
                      <Avatar key={m} personId={m} size="sm" />
                    ))}
                    <span className="ml-2 text-sm text-gray-500">
                      {heroCircle.contributed.filter(Boolean).length}/{heroCircle.memberIds.length} paid
                    </span>
                  </div>
                </Card>
              ) : (
                <Card>
                  <p className="text-lg font-semibold">No circles yet</p>
                  <p className="mt-1 text-sm text-gray-500">Create the first one below.</p>
                </Card>
              )}
              </div>
              <img className="hidden lg:block lg:absolute bottom-0 lg:left-0 lg:ml-6 lg:mb-20" src="/zeus-assets/icons/dots/blue-dot-left-bars.svg" alt="" />
            </div>
          </div>

          {/* Stats (derived card token) */}
          <dl className="mt-12 flex flex-wrap -mx-4">
            {[
              ['Circles', String(stats.circles)],
              ['Members (demo)', String(stats.members)],
              ['Volume handled', formatGnot(stats.volume)],
              ['Payouts released', String(stats.payouts)],
            ].map(([label, value]) => (
              <div key={label} className="w-full sm:w-1/2 lg:w-1/4 px-4 mb-4">
                <Card>
                  <dt className="text-sm text-gray-500">{label}</dt>
                  <dd className="mt-1 text-4xl font-semibold font-heading">{value}</dd>
                </Card>
              </div>
            ))}
          </dl>
          <p className="text-sm text-gray-500">
            Figures above describe this browser's demo ledger only. Live chain state is in the
            "On-chain state" panel below and in gnoweb once deployed.
          </p>
        </div>

        {/* Mobile drawer (exact reference structure; React state) */}
        <div className={`${mobileNavOpen ? 'block' : 'hidden'} fixed top-0 left-0 bottom-0 w-5/6 max-w-sm z-50`}>
          <div onClick={() => setMobileNavOpen(false)} className="fixed inset-0 bg-gray-800 opacity-25" />
          <nav className="relative flex flex-col py-6 px-6 w-full h-full bg-white border-r overflow-y-auto" aria-label="Mobile">
            <div className="flex items-center mb-8">
              <a className="mr-auto text-lg font-semibold leading-none" href="#top" onClick={() => setMobileNavOpen(false)}>
                <img className="h-7" src="/zeus-assets/logo/logo-upatu-red.svg" alt="Upatu Pool" width="auto" />
              </a>
              <button onClick={() => setMobileNavOpen(false)} aria-label="Close navigation menu">
                <svg className="h-6 w-6 text-gray-500 cursor-pointer hover:text-gray-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              </button>
            </div>
            <div>
              <ul>
                {NAV_LINKS.map(([label, href]) => (
                  <li key={label} className="mb-1">
                    <a
                      className="block p-4 text-sm font-medium text-gray-900 hover:bg-gray-50 rounded transition duration-200"
                      href={href}
                      onClick={() => setMobileNavOpen(false)}
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-auto">
              <div className="pt-6">
                <a className={buttonClass('drawerCta')} href="#circles" onClick={() => setMobileNavOpen(false)}>
                  Start a circle
                </a>
              </div>
              <p className="mt-6 mb-4 text-sm text-center text-gray-500">
                <span>© 2026 Upatu Pool. All rights reserved.</span>
              </p>
            </div>
          </nav>
        </div>
      </section>

      <main>
        {/* ---------- Notices ---------- */}
        {(notice || error) && (
          <div className="container px-4 mx-auto">
            {notice && (
              <div role="status" className="border rounded px-4 py-3 text-sm mb-4">
                {notice}
              </div>
            )}
            {error && (
              <div role="alert" className="border rounded px-4 py-3 text-sm mb-4 bg-red-50 text-red-500">
                {error}
              </div>
            )}
          </div>
        )}

        {/* ---------- Actor picker ---------- */}
        <section aria-label="Demo identity" className="container px-4 mx-auto">
          <Card>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-lg font-semibold">Acting as (demo identities)</span>
              <span className="bg-red-50 text-red-500 text-xs font-semibold rounded px-2 py-1">Local demo ledger</span>
              <span className="border rounded px-2 py-1 text-xs font-semibold">
                {adena ? 'Adena detected' : 'No wallet detected'}
              </span>
              {PERSONAS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setActorId(p.id)}
                  aria-pressed={actorId === p.id}
                  className={`flex items-center gap-2 border rounded px-3 py-2 text-sm font-medium transition duration-200 ${
                    actorId === p.id ? 'bg-red-50 text-red-500' : 'hover:bg-gray-50'
                  }`}
                >
                  <Avatar personId={p.id} size="sm" /> {p.name}
                </button>
              ))}
              <span className="text-sm text-gray-500">Labelled demo personas for the local ledger — not real wallets.</span>
              <button onClick={resetDemo} className="ml-auto text-sm font-medium text-red-500 underline transition duration-200 hover:text-red-400">
                Reset demo
              </button>
            </div>
          </Card>
        </section>

        {/* ---------- Circles board ---------- */}
        <section id="circles" className="container px-4 mx-auto pt-12 scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-4xl lg:text-5xl font-semibold font-heading">Circles</h2>
            <p className="text-sm text-gray-500">Select a circle, then join / contribute / release the pot below.</p>
          </div>

          {state.circles.length === 0 ? (
            <Card className="mt-8 text-center">
              <p className="text-lg font-semibold">No circles yet.</p>
              <p className="mt-1 text-sm text-gray-500">Create the first one with the form — it takes ten seconds.</p>
            </Card>
          ) : (
            <div className="mt-8 flex flex-wrap -mx-4">
              {state.circles.map((c) => {
                const paidCount = c.contributed.filter(Boolean).length;
                const pct = c.memberIds.length ? Math.round((paidCount / c.memberIds.length) * 100) : 0;
                const isSel = selected?.id === c.id;
                return (
                  <div key={c.id} className="w-full md:w-1/2 lg:w-1/3 px-4 mb-8">
                    <button
                      onClick={() => setSelectedId(c.id)}
                      aria-pressed={isSel}
                      className={`block w-full text-left bg-white border rounded p-6 transition duration-200 hover:bg-gray-50 ${
                        isSel ? 'border-red-400' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-lg font-semibold">
                          #{c.id} {c.name}
                        </h3>
                        <span className="bg-red-50 text-red-500 text-xs font-semibold rounded px-2 py-1">Round {c.round}</span>
                      </div>
                      <p className="mt-1 text-sm text-gray-500">
                        {formatGnot(c.contributionUgnot)} each · {c.memberIds.length}/{c.maxMembers} members
                      </p>
                      <div className="mt-4 h-2 overflow-hidden rounded bg-red-50" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                        <div className="h-full bg-red-400 rounded" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="mt-3 text-sm font-medium">
                        {paidCount}/{c.memberIds.length} paid · Pot {formatGnot(c.roundPotUgnot)}
                      </p>
                      <div className="mt-3 flex items-center gap-1.5">
                        {c.memberIds.map((m) => (
                          <Avatar key={m} personId={m} size="sm" />
                        ))}
                        {nextRecipient(c) && <span className="ml-2 text-sm text-gray-500">Next: {nextRecipient(c).name}</span>}
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ---------- Selected circle detail + create form ---------- */}
        {selected && (
          <section aria-label="Circle detail" className="container px-4 mx-auto pt-12">
            <div className="flex flex-wrap -mx-4">
              <div className="w-full lg:w-7/12 px-4 mb-8 lg:mb-0">
                <Card>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold">
                        #{selected.id} {selected.name}
                      </h2>
                      <p className="mt-1 text-sm text-gray-500">
                        {formatGnot(selected.contributionUgnot)} per member per round · Round {selected.round} · Total paid
                        out {formatGnot(selected.totalPaidOutUgnot)}
                      </p>
                    </div>
                    {selected.memberIds.length < selected.maxMembers && (
                      <button
                        onClick={() => handleJoin(selected.id)}
                        className="inline-block px-4 py-2 text-sm font-medium leading-normal hover:text-gray-700 rounded border transition duration-200"
                      >
                        Join as {personaById(actorId).name}
                      </button>
                    )}
                  </div>

                  <ol className="mt-6">
                    {selected.memberIds.map((m, i) => {
                      const p = personaById(m);
                      const isNext = next && next.id === m;
                      return (
                        <li key={m} className="flex flex-wrap items-center gap-3 py-3 border-b last:border-b-0">
                          <Avatar personId={m} size="sm" />
                          <span className="text-sm font-medium">{p.name}</span>
                          {isNext && (
                            <span className="bg-red-50 text-red-500 text-xs font-semibold rounded px-2 py-1">Next payout</span>
                          )}
                          {i === 0 && <span className="text-sm text-gray-500">creator</span>}
                          <span className="ml-auto">
                            {selected.contributed[i] ? (
                              <span className="text-sm font-medium text-red-500">Paid ✓</span>
                            ) : (
                              <button
                                onClick={() => handleContribute(selected.id, m)}
                                className="inline-block px-4 py-2 text-sm font-medium leading-normal bg-red-400 hover:bg-red-300 text-white rounded transition duration-200"
                              >
                                Contribute {formatGnot(selected.contributionUgnot)}
                              </button>
                            )}
                          </span>
                        </li>
                      );
                    })}
                  </ol>

                  <div className="mt-6">
                    {funded ? (
                      <>
                        <p className="text-sm font-medium text-red-500">
                          Fully funded — pot of {formatGnot(selected.roundPotUgnot)} ready for {next?.name}.
                        </p>
                        <Button variant="primary" extraClass="w-full mt-4" onClick={() => handlePayout(selected.id)}>
                          Release pot to {next?.name}
                        </Button>
                        <p className="mt-3 text-sm text-gray-500">
                          On-chain, Payout() fixes the recipient from the queue — the caller cannot redirect it.
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-gray-500">
                        Payout unlocks automatically when every member has paid this round (
                        {selected.contributed.filter(Boolean).length}/{selected.memberIds.length} so far).
                      </p>
                    )}
                  </div>
                </Card>
              </div>

              <div className="w-full lg:w-5/12 px-4">
                <form onSubmit={handleCreate}>
                  <Card>
                    <h2 className="text-lg font-semibold">Start a circle</h2>
                    <div className="mt-6 space-y-4">
                      <TextField
                        id="cname"
                        label="Circle name"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="e.g. Eldoret Teachers 01"
                        required
                        maxLength={64}
                      />
                      <TextField
                        id="camt"
                        label="Contribution per round (GNOT)"
                        type="number"
                        step="any"
                        min="0.000001"
                        value={newContribution}
                        onChange={(e) => setNewContribution(e.target.value)}
                        required
                      />
                      <TextField
                        id="cmax"
                        label="Max members (2–50)"
                        type="number"
                        min={2}
                        max={50}
                        value={newMax}
                        onChange={(e) => setNewMax(e.target.value)}
                        required
                      />
                    </div>
                    <p className="mt-4 text-sm text-gray-500">
                      Creator: <strong className="font-medium text-gray-900">{personaById(actorId).name}</strong> (member #1,
                      first in queue)
                    </p>
                    <Button variant="primary" type="submit" extraClass="w-full mt-4">
                      Create circle
                    </Button>
                  </Card>
                </form>
              </div>
            </div>
          </section>
        )}

        {/* ---------- How it works ---------- */}
        <section id="how" className="container px-4 mx-auto pt-12 scroll-mt-20">
          <h2 className="text-4xl lg:text-5xl font-semibold font-heading">How it works</h2>
          <div className="mt-8 flex flex-wrap -mx-4">
            {[
              ['1 · Create', 'A member starts a circle: fixed contribution, max seats. They become member #1 in the payout queue.'],
              ['2 · Join', 'Others take free seats. The roster is realm state — visible to everyone, editable by no one.'],
              ['3 · Contribute', 'Each round, every member pays the same ugnot amount. Paid members tick off in public.'],
              ['4 · Payout', 'At 100% funded, anyone can trigger Payout(). The pot goes to the next member in queue. Round advances.'],
            ].map(([title, body]) => (
              <div key={title} className="w-full md:w-1/2 lg:w-1/4 px-4 mb-8">
                <Card>
                  <h3 className="text-lg font-semibold">{title}</h3>
                  <p className="mt-2 text-sm text-gray-500">{body}</p>
                </Card>
              </div>
            ))}
          </div>
          <div className="max-w-lg">
            <p className="text-gray-500">
              The rules above are enforced by the Gno realm (<code className="bg-gray-50 border rounded px-1 text-sm">CreateCircle</code>,{' '}
              <code className="bg-gray-50 border rounded px-1 text-sm">JoinCircle</code>,{' '}
              <code className="bg-gray-50 border rounded px-1 text-sm">Contribute</code>,{' '}
              <code className="bg-gray-50 border rounded px-1 text-sm">Payout</code>) — this page's local demo mirrors them 1:1
              so judges can drive the{' '}
              <a className="font-medium text-red-500 transition duration-200 hover:text-red-400" href="#circles">
                full cycle
              </a>{' '}
              without a wallet first.
            </p>
          </div>
        </section>

        {/* ---------- On-chain panel ---------- */}
        <section id="chain" className="container px-4 mx-auto pt-12 scroll-mt-20">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">On-chain state (live read)</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Realm:{' '}
                  <code className="bg-red-50 text-red-500 text-xs font-semibold rounded px-2 py-1">{realmPath()}</code>
                </p>
                <p className="text-sm text-gray-500">RPC {rpcUrl()} · read-only via vm/qrender</p>
              </div>
              <Button variant="primary" onClick={refreshChain} disabled={chainLoading}>
                {chainLoading ? 'Reading…' : 'Read from chain'}
              </Button>
            </div>
            {chainError && (
              <p role="alert" className="mt-4 border rounded px-4 py-3 text-sm bg-red-50 text-red-500">
                {chainError}
              </p>
            )}
            {chainText ? (
              <pre className="mt-4 max-h-96 overflow-auto border rounded bg-gray-50 p-4 text-sm whitespace-pre-wrap">{chainText}</pre>
            ) : (
              !chainError && (
                <p className="mt-4 text-sm text-gray-500">
                  Nothing fetched yet. Hit "Read from chain" — before deployment this honestly reports that the realm cannot be
                  read at this path yet. Deployment steps: see{' '}
                  <code className="bg-gray-50 border rounded px-1 text-sm">scripts/deploy.ps1</code> in the repo.
                </p>
              )
            )}
          </Card>
        </section>

        {/* ---------- Ledger / activity ---------- */}
        <section id="ledger" className="container px-4 mx-auto pt-12 pb-20 scroll-mt-20">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-4xl lg:text-5xl font-semibold font-heading">Activity &amp; ledger</h2>
            <Button variant="secondary" onClick={downloadLedger}>
              Download ledger (JSON)
            </Button>
          </div>
          <div className="mt-8 bg-white border rounded overflow-hidden">
            {state.events.length === 0 ? (
              <p className="p-6 text-sm text-gray-500">No activity yet. Create or join a circle above.</p>
            ) : (
              <ul>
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
                    <li key={e.id} className="flex items-center gap-3 px-4 py-3 border-b last:border-b-0 text-sm transition duration-200 hover:bg-gray-50">
                      <Avatar personId={p.id} size="sm" />
                      <span>
                        <strong className="font-medium text-gray-900">{p.name}</strong>{' '}
                        <span className="text-gray-500">
                          {label} · circle #{e.circleId}
                        </span>
                      </span>
                      <span className="ml-auto bg-red-50 text-red-500 text-xs font-semibold rounded px-2 py-1">{e.type}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <p className="mt-4 text-sm text-gray-500">
            Treasurers on-chain: <code className="bg-gray-50 border rounded px-1 text-sm">python tools/indexer.py</code>{' '}
            exports the same circles straight from the realm over RPC.
          </p>
        </section>
      </main>

      <footer className="border-t">
        <div className="container px-4 mx-auto py-8">
          <p className="text-sm text-center text-gray-500">
            <strong className="font-medium text-gray-900">Upatu Pool</strong> — community savings circles on Gno.land testnet.
            Not official Gno.land branding; an independent builders' project.
          </p>
          <p className="mt-2 text-sm text-center text-gray-500">
            <a
              className="font-medium text-red-500 transition duration-200 hover:text-red-400"
              href={`https://latest.testnets.gno.land/r/${realmPath().replace('gno.land/r/', '')}`}
              target="_blank"
              rel="noreferrer"
            >
              View realm on gnoweb
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
