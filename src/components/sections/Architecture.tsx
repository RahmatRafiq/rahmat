'use client';

import { useRef, useState, type ComponentType } from 'react';
import { m, useMotionValueEvent, useScroll } from 'framer-motion';
import { useTranslations } from 'next-intl';

import DevFlowVisual from './architecture/visuals/DevFlowVisual';
import ModularVisual from './architecture/visuals/ModularVisual';
import DatabaseVisual from './architecture/visuals/DatabaseVisual';
import APIVisual from './architecture/visuals/APIVisual';

const STEPS: { id: string; n: 1 | 2 | 3 | 4; Visual: ComponentType }[] = [
    { id: 'uml', n: 1, Visual: DevFlowVisual },
    { id: 'modular', n: 2, Visual: ModularVisual },
    { id: 'database', n: 3, Visual: DatabaseVisual },
    { id: 'api', n: 4, Visual: APIVisual },
];

/**
 * How I build, told by scrolling: the diagram frame is sticky (beside the
 * steps on desktop, on top on mobile) while the four steps pass by. Scroll
 * progress picks the active step, swaps the diagram and fills the bar.
 * React state changes only when the step changes; only one diagram is
 * mounted. Steps are also buttons, so keyboard users can jump between them.
 */
export default function Architecture() {
    const t = useTranslations('Architecture');
    const trackRef = useRef<HTMLDivElement>(null);
    const stepRefs = useRef<(HTMLLIElement | null)[]>([]);
    const [active, setActive] = useState(0);
    const { scrollYProgress } = useScroll({ target: trackRef, offset: ['start center', 'end center'] });

    useMotionValueEvent(scrollYProgress, 'change', (p) => {
        const next = Math.min(STEPS.length - 1, Math.max(0, Math.floor(p * STEPS.length)));
        if (next !== active) setActive(next);
    });

    const step = STEPS[active];

    return (
        <section id="architecture" data-world-section="architecture" className="relative w-full py-32">
            <div className="mx-auto max-w-[1600px] px-6 md:px-16 lg:px-24">
                <p className="section-index mb-5" aria-hidden="true">(04)</p>
                <h2 className="display-title mb-6 max-w-[16ch]">{t('title')}</h2>
                <p className="max-w-[52ch] text-lg leading-relaxed text-muted-foreground">{t('description')}</p>

                <div ref={trackRef} className="relative mt-10 lg:mt-0 lg:grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
                    {/* Sticky diagram frame */}
                    <div className="sticky top-16 z-10 lg:order-2 lg:top-0 lg:flex lg:h-[100svh] lg:items-center">
                        <div
                            id="architecture-diagram"
                            role="tabpanel"
                            className="relative w-full overflow-hidden rounded-2xl border border-foreground/15 bg-[#0d0a24]"
                        >
                            <m.div
                                className="absolute inset-x-0 top-0 h-0.5 origin-left bg-[var(--color-particle-b)]"
                                style={{ scaleX: scrollYProgress }}
                                aria-hidden="true"
                            />
                            <div className="flex items-center justify-between px-5 pt-4 font-[family-name:var(--font-mono)] text-xs text-muted-foreground">
                                <span>
                                    <span className="text-[var(--color-particle-b)]">{String(step.n).padStart(2, '0')}</span> / 04
                                </span>
                                <span className="truncate pl-4">{t(`f${step.n}_title`)}</span>
                            </div>
                            <div className="flex h-[38svh] items-center justify-center p-4 md:h-[30rem] md:p-10">
                                <div
                                    key={step.id}
                                    className="flex w-full origin-center scale-[0.62] items-center justify-center sm:scale-75 md:scale-90 lg:scale-100 motion-safe:animate-fade-in"
                                >
                                    <step.Visual />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Steps */}
                    <ol className="lg:order-1" role="tablist" aria-orientation="vertical">
                        {STEPS.map((s, i) => {
                            const on = i === active;
                            return (
                                <li
                                    key={s.id}
                                    ref={(el) => {
                                        stepRefs.current[i] = el;
                                    }}
                                    className="flex min-h-[75svh] items-end pb-[12svh] lg:min-h-[85svh] lg:items-center lg:pb-0"
                                >
                                    <button
                                        type="button"
                                        role="tab"
                                        aria-selected={on}
                                        aria-controls="architecture-diagram"
                                        onClick={() => stepRefs.current[i]?.scrollIntoView({ block: 'center', behavior: 'smooth' })}
                                        className={`text-left transition-opacity duration-500 motion-reduce:transition-none ${on ? 'opacity-100' : 'opacity-30 hover:opacity-60'}`}
                                    >
                                        <span className="font-[family-name:var(--font-mono)] text-sm text-[var(--color-particle-b)]">
                                            {String(s.n).padStart(2, '0')}
                                        </span>
                                        <span className="mt-3 block font-[family-name:var(--font-display)] text-[clamp(2rem,4vw,3.5rem)] font-bold leading-[1] tracking-[-0.035em]">
                                            {t(`f${s.n}_title`)}
                                        </span>
                                        <span className="mt-5 block max-w-[40ch] text-base leading-relaxed text-muted-foreground md:text-lg">
                                            {t(`f${s.n}_desc`)}
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ol>
                </div>
            </div>
        </section>
    );
}
