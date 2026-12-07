/**
 * Upatu Pool brand mark (original): a ring of linked members around a shared
 * pot. Six dots on a circle with two link arcs, centre coin in accent.
 * Colours follow the n3 tokens; used in navbar, footer and share surfaces.
 */
export function UpatuMark({ className }: { className?: string }) {
  const dots = [0, 60, 120, 180, 240, 300].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return { x: 32 + 19 * Math.cos(a), y: 32 + 19 * Math.sin(a) };
  });
  return (
    <svg viewBox='0 0 64 64' className={className} aria-hidden='true' fill='none'>
      <circle cx='32' cy='32' r='19' stroke='currentColor' strokeWidth='2.5' opacity='0.35' />
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r='6' fill={i % 2 === 0 ? 'currentColor' : '#ff7a2f'} />
      ))}
      <circle cx='32' cy='32' r='8' fill='#ff7a2f' />
      <circle cx='29.5' cy='29.5' r='2.4' fill='#fff' opacity='0.85' />
    </svg>
  );
}
