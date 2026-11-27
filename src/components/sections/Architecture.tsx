'use client';

import { useRef, useState, type ComponentType } from 'react';
import { useMotionValueEvent, useScroll } from 'framer-motion';
import { useTranslations } from 'next-intl';
import RevealLines, { SectionHead } from '../ui/RevealLines';
import BuildLines from '../ui/BuildLines';

import DevFlowVisual from './architecture/visuals/DevFlowVisual';
import ModularVisual from './architecture/visuals/ModularVisual';
import DatabaseVisual from './architecture/visuals/DatabaseVisual';
import APIVisual from './architecture/visuals/APIVisual';

/**
 * minWidth: the width a diagram needs to stay legible; narrower screens scroll it sideways.
 * zoom: how much a small diagram is enlarged on wide screens to fill its panel.
 */
const ZOOM = 'lg:scale-125 xl:scale-[1.35]';
const STEPS: { id: string; n: 1 | 2 | 3 | 4; Visual: ComponentType; minWidth?: number; zoom?: string }[] = [
    { id: 'uml', n: 1, Visual: DevFlowVisual, minWidth: 720 },
    { id: 'modular', n: 2, Visual: ModularVisual },
    { id: 'database', n: 3, Visual: DatabaseVisual },
    { id: 'api', n: 4, Visual: APIVisual, zoom: 'lg:scale-[1.6] xl:scale-[1.8]' },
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
                            className="sticky top-0 h-[100svh] border-t border-foreground/15 bg-background shadow-[0_-30px_60px_rgb(0_0_0/0.55)]"
                            style={{ zIndex: i + 1 }}
                            aria-current={i === active ? 'step' : undefined}
                        >
                            <div className="mx-auto flex h-full max-w-[1600px] flex-col px-6 pt-8 pb-24 md:px-16 md:pt-28 md:pb-10 lg:px-24">
                                <div className="grid items-end gap-x-10 gap-y-3 md:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)]">
                                    <p className="flex items-baseline gap-2 font-[family-name:var(--font-display)] font-extrabold leading-[0.8] [font-stretch:75%]">
                                        <span className="text-[clamp(3.5rem,7vw,6.5rem)] text-[var(--color-particle-b)]">{String(s.n).padStart(2, '0')}</span>
                                        <span className="font-[family-name:var(--font-mono)] text-sm font-normal text-muted-foreground [font-stretch:100%]">/ 04</span>
                                    </p>
                                    <h3 className="font-[family-name:var(--font-display)] text-[clamp(2rem,4.4vw,4.25rem)] font-extrabold uppercase leading-[0.9] [font-stretch:75%]">
                                        {t(`f${s.n}_title`)}
                                    </h3>
                                    <p className="max-w-[46ch] text-sm leading-relaxed text-muted-foreground md:text-base">{t(`f${s.n}_desc`)}</p>
                                </div>

                                {/* Diagram at full size, nothing over it. */}
                                <div className="relative mt-6 min-h-0 flex-1 md:mt-8">
                                    <div className="h-full overflow-x-auto overflow-y-hidden rounded-2xl border border-foreground/15 bg-[#0d0a24]">
                                        <div
                                            className="flex h-full w-full items-center justify-center p-6 md:p-10"
                                            style={s.minWidth ? { minWidth: s.minWidth } : undefined}
                                        >
                                            {live ? (
                                                <div className={`flex w-full items-center justify-center motion-safe:animate-fade-in ${s.minWidth ? '' : (s.zoom ?? ZOOM)}`}>
                                                    <s.Visual />
                                                </div>
                                            ) : null}
                                        </div>
                                    </div>
                                    {s.minWidth ? (
                                        <p className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-background/85 px-3 py-1 text-xs text-muted-foreground md:hidden">
                                            {t('swipeHint')} →
                                        </p>
                                    ) : null}
                                </div>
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
