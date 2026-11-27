'use client';

import { useEffect, type ReactNode } from 'react';
import type Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { worldState } from './world/worldState';
import { sectionProgressInto, type SectionProgress } from './world/scrollMap';

let activeLenis: Lenis | null = null;

/**
 * Smoothly scroll the page to an absolute Y. Goes through Lenis when it is
 * running (so its internal position stays in sync), else native smooth scroll.
 */
export function smoothScrollTo(top: number) {
  if (activeLenis) activeLenis.scrollTo(top);
  else window.scrollTo({ top, behavior: 'smooth' });
}

// Reused by every scroll event: no per-event allocation.
const progress: SectionProgress = { from: 0, to: 0, t: 0 };

/** Writes worldState.from/to/t for the given scroll position. Zero-alloc. */
export function updateWorldProgress(scrollY: number) {
  sectionProgressInto(progress, scrollY, worldState.tops, window.innerHeight);
  worldState.from = progress.from;
  worldState.to = progress.to;
  worldState.t = progress.t;
}

export default function SmoothScroll({ children }: { children: ReactNode }) {
  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      worldState.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      worldState.pointerY = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onPointer, { passive: true });

    // The world follows the real scroll position. Lenis moves the window
    // itself, so native scroll events fire under Lenis and native scroll alike.
    const onScroll = () => updateWorldProgress(window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    const removeBase = () => {
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('scroll', onScroll);
    };

    // Reduced motion: native scroll only.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return removeBase;

    // Lenis + GSAP/ScrollTrigger load after hydration (kept out of the
    // initial bundle); until then the page scrolls natively.
    let disposed = false;
    let teardown: (() => void) | null = null;
    Promise.all([import('lenis'), import('gsap'), import('gsap/ScrollTrigger')]).then(
      ([{ default: Lenis }, { gsap }, { ScrollTrigger }]) => {
        if (disposed) return;
        gsap.registerPlugin(ScrollTrigger);
        const lenis = new Lenis({ autoRaf: false });
        activeLenis = lenis;
        const onLenisScroll = (l: Lenis) => {
          ScrollTrigger.update();
          updateWorldProgress(l.scroll);
        };
        lenis.on('scroll', onLenisScroll);
        const tick = (time: number) => lenis.raf(time * 1000);
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);
        updateWorldProgress(window.scrollY);

        // In-page "#hash" links (Hero CTAs, footer) scroll through Lenis.
        // Handlers that already took over the click (navbar) call preventDefault.
        const onClick = (e: MouseEvent) => {
          if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
          if (!a || a.target === '_blank') return;
          const url = new URL(a.href, location.href);
          if (!url.hash || url.origin !== location.origin || url.pathname !== location.pathname) return;
          const el = document.getElementById(decodeURIComponent(url.hash.slice(1)));
          if (!el) return;
          e.preventDefault();
          lenis.scrollTo(el);
          history.replaceState(null, '', url.hash);
        };
        document.addEventListener('click', onClick);

        // Freeze page scroll behind the project drawer (it scrolls natively via
        // data-lenis-prevent).
        const body = document.body;
        const syncDrawer = () => {
          if (body.dataset.drawer === 'open') lenis.stop();
          else lenis.start();
        };
        const mo = new MutationObserver(syncDrawer);
        mo.observe(body, { attributes: true, attributeFilter: ['data-drawer'] });

        teardown = () => {
          mo.disconnect();
          document.removeEventListener('click', onClick);
          gsap.ticker.remove(tick);
          lenis.off('scroll', onLenisScroll);
          lenis.destroy();
          if (activeLenis === lenis) activeLenis = null;
        };
      },
      () => {
        // Smooth scroll is an enhancement; native scroll keeps working.
      },
    );

    return () => {
      disposed = true;
      removeBase();
      teardown?.();
    };
  }, []);

  return <>{children}</>;
}
