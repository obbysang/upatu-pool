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

/* Decorative star (inline SVG in place of nightsable-assets star*.svg) */
function Star({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M24 2l4.5 17.5L46 24l-17.5 4.5L24 46l-4.5-17.5L2 24l17.5-4.5L24 2z" fill="currentColor" />
    </svg>
  );
}

function LogoMark() {
  return (
    <span className="flex items-center gap-2">
      <svg width="38" height="38" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="20" cy="20" r="19" fill="#4ade80" />
        <path d="M13 10v9.5c0 4.7 3.1 7.5 7 7.5s7-2.8 7-7.5V10h-4.6v9.2c0 2.2-1 3.4-2.4 3.4s-2.4-1.2-2.4-3.4V10H13z" fill="#000" />
      </svg>
      <span className="text-lg font-bold tracking-tighter text-white">Upatu Pool</span>
    </span>
  );
}

export default function App() {
  // Mirrors the Alpine `mobileNavOpen` state from the reference design.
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

  const navLinks: Array<[string, string]> = [
    ['Circles', '#circles'],
    ['How it works', '#how'],
    ['On-chain state', '#chain'],
    ['Ledger', '#ledger'],
  ];

  return (
    <div className="min-h-screen bg-[#070807] text-white antialiased">
      {/* ================= Header + hero (Nightsable-style section) ================= */}
      <section id="top" className="relative overflow-hidden bg-black">
        {/* decorative blur + lines (inline SVG, cf. layer-blur.svg / lines.svg) */}
        <div aria-hidden="true" className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-green-500/20 blur-3xl" />
        <svg aria-hidden="true" className="pointer-events-none absolute top-24 right-0 hidden opacity-40 md:block" width="420" height="320" viewBox="0 0 420 320" fill="none" xmlns="http://www.w3.org/2000/svg">
          {Array.from({ length: 9 }).map((_, i) => (
            <path key={i} d={`M${-40 + i * 52} 330 L${160 + i * 52} -10`} stroke="#4ade80" strokeWidth="1" opacity={0.5 - i * 0.04} />
          ))}
        </svg>

        <div className="relative z-10 container mx-auto px-4">
          {/* Nav */}
          <div className="flex items-center justify-between pt-6">
            <div>
              <a href="#top" aria-label="Upatu Pool home"><LogoMark /></a>
            </div>
            <div className="flex items-center">
              <div className="hidden lg:block">
                <ul className="mr-12 flex items-center">
                  {navLinks.map(([label, href], i) => (
                    <li key={label} className={i < navLinks.length - 1 ? 'mr-12' : ''}>
                      <a href={href} className="font-medium tracking-tighter text-white transition hover:text-green-400 hover:opacity-90">{label}</a>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="hidden items-center gap-3 lg:flex">
                <span className="rounded-full bg-green-400/10 px-3 py-1.5 text-xs font-bold text-green-300 ring-1 ring-green-400/40">Local demo ledger</span>
                <span
                  title={adena ? 'Adena wallet detected in this browser' : 'No Adena wallet detected — install Adena to transact on-chain'}
                  className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white ring-1 ring-white/25"
                >
                  {adena ? 'Adena detected' : 'No wallet detected'}
                </span>
                <a
                  href="#circles"
                  className="inline-block rounded-full border-2 border-white px-8 py-4 tracking-tighter text-white transition duration-300 hover:border-green-400 hover:bg-green-400 hover:text-black focus:ring-4 focus:ring-green-400 focus:ring-opacity-40 focus:border-green-400 focus:outline-none"
                >
                  Start a circle
                </a>
              </div>
              <div className="lg:hidden">
                <button
                  onClick={() => setMobileNavOpen(!mobileNavOpen)}
                  className="relative z-10 inline-block"
                  aria-label="Open navigation menu"
                  aria-expanded={mobileNavOpen}
                >
                  <svg className="text-green-500" width="51" height="51" viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect width="56" height="56" rx="28" fill="currentColor" />
                    <path d="M37 32H19M37 24H19" stroke="black" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile drawer (React state, cf. Alpine x-data mobileNavOpen) */}
        <div className={`${mobileNavOpen ? 'block' : 'hidden'} fixed top-0 bottom-0 left-0 z-50 w-4/6 max-w-xs`}>
          <div onClick={() => setMobileNavOpen(false)} className="fixed inset-0 bg-black opacity-60" />
          <nav className="relative z-10 h-full overflow-y-auto bg-black px-9 pt-8" aria-label="Mobile">
            <div className="flex h-full flex-wrap justify-between">
              <div className="w-full">
                <div className="flex items-center justify-between">
                  <a href="#top" onClick={() => setMobileNavOpen(false)}><LogoMark /></a>
                  <button onClick={() => setMobileNavOpen(false)} className="inline-block text-white" aria-label="Close navigation menu">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M6 18L18 6M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>
              </div>
              <div className="flex w-full flex-col justify-center py-16">
                <ul>
                  {navLinks.map(([label, href]) => (
                    <li key={label} className="mb-8">
                      <a href={href} onClick={() => setMobileNavOpen(false)} className="font-medium tracking-tighter text-white">{label}</a>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex w-full flex-col justify-end pb-8">
                <a
                  href="#circles"
                  onClick={() => setMobileNavOpen(false)}
                  className="inline-block rounded-full border-2 border-white px-8 py-4 text-center tracking-tighter text-white transition duration-300 hover:border-green-400 hover:bg-green-400 hover:text-black"
                >
                  Start a circle
                </a>
              </div>
            </div>
          </nav>
        </div>

        {/* Hero body */}
        <div className="relative pt-20 pb-24 lg:pb-40">
          <div className="relative z-10 container mx-auto px-4">
            <div className="flex flex-wrap items-end">
              <div className="relative z-10 w-full p-2 md:w-1/2 lg:w-7/12">
                <div className="md:max-w-xl">
                  <span className="mb-2.5 inline-block text-sm font-medium tracking-tighter text-green-400">Upatu Card · chama, on-chain</span>
                  <h1 className="mb-8 text-6xl leading-[0.95] font-bold tracking-tighter text-white lg:text-8xl xl:text-[7.5rem]">
                    Save together. Get paid in turn.
                  </h1>
                  <p className="mb-10 max-w-md text-lg text-white">
                    A chama usually lives in one person's notebook. Upatu Pool puts the roster,
                    contributions and payout queue into a Gno.land realm anyone can verify —
                    so "who has paid this round?" stops being a WhatsApp argument.
                  </p>
                  <a
                    href="#circles"
                    className="inline-block rounded-full bg-green-400 px-8 py-4 tracking-tighter text-black transition duration-300 hover:bg-green-500 focus:ring-4 focus:ring-green-500 focus:ring-opacity-40 focus:outline-none"
                  >
                    Open a circle
                  </a>{' '}
                  <a
                    href="#how"
                    className="inline-block rounded-full border-2 border-white/40 px-8 py-4 tracking-tighter text-white transition duration-300 hover:border-green-400 hover:text-green-400"
                  >
                    How it works
                  </a>
                </div>
              </div>

              {/* Right visual: CSS pot card in place of headers/card.png, with stars */}
              <div className="w-full p-2 md:w-1/2 lg:w-5/12">
                <div className="relative mx-auto max-w-max md:mr-0">
                  <Star className="absolute -top-10 -left-10 h-10 w-10 text-green-400" />
                  <Star className="absolute top-44 -left-16 hidden h-8 w-8 text-green-300/70 lg:block" />
                  <Star className="absolute -right-8 -bottom-6 h-12 w-12 text-green-500/80" />
                  {heroCircle ? (
                    <div className="w-80 rotate-[-2deg] rounded-[28px] bg-green-400 p-6 text-black shadow-2xl shadow-green-500/20">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold tracking-tighter">UPATU CARD</span>
                        <span className="rounded-full bg-black px-2.5 py-1 text-[11px] font-bold text-green-300">Round {heroCircle.round}</span>
                      </div>
                      <p className="mt-8 text-lg leading-tight font-bold tracking-tighter">#{heroCircle.id} {heroCircle.name}</p>
                      <p className="mt-1 text-sm font-medium text-black/70">
                        {formatGnot(heroCircle.contributionUgnot)} each · {heroCircle.memberIds.length}/{heroCircle.maxMembers} members
                      </p>
                      <div className="mt-6 h-2.5 overflow-hidden rounded-full bg-black/20" role="progressbar" aria-valuenow={Math.round((heroCircle.contributed.filter(Boolean).length / Math.max(1, heroCircle.memberIds.length)) * 100)} aria-valuemin={0} aria-valuemax={100}>
                        <div className="h-full bg-black" style={{ width: `${Math.round((heroCircle.contributed.filter(Boolean).length / Math.max(1, heroCircle.memberIds.length)) * 100)}%` }} />
                      </div>
                      <div className="mt-5 flex items-end justify-between">
                        <div>
                          <p className="text-[11px] font-bold tracking-widest text-black/60 uppercase">Pot this round</p>
                          <p className="text-3xl font-bold tracking-tighter">{formatGnot(heroCircle.roundPotUgnot)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] font-bold tracking-widest text-black/60 uppercase">Next payout</p>
                          <p className="font-bold tracking-tighter">{nextRecipient(heroCircle).name}</p>
                        </div>
                      </div>
                      <div className="mt-6 flex items-center -space-x-2">
                        {heroCircle.memberIds.map((m) => <Avatar key={m} personId={m} size="sm" />)}
                      </div>
                    </div>
                  ) : (
                    <div className="w-80 rounded-[28px] bg-green-400 p-6 text-black"><p className="font-bold">No circles yet</p></div>
                  )}
                </div>
              </div>
            </div>

            {/* Stats */}
            <dl className="mt-14 grid grid-cols-2 gap-4 md:grid-cols-4">
              {[
                ['Circles', String(stats.circles)],
                ['Members (demo)', String(stats.members)],
                ['Volume handled', formatGnot(stats.volume)],
                ['Payouts released', String(stats.payouts)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                  <dt className="text-xs font-bold tracking-widest text-zinc-400 uppercase">{label}</dt>
                  <dd className="mt-1 text-2xl font-bold tracking-tighter">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-xs text-zinc-500">
              Figures above describe this browser's demo ledger only. Live chain state is in the
              "On-chain state" panel below and in gnoweb once deployed.
            </p>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-10">
        {notice && (
          <div role="status" className="mb-4 rounded-2xl bg-green-400/10 px-4 py-3 font-medium text-green-200 ring-1 ring-green-400/40">
            {notice}
          </div>
        )}
        {error && (
          <div role="alert" className="mb-4 rounded-2xl bg-red-950/60 px-4 py-3 font-medium text-red-200 ring-1 ring-red-500/40">
            {error}
          </div>
        )}

        {/* ---------- Actor picker ---------- */}
        <section aria-label="Demo identity" className="mb-8 rounded-3xl bg-white/5 p-4 ring-1 ring-white/10">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-bold tracking-tighter">Acting as (demo identities):</span>
            {PERSONAS.map((p) => (
              <button
                key={p.id}
                onClick={() => setActorId(p.id)}
                aria-pressed={actorId === p.id}
                className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ring-1 transition ${
                  actorId === p.id ? 'bg-green-400 text-black ring-green-400' : 'bg-white/5 text-white ring-white/20 hover:bg-white/10'
                }`}
              >
                <Avatar personId={p.id} size="sm" /> {p.name}
              </button>
            ))}
            <span className="text-xs text-zinc-400">These are labelled demo personas for the local ledger — not real wallets.</span>
            <button onClick={resetDemo} className="ml-auto text-sm font-semibold text-green-400 underline">
              Reset demo
            </button>
          </div>
        </section>

        {/* ---------- Circles board ---------- */}
        <section id="circles" className="scroll-mt-20">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-3xl font-bold tracking-tighter">Circles</h2>
            <p className="text-sm text-zinc-400">Select a circle, then join / contribute / release the pot below.</p>
          </div>

          {state.circles.length === 0 ? (
            <div className="rounded-3xl bg-white/5 p-8 text-center ring-1 ring-white/10">
              <p className="font-bold tracking-tighter">No circles yet.</p>
              <p className="mt-1 text-sm text-zinc-400">Create the first one with the form — it takes ten seconds.</p>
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
                    className={`rounded-3xl p-5 text-left ring-2 transition ${
                      isSel ? 'bg-white/10 ring-green-400' : 'bg-white/5 ring-white/10 hover:ring-green-400/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold tracking-tighter">#{c.id} {c.name}</h3>
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-bold">Round {c.round}</span>
                    </div>
                    <p className="mt-1 text-sm text-zinc-400">
                      {formatGnot(c.contributionUgnot)} each · {c.memberIds.length}/{c.maxMembers} members
                    </p>
                    <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                      <div className="h-full bg-green-400" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-2 text-sm font-semibold">
                      {paidCount}/{c.memberIds.length} paid · Pot {formatGnot(c.roundPotUgnot)}
                    </p>
                    <div className="mt-3 flex items-center gap-1.5">
                      {c.memberIds.map((m) => <Avatar key={m} personId={m} size="sm" />)}
                      {nextRecipient(c) && (
                        <span className="ml-2 text-xs font-semibold text-zinc-400">Next: {nextRecipient(c).name}</span>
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
            <div className="rounded-3xl bg-white/5 p-6 ring-1 ring-white/10">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold tracking-tighter">#{selected.id} {selected.name}</h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    {formatGnot(selected.contributionUgnot)} per member per round · Round {selected.round} ·
                    Total paid out {formatGnot(selected.totalPaidOutUgnot)}
                  </p>
                </div>
                {selected.memberIds.length < selected.maxMembers && (
                  <button
                    onClick={() => handleJoin(selected.id)}
                    className="rounded-full border-2 border-white px-5 py-2.5 text-sm font-bold tracking-tighter text-white transition duration-300 hover:border-green-400 hover:bg-green-400 hover:text-black"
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
                    <li key={m} className="flex flex-wrap items-center gap-3 rounded-2xl bg-black/40 px-3 py-2 ring-1 ring-white/10">
                      <Avatar personId={m} size="sm" />
                      <span className="font-bold tracking-tighter">{p.name}</span>
                      {isNext && <span className="rounded-full bg-green-400 px-2 py-0.5 text-xs font-bold text-black">next payout</span>}
                      {i === 0 && <span className="text-xs text-zinc-500">creator</span>}
                      <span className="ml-auto">
                        {selected.contributed[i] ? (
                          <span className="font-bold text-green-400">Paid ✓</span>
                        ) : (
                          <button
                            onClick={() => handleContribute(selected.id, m)}
                            className="rounded-full bg-green-400 px-4 py-2 text-sm font-bold tracking-tighter text-black transition hover:bg-green-500 focus:ring-4 focus:ring-green-500 focus:ring-opacity-40 focus:outline-none"
                          >
                            Contribute {formatGnot(selected.contributionUgnot)}
                          </button>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-6 border-t border-white/10 pt-5">
                {funded ? (
                  <>
                    <p className="font-semibold text-green-300">
                      Fully funded — pot of {formatGnot(selected.roundPotUgnot)} ready for {next?.name}.
                    </p>
                    <button
                      onClick={() => handlePayout(selected.id)}
                      className="mt-3 w-full rounded-full bg-green-400 px-5 py-4 font-bold tracking-tighter text-black transition hover:bg-green-500 focus:ring-4 focus:ring-green-500 focus:ring-opacity-40 focus:outline-none"
                    >
                      Release pot to {next?.name}
                    </button>
                    <p className="mt-2 text-xs text-zinc-500">
                      On-chain, Payout() fixes the recipient from the queue — the caller cannot redirect it.
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-zinc-400">
                    Payout unlocks automatically when every member has paid this round
                    ({selected.contributed.filter(Boolean).length}/{selected.memberIds.length} so far).
                  </p>
                )}
              </div>
            </div>

            {/* Create form */}
            <form onSubmit={handleCreate} className="h-fit rounded-3xl bg-white/5 p-6 ring-1 ring-white/10">
              <h2 className="text-lg font-bold tracking-tighter">Start a circle</h2>
              <label className="mt-4 block text-sm font-bold" htmlFor="cname">Circle name</label>
              <input
                id="cname"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Eldoret Teachers 01"
                required
                maxLength={64}
                className="mt-1 w-full rounded-2xl border border-white/15 bg-black/40 px-3 py-2.5 text-white placeholder:text-zinc-500 focus:border-green-400 focus:ring-2 focus:ring-green-400/30 focus:outline-none"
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
                className="mt-1 w-full rounded-2xl border border-white/15 bg-black/40 px-3 py-2.5 text-white focus:border-green-400 focus:ring-2 focus:ring-green-400/30 focus:outline-none"
              />
              <label className="mt-4 block text-sm font-bold" htmlFor="cmax">Max members (2–50)</label>
              <input
                id="cmax"
                type="number"
                min={2}
                max={50}
                value={newMax}
                onChange={(e) => setNewMax(e.target.value)}
                required
                className="mt-1 w-full rounded-2xl border border-white/15 bg-black/40 px-3 py-2.5 text-white focus:border-green-400 focus:ring-2 focus:ring-green-400/30 focus:outline-none"
              />
              <p className="mt-3 text-sm text-zinc-400">
                Creator: <strong className="text-white">{personaById(actorId).name}</strong> (member #1, first in queue)
              </p>
              <button type="submit" className="mt-4 w-full rounded-full bg-green-400 px-5 py-3.5 font-bold tracking-tighter text-black transition hover:bg-green-500 focus:ring-4 focus:ring-green-500 focus:ring-opacity-40 focus:outline-none">
                Create circle
              </button>
            </form>
          </section>
        )}

        {/* ---------- How it works ---------- */}
        <section id="how" className="mt-14 scroll-mt-20">
          <h2 className="text-3xl font-bold tracking-tighter">How it works</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-4">
            {[
              ['1 · Create', 'A member starts a circle: fixed contribution, max seats. They become member #1 in the payout queue.'],
              ['2 · Join', 'Others take free seats. The roster is realm state — visible to everyone, editable by no one.'],
              ['3 · Contribute', 'Each round, every member pays the same ugnot amount. Paid members tick off in public.'],
              ['4 · Payout', 'At 100% funded, anyone can trigger Payout(). The pot goes to the next member in queue. Round advances.'],
            ].map(([title, body]) => (
              <div key={title} className="rounded-3xl bg-white/5 p-5 ring-1 ring-white/10">
                <h3 className="font-bold tracking-tighter text-green-400">{title}</h3>
                <p className="mt-2 text-sm text-zinc-400">{body}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 max-w-3xl text-sm text-zinc-400">
            The rules above are enforced by the Gno realm (<code className="rounded bg-white/10 px-1">CreateCircle</code>,{' '}
            <code className="rounded bg-white/10 px-1">JoinCircle</code>,{' '}
            <code className="rounded bg-white/10 px-1">Contribute</code>,{' '}
            <code className="rounded bg-white/10 px-1">Payout</code>) — this page's local demo
            mirrors them 1:1 so judges can drive the{' '}
            <a className="font-semibold text-green-400 underline" href="#circles">full cycle</a> without a wallet first.
          </p>
        </section>

        {/* ---------- On-chain panel ---------- */}
        <section id="chain" className="mt-14 scroll-mt-20 rounded-3xl bg-black p-6 ring-1 ring-green-400/25">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold tracking-tighter">On-chain state (live read)</h2>
              <p className="mt-1 text-sm text-zinc-300">
                Realm: <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs">{realmPath()}</code>
              </p>
              <p className="text-sm text-zinc-500">RPC: {rpcUrl()} · read-only via vm/qrender</p>
            </div>
            <button
              onClick={refreshChain}
              disabled={chainLoading}
              className="rounded-full bg-green-400 px-6 py-3 font-bold tracking-tighter text-black transition hover:bg-green-500 disabled:opacity-60"
            >
              {chainLoading ? 'Reading…' : 'Read from chain'}
            </button>
          </div>
          {chainError && <p role="alert" className="mt-4 rounded-2xl bg-red-950 px-4 py-3 text-sm text-red-200 ring-1 ring-red-800">{chainError}</p>}
          {chainText ? (
            <pre className="mt-4 max-h-96 overflow-auto rounded-2xl bg-white/5 p-4 text-sm whitespace-pre-wrap ring-1 ring-white/10">{chainText}</pre>
          ) : (
            !chainError && (
              <p className="mt-4 text-sm text-zinc-300">
                Nothing fetched yet. Hit "Read from chain" — before deployment this honestly reports
                that the realm cannot be read at this path yet. Deployment steps: see{' '}
                <code className="rounded bg-white/10 px-1">scripts/deploy.ps1</code> in the repo.
              </p>
            )
          )}
        </section>

        {/* ---------- Ledger / activity ---------- */}
        <section id="ledger" className="mt-14 scroll-mt-20">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-3xl font-bold tracking-tighter">Activity &amp; ledger</h2>
            <button onClick={downloadLedger} className="rounded-full border-2 border-white px-6 py-3 font-bold tracking-tighter text-white transition duration-300 hover:border-green-400 hover:bg-green-400 hover:text-black">
              Download ledger (JSON)
            </button>
          </div>
          <div className="overflow-hidden rounded-3xl bg-white/5 ring-1 ring-white/10">
            {state.events.length === 0 ? (
              <p className="p-6 text-sm text-zinc-400">No activity yet. Create or join a circle above.</p>
            ) : (
              <ul className="divide-y divide-white/10">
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
                        <strong>{p.name}</strong> {label} · <span className="text-zinc-500">circle #{e.circleId}</span>
                      </span>
                      <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-xs font-bold text-zinc-300">
                        {e.type}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <p className="mt-3 text-sm text-zinc-500">
            Treasurers on-chain: <code className="rounded bg-white/10 px-1">python tools/indexer.py</code> exports
            the same circles straight from the realm over RPC.
          </p>
        </section>
      </main>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-zinc-500">
          <p><strong className="text-white">Upatu Pool</strong> — community savings circles on Gno.land testnet. Not official Gno.land branding; an independent builders' project.</p>
          <p>
            <a className="font-semibold text-green-400 underline" href={`https://latest.testnets.gno.land/r/${realmPath().replace('gno.land/r/', '')}`} target="_blank" rel="noreferrer">
              View realm on gnoweb
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
