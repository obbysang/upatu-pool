import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Copy, FilePen, RefreshCw, ShieldCheck, Users, Wallet, X } from 'lucide-react';
import { UpatuMark } from '@/components/ui/upatu-mark';
import { ContributeIllustration, EmptyIllustration, JoinIllustration, PayoutIllustration, ProblemIllustration, WalletIllustration, Identicon } from '@/components/ui/illustrations';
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
  fetchStats,
  gnoscanTxUrl,
  hasAdena,
  humanTxError,
  realmPath,
  rpcUrl,
  type ChainStats,
  type LiveCircle,
  type Reputation
} from './lib/chain';

const CoreHero = lazy(() => import('@/components/ui/syntra-hero'));

const STORAGE_KEY = 'upatu-pool-v1';

type Lang = 'en' | 'sw';
type Mode = 'live' | 'sandbox';

interface PendingAction {
  label: string;
  func: string;
  args: string[];
  sendUgnot: number;
  amountLabel: string;
  recipientLabel: string;
}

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

const STEP_ILLUS = [JoinIllustration, ContributeIllustration, PayoutIllustration];
const STEPS: Array<[string, string, string]> = [
  ['Join a circle', 'Jiunge kikundi', 'Take a seat in the payout queue. One member per seat, in joining order — visible to everyone in the realm.'],
  ['Contribute each round', 'Changia kila awamu', 'Everyone pays the same GNOT amount each round. Paid members tick off in public; the pot fills.'],
  ['One member receives the pot', 'Mwanachama mmoja hupokea', 'When everyone has paid, anyone can release the pot to the next member in the queue. Round advances.']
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
  const [txStage, setTxStage] = useState<'' | 'waiting-signature' | 'submitted' | 'confirmed' | 'failed'>('');
  const [txErrorDetail, setTxErrorDetail] = useState('');
  const [chainStats, setChainStats] = useState<ChainStats | null>(null);
  const [inviteId, setInviteId] = useState<number | null>(null);
  const [nowSec, setNowSec] = useState(Math.floor(Date.now() / 1000));
  const [preview, setPreview] = useState<PendingAction | null>(null);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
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
  const [adenaPresent, setAdenaPresent] = useState(hasAdena);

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
    void fetchStats().then(setChainStats).catch(() => setChainStats(null));
    const applyHash = () => {
      const h = window.location.hash;
      const circle = h.match(/^#circle\/(\d+)$/);
      const join = h.match(/^#join\/(\d+)$/);
      const user = h.match(/^#user\/(g1[0-9a-z]+)$/);
      if (join) {
        const id = parseInt(join[1], 10);
        setMode('live');
        setLiveSel(id);
        setInviteId(id);
      } else if (circle) {
        const id = parseInt(circle[1], 10);
        setLiveSel(id);
        setSandboxSel(id);
        setInviteId(null);
      } else if (h === '#sandbox') {
        setMode('sandbox');
      } else if (user) {
        setRepAddress(user[1]);
        void fetchReputation(user[1]).then(setRep).catch(() => setRep(null));
      }
    };
    applyHash();
    window.addEventListener('hashchange', applyHash);
    const tick = setInterval(() => setNowSec(Math.floor(Date.now() / 1000)), 30000);
    return () => {
      window.removeEventListener('hashchange', applyHash);
      clearInterval(tick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Wallet modal: keep the balance fresh while it is open.
  useEffect(() => {
    if (!walletModalOpen || !wallet) return;
    const iv = setInterval(() => {
      void fetchBalanceUgnot(wallet).then(setWalletBalance).catch(() => undefined);
    }, 3000);
    return () => clearInterval(iv);
  }, [walletModalOpen, wallet]);

  // Wallet modal: once ready (connected, right network, funded), resume the pending action.
  useEffect(() => {
    if (!walletModalOpen || !wallet || wrongNetwork) return;
    let needed = 100000; // gas buffer
    try {
      const raw = sessionStorage.getItem('upatu-pending-action');
      if (raw) needed += (JSON.parse(raw) as PendingAction).sendUgnot || 0;
    } catch {
      /* keep default */
    }
    if (walletBalance !== null && walletBalance >= needed) resumePending();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walletModalOpen, wallet, walletBalance, wrongNetwork]);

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
    setTxErrorDetail('');
    setTxPending(label);
    setTxStage('waiting-signature');
    try {
      const hash = await call();
      setTxHash(hash);
      setTxStage('submitted');
      await refreshLive();
      void fetchStats().then(setChainStats).catch(() => undefined);
      if (wallet) setWalletBalance(await fetchBalanceUgnot(wallet).catch(() => null));
      setTxStage('confirmed');
      setNotice(`${label} confirmed on-chain.`);
    } catch (e) {
      const raw = e instanceof Error ? e.message : 'Transaction failed.';
      setTxStage('failed');
      setError(humanTxError(raw));
      setTxErrorDetail(raw);
    } finally {
      setTxPending('');
    }
  }

  /** Entry point for every live action: preview first, wallet only at intent. */
  function requestTx(action: PendingAction) {
    setError('');
    setTxHash('');
    setTxStage('');
    if (!wallet) {
      // Remember the intent across connect/faucet, then resume into preview.
      try {
        sessionStorage.setItem('upatu-pending-action', JSON.stringify(action));
      } catch {
        /* session storage unavailable */
      }
      setAdenaPresent(hasAdena());
      setWalletModalOpen(true);
      return;
    }
    setPreview(action);
  }

  function resumePending() {
    try {
      const raw = sessionStorage.getItem('upatu-pending-action');
      if (!raw) return;
      sessionStorage.removeItem('upatu-pending-action');
      const action = JSON.parse(raw) as PendingAction;
      setWalletModalOpen(false);
      setPreview(action);
    } catch {
      /* ignore malformed pending action */
    }
  }

  async function executePreview() {
    const action = preview;
    setPreview(null);
    if (!action || !wallet) return;
    await runLive(action.label, () =>
      callViaAdena(wallet, { func: action.func, args: action.args, sendUgnot: action.sendUgnot })
    );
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
    const contributionUgnot = Math.round(Number(newContribution) * UGNOT_PER_GNOT);
    const depositUgnot = Math.round(Number(newDeposit) * UGNOT_PER_GNOT);
    requestTx({
      label: 'Create circle',
      func: 'CreateCircle',
      args: [newName.trim(), String(contributionUgnot), String(Number(newMax)), String(depositUgnot), String(Number(newRoundDays))],
      sendUgnot: depositUgnot,
      amountLabel: depositUgnot > 0 ? formatGnot(depositUgnot) : '0 GNOT (no deposit)',
      recipientLabel: 'Held as your security deposit by the realm'
    });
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
              <UpatuMark className='size-9 text-n3-ink' />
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
            {txPending && (
              <p role='status' className='mt-3 text-sm font-medium text-n3-accent-dark'>
                {txStage === 'waiting-signature' ? `Waiting for signature in Adena — ${txPending}…` : `${txPending}…`}
              </p>
            )}
            {txHash && (
              <p className='mt-3 text-sm'>
                {txStage === 'submitted' ? 'Submitted — confirming on-chain… ' : 'Confirmed ✓ '}
                <a className='font-medium text-n3-accent-dark underline' href={gnoscanTxUrl(txHash)} target='_blank' rel='noreferrer'>
                  {txHash.slice(0, 16)}… — view realm on gnoweb ↗
                </a>
              </p>
            )}
            {txErrorDetail && (
              <details className='mt-2 text-sm text-n3-grey'>
                <summary className='cursor-pointer font-medium'>Technical details</summary>
                <code className='mt-1 block break-all'>{txErrorDetail}</code>
              </details>
            )}
          </div>
        )}

        {/* ── Live stats strip (from the chain, no wallet needed) ── */}
        <Section className='py-10 lg:py-14'>
          <Reveal>
            <div className='flex flex-wrap items-end justify-between gap-3'>
              <Eyebrow>Live on Onyx testnet</Eyebrow>
              <span className='bg-n3-accent/10 text-n3-accent-dark rounded-full px-2.5 py-1 text-xs font-semibold'>Testnet GNOT</span>
            </div>
            <div className='mt-6 grid grid-cols-2 gap-5 lg:grid-cols-4'>
              {[
                ['Circles on-chain', chainStats ? String(chainStats.total) : '—'],
                ['Active now', chainStats ? String(chainStats.active) : '—'],
                ['Completed', chainStats ? String(chainStats.completed) : '—'],
                ['Paid out so far', chainStats ? formatGnot(chainStats.totalPaidOutUgnot) : '—']
              ].map(([label, value]) => (
                <GlassCard key={label}>
                  <p className='text-sm text-n3-grey'>{label}</p>
                  <p className='mt-1 text-3xl font-semibold tracking-[-0.02em] tabular-nums'>{value}</p>
                </GlassCard>
              ))}
            </div>
            <p className='mt-3 text-sm text-n3-grey'>Read live from the realm with `GetStatsJSON()` — no wallet required to watch.</p>
          </Reveal>

          {/* Problem + how the code handles defaults */}
          <div className='mt-16 grid items-center gap-10 lg:grid-cols-2'>
            <Reveal>
              <SectionHeading
                eyebrow='The problem'
                title='Trust lives in a notebook.'
                accentWord='Defaults happen.'
                body='Chamas run on trust and paper records. When a member stops paying, the group argues from memory — and the treasurer holding the cash is a single point of failure.'
              />
              <ul className='mt-6 space-y-3 text-[15px] leading-[1.6] text-n3-grey'>
                <li><strong className='font-medium text-n3-ink'>Deadline, not drama:</strong> every round has a deadline. After it, anyone can close the round — no vote, no chasing.</li>
                <li><strong className='font-medium text-n3-ink'>Collected pot still pays out:</strong> whoever is next in the queue receives what was collected, plus forfeited deposits.</li>
                <li><strong className='font-medium text-n3-ink'>Defaults are remembered:</strong> misses land in a portable on-chain reputation the next group can check before inviting you.</li>
              </ul>
            </Reveal>
            <Reveal delay={0.1}>
              <GlassCard>
                <ProblemIllustration className='w-full' />
                <p className='mt-4 text-center text-sm text-n3-grey'>The market circle: everyone sees the same page.</p>
              </GlassCard>
            </Reveal>
          </div>
        </Section>

        {/* ── Tx preview + wallet readiness (live actions pause here) ── */}
        {preview && (
          <div className='fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center' role='dialog' aria-modal='true' aria-label='Review transaction'>
            <GlassCard className='w-full max-w-md'>
              <Eyebrow>Review transaction</Eyebrow>
              <h2 className='mt-4 text-xl font-semibold tracking-[-0.015em]'>{preview.label}</h2>
              <dl className='mt-5 space-y-3 text-[15px]'>
                <div className='border-n3-line/70 flex items-center justify-between border-b pb-3'>
                  <dt className='text-n3-grey'>Amount</dt>
                  <dd className='flex items-center gap-2 font-medium'>
                    {preview.amountLabel}
                    <span className='bg-n3-accent/10 text-n3-accent-dark rounded-full px-2 py-0.5 text-[11px] font-semibold'>Testnet GNOT</span>
                  </dd>
                </div>
                <div className='border-n3-line/70 flex items-center justify-between border-b pb-3'>
                  <dt className='text-n3-grey'>To / purpose</dt>
                  <dd className='font-medium'>{preview.recipientLabel}</dd>
                </div>
                <div className='flex items-center justify-between'>
                  <dt className='text-n3-grey'>Network fee</dt>
                  <dd className='font-medium'>Gas as used (cap 0.1 GNOT)</dd>
                </div>
              </dl>
              <p className='mt-4 text-sm text-n3-grey'>Transactions can't be reversed.</p>
              <div className='mt-6 flex gap-3'>
                <FlipButton variant='primary' onClick={() => void executePreview()} labelClassName='gap-2'>
                  Confirm in wallet
                </FlipButton>
                <FlipButton variant='secondary' onClick={() => setPreview(null)} labelClassName='gap-2'>
                  Cancel
                </FlipButton>
              </div>
            </GlassCard>
          </div>
        )}

        {walletModalOpen && (
          <div className='fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center' role='dialog' aria-modal='true' aria-label='Connect your wallet'>
            <GlassCard className='w-full max-w-md'>
              <div className='flex items-start justify-between'>
                <div>
                  <Eyebrow>Wallet</Eyebrow>
                  <h2 className='mt-3 text-xl font-semibold tracking-[-0.015em]'>Connect your wallet</h2>
                </div>
                <button onClick={() => setWalletModalOpen(false)} aria-label='Close' className='rounded-full p-1 transition duration-200 hover:bg-black/5'>
                  <X className='size-5' aria-hidden />
                </button>
              </div>
              <ol className='mt-6 space-y-4 text-[15px]'>
                <li className='flex items-center justify-between gap-3'>
                  <span>1. Adena installed</span>
                  {adenaPresent ? (
                    <span className='font-medium text-n3-accent-dark'>Detected ✓</span>
                  ) : (
                    <a className='font-medium text-n3-accent-dark underline' href='https://adena.app' target='_blank' rel='noreferrer'>
                      Install Adena
                    </a>
                  )}
                </li>
                <li className='flex items-center justify-between gap-3'>
                  <span>2. Connected</span>
                  {wallet ? (
                    <button
                      className='font-medium'
                      title='Copy address'
                      onClick={() => void navigator.clipboard?.writeText(wallet).then(() => setNotice('Address copied.'))}
                    >
                      {wallet.slice(0, 10)}…{wallet.slice(-4)} ⧉
                    </button>
                  ) : (
                    <FlipButton variant='dark' size='sm' onClick={() => void handleConnect()} labelClassName='gap-2'>
                      Connect Adena
                    </FlipButton>
                  )}
                </li>
                <li className='flex items-center justify-between gap-3'>
                  <span>3. Correct network (Onyx testnet)</span>
                  {wrongNetwork ? (
                    <span className='text-right text-sm font-medium text-n3-accent-dark'>Switch Adena to Onyx (onyx-1)</span>
                  ) : wallet ? (
                    <span className='font-medium text-n3-accent-dark'>Onyx ✓</span>
                  ) : (
                    <span className='text-n3-grey'>—</span>
                  )}
                </li>
                <li className='flex items-center justify-between gap-3'>
                  <span>4. Enough test GNOT</span>
                  <span className='flex items-center gap-2'>
                    <span className='font-medium'>{walletBalance !== null ? formatGnot(walletBalance) : '—'}</span>
                    <button
                      className='text-sm font-medium text-n3-accent-dark underline'
                      onClick={() => {
                        if (wallet) void navigator.clipboard?.writeText(wallet);
                        window.open('https://faucet.gno.land', '_blank', 'noopener');
                      }}
                    >
                      Get test GNOT
                    </button>
                  </span>
                </li>
              </ol>
              <p className='mt-5 text-sm text-n3-grey'>
                {wallet ? 'Funding detected automatically — your transaction review will resume here.' : 'Connect, then review the transaction before anything is sent.'}
              </p>
            </GlassCard>
          </div>
        )}

        {/* ── Featured demo circle (judge fast path) ── */}
        <Section className='py-6 lg:py-10'>
          <Reveal>
            <GlassCard className='n3-stage-card-lit'>
              <div className='flex flex-wrap items-center justify-between gap-4'>
                <div>
                  <Eyebrow>Featured demo circle</Eyebrow>
                  <h2 className='mt-3 text-xl font-semibold tracking-[-0.015em]'>
                    {liveCircles.find((c) => c.name.includes('Demo'))?.name ?? 'Open Demo Circle — join us'}
                  </h2>
                  <p className='mt-1 text-sm text-n3-grey'>
                    1 GNOT per round · 100 ugnot deposit (testnet) · seat #{(liveCircles.find((c) => c.name.includes('Demo'))?.memberCount ?? 1) + 1} in the payout queue is yours if you join first.
                  </p>
                </div>
                <FlipButton
                  variant='primary'
                  href='#circle/1'
                  onClick={() => {
                    setMode('live');
                    const demo = liveCircles.find((c) => c.name.includes('Demo'));
                    if (demo) setLiveSel(demo.id);
                  }}
                  labelClassName='gap-2'
                >
                  View demo circle
                  <ArrowRight className='size-4' strokeWidth={1.8} aria-hidden />
                </FlipButton>
              </div>
            </GlassCard>
          </Reveal>
          <Reveal delay={0.08}>
            <p className='mt-6 text-[15px] text-n3-grey'>
              <strong className='font-medium text-n3-ink'>Reputation travels with you.</strong> Pay on time across circles, and any group can check
              your record before inviting you — a credit history built by saving, not by a bank. Try the lookup in the circles section below.
            </p>
          </Reveal>
        </Section>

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

              {liveLoading && (
                <div className='mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3' aria-busy='true' aria-label='Loading circles'>
                  {[0, 1, 2].map((i) => (
                    <GlassCard key={i}>
                      <div className='h-5 w-2/3 animate-pulse rounded-full bg-n3-ink/10' />
                      <div className='mt-3 h-4 w-1/2 animate-pulse rounded-full bg-n3-ink/10' />
                      <div className='bg-n3-ink/5 mt-4 h-2 animate-pulse rounded-full' />
                      <div className='mt-3 h-4 w-1/3 animate-pulse rounded-full bg-n3-ink/10' />
                    </GlassCard>
                  ))}
                </div>
              )}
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
                              Deadline: {new Date(liveSelected.roundDeadlineUnix * 1000).toUTCString()} —{' '}
                              {liveDeadlinePassed(liveSelected)
                                ? 'passed: anyone can close this round'
                                : `${Math.max(0, Math.floor((liveSelected.roundDeadlineUnix - nowSec) / 86400))}d ${Math.max(0, Math.floor(((liveSelected.roundDeadlineUnix - nowSec) % 86400) / 3600))}h left`}
                            </p>
                          )}
                          {inviteId === liveSelected.id && (
                            <p className='bg-n3-accent/10 text-n3-accent-dark mt-3 rounded-2xl px-4 py-3 text-sm font-medium'>
                              You've been invited to “{liveSelected.name}” — join below to take your seat in the payout queue.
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
                              <Identicon seed={m} size={28} />
                              <button
                                className='text-sm font-medium'
                                title='Copy address'
                                onClick={() => void navigator.clipboard?.writeText(m).then(() => setNotice('Address copied.'))}
                              >
                                {m.slice(0, 12)}…{m.slice(-4)}{mine ? ' (you)' : ''} ⧉
                              </button>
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
                                      requestTx({
                                        label: t('contribute'),
                                        func: 'Contribute',
                                        args: [String(liveSelected.id), String(liveSelected.contributionUgnot)],
                                        sendUgnot: liveSelected.contributionUgnot,
                                        amountLabel: formatGnot(liveSelected.contributionUgnot),
                                        recipientLabel: `Circle #${liveSelected.id} pot`
                                      })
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
                                requestTx({
                                  label: t('joinAs'),
                                  func: 'JoinCircle',
                                  args: [String(liveSelected.id)],
                                  sendUgnot: liveSelected.depositUgnot,
                                  amountLabel: formatGnot(liveSelected.depositUgnot),
                                  recipientLabel: 'Held as security deposit by the realm'
                                })
                              }
                            >
                              {t('joinAs')} {wallet ? wallet.slice(0, 6) + '…' : ''}
                            </FlipButton>
                            {wallet === liveSelected.creator && (
                              <>
                                <FlipButton
                                  variant='secondary'
                                  size='sm'
                                  onClick={() =>
                                    requestTx({ label: t('startCircle'), func: 'StartCircle', args: [String(liveSelected.id)], sendUgnot: 0, amountLabel: '0 GNOT', recipientLabel: 'Starts the round countdown' })
                                  }
                                >
                                  {t('startCircle')}
                                </FlipButton>
                                <FlipButton
                                  variant='secondary'
                                  size='sm'
                                  onClick={() =>
                                    requestTx({ label: t('cancelCircle'), func: 'CancelCircle', args: [String(liveSelected.id)], sendUgnot: 0, amountLabel: '0 GNOT', recipientLabel: 'Deposits refunded to members' })
                                  }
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
                                requestTx({
                                  label: t('payout'),
                                  func: 'Payout',
                                  args: [String(liveSelected.id)],
                                  sendUgnot: 0,
                                  amountLabel: formatGnot(liveSelected.roundPotUgnot),
                                  recipientLabel: `Next in queue: ${liveSelected.nextRecipient.slice(0, 10)}…${liveSelected.nextRecipient.slice(-4)}`
                                })
                              }
                            >
                              {t('releasePot')} {liveSelected.nextRecipient.slice(0, 8)}…
                            </FlipButton>
                            <FlipButton
                              variant='secondary'
                              onClick={() =>
                                requestTx({
                                  label: t('closeRound'),
                                  func: 'CloseRound',
                                  args: [String(liveSelected.id)],
                                  sendUgnot: 0,
                                  amountLabel: 'Collected pot + forfeited deposits',
                                  recipientLabel: `Next in queue: ${liveSelected.nextRecipient.slice(0, 10)}…${liveSelected.nextRecipient.slice(-4)}`
                                })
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

        {/* ── My circles ── */}
        <Section id='me'>
          <Reveal>
            <SectionHeading eyebrow='My circles' title='Your next action,' accentWord='pinned.' />
          </Reveal>
          {!wallet ? (
            <GlassCard className='mt-8 text-center'>
              <WalletIllustration className='mx-auto h-20 w-32' />
              <p className='mt-4 text-lg font-semibold tracking-[-0.015em]'>Connect to see your circles</p>
              <p className='mt-1 text-sm text-n3-grey'>Your payout positions and next actions appear here once Adena is connected.</p>
              <div className='mt-5 flex justify-center'>
                <FlipButton variant='dark' size='sm' onClick={() => void handleConnect()} labelClassName='gap-2'>
                  {t('connect')}
                </FlipButton>
              </div>
            </GlassCard>
          ) : (
            (() => {
              const mine = liveCircles.filter((c) => c.creator === wallet || c.members.includes(wallet));
              const actionable = mine.find((c) => {
                const idx = c.members.indexOf(wallet);
                if (idx < 0) return false;
                if (c.state === StateActive && !c.contributed[idx]) return true;
                if (c.state === StateActive && liveAllPaid(c)) return true;
                return false;
              });
              return (
                <>
                  {actionable && (
                    <GlassCard className='n3-stage-card-lit mt-8'>
                      <Eyebrow>Next action</Eyebrow>
                      <p className='mt-3 text-lg font-semibold tracking-[-0.015em]'>
                        {actionable.contributed[actionable.members.indexOf(wallet)]
                          ? `Release the payout for #${actionable.id}`
                          : `Contribute ${formatGnot(actionable.contributionUgnot)} to #${actionable.id}`}
                      </p>
                      <div className='mt-4'>
                        <FlipButton
                          variant='primary'
                          href='#circles'
                          onClick={() => setLiveSel(actionable.id)}
                          labelClassName='gap-2'
                        >
                          Open circle #{actionable.id}
                          <ArrowRight className='size-4' strokeWidth={1.8} aria-hidden />
                        </FlipButton>
                      </div>
                    </GlassCard>
                  )}
                  {mine.length === 0 ? (
                    <GlassCard className='mt-8 text-center'>
                      <EmptyIllustration className='mx-auto h-20 w-32' />
                      <p className='mt-4 text-lg font-semibold tracking-[-0.015em]'>No circles yet</p>
                      <p className='mt-1 text-sm text-n3-grey'>Join the open demo circle — seat #{(liveCircles.find((c) => c.name.includes('Demo'))?.memberCount ?? 1) + 1} is waiting.</p>
                      <div className='mt-5 flex justify-center'>
                        <FlipButton variant='primary' href='#circle/1' labelClassName='gap-2'>
                          Join the demo circle
                        </FlipButton>
                      </div>
                    </GlassCard>
                  ) : (
                    <div className='mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3'>
                      {mine.map((c) => {
                        const idx = c.members.indexOf(wallet);
                        return (
                          <GlassCard key={c.id}>
                            <div className='flex items-start justify-between gap-2'>
                              <h3 className='text-lg font-semibold tracking-[-0.015em]'>#{c.id} {c.name}</h3>
                              <span className='bg-n3-accent/10 text-n3-accent-dark shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold'>{stateName(c.state)}</span>
                            </div>
                            <p className='mt-2 text-sm text-n3-grey'>
                              Payout position: {idx >= 0 ? `#${idx + 1} of ${c.members.length}` : 'not a member yet'} · Round {c.round} · Pot{' '}
                              {formatGnot(c.roundPotUgnot)}
                            </p>
                            <div className='mt-4'>
                              <FlipButton variant='secondary' size='sm' href='#circles' onClick={() => setLiveSel(c.id)} labelClassName='gap-2'>
                                Open
                              </FlipButton>
                            </div>
                          </GlassCard>
                        );
                      })}
                    </div>
                  )}
                </>
              );
            })()
          )}
        </Section>

        {/* ── How it works ── */}
        <Section id='how'>
          <Reveal>
            <SectionHeading eyebrow={t('howEyebrow')} title={t('howTitle')} accentWord={t('howAccent')} body="The rules are enforced by the Gno realm and its pure rosca package — this page's sandbox mirrors them 1:1 so judges can rehearse the full cycle without a wallet first." />
          </Reveal>
          <div className='mt-10 grid gap-5 md:grid-cols-3'>
            {STEPS.map(([enTitle, swTitle, body], i) => {
              const Illus = STEP_ILLUS[i];
              return (
                <Reveal key={enTitle} delay={i * 0.08}>
                  <GlassCard className='h-full'>
                    <span className='text-sm font-medium text-n3-grey tabular-nums'>{String(i + 1).padStart(2, '0')}</span>
                    <Illus className='mt-3 h-20 w-full text-n3-ink' />
                    <h3 className='mt-3 text-[17px] font-semibold tracking-[-0.015em]'>{lang === 'en' ? enTitle : swTitle}</h3>
                    <p className='text-n3-grey mt-2 text-[15px] leading-[1.6]'>{body}</p>
                  </GlassCard>
                </Reveal>
              );
            })}
          </div>
        </Section>

        {/* ── Open source ── */}
        <Section id='open-source'>
          <Reveal>
            <SectionHeading
              eyebrow='Open source'
              title='The code enforces,'
              accentWord='in public.'
              body='Everything a circle does — joins, payments, deadlines, defaults — is realm state you can read without trusting this website.'
            />
          </Reveal>
          <div className='mt-10 grid gap-5 md:grid-cols-2'>
            <Reveal>
              <GlassCard className='h-full'>
                <h3 className='text-lg font-semibold tracking-[-0.015em]'>What the code enforces</h3>
                <ul className='mt-3 list-disc space-y-2 pl-5 text-[15px] leading-[1.6] text-n3-grey'>
                  <li>Exact contribution amounts — wrong amount or wrong coin is rejected.</li>
                  <li>One payment per member per round; joins close once a circle starts.</li>
                  <li>Payout goes to the next member in join order — the caller cannot redirect it.</li>
                  <li>After the deadline, anyone can close the round; defaulters lose their deposit and gain a visible default.</li>
                </ul>
              </GlassCard>
            </Reveal>
            <Reveal delay={0.08}>
              <GlassCard className='h-full'>
                <h3 className='text-lg font-semibold tracking-[-0.015em]'>What it doesn't</h3>
                <ul className='mt-3 list-disc space-y-2 pl-5 text-[15px] leading-[1.6] text-n3-grey'>
                  <li>No identity checks — reputation is only as honest as the addresses behind it.</li>
                  <li>No legal enforcement off-chain and no M-Pesa bridge: this is testnet GNOT mechanics.</li>
                  <li>Members can still collude or abandon an address — the record just makes it visible.</li>
                </ul>
                <div className='mt-5 flex flex-wrap gap-2'>
                  <a className='bg-n3-accent/10 text-n3-accent-dark rounded-full px-2.5 py-1 text-xs font-semibold' href={`https://latest.testnets.gno.land/r/${realmPath().replace('gno.land/r/', '')}`} target='_blank' rel='noreferrer'>Realm on gnoweb ↗</a>
                  <a className='bg-n3-accent/10 text-n3-accent-dark rounded-full px-2.5 py-1 text-xs font-semibold' href='https://latest.testnets.gno.land/p/g1v9xnzjjturzv43mqzxk9k8vekztsz45kh06ve2/rosca/v2' target='_blank' rel='noreferrer'>rosca package ↗</a>
                  <a className='bg-n3-accent/10 text-n3-accent-dark rounded-full px-2.5 py-1 text-xs font-semibold' href='https://gnoscan.io' target='_blank' rel='noreferrer'>GnoScan ↗</a>
                  <span className='border-n3-line rounded-full border px-2.5 py-1 text-xs font-semibold text-n3-grey'>GitHub — link after push (see repo HANDOFF)</span>
                </div>
              </GlassCard>
            </Reveal>
          </div>
        </Section>

        {/* ── FAQ ── */}
        <Section id='faq' className='py-10 lg:py-14'>
          <Reveal>
            <SectionHeading eyebrow='Questions' title='Before you' accentWord='join.' />
          </Reveal>
          <Reveal delay={0.06}>
            <GlassCard className='mt-8'>
              {[
                ['What does it cost to try?', 'Nothing real: this is the Onyx testnet. Install Adena, switch it to Onyx (onyx-1), and fund it free from the faucet. Amounts here are test GNOT.'],
                ['What is the deposit for?', 'An optional per-circle security deposit. It is held by the realm, refunded when the circle completes, and forfeited to the round recipient only if you miss a deadline.'],
                ['What happens if I miss a round?', 'After the deadline anyone can close the round: the collected pot still pays the next member, your default is recorded in your reputation, and your deposit (if any) goes to the recipient.'],
                ['Who receives the pot?', 'Members take turns in joining order. The queue is fixed in the realm — the person who clicks Payout cannot change the recipient.'],
                ['Can I see everything without a wallet?', 'Yes. Live circles, members and progress are readable with no wallet connected. You only need Adena when you click Join, Contribute, Create, Payout or Close round.'],
                ['What is Sandbox mode?', 'A rehearsal on your device that mirrors the same rules locally. Nothing is sent anywhere. Live is the default; sandbox is only for visitors without Adena.']
              ].map(([q, a]) => (
                <details key={q} className='border-n3-line/70 border-b py-4 last:border-b-0'>
                  <summary className='cursor-pointer text-[15px] font-medium'>{q}</summary>
                  <p className='mt-2 text-[15px] leading-[1.6] text-n3-grey'>{a}</p>
                </details>
              ))}
            </GlassCard>
          </Reveal>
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
            <UpatuMark className='size-7 text-n3-ink' />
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
