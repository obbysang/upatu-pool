import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, FilePen, ShieldCheck, Users } from 'lucide-react';
import CoreHero from '@/components/ui/syntra-hero';
import { SyntraMark } from '@/components/ui/syntra/navbar';
import { Eyebrow, FlipButton, GlassCard, Reveal, Section, SectionHeading } from '@/components/ui/primitives';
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
  type PoolState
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

const STEP_ICONS = [FilePen, Users, ShieldCheck, ArrowRight];
const STEPS = [
  ['Create', 'A member starts a circle: fixed contribution, max seats. They become member #1 in the payout queue.'],
  ['Join', 'Others take free seats. The roster is realm state — visible to everyone, editable by no one.'],
  ['Contribute', 'Each round, every member pays the same ugnot amount. Paid members tick off in public.'],
  ['Payout', 'At 100% funded, anyone can trigger Payout(). The pot goes to the next member in queue. Round advances.']
] as const;

const inputClass =
  'w-full h-12 rounded-full border border-n3-line bg-white/70 px-5 text-[15px] text-n3-ink placeholder:text-n3-grey transition duration-200 focus:outline-none focus:border-n3-accent';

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

  const selected: Circle | undefined = state.circles.find((c) => c.id === selectedId) ?? state.circles[0];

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
        maxMembers: max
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
          `Live reads use ${rpcUrl()} — if the realm is not deployed yet, this panel stays empty by design.`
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
      events: state.events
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
    <div className='bg-n3-page font-n3-sans text-n3-ink antialiased'>
      {/* Syntra navbar + hero (the site navbar and hero — verbatim component) */}
      <CoreHero />

      <main>
        {/* ---------- Notices ---------- */}
        {(notice || error) && (
          <div className='n3-frame mx-auto max-w-360 pt-8'>
            {notice && (
              <div role='status' className='n3-stage-card px-5 py-4 text-[15px]'>
                {notice}
              </div>
            )}
            {error && (
              <div role='alert' className='n3-stage-card n3-stage-card-lit px-5 py-4 text-[15px] text-n3-accent'>
                {error}
              </div>
            )}
          </div>
        )}

        {/* ---------- Circles ---------- */}
        <Section id='circles'>
          <Reveal>
            <SectionHeading
              eyebrow='Your circles'
              title='Every member, every payment,'
              accentWord='in public.'
              body="Select a circle, then join, contribute and release the pot. The browser demo mirrors the realm's rules exactly — the chain panel below reads live state."
            />
          </Reveal>

          {/* Demo identity picker */}
          <Reveal delay={0.08}>
            <GlassCard className='mt-10'>
              <div className='flex flex-wrap items-center gap-3'>
                <span className='text-[15px] font-medium'>Acting as (demo identities)</span>
                <span className='bg-n3-accent/10 text-n3-accent rounded-full px-2.5 py-1 text-xs font-semibold'>
                  Local demo ledger
                </span>
                <span className='border-n3-line rounded-full border px-2.5 py-1 text-xs font-semibold'>
                  {adena ? 'Adena detected' : 'No wallet detected'}
                </span>
                {PERSONAS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setActorId(p.id)}
                    aria-pressed={actorId === p.id}
                    className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition duration-200 ${
                      actorId === p.id
                        ? 'border-n3-ink bg-n3-ink text-white'
                        : 'border-n3-line bg-white/50 hover:text-n3-accent'
                    }`}
                  >
                    <Avatar personId={p.id} size='sm' /> {p.name}
                  </button>
                ))}
                <span className='text-sm text-n3-grey'>Labelled demo personas — not real wallets.</span>
                <button
                  onClick={resetDemo}
                  className='ml-auto text-sm font-medium text-n3-accent underline transition duration-200 hover:text-n3-ink'
                >
                  Reset demo
                </button>
              </div>
              <p className='mt-4 text-sm text-n3-grey'>
                This browser's ledger: {stats.circles} circle(s) · {stats.members} members ·{' '}
                {formatGnot(stats.volume)} handled · {stats.payouts} payout(s) released. Live chain state is in the
                on-chain panel below.
              </p>
            </GlassCard>
          </Reveal>

          {state.circles.length === 0 ? (
            <GlassCard className='mt-8 text-center'>
              <p className='text-lg font-semibold tracking-[-0.015em]'>No circles yet.</p>
              <p className='mt-1 text-sm text-n3-grey'>Create the first one with the form — it takes ten seconds.</p>
            </GlassCard>
          ) : (
            <div className='mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3'>
              {state.circles.map((c) => {
                const paidCount = c.contributed.filter(Boolean).length;
                const pct = c.memberIds.length ? Math.round((paidCount / c.memberIds.length) * 100) : 0;
                const isSel = selected?.id === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    aria-pressed={isSel}
                    className={`n3-stage-card block w-full p-6 text-left transition duration-200 ${isSel ? 'n3-stage-card-lit' : ''}`}
                  >
                    <div className='flex items-start justify-between gap-2'>
                      <h3 className='text-lg font-semibold tracking-[-0.015em]'>
                        #{c.id} {c.name}
                      </h3>
                      <span className='bg-n3-accent/10 text-n3-accent shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold'>
                        Round {c.round}
                      </span>
                    </div>
                    <p className='mt-1 text-sm text-n3-grey'>
                      {formatGnot(c.contributionUgnot)} each · {c.memberIds.length}/{c.maxMembers} members
                    </p>
                    <div
                      className='bg-n3-accent/10 mt-4 h-2 overflow-hidden rounded-full'
                      role='progressbar'
                      aria-label={`Round ${c.round} funding progress for ${c.name}`}
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div className='bg-n3-accent h-full rounded-full' style={{ width: `${pct}%` }} />
                    </div>
                    <p className='mt-3 text-sm font-medium'>
                      {paidCount}/{c.memberIds.length} paid · Pot {formatGnot(c.roundPotUgnot)}
                    </p>
                    <div className='mt-3 flex items-center gap-1.5'>
                      {c.memberIds.map((m) => (
                        <Avatar key={m} personId={m} size='sm' />
                      ))}
                      {nextRecipient(c) && (
                        <span className='ml-2 text-sm text-n3-grey'>Next: {nextRecipient(c).name}</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Selected circle detail + create form */}
          {selected && (
            <div className='mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-12'>
              <Reveal>
                <GlassCard>
                  <div className='flex flex-wrap items-start justify-between gap-3'>
                    <div>
                      <h2 className='text-lg font-semibold tracking-[-0.015em]'>
                        #{selected.id} {selected.name}
                      </h2>
                      <p className='mt-1 text-sm text-n3-grey'>
                        {formatGnot(selected.contributionUgnot)} per member per round · Round {selected.round} · Total
                        paid out {formatGnot(selected.totalPaidOutUgnot)}
                      </p>
                    </div>
                    {selected.memberIds.length < selected.maxMembers && (
                      <FlipButton variant='secondary' size='sm' onClick={() => handleJoin(selected.id)} labelClassName='gap-2'>
                        Join as {personaById(actorId).name}
                      </FlipButton>
                    )}
                  </div>

                  <ol className='mt-6'>
                    {selected.memberIds.map((m, i) => {
                      const p = personaById(m);
                      const isNext = next && next.id === m;
                      return (
                        <li key={m} className='border-n3-line/70 flex flex-wrap items-center gap-3 border-b py-3 last:border-b-0'>
                          <Avatar personId={m} size='sm' />
                          <span className='text-sm font-medium'>{p.name}</span>
                          {isNext && (
                            <span className='bg-n3-accent/10 text-n3-accent rounded-full px-2.5 py-1 text-xs font-semibold'>
                              Next payout
                            </span>
                          )}
                          {i === 0 && <span className='text-sm text-n3-grey'>creator</span>}
                          <span className='ml-auto'>
                            {selected.contributed[i] ? (
                              <span className='text-sm font-medium text-n3-accent'>Paid ✓</span>
                            ) : (
                              <FlipButton
                                variant='primary'
                                size='sm'
                                onClick={() => handleContribute(selected.id, m)}
                                labelClassName='gap-2'
                              >
                                Contribute {formatGnot(selected.contributionUgnot)}
                              </FlipButton>
                            )}
                          </span>
                        </li>
                      );
                    })}
                  </ol>

                  <div className='mt-6'>
                    {funded ? (
                      <>
                        <p className='text-[15px] font-medium text-n3-accent'>
                          Fully funded — pot of {formatGnot(selected.roundPotUgnot)} ready for {next?.name}.
                        </p>
                        <FlipButton variant='primary' className='mt-4 w-full justify-center' onClick={() => handlePayout(selected.id)}>
                          Release pot to {next?.name}
                          <ArrowRight className='size-4' strokeWidth={1.8} aria-hidden />
                        </FlipButton>
                        <p className='mt-3 text-sm text-n3-grey'>
                          On-chain, Payout() fixes the recipient from the queue — the caller cannot redirect it.
                        </p>
                      </>
                    ) : (
                      <p className='text-sm text-n3-grey'>
                        Payout unlocks automatically when every member has paid this round (
                        {selected.contributed.filter(Boolean).length}/{selected.memberIds.length} so far).
                      </p>
                    )}
                  </div>
                </GlassCard>
              </Reveal>

              <Reveal delay={0.08}>
                <form onSubmit={handleCreate}>
                  <GlassCard>
                    <Eyebrow>New circle</Eyebrow>
                    <h2 className='mt-4 text-lg font-semibold tracking-[-0.015em]'>Start a circle</h2>
                    <div className='mt-6 space-y-4'>
                      <div>
                        <label className='text-[15px] font-medium' htmlFor='cname'>
                          Circle name
                        </label>
                        <input
                          id='cname'
                          value={newName}
                          onChange={(e) => setNewName(e.target.value)}
                          placeholder='e.g. Eldoret Teachers 01'
                          required
                          maxLength={64}
                          className={`${inputClass} mt-2`}
                        />
                      </div>
                      <div>
                        <label className='text-[15px] font-medium' htmlFor='camt'>
                          Contribution per round (GNOT)
                        </label>
                        <input
                          id='camt'
                          type='number'
                          step='any'
                          min='0.000001'
                          value={newContribution}
                          onChange={(e) => setNewContribution(e.target.value)}
                          required
                          className={`${inputClass} mt-2`}
                        />
                      </div>
                      <div>
                        <label className='text-[15px] font-medium' htmlFor='cmax'>
                          Max members (2–50)
                        </label>
                        <input
                          id='cmax'
                          type='number'
                          min={2}
                          max={50}
                          value={newMax}
                          onChange={(e) => setNewMax(e.target.value)}
                          required
                          className={`${inputClass} mt-2`}
                        />
                      </div>
                    </div>
                    <p className='mt-4 text-sm text-n3-grey'>
                      Creator: <strong className='font-medium text-n3-ink'>{personaById(actorId).name}</strong> (member
                      #1, first in queue)
                    </p>
                    <FlipButton variant='primary' type='submit' className='mt-5 w-full justify-center'>
                      Create circle
                      <ArrowRight className='size-4' strokeWidth={1.8} aria-hidden />
                    </FlipButton>
                  </GlassCard>
                </form>
              </Reveal>
            </div>
          )}
        </Section>

        {/* ---------- How it works ---------- */}
        <Section id='how'>
          <Reveal>
            <SectionHeading
              eyebrow='How a round works'
              title='Four steps,'
              accentWord='enforced.'
              body="The rules are enforced by the Gno realm (CreateCircle, JoinCircle, Contribute, Payout) — this page's local demo mirrors them 1:1 so judges can drive the full cycle without a wallet first."
            />
          </Reveal>
          <div className='mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4'>
            {STEPS.map(([title, body], i) => {
              const Icon = STEP_ICONS[i];
              return (
                <Reveal key={title} delay={i * 0.08}>
                  <GlassCard className='h-full'>
                    <div className='flex items-center justify-between'>
                      <span className='text-sm font-medium text-n3-grey tabular-nums'>{String(i + 1).padStart(2, '0')}</span>
                      <Icon className='text-n3-accent size-5' strokeWidth={1.7} aria-hidden />
                    </div>
                    <h3 className='mt-4 text-[17px] font-semibold tracking-[-0.015em]'>{title}</h3>
                    <p className='text-n3-grey mt-2 text-[15px] leading-[1.6]'>{body}</p>
                  </GlassCard>
                </Reveal>
              );
            })}
          </div>
        </Section>

        {/* ---------- On-chain panel ---------- */}
        <Section id='chain'>
          <Reveal>
            <GlassCard>
              <div className='flex flex-wrap items-center justify-between gap-4'>
                <div>
                  <Eyebrow>Live read</Eyebrow>
                  <h2 className='mt-4 text-lg font-semibold tracking-[-0.015em]'>On-chain state</h2>
                  <p className='mt-2 text-sm text-n3-grey'>
                    Realm:{' '}
                    <code className='bg-n3-accent/10 text-n3-accent rounded-full px-2.5 py-1 text-xs font-semibold'>
                      {realmPath()}
                    </code>
                  </p>
                  <p className='mt-1 text-sm text-n3-grey'>RPC {rpcUrl()} · read-only via vm/qrender</p>
                </div>
                <FlipButton variant='primary' onClick={refreshChain} disabled={chainLoading} labelClassName='gap-2'>
                  {chainLoading ? 'Reading…' : 'Read from chain'}
                </FlipButton>
              </div>
              {chainError && (
                <p role='alert' className='border-n3-accent/40 mt-5 rounded-2xl border bg-white/60 px-5 py-4 text-sm text-n3-accent'>
                  {chainError}
                </p>
              )}
              {chainText ? (
                <pre className='border-n3-line mt-5 max-h-96 overflow-auto rounded-2xl border bg-white/60 p-5 text-sm whitespace-pre-wrap'>
                  {chainText}
                </pre>
              ) : (
                !chainError && (
                  <p className='mt-5 text-sm text-n3-grey'>
                    Nothing fetched yet. Hit "Read from chain" — before deployment this honestly reports that the realm
                    cannot be read at this path yet. Deployment steps: see{' '}
                    <code className='border-n3-line rounded-full border bg-white/60 px-2 py-0.5 text-sm'>scripts/deploy.ps1</code>{' '}
                    in the repo.
                  </p>
                )
              )}
            </GlassCard>
          </Reveal>
        </Section>

        {/* ---------- Ledger / activity ---------- */}
        <Section id='ledger'>
          <Reveal>
            <div className='flex flex-wrap items-end justify-between gap-4'>
              <SectionHeading eyebrow='Activity' title='The ledger' accentWord='everyone can audit.' />
              <FlipButton variant='secondary' onClick={downloadLedger} labelClassName='gap-2'>
                Download ledger (JSON)
              </FlipButton>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div className='n3-stage-card mt-10 overflow-hidden'>
              {state.events.length === 0 ? (
                <p className='p-6 text-sm text-n3-grey'>No activity yet. Create or join a circle above.</p>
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
                      <li
                        key={e.id}
                        className='border-n3-line/70 flex items-center gap-3 border-b px-5 py-3.5 text-sm transition duration-200 last:border-b-0 hover:bg-white/60'
                      >
                        <Avatar personId={p.id} size='sm' />
                        <span>
                          <strong className='font-medium text-n3-ink'>{p.name}</strong>{' '}
                          <span className='text-n3-grey'>
                            {label} · circle #{e.circleId}
                          </span>
                        </span>
                        <span className='bg-n3-accent/10 text-n3-accent ml-auto rounded-full px-2.5 py-1 text-xs font-semibold'>
                          {e.type}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <p className='mt-4 text-sm text-n3-grey'>
              Treasurers on-chain:{' '}
              <code className='border-n3-line rounded-full border bg-white/60 px-2 py-0.5 text-sm'>python tools/indexer.py</code>{' '}
              exports the same circles straight from the realm over RPC.
            </p>
          </Reveal>
        </Section>
      </main>

      {/* ---------- Footer ---------- */}
      <footer className='border-n3-line border-t'>
        <div className='n3-frame mx-auto flex max-w-360 flex-wrap items-center justify-between gap-4 py-10'>
          <a href='#top' aria-label='Upatu Pool home' className='flex items-center gap-2.5'>
            <SyntraMark className='size-7' />
            <span className='text-[20px] font-medium tracking-[-0.04em]'>upatu pool</span>
          </a>
          <p className='text-sm text-n3-grey'>
            Community savings circles on Gno.land testnet — an independent builders' project, not official Gno.land
            branding. ·{' '}
            <a
              className='text-n3-accent font-medium transition duration-200 hover:text-n3-ink'
              href={`https://latest.testnets.gno.land/r/${realmPath().replace('gno.land/r/', '')}`}
              target='_blank'
              rel='noreferrer'
            >
              View realm on gnoweb
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
