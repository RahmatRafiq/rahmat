'use client';

import { useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { AnimatePresence, m, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { projects, type ProjectMeta } from '../../data/projects';

// Lazy-loaded: the panel (and its heavy react-markdown dependency) is only
// fetched when a project is opened, keeping the homepage bundle light.
const ProjectPanel = dynamic(() => import('../projects/ProjectPanel'), { ssr: false });

const featured = projects.filter((p) => p.image);
const others = projects.filter((p) => !p.image);

/**
 * Selected work as a stack: each project with a screenshot is a full card
 * that sticks and is covered by the next one; covered cards shrink a little
 * so the pile reads as depth. One scroll observer drives every card.
 * Projects without a screenshot follow as compact rows.
 */
export default function Projects() {
    const t = useTranslations('Projects');
    const [selected, setSelected] = useState<ProjectMeta | null>(null);
    const stackRef = useRef<HTMLUListElement>(null);
    const reduce = useReducedMotion();
    const { scrollYProgress } = useScroll({ target: stackRef, offset: ['start start', 'end end'] });

    return (
        <section id="projects" data-world-section="projects" className="relative w-full pt-32 pb-24">
            <div className="mx-auto max-w-[1400px] px-6 md:px-16 lg:px-24">
                <p className="section-index mb-5" aria-hidden="true">(02)</p>
                <h2 className="display-title mb-6 max-w-[16ch]">{t('title')}</h2>
            </div>

            <ul ref={stackRef} className="relative mx-auto max-w-[1400px] px-4 md:px-12 lg:px-20">
                {featured.map((project, i) => (
                    <StackCard
                        key={project.slug}
                        project={project}
                        index={i}
                        total={featured.length}
                        progress={scrollYProgress}
                        still={!!reduce}
                        onOpen={() => setSelected(project)}
                    />
                ))}
            </ul>

            {others.length > 0 ? (
                <div className="mx-auto mt-16 max-w-[1400px] px-6 md:px-16 lg:px-24">
                    <h3 className="mb-6 text-sm text-muted-foreground">{t('more')}</h3>
                    <ul className="grid border-t border-foreground/15 md:grid-cols-3">
                        {others.map((project) => (
                            <li key={project.slug} className="border-b border-foreground/15 md:border-r md:last:border-r-0 md:[&:not(:first-child)]:pl-8">
                                <button
                                    type="button"
                                    onClick={() => setSelected(project)}
                                    className="group flex w-full items-start justify-between gap-4 py-6 pr-4 text-left"
                                >
                                    <span>
                                        <span className="block font-[family-name:var(--font-display)] text-xl font-bold tracking-[-0.02em] transition-colors group-hover:text-[var(--color-particle-a)] md:text-2xl">
                                            {t(project.titleKey)}
                                        </span>
                                        <span className="mt-1 block text-sm text-muted-foreground">{project.tags.join(', ')}</span>
                                        <span className="mt-3 inline-block rounded-full border border-foreground/15 px-2.5 py-1 text-[0.7rem] text-foreground/75">
                                            {t(`cat${project.categoryIndex + 1}`)}
                                        </span>
                                    </span>
                                    <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" aria-hidden="true" />
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            ) : null}

            <AnimatePresence>
                {selected && <ProjectPanel project={selected} onClose={() => setSelected(null)} />}
            </AnimatePresence>
        </section>
    );
}

function StackCard({
    project,
    index,
    total,
    progress,
    still,
    onOpen,
}: {
    project: ProjectMeta;
    index: number;
    total: number;
    progress: MotionValue<number>;
    still: boolean;
    onOpen: () => void;
}) {
    const t = useTranslations('Projects');
    // The card starts shrinking once its successor begins to cover it; the
    // deeper it ends up in the pile, the smaller it gets.
    const scale = useTransform(progress, [index / total, 1], [1, 1 - (total - 1 - index) * 0.035]);

    return (
        <li className="sticky top-0 flex h-[100svh] items-center" style={{ paddingTop: `${index * 14}px` }}>
            <m.article
                style={still ? undefined : { scale }}
                className="relative grid w-full origin-top overflow-hidden rounded-[1.75rem] border border-foreground/15 bg-[#0d0a24] shadow-[0_-20px_60px_rgb(0_0_0/0.45)] md:h-[min(36rem,76svh)] md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
            >
                <div className="relative order-2 flex flex-col p-6 md:order-1 md:p-10 lg:p-12">
                    <p className="flex items-center justify-between font-[family-name:var(--font-mono)] text-xs text-muted-foreground">
                        <span>
                            <span className="text-[var(--color-particle-b)]">{String(index + 1).padStart(2, '0')}</span> / {String(total).padStart(2, '0')}
                        </span>
                        <span className="flex items-center gap-3">
                            <span className="rounded-full border border-foreground/15 px-2.5 py-1 font-sans text-[0.7rem] text-foreground/75">
                                {t(`cat${project.categoryIndex + 1}`)}
                            </span>
                            {project.year}
                        </span>
                    </p>
                    <h3 className="mt-6 font-[family-name:var(--font-display)] text-[clamp(1.75rem,3.6vw,3.25rem)] font-bold leading-[1] tracking-[-0.035em] md:mt-auto">
                        {t(project.titleKey)}
                    </h3>
                    <p className="mt-4 max-w-[44ch] text-sm leading-relaxed text-muted-foreground md:text-base">{t(project.summaryKey)}</p>
                    <p className="mt-4 text-sm text-foreground/70">{project.tags.slice(0, 4).join(', ')}</p>
                    <button
                        type="button"
                        onClick={onOpen}
                        className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-colors hover:bg-[var(--color-particle-a)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-particle-b)] md:mt-8"
                    >
                        {t('viewDetails')}
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                </div>
                <div className="relative order-1 h-52 overflow-hidden border-b border-foreground/10 sm:h-64 md:order-2 md:h-auto md:border-b-0 md:border-l">
                    <Image
                        src={project.image!}
                        alt=""
                        fill
                        sizes="(min-width: 768px) 55vw, 100vw"
                        className="object-cover object-left-top"
                    />
                </div>
            </m.article>
        </li>
    );
}
