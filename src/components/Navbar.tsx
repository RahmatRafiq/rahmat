'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { m, AnimatePresence, useScroll } from 'framer-motion';
import { Menu, X, Github, Linkedin } from 'lucide-react';
import { cn } from '../lib/utils';
import { useTranslations, useLocale } from 'next-intl';
import { usePathname, useRouter } from '../i18n/routing';
import { siteConfig } from '../config/site';
import { smoothScrollTo } from './SmoothScroll';
import dynamic from 'next/dynamic';

// Desktop-only liquid glass. Lazy-loaded so the component + its runtime
// never reach mobile, where the navbar uses plain CSS frosted glass instead.
const LiquidGlass = dynamic(
    () => import('./ui/liquid-glass').then((m) => m.LiquidGlass),
    { ssr: false }
);

const GLASS_SHADOW =
    'shadow-[0_10px_40px_rgb(0_0_0/0.18),inset_0_1px_0_rgb(255_255_255/0.45)]';

export default function Navbar() {
    const t = useTranslations('Navbar');
    const locale = useLocale();
    const router = useRouter();
    const pathname = usePathname();
    const [isOpen, setIsOpen] = useState(false);
    const [mobileVisible, setMobileVisible] = useState(true);
    // Only mount the desktop navbar (and its lazy LiquidGlass chunk) at md+.
    const [isDesktop, setIsDesktop] = useState(false);

    useEffect(() => {
        const mq = window.matchMedia('(min-width: 768px)');
        const update = () => setIsDesktop(mq.matches);
        update();
        mq.addEventListener('change', update);
        return () => mq.removeEventListener('change', update);
    }, []);
    const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Order mirrors the section order on the page:
    // Hero(about) → Experience → Projects → Skills → Architecture → Stats → Contact
    const navLinks = [
        { name: t('about'), href: '#about' },
        { name: t('experience'), href: '#experience' },
        { name: t('projects'), href: '#projects' },
        { name: t('skills'), href: '#skills' },
        { name: t('architecture'), href: '#architecture' },
        { name: t('metrics'), href: '#stats' },
        { name: t('contact'), href: '#contact' },
    ];

    const resetHideTimer = useCallback(() => {
        setMobileVisible(true);
        if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
        if (!isOpen) {
            hideTimerRef.current = setTimeout(() => setMobileVisible(false), 3000);
        }
    }, [isOpen]);

    useEffect(() => {
        const timer = setTimeout(resetHideTimer, 0);
        const events = ['touchstart', 'touchmove', 'scroll', 'pointermove'];
        events.forEach((e) => window.addEventListener(e, resetHideTimer, { passive: true }));
        return () => {
            clearTimeout(timer);
            events.forEach((e) => window.removeEventListener(e, resetHideTimer));
            if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
        };
    }, [resetHideTimer]);

    // Scroll so the section's HEADING lands near the top of the viewport.
    // We target the section's first <h1>/<h2> (not the wrapper div) so the
    // section's own top padding (py-32 etc.) doesn't leave a big empty gap
    // above the heading. A small offset leaves breathing room — desktop clears
    // the translucent floating top navbar, mobile has no top navbar.
    // Sections below the fold are lazy-mounted, so we re-scroll after they expand.
    const scrollToSection = useCallback((hash: string) => {
        const id = hash.replace(/^#/, '');
        const go = () => {
            // Hero (#about) is the top of the page — scroll all the way up.
            if (id === 'about') {
                smoothScrollTo(0);
                return;
            }
            const section = document.getElementById(id);
            if (!section) return;
            const heading = section.querySelector('h1, h2') ?? section;
            const offset = window.innerWidth >= 768 ? 112 : 20;
            const top = heading.getBoundingClientRect().top + window.scrollY - offset;
            smoothScrollTo(top);
        };
        go();
        // Re-align after lazy content below has expanded the layout.
        window.setTimeout(go, 450);
    }, []);

    const handleNavClick = useCallback(
        (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
            if (!href.startsWith('#')) return;
            // On other pages (a project, all work) the link itself goes home
            // to that section; the effect below lines it up on arrival.
            if (pathname !== '/') {
                setIsOpen(false);
                return;
            }
            e.preventDefault();
            setIsOpen(false);
            scrollToSection(href);
            // Keep the URL hash shareable without a native jump.
            history.replaceState(null, '', href);
        },
        [scrollToSection, pathname]
    );

    // Arriving on the homepage with a section hash (from another page):
    // align that section once the page has laid out.
    useEffect(() => {
        if (pathname !== '/' || !window.location.hash) return;
        const hash = window.location.hash;
        const timer = window.setTimeout(() => scrollToSection(hash), 300);
        return () => window.clearTimeout(timer);
    }, [pathname, scrollToSection]);

    // Section links: a plain hash on the homepage, home plus hash elsewhere.
    const sectionHref = (hash: string) => (pathname === '/' ? hash : `/${locale}${hash}`);

    const linkCls = 'px-4 py-2 rounded-full text-[12px] font-bold tracking-tight text-muted-foreground hover:text-foreground hover:bg-secondary active:bg-muted transition-all duration-200';
    const iconCls = 'p-2 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary transition-all duration-200';

    const { scrollYProgress } = useScroll();
    const glassRef = useRef<HTMLElement>(null);
    const inkRef = useRef<HTMLElement>(null);
    useInkPerItem(glassRef, inkRef, isDesktop);

    /**
     * The bar's content, drawn twice at the same size: in the glass layer
     * only the language switch is live (it has its own solid pill), in the
     * ink layer everything else is. The other copy stays invisible, so it
     * only holds the space and is skipped by focus and screen readers.
     */
    const desktopBar = (layer: 'glass' | 'ink') => {
        const text = layer === 'ink' ? 'pointer-events-auto' : 'invisible';
        const lang = layer === 'glass' ? '' : 'invisible';
        return (
            <>
                <Link
                    href="/"
                    className={cn('px-5 py-2 text-sm font-black tracking-tighter text-foreground hover:text-primary transition-colors select-none', text)}
                >
                    {siteConfig.name.toUpperCase()}<span className="text-primary">.</span>
                </Link>

                <div className={cn('w-px h-4 mx-2 bg-foreground/20', layer === 'glass' && 'invisible')} />

                <div className="flex items-center gap-0.5">
                    {navLinks.map((link) => (
                        <Link key={link.name} href={sectionHref(link.href)} className={cn(linkCls, text)} onClick={(e) => handleNavClick(e, link.href)}>
                            {link.name}
                        </Link>
                    ))}
                </div>

                <div className={cn('w-px h-4 mx-2 bg-foreground/20', layer === 'glass' && 'invisible')} />

                <div className="flex items-center gap-1">
                    <Link href={siteConfig.links.github} target="_blank" className={cn(iconCls, text)} aria-label="GitHub Profile">
                        <Github size={16} />
                    </Link>
                    <Link href={siteConfig.links.linkedin} target="_blank" className={cn(iconCls, text)} aria-label="LinkedIn Profile">
                        <Linkedin size={16} />
                    </Link>
                </div>

                <div className={cn('w-px h-4 mx-2 bg-foreground/20', layer === 'glass' && 'invisible')} />

                {/* Language switcher */}
                <div data-ink className={cn('flex items-center bg-secondary rounded-full p-1 border border-border', lang)}>
                    {(['id', 'en'] as const).map((l) => (
                        <button
                            key={l}
                            onClick={() => router.replace(pathname, { locale: l, scroll: false })}
                            className={cn(
                                'px-3 py-1 text-[10px] font-black rounded-full transition-all',
                                locale === l ? 'bg-primary text-primary-foreground shadow-lg' : 'text-muted-foreground hover:text-foreground'
                            )}
                        >
                            {l.toUpperCase()}
                        </button>
                    ))}
                </div>
            </>
        );
    };

    return (
        <>
            {/* Scroll Progress Bar */}
            <m.div
                className="fixed top-0 left-0 right-0 h-1 bg-primary z-[60] origin-left"
                style={{ scaleX: scrollYProgress }}
            />

            {/* Desktop Navbar — mounted only at md+. Two layers in the same
                place: the glass pill below, the text above it. The text layer
                is its own fixed layer so it can blend (difference) with the
                page itself, letter by letter, like ink that flips over white
                type. The glass would isolate it otherwise. */}
            {isDesktop && (
            <>
            <nav ref={glassRef} data-nav className="hidden md:flex fixed top-8 left-1/2 -translate-x-1/2 z-50">
                <m.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                    <LiquidGlass
                        tint={0.1}
                        scale={28}
                        bevelDepth={12}
                        className={GLASS_SHADOW}
                        contentClassName="px-2 py-2 flex items-center gap-1"
                    >
                        {desktopBar('glass')}
                    </LiquidGlass>
                </m.div>
            </nav>
            <nav
                ref={inkRef}
                data-nav
                className="hidden md:flex fixed top-8 left-1/2 -translate-x-1/2 z-[51] pointer-events-none mix-blend-difference data-[on-color]:mix-blend-normal [--color-muted-foreground:#b8b8b8]"
            >
                <m.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                    <div className="px-2 py-2 flex items-center gap-1 border border-transparent">{desktopBar('ink')}</div>
                </m.div>
            </nav>
            </>
            )}

            {/* Mobile Navbar Overlay */}
            <AnimatePresence>
                {isOpen && (
                    <m.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setIsOpen(false)}
                        className="md:hidden fixed inset-0 z-[40] bg-background/40 backdrop-blur-sm"
                    />
                )}
            </AnimatePresence>

            {/* Mobile Floating Menu Button */}
            <AnimatePresence>
                {mobileVisible && (
                    <m.nav
                        initial={{ y: 80, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 80, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                        className="md:hidden fixed bottom-8 left-1/2 -translate-x-1/2 z-[50]"
                    >
                        {!isOpen ? (
                            <button
                                onClick={() => setIsOpen(true)}
                                className={`glass-premium px-6 py-3.5 rounded-full flex items-center justify-center gap-3 text-sm font-bold text-foreground shadow-2xl hover:scale-105 active:scale-95 transition-all ${GLASS_SHADOW}`}
                            >
                                <Menu size={18} className="stroke-[3px]" />
                                {t('menu')}
                            </button>
                        ) : (
                            <m.div
                                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                                className={`glass-premium flex flex-col p-4 w-[280px] rounded-lg gap-2 mb-2 ${GLASS_SHADOW}`}
                            >
                                <div className="flex items-center justify-between px-3 py-2">
                                    <span className="text-lg font-black tracking-tighter text-foreground">
                                        {siteConfig.name.toUpperCase()}<span className="text-primary">.</span>
                                    </span>
                                    <button
                                        onClick={() => setIsOpen(false)}
                                        className="p-2 rounded-full bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                                    >
                                        <X size={18} />
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 gap-1">
                                    {navLinks.map((link) => (
                                        <Link
                                            key={link.name}
                                            href={sectionHref(link.href)}
                                            onClick={(e) => handleNavClick(e, link.href)}
                                            className="px-4 py-3 rounded-lg text-[13px] font-bold text-muted-foreground hover:text-foreground hover:bg-secondary transition-all flex items-center justify-between"
                                        >
                                            {link.name}
                                            <div className="w-1.5 h-1.5 rounded-full bg-muted" />
                                        </Link>
                                    ))}
                                </div>

                                <div className="h-px bg-secondary my-1" />

                                <div className="flex items-center justify-between gap-2 px-2">
                                    <div className="flex gap-2">
                                        <Link href={siteConfig.links.github} target="_blank" className="p-3 bg-secondary rounded-lg text-muted-foreground">
                                            <Github size={18} />
                                        </Link>
                                        <Link href={siteConfig.links.linkedin} target="_blank" className="p-3 bg-secondary rounded-lg text-muted-foreground">
                                            <Linkedin size={18} />
                                        </Link>
                                    </div>
                                    <div className="flex bg-secondary rounded-lg p-1 border border-border">
                                        <button
                                            onClick={() => router.replace(pathname, { locale: 'id', scroll: false })}
                                            className={cn("px-3 py-1 text-[10px] font-black rounded-xl transition-all", locale === 'id' ? "bg-primary text-primary-foreground" : "text-muted-foreground")}
                                        >ID</button>
                                        <button
                                            onClick={() => router.replace(pathname, { locale: 'en', scroll: false })}
                                            className={cn("px-3 py-1 text-[10px] font-black rounded-xl transition-all", locale === 'en' ? "bg-primary text-primary-foreground" : "text-muted-foreground")}
                                        >EN</button>
                                    </div>
                                </div>
                            </m.div>
                        )}
                    </m.nav>
                )}
            </AnimatePresence>
        </>
    );
}

/**
 * Each item in the bar (logo, links, icons, dividers, language switch)
 * checks what sits under its own centre. Over a light solid surface
 * (data-tone="light") the text layer stops blending and those items take
 * dark ink, the rest stay light; elsewhere the text layer blends
 * (difference), so letters flip against the page letter by letter.
 * Toggles classes and attributes directly: no React re-render, at most one
 * check per frame, only while scrolling.
 */
function useInkPerItem(
    glassRef: React.RefObject<HTMLElement | null>,
    inkRef: React.RefObject<HTMLElement | null>,
    enabled: boolean,
) {
    useEffect(() => {
        const glass = glassRef.current;
        const ink = inkRef.current;
        if (!enabled || !glass || !ink) return;
        let raf = 0;
        // The bar is fixed, so its items only move on resize: measure their
        // centres once, not on every scroll frame.
        let points: { el: HTMLElement; x: number; y: number; light: boolean }[] = [];
        const measure = () => {
            points = [
                ...ink.querySelectorAll<HTMLElement>('a, .w-px'),
                ...glass.querySelectorAll<HTMLElement>('[data-ink]'),
            ]
                .map((el) => {
                const r = el.getBoundingClientRect();
                    return { el, x: r.left + r.width / 2, y: r.top + r.height / 2, light: el.classList.contains('on-light') };
                })
                .sort((p, q) => p.x - q.x);
        };
        const inNav = (e: Element) => !!e.closest('[data-nav]');
        const surfaceAt = (x: number, y: number) =>
            document.elementsFromPoint(x, y).find((e) => !inNav(e))?.closest('[data-tone="light"]') ?? null;
        const set = (p: (typeof points)[number], light: boolean) => {
            if (light === p.light) return;
            p.light = light;
            p.el.classList.toggle('on-light', light);
        };
        const check = () => {
            raf = 0;
            if (!points.length) return;
            // Two hit tests usually settle it: when both ends of the bar sit on
            // the same surface, every item does. Only while an edge crosses the
            // bar is each item tested on its own.
            const first = points[0];
            const last = points[points.length - 1];
            const a = surfaceAt(first.x, first.y);
            const b = surfaceAt(last.x, last.y);
            let any: boolean;
            if (a === b) {
                any = !!a;
                for (const p of points) set(p, any);
            } else {
                any = false;
                for (const p of points) {
                    const light = !!surfaceAt(p.x, p.y);
                    any ||= light;
                    set(p, light);
                }
            }
            if (ink.hasAttribute('data-on-color') !== any) ink.toggleAttribute('data-on-color', any);
        };
        const onScroll = () => {
            if (!raf) raf = requestAnimationFrame(check);
        };
        const onResize = () => {
            measure();
            onScroll();
        };
        // The bar slides in on mount; measure again once it has settled.
        const settle = window.setTimeout(onResize, 600);
        measure();
        check();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onResize);
        return () => {
            cancelAnimationFrame(raf);
            window.clearTimeout(settle);
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onResize);
        };
    }, [glassRef, inkRef, enabled]);
}
