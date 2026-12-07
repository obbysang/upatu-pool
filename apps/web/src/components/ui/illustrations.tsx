/**
 * Original inline-SVG illustrations in the n3 token language (paper, ink,
 * grey, single orange accent). No external assets; zero weight on the wire.
 */
const ink = 'currentColor';

export function JoinIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox='0 0 120 72' className={className} role='img' aria-label='A new member joins the circle of dots'>
      <circle cx='20' cy='36' r='7' fill={ink} opacity='0.85' />
      <circle cx='44' cy='36' r='7' fill='#ff7a2f' />
      <circle cx='68' cy='36' r='7' fill={ink} opacity='0.85' />
      <circle cx='96' cy='36' r='8' fill='none' stroke='#ff7a2f' strokeWidth='2.5' strokeDasharray='4 4' />
      <path d='M92 36h8m0 0-3-3m3 3-3 3' stroke='#ff7a2f' strokeWidth='2.5' fill='none' strokeLinecap='round' strokeLinejoin='round' />
      <path d='M20 29v-6a8 8 0 0 1 16 0v6' stroke={ink} strokeWidth='2.5' fill='none' strokeLinecap='round' opacity='0.5' />
      <path d='M68 29v-6a8 8 0 0 1 16 0v6' stroke={ink} strokeWidth='2.5' fill='none' strokeLinecap='round' opacity='0.5' />
    </svg>
  );
}

export function ContributeIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox='0 0 120 72' className={className} role='img' aria-label='Each member adds a coin to the shared pot each round'>
      <circle cx='30' cy='50' r='9' fill='#ff7a2f' />
      <circle cx='60' cy='50' r='9' fill={ink} opacity='0.85' />
      <circle cx='90' cy='50' r='9' fill={ink} opacity='0.85' />
      <path d='M30 38V26m30 12V26m30 12V26' stroke={ink} strokeWidth='2.5' strokeLinecap='round' opacity='0.6' />
      <circle cx='30' cy='20' r='5' fill='#ff7a2f' />
      <circle cx='60' cy='20' r='5' fill={ink} opacity='0.85' />
      <circle cx='90' cy='20' r='5' fill={ink} opacity='0.85' />
      <path d='M14 62h92' stroke={ink} strokeWidth='2.5' strokeLinecap='round' opacity='0.35' />
    </svg>
  );
}

export function PayoutIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox='0 0 120 72' className={className} role='img' aria-label='The whole pot goes to one member in turn'>
      <circle cx='26' cy='52' r='7' fill={ink} opacity='0.5' />
      <circle cx='46' cy='52' r='7' fill={ink} opacity='0.5' />
      <rect x='66' y='30' width='34' height='26' rx='6' fill='#ff7a2f' />
      <path d='M83 30v-6a8 8 0 0 1 16 0v6' stroke={ink} strokeWidth='2.5' fill='none' strokeLinecap='round' />
      <path d='M50 42h12m0 0-4-4m4 4-4 4' stroke={ink} strokeWidth='2.5' fill='none' strokeLinecap='round' strokeLinejoin='round' opacity='0.7' />
      <path d='M16 64h88' stroke={ink} strokeWidth='2.5' strokeLinecap='round' opacity='0.35' />
    </svg>
  );
}

export function ProblemIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox='0 0 200 110' className={className} role='img' aria-label='A market savings group around a stall, records kept in one notebook'>
      <path d='M20 34l14-16h132l14 16z' fill='#ff7a2f' opacity='0.9' />
      <path d='M20 34h160' stroke={ink} strokeWidth='3' strokeLinecap='round' />
      <path d='M42 92V44m116 48V44' stroke={ink} strokeWidth='2.5' opacity='0.6' />
      <circle cx='66' cy='62' r='8' fill={ink} />
      <circle cx='100' cy='62' r='8' fill='#ff7a2f' />
      <circle cx='134' cy='62' r='8' fill={ink} />
      <rect x='88' y='76' width='24' height='16' rx='3' fill='none' stroke={ink} strokeWidth='2' opacity='0.7' />
      <path d='M92 82h16m-16 5h10' stroke={ink} strokeWidth='1.6' opacity='0.7' strokeLinecap='round' />
      <path d='M24 98h152' stroke={ink} strokeWidth='2.5' strokeLinecap='round' opacity='0.35' />
    </svg>
  );
}

export function EmptyIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox='0 0 120 72' className={className} aria-hidden='true'>
      <circle cx='60' cy='34' r='20' fill='none' stroke={ink} strokeWidth='2.5' strokeDasharray='5 5' opacity='0.45' />
      <path d='M52 34h16m0 0-5-5m5 5-5 5' stroke='#ff7a2f' strokeWidth='2.5' fill='none' strokeLinecap='round' strokeLinejoin='round' />
      <path d='M30 64h60' stroke={ink} strokeWidth='2.5' strokeLinecap='round' opacity='0.35' />
    </svg>
  );
}

export function WalletIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox='0 0 120 72' className={className} role='img' aria-label='Connect a wallet to continue'>
      <rect x='28' y='20' width='58' height='38' rx='8' fill='none' stroke={ink} strokeWidth='2.5' />
      <path d='M28 34h58' stroke={ink} strokeWidth='2.5' opacity='0.5' />
      <circle cx='76' cy='46' r='4' fill='#ff7a2f' />
      <path d='M96 28v16m0 0 6-6m-6 6-6-6' stroke='#ff7a2f' strokeWidth='2.5' fill='none' strokeLinecap='round' strokeLinejoin='round' transform='translate(0 4)' />
    </svg>
  );
}

export function CoinSuccessIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox='0 0 120 72' className={className} role='img' aria-label='Payment complete'>
      <circle cx='60' cy='36' r='22' fill='#ff7a2f' />
      <path d='M50 37l7 7 13-14' stroke='#fff' strokeWidth='4' fill='none' strokeLinecap='round' strokeLinejoin='round' />
      <circle cx='60' cy='36' r='29' fill='none' stroke={ink} strokeWidth='2' strokeDasharray='4 5' opacity='0.4' />
    </svg>
  );
}

/** Deterministic identicon from an address (5×5 mirrored grid). */
export function Identicon({ seed, size = 28 }: { seed: string; size?: number }) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const cells: Array<{ x: number; y: number; on: boolean }> = [];
  const vals: boolean[] = [];
  let x = h;
  for (let i = 0; i < 15; i++) {
    x = (x * 1103515245 + 12345) >>> 0;
    vals.push(x % 100 < 45);
  }
  const palette = ['#171717', '#ff7a2f', '#74716c'];
  const main = palette[h % 3];
  for (let ry = 0; ry < 5; ry++) {
    for (let rx = 0; rx < 3; rx++) {
      const on = vals[ry * 3 + rx] === true;
      cells.push({ x: rx, y: ry, on });
      cells.push({ x: 4 - rx, y: ry, on });
    }
  }
  return (
    <svg width={size} height={size} viewBox='0 0 50 50' className='shrink-0 rounded-full border border-n3-line bg-white' role='img' aria-label={`Identicon for ${seed.slice(0, 10)}…`}>
      <rect width='50' height='50' fill='#f8f7f3' />
      {cells
        .filter((c) => c.on)
        .map((c, i) => (
          <rect key={i} x={c.x * 10 + 1} y={c.y * 10 + 1} width='8' height='8' rx='2' fill={main} />
        ))}
    </svg>
  );
}
