'use client';

import { useRef, type PointerEvent } from 'react';
import { m, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { siteConfig } from '../../config/site';

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * The close. The headline rises word by word from behind a mask, once, when
 * it enters view. The email address is the call to action (mailto) and
 * leans toward a fine pointer when it comes near. Reduced motion: no reveal, no lean.
 */
export default function Contact() {
    const t = useTranslations('Contact');
    const reduce = useReducedMotion();
    const words = `${t('title1')} ${t('title2')} ${t('title3')}`.split(' ');

    const links = [
        { label: 'LinkedIn', href: siteConfig.links.linkedin },
        { label: 'GitHub', href: siteConfig.links.github },
    ];

    return (
        <section id="contact" data-world-section="contact" className="relative w-full py-32 md:py-44">
            <div className="mx-auto max-w-[1600px] px-6 md:px-16 lg:px-24">
                <p className="section-index mb-5" aria-hidden="true">(06)</p>
                <h2 className="display-title mb-8 max-w-[14ch]" aria-label={words.join(' ')}>
                    {words.map((w, i) => (
                        <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom" aria-hidden="true">
                            <m.span
                                className="inline-block"
                                initial={reduce ? false : { y: '105%' }}
                                whileInView={{ y: '0%' }}
                                viewport={{ once: true, margin: '0px 0px -15% 0px' }}
                                transition={{ duration: 0.9, ease: EASE, delay: i * 0.06 }}
                            >
                                {w}
                                {i < words.length - 1 ? ' ' : ''}
                            </m.span>
                        </span>
                    ))}
                </h2>
                <p className="mb-16 max-w-[48ch] text-lg leading-relaxed text-muted-foreground md:text-xl">{t('description')}</p>

                <p className="mb-4 flex items-center gap-3 text-sm text-muted-foreground">
                    <span className="h-2 w-2 rounded-full bg-[var(--color-particle-b)]" aria-hidden="true" />
                    {t('available')}
                </p>
                <MagneticEmail label={t('emailCta')} still={!!reduce} />

                <p className="mt-14 flex flex-wrap items-center gap-x-6 gap-y-2 text-base text-muted-foreground">
                    <span>{t('orFind')}</span>
                    {links.map((l) => (
                        <a
                            key={l.label}
                            href={l.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-foreground underline decoration-foreground/25 underline-offset-4 transition-colors hover:decoration-[var(--color-particle-b)]"
                        >
                            {l.label}
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                    ))}
                </p>
            </div>
        </section>
    );
}

/** mailto link that drifts a fraction of the pointer offset (fine pointers only). */
function MagneticEmail({ label, still }: { label: string; still: boolean }) {
    const ref = useRef<HTMLAnchorElement>(null);
    const mx = useMotionValue(0);
    const my = useMotionValue(0);
    const x = useSpring(mx, { stiffness: 180, damping: 18, mass: 0.4 });
    const y = useSpring(my, { stiffness: 180, damping: 18, mass: 0.4 });

    const onMove = (e: PointerEvent<HTMLAnchorElement>) => {
        if (still || e.pointerType !== 'mouse' || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        mx.set((e.clientX - (r.left + r.width / 2)) * 0.12);
        my.set((e.clientY - (r.top + r.height / 2)) * 0.3);
    };
    const reset = () => {
        mx.set(0);
        my.set(0);
    };

    return (
        <m.a
            ref={ref}
            href={`mailto:${siteConfig.email}`}
            aria-label={`${label}: ${siteConfig.email}`}
            onPointerMove={onMove}
            onPointerLeave={reset}
            style={still ? undefined : { x, y }}
            className="group inline-flex max-w-full items-center gap-3 border-b-2 border-foreground/20 pb-2 font-[family-name:var(--font-display)] text-[clamp(1.4rem,4.6vw,4.25rem)] font-bold tracking-[-0.03em] transition-colors hover:border-[var(--color-particle-b)] hover:text-[var(--color-particle-a)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-particle-b)]"
        >
            <span className="min-w-0 break-all">{siteConfig.email}</span>
            <ArrowUpRight className="h-[0.8em] w-[0.8em] shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
        </m.a>
    );
}
