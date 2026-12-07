import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { FlipLabel } from '@/components/ui/syntra/hero-copy';

/**
 * Shared landing primitives extracted from the Syntra hero (Phase 3).
 * Every class string below is copied from the hero's own markup
 * (hero-copy.tsx / navbar.tsx / index.css) so output matches the hero exactly.
 */

type FlipVariant = 'primary' | 'secondary' | 'dark';

const FLIP_BASE: Record<FlipVariant, string> = {
  primary:
    'n3-flip bg-(color:--color-n3-accent) focus-visible:outline-(color:--color-n3-ink) inline-flex h-13 items-center rounded-full px-7 text-[16px] font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 sm:h-14',
  secondary:
    'n3-flip border-(color:--color-n3-line) text-(color:--color-n3-ink) focus-visible:outline-(color:--color-n3-accent) inline-flex h-13 items-center rounded-full border bg-white/50 px-6 text-[16px] focus-visible:outline-2 focus-visible:outline-offset-2 sm:h-14',
  dark: 'n3-flip bg-(color:--color-n3-ink) focus-visible:outline-(color:--color-n3-accent) inline-flex h-11 items-center rounded-full px-5 text-[15px] font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 sm:h-13 sm:px-6 sm:text-[16px]'
};

/* Compact in-row variant (derived from the same pill language for dense controls). */
const FLIP_SMALL: Record<FlipVariant, string> = {
  primary:
    'n3-flip bg-(color:--color-n3-accent) focus-visible:outline-(color:--color-n3-ink) inline-flex h-10 items-center rounded-full px-5 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2',
  secondary:
    'n3-flip border-(color:--color-n3-line) text-(color:--color-n3-ink) focus-visible:outline-(color:--color-n3-accent) inline-flex h-10 items-center rounded-full border bg-white/50 px-5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2',
  dark: 'n3-flip bg-(color:--color-n3-ink) focus-visible:outline-(color:--color-n3-accent) inline-flex h-10 items-center rounded-full px-5 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2'
};

interface FlipButtonProps {
  variant?: FlipVariant;
  size?: 'hero' | 'sm';
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
  labelClassName?: string;
  children: ReactNode;
}

export function FlipButton({
  variant = 'primary',
  size = 'hero',
  href,
  onClick,
  disabled,
  type = 'button',
  className,
  labelClassName = 'gap-2.5',
  children
}: FlipButtonProps) {
  const cls = cn(size === 'hero' ? FLIP_BASE[variant] : FLIP_SMALL[variant], className);
  const inner = <FlipLabel className={labelClassName}>{children}</FlipLabel>;

  if (href) {
    return (
      <a href={href} onClick={onClick} className={cls}>
        {inner}
      </a>
    );
  }

  return (
    <button type={type} onClick={onClick} disabled={disabled} className={cn(cls, disabled && 'opacity-60')}>
      {inner}
    </button>
  );
}

/** Glass surface from the hero's stage cards (n3-stage-card in BLOCK_CSS). */
export function GlassCard({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('n3-stage-card p-6', className)}>{children}</div>;
}

/** Hero eyebrow: grey uppercase label with the orange dot. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className='text-(color:--color-n3-grey) flex items-center gap-3 text-[12px] font-medium tracking-[0.22em] uppercase'>
      <span aria-hidden className='n3-dot bg-(color:--color-n3-accent) size-2 rounded-full' />
      {children}
    </p>
  );
}

/** Section heading in the hero's type voice (n3-h1 clamp), optional accent word + body. */
export function SectionHeading({
  eyebrow,
  title,
  accentWord,
  body
}: {
  eyebrow: string;
  title: string;
  accentWord?: string;
  body?: string;
}) {
  return (
    <div>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className='n3-h1 text-(color:--color-n3-ink) mt-6 font-normal'>
        {title}
        {accentWord && <span className='text-(color:--color-n3-accent)'> {accentWord}</span>}
      </h2>
      {body && (
        <p className='text-(color:--color-n3-grey) mt-6 max-w-[30rem] text-[17px] leading-[1.6] lg:text-[19px]'>{body}</p>
      )}
    </div>
  );
}

/** Page frame: shared gutter + max width (`max-w-360`) with vertical rhythm. */
export function Section({
  id,
  children,
  className
}: {
  id?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn('n3-frame mx-auto max-w-360 scroll-mt-28 py-14 lg:py-20', className)}>
      {children}
    </section>
  );
}

/** Scroll-into-view entrance using the hero's CSS rise (n3-rise), reduced-motion safe via CSS. */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} style={{ animationDelay: `${delay}s` }} className={cn(shown && 'n3-rise', className)}>
      {children}
    </div>
  );
}
