'use client';

import { useState, type ComponentType } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import DriftLines, { SectionHead } from '../ui/DriftLines';
import BuildLines from '../ui/BuildLines';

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

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * How I build: a giant drifting title, the method as four large numbered
 * rows (rules draw in as they arrive), each opening its animated diagram in
 * place, and a closing line set in mixed styles. Only the open row's
 * diagram is mounted.
 */
export default function Architecture() {
    const t = useTranslations('Architecture');
    const reduce = useReducedMotion();
    const [open, setOpen] = useState<string | null>(STEPS[0].id);

    return (
        <section id="architecture" data-world-section="architecture" className="relative w-full py-28 md:py-36">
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

                <ol className="mt-16 md:mt-24">
                    {STEPS.map((s, i) => {
                        const isOpen = open === s.id;
                        const panelId = `arch-step-${s.id}`;
                        return (
                            <m.li
                                key={s.id}
                                className="relative"
                                initial={reduce ? false : 'hidden'}
                                whileInView="shown"
                                viewport={{ once: true, margin: '0px 0px -10% 0px' }}
                            >
                                <m.span
                                    aria-hidden="true"
                                    className="absolute inset-x-0 top-0 h-px origin-left bg-foreground/20"
                                    variants={{ hidden: { scaleX: 0 }, shown: { scaleX: 1, transition: { duration: 0.9, delay: i * 0.08, ease: EASE } } }}
                                />
                                <button
                                    type="button"
                                    aria-expanded={isOpen}
                                    aria-controls={panelId}
                                    onClick={() => setOpen(isOpen ? null : s.id)}
                                    className="group grid w-full grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-4 py-6 text-left md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)_auto] md:gap-x-8 md:py-8"
                                >
                                    <span className="font-[family-name:var(--font-mono)] text-sm text-[var(--color-particle-b)]">
                                        {String(s.n).padStart(2, '0')}
                                    </span>
                                    <span className="font-[family-name:var(--font-display)] text-[clamp(1.75rem,3.6vw,3.5rem)] font-extrabold uppercase leading-[0.95] tracking-[-0.01em] transition-colors [font-stretch:75%] group-hover:text-[var(--color-particle-a)]">
                                        {t(`f${s.n}_title`)}
                                    </span>
                                    <span className="col-span-full row-start-2 mt-2 max-w-[44ch] text-sm leading-relaxed text-muted-foreground md:col-span-1 md:row-start-auto md:mt-0 md:text-base">
                                        {t(`f${s.n}_desc`)}
                                    </span>
                                    <span
                                        className={`col-start-3 row-start-1 grid h-11 w-11 md:row-start-auto place-items-center rounded-full border transition-[transform,background-color,border-color] duration-300 md:col-start-auto ${
                                            isOpen ? 'rotate-45 border-foreground bg-foreground text-background' : 'border-foreground/25 group-hover:border-foreground'
                                        }`}
                                        aria-hidden="true"
                                    >
                                        <Plus className="h-5 w-5" />
                                    </span>
                                </button>

                                {/* grid-rows trick: animates height without measuring. */}
                                <div
                                    id={panelId}
                                    className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
                                >
                                    <div className="overflow-hidden">
                                        {isOpen ? (
                                            <div className="mb-8 flex h-[19rem] items-center justify-center overflow-hidden rounded-2xl border border-foreground/15 bg-[#0d0a24] p-4 sm:h-[24rem] md:mb-10 md:h-[30rem] md:p-10">
                                                <div className="flex w-full origin-center scale-[0.6] items-center justify-center sm:scale-75 md:scale-90 lg:scale-100 motion-safe:animate-fade-in">
                                                    <s.Visual />
                                                </div>
                                            </div>
                                        ) : null}
                                    </div>
                                </div>
                            </m.li>
                        );
                    })}
                </ol>
            </div>

            {/* Closing line in mixed styles. */}
            <DriftLines
                className="mt-20 md:mt-32"
                size="lg"
                label={`${t('quote1')} ${t('quote2')} ${t('quote3')} ${t('quote4')}`}
                lines={[
                    { text: t('quote1'), indent: 0.04, drift: -0.4 },
                    { text: t('quote2'), indent: 0.3, drift: 0.4, tone: 'outline' },
                    { text: t('quote3'), indent: 0.12, drift: -0.3, tone: 'accent' },
                    { text: t('quote4'), indent: 0.4, drift: 0.35 },
                ]}
            />
        </section>
    );
}
