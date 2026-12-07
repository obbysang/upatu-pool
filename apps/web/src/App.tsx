import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Copy, FilePen, RefreshCw, ShieldCheck, Users, Wallet } from 'lucide-react';
import { SyntraMark } from '@/components/ui/syntra/navbar';
import { Eyebrow, FlipButton, GlassCard, Reveal, Section, SectionHeading } from '@/components/ui/primitives';
import {
  PERSONAS,
  StateActive,
  StateCancelled,
  StateCompleted,
  StateForming,
  UGNOT_PER_GNOT,
  cancelCircle,
  closeRound,
  contribute,
  createCircle,
  deadlinePassed,
  formatGnot,
  isFullyFunded,
  joinCircle,
  nextRecipient,
  payout,
  personaById,
  seedState,
  startCircle,
  stateName,
  type Circle,
  type PoolState
} from './lib/pool';
import {
  adenaNetworkHint,
  callViaAdena,
  connectAdena,
  fetchBalanceUgnot,
  fetchLiveCircles,
  fetchRealmRender,
  fetchReputation,
  gnoscanTxUrl,
  hasAdena,
  realmPath,
  rpcUrl,
  type LiveCircle,
  type Reputation
} from './lib/chain';

const CoreHero = lazy(() => import('@/components/ui/syntra-hero'));

const STORAGE_KEY = 'upatu-pool-v1';

type Lang = 'en' | 'sw';
type Mode = 'live' | 'sandbox';

const T: Record<string, { en: string; sw: string }> = {
  circlesEyebrow: { en: 'Your circles', sw: 'Midua yako' },
  circlesTitle: { en: 'Every member, every payment,', sw: 'Kila mwanachama, kila malipo,' },
  circlesAccent: { en: 'in public.', sw: 'hadharani.' },
  circlesBody: {
    en: "Select a circle, then join, contribute and release the pot. Live mode transacts on the Onyx testnet via Adena; sandbox is a labelled local rehearsal.",
    sw: 'Chagua kikundi, kisha jiunge, changia na utoe chungu. Hali ya moja kwa moja inafanya miamala kwenye Onyx kupitia Adena; sandbox ni mazoezi ya ndani.'
  },
  liveChain: { en: 'Live chain', sw: 'Mnyororo wa moja kwa moja' },
  sandbox: { en: 'Sandbox', sw: 'Sandbox' },
  sandboxBanner: {
    en: 'Sandbox — try without a wallet. Everything here is simulated locally and never touches the chain.',
    sw: 'Sandbox — jaribu bila pochi. Kila kitu hapa ni cha kuigiza kwenye kivinjari chako, hakigusi mnyororo.'
  },
  switchLive: { en: 'Switch to live', sw: 'Badili hadharani' },
  connect: { en: 'Connect Adena', sw: 'Unganisha Adena' },
  connected: { en: 'Connected', sw: 'Umeunganishwa' },
  refresh: { en: 'Refresh', sw: 'Onyesha upya' },
  create: { en: 'Create circle', sw: 'Tengeneza kikundi' },
  joinAs: { en: 'Join as', sw: 'Jiunge kama' },
  contribute: { en: 'Contribute', sw: 'Changia' },
  payout: { en: 'Payout', sw: 'Lipua' },
  closeRound: { en: 'Close round', sw: 'Funga awamu' },
  startCircle: { en: 'Start circle', sw: 'Anzisha kikundi' },
  cancelCircle: { en: 'Cancel circle', sw: 'Ghairi kikundi' },
  releasePot: { en: 'Release pot to', sw: 'Toa chungu kwa' },
  share: { en: 'Share this circle', sw: 'Shiriki kikundi hiki' },
  howEyebrow: { en: 'How a round works', sw: 'Awamu inavyofanya kazi' },
  howTitle: { en: 'Four steps,', sw: 'Hatua nne,' },
  howAccent: { en: 'enforced.', sw: 'zinazotekelezwa.' },
  onchain: { en: 'On-chain state', sw: 'Hali ya mnyororo' },
  readChain: { en: 'Read from chain', sw: 'Soma mnyororo' },
  ledger: { en: 'The ledger', sw: 'Daftari' },
  ledgerAccent: { en: 'everyone can audit.', sw: 'ambalo kila mtu anaweza kukagua.' },
  download: { en: 'Download ledger (JSON)', sw: 'Pakua daftari (JSON)' },
  reputation: { en: 'Savings reputation', sw: 'Sifa ya akiba' },
  checkRep: { en: 'Check reputation', sw: 'Angalia sifa' }
};

function loadState(): PoolState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PoolState;
      if (parsed && Array.isArray(parsed.circles) && parsed.circles[0] && 'state' in parsed.circles[0]) return parsed;
    }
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
const STEPS: Array<[string, string, string]> = [
  ['Create', 'Tengeneza', 'A member starts a circle: fixed contribution, max seats. They become member #1 in the payout queue.'],
  ['Join', 'Jiunge', 'Others take free seats. The roster is realm state — visible to everyone, editable by no one.'],
  ['Contribute', 'Changia', 'Each round, every member pays the same ugnot amount. Paid members tick off in public.'],
  ['Payout', 'Lipua', 'At 100% funded, anyone can trigger Payout(). The pot goes to the next member in queue. Round advances.']
];

const inputClass =
  'w-full h-12 rounded-full border border-n3-line bg-white/70 px-5 text-[15px] text-n3-ink placeholder:text-n3-grey transition duration-200 focus:outline-none focus:border-n3-accent';

function progressBar(bp: number): string {
  const filled = Math.min(20, Math.round((bp * 20) / 10000));
  return '█'.repeat(filled) + '░'.repeat(20 - filled);
}

export default function App() {
  const [lang, setLang] = useState<Lang>('en');
  const t = (k: string) => T[k]?.[lang] ?? T[k]?.en ?? k;
  const [mode, setMode] = useState<Mode>('live');

  /* ── sandbox state ── */
  const [state, setState] = useState<PoolState>(loadState);
  const [sandboxSel, setSandboxSel] = useState<number>(() => loadState().circles[0]?.id ?? 1);
  const [actorId, setActorId] = useState('wanjiru');

  /* ── live state ── */
  const [liveCircles, setLiveCircles] = useState<LiveCircle[]>([]);
  const [liveSel, setLiveSel] = useState(1);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState('');
  const [wallet, setWallet] = useState<string | null>(null);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [wrongNetwork, setWrongNetwork] = useState(false);
  const [txPending, setTxPending] = useState('');
  const [txHash, setTxHash] = useState('');
  const [repAddress, setRepAddress] = useState('');
  const [rep, setRep] = useState<Reputation | null>(null);

  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // create form (shared fields; live uses them in calls, sandbox locally)
  const [newName, setNewName] = useState('');
  const [newContribution, setNewContribution] = useState('1');
  const [newMax, setNewMax] = useState('6');
  const [newDeposit, setNewDeposit] = useState('0');
  const [newRoundDays, setNewRoundDays] = useState('7');

  // on-chain panel
  const [chainText, setChainText] = useState('');
  const [chainError, setChainError] = useState('');
  const [chainLoading, setChainLoading] = useState(false);
  const [adenaPresent] = useState(hasAdena);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage unavailable */
    }
  }, [state]);

  async function refreshLive() {
    setLiveLoading(true);
    setLiveError('');
    try {
      const circles = await fetchLiveCircles();
      setLiveCircles(circles);
      if (circles[0] && !circles.find((c) => c.id === liveSel)) setLiveSel(circles[0].id);
    } catch (e) {
      setLiveCircles([]);
      setLiveError(
        `${e instanceof Error ? e.message : 'Could not read the realm.'} The realm may still be enabling on-chain — retry in a minute.`
      );
    } finally {
      setLiveLoading(false);
    }
  }

  useEffect(() => {
    void refreshLive();
    // Deep link: /#circle/<id>
    const m = window.location.hash.match(/^#circle\/(\d+)$/);
    if (m) {
      const id = parseInt(m[1], 10);
      setLiveSel(id);
      setSandboxSel(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sandboxSelected: Circle | undefined = state.circles.find((c) => c.id === sandboxSel) ?? state.circles[0];
  const liveSelected: LiveCircle | undefined = liveCircles.find((c) => c.id === liveSel) ?? liveCircles[0];
  const fundedSandbox = sandboxSelected ? isFullyFunded(sandboxSelected) : false;

  function runSandbox(fn: (s: PoolState) => string) {
    setError('');
    setNotice('');
    setState((prev) => {
      const next: PoolState = JSON.parse(JSON.stringify(prev)) as PoolState;
      try {
        const msg = fn(next);
        if (msg) setNotice(msg);
        return next;
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Something went wrong.');
        return prev;
      }
    });
  }

  async function runLive(label: string, call: () => Promise<string>) {
    setError('');
    setNotice('');
    setTxHash('');
    setTxPending(label);
    try {
      const hash = await call();
      setTxHash(hash);
      setNotice(`${label} confirmed.`);
      await refreshLive();
      if (wallet) setWalletBalance(await fetchBalanceUgnot(wallet).catch(() => null));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Transaction failed.');
    } finally {
      setTxPending('');
    }
  }

  function requireWallet(): string {
    if (!wallet) {
      setError('Connect Adena first (top of this section), or switch to Sandbox to rehearse without a wallet.');
      throw new Error('no wallet');
    }
    return wallet;
  }

  async function handleConnect() {
    setError('');
    try {
      const address = await connectAdena();
      setWallet(address);
      setRepAddress(address);
      const [bal, hint] = await Promise.all([fetchBalanceUgnot(address).catch(() => null), adenaNetworkHint()]);
      setWalletBalance(bal);
      setWrongNetwork(hint !== null && !/onyx|testnet/i.test(hint));
      setNotice(`Connected ${address.slice(0, 8)}…${address.slice(-4)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Adena connection failed.');
    }
  }

  function handleCreateSandbox(e: React.FormEvent) {
    e.preventDefault();
    runSandbox((s) => {
      const c = createCircle(s, {
        name: newName,
        creatorId: actorId,
        contributionUgnot: Math.round(Number(newContribution) * UGNOT_PER_GNOT),
        maxMembers: Number(newMax),
        depositUgnot: Math.round(Number(newDeposit) * UGNOT_PER_GNOT),
        roundDays: Number(newRoundDays)
      });
      setSandboxSel(c.id);
      return `Circle #${c.id} created in sandbox.`;
    });
  }

  function handleCreateLive(e: React.FormEvent) {
    e.preventDefault();
    const caller = requireWallet();
    const contributionUgnot = Math.round(Number(newContribution) * UGNOT_PER_GNOT);
    const depositUgnot = Math.round(Number(newDeposit) * UGNOT_PER_GNOT);
    void runLive('Create circle', () =>
      callViaAdena(caller, {
        func: 'CreateCircle',
        args: [newName.trim(), String(contributionUgnot), String(Number(newMax)), String(depositUgnot), String(Number(newRoundDays))],
        sendUgnot: depositUgnot
      })
    );
  }

  async function refreshChain() {
    setChainLoading(true);
    setChainError('');
    try {
      setChainText(await fetchRealmRender(''));
    } catch (e) {
      setChainText('');
      setChainError(
        `${e instanceof Error ? e.message : 'RPC request failed.'} Live reads use ${rpcUrl()} — if the realm is not deployed yet, this panel stays empty by design.`
      );
    } finally {
      setChainLoading(false);
    }
  }

  async function handleRepCheck() {
    setError('');
    try {
      setRep(await fetchReputation(repAddress.trim()));
    } catch (e) {
      setRep(null);
      setError(e instanceof Error ? e.message : 'Reputation lookup failed.');
    }
  }

  function shareCircle(id: number) {
    const url = `${window.location.origin}${window.location.pathname}#circle/${id}`;
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(url).then(() => setNotice(`Link copied: ${url}`));
    } else {
      setNotice(url);
    }
  }

  function downloadLedger() {
    const payload =
      mode === 'live'
        ? { app: 'Upatu Pool', mode: 'live-chain-export', exportedAt: new Date().toISOString(), realm: realmPath(), circles: liveCircles }
        : {
            app: 'Upatu Pool',
            mode: 'sandbox-local-ledger (mirrors the realm; not chain state)',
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
    setSandboxSel(fresh.circles[0].id);
    setNotice('Sandbox reset to the seeded circle.');
    setError('');
  }

  const stats = useMemo(() => {
    const members = new Set(state.circles.flatMap((c) => c.memberIds)).size;
    const volume = state.circles.reduce((a, c) => a + c.totalPaidOutUgnot + c.roundPotUgnot, 0);
    const payouts = state.events.filter((e) => e.type === 'payout').length;
    return { circles: state.circles.length, members, volume, payouts };
  }, [state]);

  const liveDeadlinePassed = (c: LiveCircle) => c.roundDeadlineUnix > 0 && Math.floor(Date.now() / 1000) >= c.roundDeadlineUnix;
  const liveAllPaid = (c: LiveCircle) => c.members.length > 0 && c.contributed.length === c.members.length && c.contributed.every(Boolean);

  return (
    <div className='bg-n3-page font-n3-sans text-n3-ink antialiased'>
      <Suspense
        fallback={
          <header className='n3-frame mx-auto flex h-24 max-w-360 items-center' aria-busy='true'>
            <span className='flex items-center gap-2.5'>
              <SyntraMark className='size-9' />
              <span className='text-[26px] font-medium tracking-[-0.04em]'>upatu pool</span>
            </span>
          </header>
        }
      >
        <CoreHero />
      </Suspense>

      <main>
        {/* ── Sandbox banner (only in sandbox mode) ── */}
        {mode === 'sandbox' && (
          <div className='bg-n3-accent text-white'>
            <div className='n3-frame mx-auto flex max-w-360 flex-wrap items-center gap-3 py-3'>
              <p className='text-sm font-medium'>{t('sandboxBanner')}</p>
              <button onClick={() => setMode('live')} className='ml-auto rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-n3-ink transition duration-200 hover:bg-n3-page'>
                {t('switchLive')}
              </button>
            </div>
          </div>
        )}

        {(notice || error || txHash) && (
          <div className='n3-frame mx-auto max-w-360 pt-8'>
            {notice && (
              <div role='status' className='n3-stage-card px-5 py-4 text-[15px]'>
                {notice}
              </div>
            )}
            {error && (
              <div role='alert' className='n3-stage-card n3-stage-card-lit px-5 py-4 text-[15px] text-n3-accent-dark'>
                {error}
              </div>
            )}
            {txHash && (
              <p className='mt-3 text-sm'>
                Tx:{' '}
                <a className='font-medium text-n3-accent-dark underline' href={gnoscanTxUrl(txHash)} target='_blank' rel='noreferrer'>
                  {txHash.slice(0, 16)}… — view realm on gnoweb ↗
                </a>
              </p>
            )}
            {txPending && (
              <p role='status' className='mt-3 text-sm font-medium text-n3-accent-dark'>
                {txPending}… confirm in Adena / waiting for chain
              </p>
            )}
          </div>
        )}

        {/* ── Circles ── */}
        <Section id='circles'>
          <Reveal>
            <div className='flex flex-wrap items-end justify-between gap-4'>
              <SectionHeading eyebrow={t('circlesEyebrow')} title={t('circlesTitle')} accentWord={t('circlesAccent')} body={t('circlesBody')} />
              <div className='flex items-center gap-3'>
                <div className='border-n3-line flex rounded-full border bg-white/50 p-1' role='tablist' aria-label='Mode'>
                  {(['live', 'sandbox'] as Mode[]).map((m) => (
                    <button
                      key={m}
                      role='tab'
                      aria-selected={mode === m}
                      onClick={() => setMode(m)}
                      className={`rounded-full px-4 py-1.5 text-sm font-medium transition duration-200 ${
                        mode === m ? 'bg-n3-ink text-white' : 'hover:text-n3-accent-dark'
                      }`}
                    >
                      {m === 'live' ? t('liveChain') : t('sandbox')}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setLang(lang === 'en' ? 'sw' : 'en')}
                  className='border-n3-line rounded-full border bg-white/50 px-4 py-2 text-sm font-medium transition duration-200 hover:text-n3-accent-dark'
                  aria-label='Switch language / Badilisha lugha'
                >
                  {lang === 'en' ? 'SW' : 'EN'}
                </button>
              </div>
            </div>
          </Reveal>

          {mode === 'live' ? (
            <>
              {/* Wallet + onboarding */}
              <Reveal delay={0.06}>
                <GlassCard className='mt-10'>
                  <div className='flex flex-wrap items-center gap-3'>
                    <Wallet className='text-n3-accent size-5' strokeWidth={1.7} aria-hidden />
                    {wallet ? (
                      <>
                        <span className='text-[15px] font-medium'>
                          {t('connected')}: {wallet.slice(0, 10)}…{wallet.slice(-4)}
                        </span>
                        <span className='bg-n3-accent/10 text-n3-accent-dark rounded-full px-2.5 py-1 text-xs font-semibold'>
                          {walletBalance !== null ? formatGnot(walletBalance) : '…'}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className='text-sm text-n3-grey'>
                          1) Install <a className='font-medium text-n3-accent-dark underline' href='https://adena.app' target='_blank' rel='noreferrer'>Adena</a> · 2) Get testnet GNOT from the{' '}
                          <a className='font-medium text-n3-accent-dark underline' href='https://faucet.gno.land' target='_blank' rel='noreferrer'>faucet</a> · 3) Connect and join a circle below.
                        </span>
                        <FlipButton variant='dark' size='sm' onClick={handleConnect} labelClassName='gap-2'>
                          {t('connect')}
                        </FlipButton>
                      </>
                    )}
                    <button onClick={() => void refreshLive()} className='ml-auto flex items-center gap-1.5 text-sm font-medium text-n3-accent-dark transition duration-200 hover:text-n3-ink'>
                      <RefreshCw className='size-4' aria-hidden /> {t('refresh')}
                    </button>
                  </div>
                  {wrongNetwork && (
                    <p role='alert' className='mt-3 text-sm font-medium text-n3-accent-dark'>
                      Adena appears to be on a different network. Switch Adena to the Onyx testnet (chain-id onyx-1), fund from the faucet, then refresh.
                    </p>
                  )}
                  {!adenaPresent && !wallet && (
                    <p className='mt-2 text-sm text-n3-grey'>No Adena detected in this browser — live transactions need it. Sandbox works without a wallet.</p>
                  )}
                </GlassCard>
              </Reveal>

              {liveLoading && <p className='mt-6 text-sm text-n3-grey'>Reading circles from {rpcUrl()}…</p>}
              {liveError && (
                <p role='alert' className='n3-stage-card n3-stage-card-lit mt-6 px-5 py-4 text-[15px] text-n3-accent-dark'>
                  {liveError}
                </p>
              )}

              {!liveLoading && !liveError && liveCircles.length === 0 && (
                <GlassCard className='mt-8 text-center'>
                  <p className='text-lg font-semibold tracking-[-0.015em]'>No circles on-chain yet.</p>
                  <p className='mt-1 text-sm text-n3-grey'>Create the first one below — it appears here for everyone.</p>
                </GlassCard>
              )}

              {liveCircles.length > 0 && (
                <div className='mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3'>
                  {liveCircles.map((c) => {
                    const paid = c.contributed.filter(Boolean).length;
                    const bp = c.memberCount ? Math.round((paid / Math.max(1, c.memberCount)) * 10000) : 0;
                    const isSel = liveSelected?.id === c.id;
                    return (
                      <button
                        key={c.id}
                        onClick={() => setLiveSel(c.id)}
                        aria-pressed={isSel}
                        className={`n3-stage-card block w-full p-6 text-left transition duration-200 ${isSel ? 'n3-stage-card-lit' : ''}`}
                      >
                        <div className='flex items-start justify-between gap-2'>
                          <h3 className='text-lg font-semibold tracking-[-0.015em]'>
                            #{c.id} {c.name}
                          </h3>
                          <span className='bg-n3-accent/10 text-n3-accent-dark shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold'>
                            {stateName(c.state)}
                          </span>
                        </div>
                        <p className='mt-1 text-sm text-n3-grey'>
                          {formatGnot(c.contributionUgnot)} each · {c.memberCount}/{c.maxMembers} members · Round {c.round}
                        </p>
                        <div className='bg-n3-accent/10 mt-4 h-2 overflow-hidden rounded-full' role='progressbar' aria-label={`Round ${c.round} funding progress for ${c.name}`} aria-valuenow={Math.round(bp / 100)} aria-valuemin={0} aria-valuemax={100}>
                          <div className='bg-n3-accent h-full rounded-full' style={{ width: `${bp / 100}%` }} />
                        </div>
                        <p className='mt-3 text-sm font-medium'>
                          {paid}/{c.memberCount} paid · Pot {formatGnot(c.roundPotUgnot)}
                        </p>
                        {c.nextRecipient && <p className='mt-1 text-sm text-n3-grey'>Next payout: {c.nextRecipient.slice(0, 10)}…</p>}
                      </button>
                    );
                  })}
                </div>
              )}

              {liveSelected && (
                <div className='mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-12'>
                  <Reveal>
                    <GlassCard>
                      <div className='flex flex-wrap items-start justify-between gap-3'>
                        <div>
                          <h2 className='text-lg font-semibold tracking-[-0.015em]'>
                            #{liveSelected.id} {liveSelected.name}
                          </h2>
                          <p className='mt-1 text-sm text-n3-grey'>
                            {formatGnot(liveSelected.contributionUgnot)} per round · deposit {formatGnot(liveSelected.depositUgnot)} ·{' '}
                            {stateName(liveSelected.state)} · Round {liveSelected.round}
                          </p>
                          {liveSelected.roundDeadlineUnix > 0 && (
                            <p className='mt-1 text-sm text-n3-grey'>
                              Deadline: {new Date(liveSelected.roundDeadlineUnix * 1000).toUTCString()}
                            </p>
                          )}
                        </div>
                        <FlipButton variant='secondary' size='sm' onClick={() => shareCircle(liveSelected.id)} labelClassName='gap-2'>
                          <Copy className='size-4' aria-hidden /> {t('share')}
                        </FlipButton>
                      </div>

                      <ol className='mt-6'>
                        {liveSelected.members.map((m, i) => {
                          const isNext = liveSelected.state === StateActive && m === liveSelected.nextRecipient;
                          const mine = wallet !== null && m === wallet;
                          return (
                            <li key={m + i} className='border-n3-line/70 flex flex-wrap items-center gap-3 border-b py-3 last:border-b-0'>
                              <span className='text-sm font-medium tabular-nums text-n3-grey'>{i + 1}.</span>
                              <span className='text-sm font-medium'>{m.slice(0, 12)}…{m.slice(-4)}{mine ? ' (you)' : ''}</span>
                              {isNext && (
                                <span className='bg-n3-accent/10 text-n3-accent-dark rounded-full px-2.5 py-1 text-xs font-semibold'>
                                  Next payout
                                </span>
                              )}
                              <span className='ml-auto text-sm'>
                                {liveSelected.contributed[i] ? (
                                  <span className='font-medium text-n3-accent-dark'>Paid ✓</span>
                                ) : liveSelected.state === StateActive && mine ? (
                                  <FlipButton
                                    variant='primary'
                                    size='sm'
                                    labelClassName='gap-2'
                                    onClick={() =>
                                      void runLive(t('contribute'), () =>
                                        callViaAdena(requireWallet(), {
                                          func: 'Contribute',
                                          args: [String(liveSelected.id), String(liveSelected.contributionUgnot)],
                                          sendUgnot: liveSelected.contributionUgnot
                                        })
                                      )
                                    }
                                  >
                                    {t('contribute')} {formatGnot(liveSelected.contributionUgnot)}
                                  </FlipButton>
                                ) : (
                                  <span className='text-n3-grey'>⏳ waiting</span>
                                )}
                              </span>
                            </li>
                          );
                        })}
                      </ol>

                      <div className='mt-6 flex flex-wrap gap-3'>
                        {liveSelected.state === StateForming && (
                          <>
                            <FlipButton
                              variant='primary'
                              size='sm'
                              onClick={() =>
                                void runLive(t('joinAs'), () =>
                                  callViaAdena(requireWallet(), { func: 'JoinCircle', args: [String(liveSelected.id)], sendUgnot: liveSelected.depositUgnot })
                                )
                              }
                            >
                              {t('joinAs')} {wallet ? wallet.slice(0, 6) + '…' : ''}
                            </FlipButton>
                            {wallet === liveSelected.creator && (
                              <>
                                <FlipButton
                                  variant='secondary'
                                  size='sm'
                                  onClick={() => void runLive(t('startCircle'), () => callViaAdena(requireWallet(), { func: 'StartCircle', args: [String(liveSelected.id)] }))}
                                >
                                  {t('startCircle')}
                                </FlipButton>
                                <FlipButton
                                  variant='secondary'
                                  size='sm'
                                  onClick={() => void runLive(t('cancelCircle'), () => callViaAdena(requireWallet(), { func: 'CancelCircle', args: [String(liveSelected.id)] }))}
                                >
                                  {t('cancelCircle')}
                                </FlipButton>
                              </>
                            )}
                          </>
                        )}
                        {liveSelected.state === StateActive && (
                          <>
                            <FlipButton
                              variant='primary'
                              onClick={() =>
                                void runLive(t('payout'), () => callViaAdena(requireWallet(), { func: 'Payout', args: [String(liveSelected.id)] }))
                              }
                            >
                              {t('releasePot')} {liveSelected.nextRecipient.slice(0, 8)}…
                            </FlipButton>
                            <FlipButton
                              variant='secondary'
                              onClick={() =>
                                void runLive(t('closeRound'), () => callViaAdena(requireWallet(), { func: 'CloseRound', args: [String(liveSelected.id)] }))
                              }
                            >
                              {t('closeRound')}
                            </FlipButton>
                          </>
                        )}
                        {liveSelected.state === StateCompleted && <p className='text-sm text-n3-grey'>Circle completed — deposits settled.</p>}
                        {liveSelected.state === StateCancelled && <p className='text-sm text-n3-grey'>Circle cancelled before starting.</p>}
                      </div>
                      <p className='mt-3 text-sm text-n3-grey'>
                        Pot {formatGnot(liveSelected.roundPotUgnot)} · {liveSelected.contributed.filter(Boolean).length}/
                        {liveSelected.memberCount} paid this round{liveAllPaid(liveSelected) ? ' — payout unlocked.' : '.'}
                      </p>
                    </GlassCard>
                  </Reveal>
                  {createForm(true)}
                </div>
              )}
              {!liveSelected && createForm(true)}
            </>
          ) : (
            <>
              {/* Sandbox */}
              <Reveal delay={0.06}>
                <GlassCard className='mt-10'>
                  <div className='flex flex-wrap items-center gap-3'>
                    <span className='text-[15px] font-medium'>Acting as (demo identities)</span>
                    <span className='bg-n3-accent/10 text-n3-accent-dark rounded-full px-2.5 py-1 text-xs font-semibold'>Sandbox ledger</span>
                    {PERSONAS.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => setActorId(p.id)}
                        aria-pressed={actorId === p.id}
                        className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition duration-200 ${
                          actorId === p.id ? 'border-n3-ink bg-n3-ink text-white' : 'border-n3-line bg-white/50 hover:text-n3-accent-dark'
                        }`}
                      >
                        <Avatar personId={p.id} size='sm' /> {p.name}
                      </button>
                    ))}
                    <span className='text-sm text-n3-grey'>Labelled demo personas — not real wallets.</span>
                    <button onClick={resetDemo} className='ml-auto text-sm font-medium text-n3-accent-dark underline transition duration-200 hover:text-n3-ink'>
                      Reset demo
                    </button>
                  </div>
                  <p className='mt-4 text-sm text-n3-grey'>
                    Sandbox ledger: {stats.circles} circle(s) · {stats.members} members · {formatGnot(stats.volume)} handled ·{' '}
                    {stats.payouts} payout(s).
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
                    const isSel = sandboxSelected?.id === c.id;
                    return (
                      <button
                        key={c.id}
                        onClick={() => setSandboxSel(c.id)}
                        aria-pressed={isSel}
                        className={`n3-stage-card block w-full p-6 text-left transition duration-200 ${isSel ? 'n3-stage-card-lit' : ''}`}
                      >
                        <div className='flex items-start justify-between gap-2'>
                          <h3 className='text-lg font-semibold tracking-[-0.015em]'>
                            #{c.id} {c.name}
                          </h3>
                          <span className='bg-n3-accent/10 text-n3-accent-dark shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold'>
                            {stateName(c.state)}
                          </span>
                        </div>
                        <p className='mt-1 text-sm text-n3-grey'>
                          {formatGnot(c.contributionUgnot)} each · {c.memberIds.length}/{c.maxMembers} members
                        </p>
                        <div className='bg-n3-accent/10 mt-4 h-2 overflow-hidden rounded-full' role='progressbar' aria-label={`Round ${c.round} funding progress for ${c.name}`} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                          <div className='bg-n3-accent h-full rounded-full' style={{ width: `${pct}%` }} />
                        </div>
                        <p className='mt-3 text-sm font-medium'>
                          {paidCount}/{c.memberIds.length} paid · Pot {formatGnot(c.roundPotUgnot)}
                        </p>
                        <div className='mt-3 flex items-center gap-1.5'>
                          {c.memberIds.map((m) => (
                            <Avatar key={m} personId={m} size='sm' />
                          ))}
                          {c.state === StateActive && (
                            <span className='ml-2 text-sm text-n3-grey'>Next: {nextRecipient(c).name}</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {sandboxSelected && (
                <div className='mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-12'>
                  <Reveal>
                    <GlassCard>
                      <div className='flex flex-wrap items-start justify-between gap-3'>
                        <div>
                          <h2 className='text-lg font-semibold tracking-[-0.015em]'>
                            #{sandboxSelected.id} {sandboxSelected.name}
                          </h2>
                          <p className='mt-1 text-sm text-n3-grey'>
                            {formatGnot(sandboxSelected.contributionUgnot)} per round · deposit {formatGnot(sandboxSelected.depositUgnot)} ·{' '}
                            {stateName(sandboxSelected.state)} · Round {sandboxSelected.round}
                          </p>
                        </div>
                        {sandboxSelected.state === StateForming && (
                          <div className='flex gap-2'>
                            <FlipButton variant='primary' size='sm' onClick={() => runSandbox((s) => { joinCircle(s, sandboxSelected.id, actorId); return `${personaById(actorId).name} joined circle #${sandboxSelected.id}.`; })}>
                              {t('joinAs')} {personaById(actorId).name}
                            </FlipButton>
                            {actorId === sandboxSelected.creatorId && (
                              <>
                                <FlipButton variant='secondary' size='sm' onClick={() => runSandbox((s) => { startCircle(s, sandboxSelected.id, actorId); return 'Circle started.'; })}>
                                  {t('startCircle')}
                                </FlipButton>
                                <FlipButton variant='secondary' size='sm' onClick={() => runSandbox((s) => { cancelCircle(s, sandboxSelected.id, actorId); return 'Circle cancelled; deposits refunded.'; })}>
                                  {t('cancelCircle')}
                                </FlipButton>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                      <ol className='mt-6'>
                        {sandboxSelected.memberIds.map((m, i) => {
                          const p = personaById(m);
                          const isNext = sandboxSelected.state === StateActive && nextRecipient(sandboxSelected).id === m;
                          return (
                            <li key={m} className='border-n3-line/70 flex flex-wrap items-center gap-3 border-b py-3 last:border-b-0'>
                              <Avatar personId={m} size='sm' />
                              <span className='text-sm font-medium'>{p.name}</span>
                              {isNext && (
                                <span className='bg-n3-accent/10 text-n3-accent-dark rounded-full px-2.5 py-1 text-xs font-semibold'>Next payout</span>
                              )}
                              {i === 0 && <span className='text-sm text-n3-grey'>creator</span>}
                              <span className='ml-auto'>
                                {sandboxSelected.contributed[i] ? (
                                  <span className='text-sm font-medium text-n3-accent-dark'>Paid ✓</span>
                                ) : sandboxSelected.state === StateActive ? (
                                  <FlipButton
                                    variant='primary'
                                    size='sm'
                                    onClick={() =>
                                      runSandbox((s) => {
                                        contribute(s, sandboxSelected.id, m);
                                        const c = s.circles.find((x) => x.id === sandboxSelected.id)!;
                                        return isFullyFunded(c) ? `${p.name} paid — payout unlocked.` : `${p.name} paid.`;
                                      })
                                    }
                                  >
                                    {t('contribute')} {formatGnot(sandboxSelected.contributionUgnot)}
                                  </FlipButton>
                                ) : (
                                  <span className='text-sm text-n3-grey'>⏳ waiting</span>
                                )}
                              </span>
                            </li>
                          );
                        })}
                      </ol>
                      <div className='mt-6 flex flex-wrap gap-3'>
                        {sandboxSelected.state === StateActive && fundedSandbox && (
                          <FlipButton
                            variant='primary'
                            onClick={() =>
                              runSandbox((s) => {
                                const r = payout(s, sandboxSelected.id, actorId);
                                return `Pot of ${formatGnot(r.pot)} paid to ${r.recipient.name}.`;
                              })
                            }
                          >
                            {t('releasePot')} {nextRecipient(sandboxSelected).name}
                            <ArrowRight className='size-4' strokeWidth={1.8} aria-hidden />
                          </FlipButton>
                        )}
                        {sandboxSelected.state === StateActive && (
                          <FlipButton
                            variant='secondary'
                            onClick={() =>
                              runSandbox((s) => {
                                const r = closeRound(s, sandboxSelected.id, actorId);
                                return `Round closed: ${formatGnot(r.amount)} to ${r.recipient.name}, ${r.defaults} default(s).`;
                              })
                            }
                          >
                            {t('closeRound')}
                          </FlipButton>
                        )}
                      </div>
                    </GlassCard>
                  </Reveal>
                  {createForm(false)}
                </div>
              )}
              {!sandboxSelected && createForm(false)}
            </>
          )}

          {/* Reputation */}
          <Reveal delay={0.05}>
            <GlassCard className='mt-8'>
              <Eyebrow>{t('reputation')}</Eyebrow>
              <div className='mt-4 flex flex-wrap items-center gap-3'>
                <input
                  value={repAddress}
                  onChange={(e) => setRepAddress(e.target.value)}
                  placeholder='g1… address'
                  aria-label='Address for reputation lookup'
                  className='h-12 w-full max-w-sm rounded-full border border-n3-line bg-white/70 px-5 text-[15px] transition duration-200 focus:border-n3-accent focus:outline-none'
                />
                <FlipButton variant='secondary' size='sm' onClick={() => void handleRepCheck()}>
                  {t('checkRep')}
                </FlipButton>
                {rep && (
                  <p className='text-sm'>
                    <strong className='font-medium'>{rep.address.slice(0, 10)}…</strong> — paid on time{' '}
                    <strong className='font-medium'>{rep.paidOnTime}</strong> · defaults <strong className='font-medium'>{rep.defaults}</strong> ·
                    completed <strong className='font-medium'>{rep.completed}</strong>
                  </p>
                )}
              </div>
            </GlassCard>
          </Reveal>
        </Section>

        {/* ── How it works ── */}
        <Section id='how'>
          <Reveal>
            <SectionHeading eyebrow={t('howEyebrow')} title={t('howTitle')} accentWord={t('howAccent')} body="The rules are enforced by the Gno realm and its pure rosca package — this page's sandbox mirrors them 1:1 so judges can rehearse the full cycle without a wallet first." />
          </Reveal>
          <div className='mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4'>
            {STEPS.map(([enTitle, swTitle, body], i) => {
              const Icon = STEP_ICONS[i];
              return (
                <Reveal key={enTitle} delay={i * 0.08}>
                  <GlassCard className='h-full'>
                    <div className='flex items-center justify-between'>
                      <span className='text-sm font-medium text-n3-grey tabular-nums'>{String(i + 1).padStart(2, '0')}</span>
                      <Icon className='text-n3-accent size-5' strokeWidth={1.7} aria-hidden />
                    </div>
                    <h3 className='mt-4 text-[17px] font-semibold tracking-[-0.015em]'>{lang === 'en' ? enTitle : swTitle}</h3>
                    <p className='text-n3-grey mt-2 text-[15px] leading-[1.6]'>{body}</p>
                  </GlassCard>
                </Reveal>
              );
            })}
          </div>
        </Section>

        {/* ── On-chain panel ── */}
        <Section id='chain'>
          <Reveal>
            <GlassCard>
              <div className='flex flex-wrap items-center justify-between gap-4'>
                <div>
                  <Eyebrow>{t('onchain')} · live read</Eyebrow>
                  <h2 className='mt-4 text-lg font-semibold tracking-[-0.015em]'>On-chain state</h2>
                  <p className='mt-2 text-sm text-n3-grey'>
                    Realm: <code className='bg-n3-accent/10 text-n3-accent-dark rounded-full px-2.5 py-1 text-xs font-semibold'>{realmPath()}</code>
                  </p>
                  <p className='mt-1 text-sm text-n3-grey'>RPC {rpcUrl()} · read-only via vm/qrender</p>
                </div>
                <FlipButton variant='primary' onClick={() => void refreshChain()} disabled={chainLoading} labelClassName='gap-2'>
                  {chainLoading ? 'Reading…' : t('readChain')}
                </FlipButton>
              </div>
              {chainError && (
                <p role='alert' className='border-n3-accent/40 mt-5 rounded-2xl border bg-white/60 px-5 py-4 text-sm text-n3-accent-dark'>
                  {chainError}
                </p>
              )}
              {chainText ? (
                <pre className='border-n3-line mt-5 max-h-96 overflow-auto rounded-2xl border bg-white/60 p-5 text-sm whitespace-pre-wrap'>{chainText}</pre>
              ) : (
                !chainError && (
                  <p className='mt-5 text-sm text-n3-grey'>
                    Nothing fetched yet. Hit "Read from chain" — before deployment this honestly reports that the realm cannot be read at this path yet.
                  </p>
                )
              )}
            </GlassCard>
          </Reveal>
        </Section>

        {/* ── Ledger ── */}
        <Section id='ledger'>
          <Reveal>
            <div className='flex flex-wrap items-end justify-between gap-4'>
              <SectionHeading eyebrow='Activity' title={t('ledger')} accentWord={t('ledgerAccent')} />
              <FlipButton variant='secondary' onClick={downloadLedger} labelClassName='gap-2'>
                {t('download')}
              </FlipButton>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            {mode === 'live' ? (
              <div className='n3-stage-card mt-10 overflow-hidden'>
                {liveCircles.length === 0 ? (
                  <p className='p-6 text-sm text-n3-grey'>No live circles to export yet — create one above.</p>
                ) : (
                  <ul>
                    {liveCircles.map((c) => (
                      <li key={c.id} className='border-n3-line/70 flex items-center gap-3 border-b px-5 py-3.5 text-sm transition duration-200 last:border-b-0 hover:bg-white/60'>
                        <span>
                          <strong className='font-medium text-n3-ink'>#{c.id} {c.name}</strong>{' '}
                          <span className='text-n3-grey'>
                            {stateName(c.state)} · round {c.round} · pot {formatGnot(c.roundPotUgnot)}
                          </span>
                        </span>
                        <span className='bg-n3-accent/10 text-n3-accent-dark ml-auto rounded-full px-2.5 py-1 text-xs font-semibold'>live</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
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
                            : e.type === 'started'
                              ? 'started circle'
                              : e.type === 'cancelled'
                                ? 'cancelled circle'
                                : e.type === 'contributed'
                                  ? `contributed ${formatGnot(e.amountUgnot)}`
                                  : e.type === 'round-closed'
                                    ? `round closed, ${formatGnot(e.amountUgnot)} to recipient`
                                    : `received payout of ${formatGnot(e.amountUgnot)}`;
                      return (
                        <li key={e.id} className='border-n3-line/70 flex items-center gap-3 border-b px-5 py-3.5 text-sm transition duration-200 last:border-b-0 hover:bg-white/60'>
                          <Avatar personId={p.id} size='sm' />
                          <span>
                            <strong className='font-medium text-n3-ink'>{p.name}</strong>{' '}
                            <span className='text-n3-grey'>
                              {label} · circle #{e.circleId}
                            </span>
                          </span>
                          <span className='bg-n3-accent/10 text-n3-accent-dark ml-auto rounded-full px-2.5 py-1 text-xs font-semibold'>{e.type}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
            <p className='mt-4 text-sm text-n3-grey'>
              Treasurers on-chain: <code className='border-n3-line rounded-full border bg-white/60 px-2 py-0.5 text-sm'>python tools/indexer.py</code> exports the same circles straight from the realm over RPC.
            </p>
          </Reveal>
        </Section>
      </main>

      <footer className='border-n3-line border-t'>
        <div className='n3-frame mx-auto flex max-w-360 flex-wrap items-center justify-between gap-4 py-10'>
          <a href='#top' aria-label='Upatu Pool home' className='flex items-center gap-2.5'>
            <SyntraMark className='size-7' />
            <span className='text-[20px] font-medium tracking-[-0.04em]'>upatu pool</span>
          </a>
          <p className='text-sm text-n3-grey'>
            Community savings circles on Gno.land testnet — an independent builders' project, not official Gno.land branding. ·{' '}
            <a className='text-n3-accent-dark font-medium transition duration-200 hover:text-n3-ink' href={`https://latest.testnets.gno.land/r/${realmPath().replace('gno.land/r/', '')}`} target='_blank' rel='noreferrer'>
              View realm on gnoweb
            </a>
          </p>
        </div>
      </footer>
    </div>
  );

  function createForm(live: boolean) {
    return (
      <Reveal delay={0.08}>
        <form onSubmit={live ? handleCreateLive : handleCreateSandbox}>
          <GlassCard>
            <Eyebrow>New circle</Eyebrow>
            <h2 className='mt-4 text-lg font-semibold tracking-[-0.015em]'>Start a circle</h2>
            <div className='mt-6 space-y-4'>
              <div>
                <label className='text-[15px] font-medium' htmlFor='cname'>Circle name</label>
                <input id='cname' value={newName} onChange={(e) => setNewName(e.target.value)} placeholder='e.g. Eldoret Teachers 01' required maxLength={64} className={`${inputClass} mt-2`} />
              </div>
              <div>
                <label className='text-[15px] font-medium' htmlFor='camt'>Contribution per round (GNOT)</label>
                <input id='camt' type='number' step='any' min='0.000001' value={newContribution} onChange={(e) => setNewContribution(e.target.value)} required className={`${inputClass} mt-2`} />
              </div>
              <div className='grid grid-cols-2 gap-4'>
                <div>
                  <label className='text-[15px] font-medium' htmlFor='cmax'>Max members (2–50)</label>
                  <input id='cmax' type='number' min={2} max={50} value={newMax} onChange={(e) => setNewMax(e.target.value)} required className={`${inputClass} mt-2`} />
                </div>
                <div>
                  <label className='text-[15px] font-medium' htmlFor='cdays'>Round length (days)</label>
                  <input id='cdays' type='number' min={1} max={365} value={newRoundDays} onChange={(e) => setNewRoundDays(e.target.value)} required className={`${inputClass} mt-2`} />
                </div>
              </div>
              <div>
                <label className='text-[15px] font-medium' htmlFor='cdep'>Security deposit (GNOT, optional)</label>
                <input id='cdep' type='number' step='any' min='0' value={newDeposit} onChange={(e) => setNewDeposit(e.target.value)} className={`${inputClass} mt-2`} />
                <p className='mt-1 text-sm text-n3-grey'>Held by the realm; forfeited to the recipient if you default a round, refunded on completion.</p>
              </div>
            </div>
            {!live && (
              <p className='mt-4 text-sm text-n3-grey'>
                Creator: <strong className='font-medium text-n3-ink'>{personaById(actorId).name}</strong> (member #1, first in queue)
              </p>
            )}
            <FlipButton variant='primary' type='submit' className='mt-5 w-full justify-center' disabled={live && !!txPending}>
              {t('create')}
              <ArrowRight className='size-4' strokeWidth={1.8} aria-hidden />
            </FlipButton>
          </GlassCard>
        </form>
      </Reveal>
    );
  }
}
