import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties, MouseEvent, PointerEvent as ReactPointerEvent, ReactNode, SVGProps } from 'react'
import { AnimatePresence, LazyMotion, animate, domAnimation, m, useInView, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import type { MotionValue } from 'motion/react'
import { ArrowRight, Cable, ChartNoAxesColumnIncreasing, FilePen, Menu, MousePointer2, Play, ShieldCheck, Star, Users, Workflow, X } from 'lucide-react'
import { cn } from '@/lib/utils'

import { EASE, NAV_LINKS } from './config'
import { SyntraLeaves } from './core-parts'
import { FlipLabel, HeroCopy, HeroFloor } from './hero-copy'
import { CoreVisual } from './core-visual'
import { UpatuMark } from '../upatu-mark'

// ───── components/motionuikit/sections/syntra/hero.tsx ─────
export const Hero = () => {
  return (
    <section id='top' aria-labelledby='n3-title' className='n3-hero relative isolate overflow-x-clip'>
      <HeroFloor />
      <div className='n3-frame mx-auto grid max-w-360 items-center gap-6 pt-6 pb-12 lg:min-h-[inherit] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12 lg:py-10 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] xl:gap-20'>
        <HeroCopy />
        <CoreVisual />
      </div>
    </section>
  )
}

// ───── assets/motionuikit/svg/syntra-mark.tsx ─────
/**
 * The syntra mark: four leaves turned a quarter each around one centre. Each leaf is a square
 * with two opposite corners fully round, so the whole reads as a pinwheel of workflows meeting
 * in the middle. Drawn once, used flat in the nav and laid onto the core's top plane.
 */
export const SyntraMark = (props: SVGProps<SVGSVGElement>) => {
  return (
    <svg viewBox='-27 -27 54 54' aria-hidden {...props}>
      <defs>
        <linearGradient id='n3-mark' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0' stopColor='#FF9A5C' />
          <stop offset='1' stopColor='#FF7A2F' />
        </linearGradient>
      </defs>
      <SyntraLeaves fill='url(#n3-mark)' fades />
    </svg>
  )
}

// ───── components/motionuikit/sections/syntra/navbar.tsx ─────

export const Navbar = () => {
  // States
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  // Refs
  const wrapRef = useRef<HTMLDivElement>(null)

  // Hooks
  const reduce = useReducedMotion()

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12)

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })

    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  /**
   * The hero fills what the nav leaves, so the nav's real height (wrapper included) is measured,
   * and re-measured whenever it wraps, resizes or the web font lands.
   */
  useEffect(() => {
    const el = wrapRef.current
    const root = el?.closest<HTMLElement>('.n3-root')

    if (!el || !root) return

    const measure = () => root.style.setProperty('--n3-nav-space', `${el.getBoundingClientRect().height}px`)
    const observer = new ResizeObserver(measure)

    measure()
    observer.observe(el)
    document.fonts?.ready.then(measure)

    return () => observer.disconnect()
  }, [])

  const handleMenuToggle = () => {
    setOpen(v => !v)
  }

  const handleMenuClose = () => {
    setOpen(false)
  }

  return (
    <LazyMotion features={domAnimation}>
      <header ref={wrapRef} className='n3-drop sticky top-0 z-50'>
        <div className={cn('n3-nav-bar', (scrolled || open) && 'n3-nav-bar-scrolled')}>
          <nav
            aria-label='Primary'
            className='n3-frame mx-auto flex h-18 max-w-360 items-center justify-between lg:h-24'
          >
            <a href='#top' aria-label='Upatu Pool home' className='text-(color:--color-n3-ink) flex items-center gap-2.5'>
              <UpatuMark className='size-9 text-n3-ink' />
              <span className='text-[26px] font-medium tracking-[-0.04em]'>upatu pool</span>
            </a>

            <ul className='hidden items-center gap-10 lg:flex'>
              {NAV_LINKS.map(({ label, href }) => (
                <li key={label}>
                  <a
                    href={href}
                    className='text-(color:--color-n3-ink) hover:text-(color:--color-n3-accent) focus-visible:text-(color:--color-n3-accent) inline-flex items-center py-2 text-[16px] transition-colors duration-200 focus-visible:outline-none'
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>

            <div className='flex items-center gap-2 sm:gap-4'>
              <a
                href='#circles'
                className='text-(color:--color-n3-ink) hover:text-(color:--color-n3-accent) hidden px-3 py-2 text-[16px] transition-colors duration-200 sm:block'
              >
                Log in
              </a>
              <a
                href='#circles'
                className='n3-flip bg-(color:--color-n3-ink) focus-visible:outline-(color:--color-n3-accent) inline-flex h-11 items-center rounded-full px-5 text-[15px] font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 sm:h-13 sm:px-6 sm:text-[16px]'
              >
                <FlipLabel className='gap-2'>
                  Get Started
                  <ArrowRight className='size-4' strokeWidth={1.8} aria-hidden />
                </FlipLabel>
              </a>
              <button
                type='button'
                aria-label={open ? 'Close menu' : 'Open menu'}
                aria-expanded={open}
                aria-controls='n3-mobile-menu'
                onClick={handleMenuToggle}
                className='text-(color:--color-n3-ink) grid size-11 place-items-center rounded-full lg:hidden'
              >
                {open ? <X className='size-5' strokeWidth={1.6} /> : <Menu className='size-5' strokeWidth={1.6} />}
              </button>
            </div>
          </nav>

          <AnimatePresence initial={false}>
            {open && (
              <m.div
                id='n3-mobile-menu'
                initial={reduce ? false : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: EASE }}
                className='n3-frame pb-5 lg:hidden'
              >
                <ul className='border-(color:--color-n3-ink)/8 flex flex-col border-t pt-2'>
                  {[...NAV_LINKS.map(l => ({ label: l.label, href: l.href })), { label: 'Log in', href: '#circles' }].map(({ label, href }) => (
                    <li key={label}>
                      <a
                        href={href}
                        onClick={handleMenuClose}
                        className='text-(color:--color-n3-ink) flex h-12 items-center text-[16px]'
                      >
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              </m.div>
            )}
          </AnimatePresence>
        </div>
      </header>
    </LazyMotion>
  )
}

