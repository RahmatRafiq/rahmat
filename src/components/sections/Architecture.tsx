'use client';

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { useMotionValueEvent, useScroll } from 'framer-motion';
import { useTranslations } from 'next-intl';
import RevealLines, { SectionHead } from '../ui/RevealLines';
import BuildLines from '../ui/BuildLines';

import DevFlowVisual from './architecture/visuals/DevFlowVisual';
import ModularVisual from './architecture/visuals/ModularVisual';
import DatabaseVisual from './architecture/visuals/DatabaseVisual';
import APIVisual from './architecture/visuals/APIVisual';

/**
 * width: the width each diagram is laid out at. The panel then scales it
 * up (or down) to fill the screen. minScale stops the wide UML diagram from
 * shrinking past legibility on phones; there it pans sideways instead.
 */
const STEPS: { id: string; n: 1 | 2 | 3 | 4; Visual: ComponentType; width: number; minScale?: number }[] = [
    { id: 'uml', n: 1, Visual: DevFlowVisual, width: 760, minScale: 0.9 },
    { id: 'modular', n: 2, Visual: ModularVisual, width: 340 },
    { id: 'database', n: 3, Visual: DatabaseVisual, width: 420 },
    { id: 'api', n: 4, Visual: APIVisual, width: 420 },
];

/**
 * How I build: the heading builds letter by letter, then the four steps
 * arrive one by one as full-screen panels that slide over each other. Each
 * panel is opaque, so its diagram shows at full size with nothing in front
 * of it. Only the panel on top (and the one sliding in) mounts its diagram;
 * covered panels drop theirs, since the diagrams animate continuously.
 */
export default function Architecture() {
    const t = useTranslations('Architecture');
    const stackRef = useRef<HTMLOListElement>(null);
    const [active, setActive] = useState(0);
    const { scrollYProgress } = useScroll({ target: stackRef, offset: ['start start', 'end end'] });

    useMotionValueEvent(scrollYProgress, 'change', (p) => {
        const next = Math.min(STEPS.length - 1, Math.max(0, Math.round(p * (STEPS.length - 1))));
        if (next !== active) setActive(next);
    });

    return (
        <section id="architecture" data-world-section="architecture" className="relative w-full pt-28 pb-28 md:pt-36 md:pb-36">
            <div className="mx-auto max-w-[1600px] px-6 md:px-16 lg:px-24">
                <SectionHead index="04" title={t('title')} note={t('note')} />
            </div>

            <div className="mx-auto max-w-[1600px]">
                <BuildLines
                    label={t('title')}
                    className="mt-8 md:mt-12"
                    lines={[
                        { text: t('big1'), indent: 0.04 },
                        { text: t('big2'), indent: 0.2, outline: true },
                    ]}
                />
            </div>

            <div className="mx-auto max-w-[1600px] px-6 md:px-16 lg:px-24">
                <p className="mt-14 max-w-[40ch] text-lg leading-relaxed text-muted-foreground md:ml-[33%] md:mt-20 md:text-2xl md:leading-snug">
                    {t('description')}
                </p>
            </div>

            {/* Full-screen steps, stacking as you scroll. */}
            <ol ref={stackRef} className="mt-16 md:mt-24">
                {STEPS.map((s, i) => {
                    // Mount diagrams around the top panel: the one being covered,
                    // the top one, and the one arriving next.
                    const live = Math.abs(i - active) <= 1;
                    return (
                        <li
                            key={s.id}
                            className="sticky top-0 h-[100svh] rounded-t-[28px] border border-b-0 border-foreground/15 bg-[#0b0820] md:rounded-t-[44px] shadow-[0_-30px_60px_rgb(0_0_0/0.55)]"
                            style={{ zIndex: i + 1 }}
                            aria-current={i === active ? 'step' : undefined}
                        >
                            <div className="mx-auto flex h-full max-w-[1600px] flex-col px-6 pt-6 pb-24 md:px-16 md:pt-28 md:pb-8 lg:px-24">
                                {/* Compact header, so the diagram gets the screen. */}
                                <div className="grid items-end gap-x-8 gap-y-2 md:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)]">
                                    <p className="flex items-baseline gap-2 font-[family-name:var(--font-display)] font-extrabold leading-[0.8] [font-stretch:75%]">
                                        <span className="text-[clamp(2.5rem,4.5vw,4.5rem)] text-[var(--color-particle-b)]">{String(s.n).padStart(2, '0')}</span>
                                        <span className="font-[family-name:var(--font-mono)] text-sm font-normal text-muted-foreground [font-stretch:100%]">/ 04</span>
                                    </p>
                                    <h3 className="font-[family-name:var(--font-display)] text-[clamp(1.75rem,3.2vw,3.25rem)] font-extrabold uppercase leading-[0.9] [font-stretch:75%]">
                                        {t(`f${s.n}_title`)}
                                    </h3>
                                    <p className="max-w-[48ch] text-sm leading-relaxed text-muted-foreground md:text-base">{t(`f${s.n}_desc`)}</p>
                                </div>

                                {/* The diagram, scaled to fill the rest of the screen. */}
                                <FitDiagram width={s.width} minScale={s.minScale} hint={t('swipeHint')}>
                                    {live ? (
                                        <div className="flex w-full justify-center motion-safe:animate-fade-in">
                                            <s.Visual />
                                        </div>
                                    ) : null}
                                </FitDiagram>
                            </div>
                        </li>
                    );
                })}
            </ol>

            {/* Closing line in mixed styles. */}
            <RevealLines
                className="mt-20 md:mt-32"
                size="lg"
                label={`${t('quote1')} ${t('quote2')} ${t('quote3')} ${t('quote4')}`}
                lines={[
                    { text: t('quote1'), indent: 0.04 },
                    { text: t('quote2'), indent: 0.3, tone: 'outline' },
                    { text: t('quote3'), indent: 0.12, tone: 'accent' },
                    { text: t('quote4'), indent: 0.4 },
                ]}
            />
        </section>
    );
}

/**
 * Lays a diagram out at a fixed width, then scales it to fill the space it
 * is given (measured with a ResizeObserver), so it is as large as the
 * screen allows with no scrollbars. Below minScale it stays at minScale and
 * can be panned sideways (scrollbar hidden, a hint shown instead).
 */
function FitDiagram({ width, minScale = 0, hint, children }: { width: number; minScale?: number; hint: string; children: ReactNode }) {
    const box = useRef<HTMLDivElement>(null);
    const inner = useRef<HTMLDivElement>(null);
    const [fit, setFit] = useState<{ scale: number; height: number; pans: boolean } | null>(null);

    useEffect(() => {
        const b = box.current;
        const el = inner.current;
        if (!b || !el) return;
        const measure = () => {
            const height = el.offsetHeight;
            if (!height || !b.clientWidth) return;
            const ideal = Math.min(b.clientWidth / width, b.clientHeight / height) * 0.9;
            const scale = Math.max(minScale, Math.min(2.4, ideal));
            setFit({ scale, height, pans: width * scale > b.clientWidth + 1 });
        };
        const ro = new ResizeObserver(measure);
        ro.observe(b);
        ro.observe(el);
        return () => ro.disconnect();
    }, [width, minScale]);

    const scale = fit?.scale ?? 1;
    return (
        <div className="relative mt-4 min-h-0 flex-1 md:mt-6">
            <div ref={box} className="h-full overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <div className="flex h-full w-max min-w-full">
                    <div className="relative m-auto shrink-0" style={{ width: width * scale, height: (fit?.height ?? 0) * scale }}>
                        <div
                            ref={inner}
                            className="absolute left-0 top-0 origin-top-left"
                            style={{ width, transform: `scale(${scale})`, visibility: fit ? 'visible' : 'hidden' }}
                        >
                            {children}
                        </div>
                    </div>
                </div>
            </div>
            {fit?.pans ? (
                <p className="pointer-events-none absolute bottom-0 left-0 rounded-full bg-background/85 px-3 py-1 text-xs text-muted-foreground">{hint} →</p>
            ) : null}
        </div>
    );
}
