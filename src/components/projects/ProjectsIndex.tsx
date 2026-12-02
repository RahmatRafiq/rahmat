'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { Link } from '../../i18n/routing';
import { siteConfig } from '../../config/site';
import { projects, PROJECT_ICONS } from '../../data/projects';

const ALL = -1;
/** Starter kits lead: they are what most visitors come to try. */
const CATEGORY_ORDER = [1, 0, 2, 3];

/**
 * The full work index (/projects), opened from "View all" in the homepage
 * tunnel: a giant "All work (n)" heading, category chips, and a two-column
 * grid of large covers linking to each project page. Filtering is safe
 * here: the grid is normal flow, nothing is tied to scroll position.
 */
export default function ProjectsIndex() {
    const t = useTranslations('Projects');
    const [filter, setFilter] = useState(ALL);

    const chips = [
        { index: ALL, label: t('all') },
        ...CATEGORY_ORDER
            .filter((c) => projects.some((p) => p.categoryIndex === c))
            .map((index) => ({ index, label: t(`cat${index + 1}`) })),
    ];
    // "All" lists by category in the same order as the chips (stable sort,
    // so projects keep their order inside a category).
    const list =
        filter === ALL
            ? [...projects].sort((a, b) => CATEGORY_ORDER.indexOf(a.categoryIndex) - CATEGORY_ORDER.indexOf(b.categoryIndex))
            : projects.filter((p) => p.categoryIndex === filter);

    return (
        <div className="mx-auto max-w-[1600px] px-6 md:px-16 lg:px-24">
            <h1 className="font-[family-name:var(--font-display)] text-[clamp(4.5rem,15vw,15rem)] font-extrabold uppercase leading-[0.84] tracking-[-0.02em] [font-stretch:75%]">
                {t('allWork')}
                <sup className="relative top-[0.5em] ml-[0.12em] align-top font-[family-name:var(--font-mono)] text-[clamp(1rem,1.4vw,1.5rem)] font-normal tracking-normal text-highlight [font-stretch:100%]">
                    ({list.length})
                </sup>
            </h1>

            <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label={t('title')}>
                {chips.map((chip) => {
                    const on = filter === chip.index;
                    return (
                        <button
                            key={chip.index}
                            type="button"
                            role="tab"
                            aria-selected={on}
                            onClick={() => setFilter(chip.index)}
                            className={`rounded-full border px-[1.125rem] py-3 text-sm font-medium leading-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-highlight ${
                                on ? 'border-foreground bg-foreground text-background' : 'border-foreground/20 text-foreground hover:border-foreground'
                            }`}
                        >
                            {chip.label}
                        </button>
                    );
                })}
            </div>

            <ul className="mt-10 grid gap-x-5 gap-y-12 md:mt-14 md:grid-cols-2">
                {list.map((project, i) => {
                    const Icon = PROJECT_ICONS[project.iconName];
                    const title = t(project.titleKey);
                    return (
                        <li key={project.slug}>
                            <Link href={`/projects/${project.slug}`} className="group block rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-highlight">
                                <span className="relative block aspect-[1400/1095] overflow-hidden bg-card">
                                    {project.image ? (
                                        <>
                                            <Image
                                                src={project.image}
                                                alt={title}
                                                fill
                                                sizes="(min-width: 768px) 50vw, 100vw"
                                                // The first row is above the fold: load it right away,
                                                // the first image first (it is the largest paint).
                                                loading={i < 2 ? 'eager' : 'lazy'}
                                                fetchPriority={i === 0 ? 'high' : 'auto'}
                                                className="object-cover object-left-top transition-transform duration-[900ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                                            />
                                            {/* Same title + stack as the typographic covers, over a
                                                shade so it reads on any screenshot. */}
                                            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background via-background/80 to-transparent p-8 pt-24 md:p-10 md:pt-32">
                                                <span className="block font-[family-name:var(--font-display)] text-[clamp(2.5rem,5vw,4.5rem)] font-extrabold uppercase leading-[0.86] [font-stretch:75%]">
                                                    {title}
                                                </span>
                                                <span className="mt-4 block font-[family-name:var(--font-mono)] text-sm text-foreground/80">{project.tags.join(' / ')}</span>
                                            </span>
                                        </>
                                    ) : (
                                        // No screenshot: a typographic cover instead of an empty box.
                                        <span className="flex h-full flex-col justify-between bg-muted p-8 md:p-10">
                                            {Icon ? <Icon className="h-9 w-9 text-highlight" aria-hidden="true" /> : <span />}
                                            <span>
                                                <span className="block font-[family-name:var(--font-display)] text-[clamp(2.5rem,5vw,4.5rem)] font-extrabold uppercase leading-[0.86] [font-stretch:75%]">
                                                    {title}
                                                </span>
                                                <span className="mt-4 block font-[family-name:var(--font-mono)] text-sm text-foreground/70">{project.tags.join(' / ')}</span>
                                            </span>
                                        </span>
                                    )}
                                </span>
                                <span className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                                    <span className="rounded-full bg-foreground px-2.5 py-1.5 text-[0.7rem] font-semibold uppercase leading-none tracking-[0.12em] text-background">
                                        {project.year}
                                    </span>
                                    <b className="text-base font-semibold transition-colors group-hover:text-accent md:text-lg">{title}</b>
                                    <span className="w-full text-sm text-muted-foreground md:ml-auto md:w-auto">{t(`cat${project.categoryIndex + 1}`)}</span>
                                </span>
                            </Link>
                        </li>
                    );
                })}
            </ul>

            <div className="mt-20 flex flex-wrap items-center justify-between gap-6 border-t border-foreground/15 pt-8 text-sm font-medium uppercase tracking-[0.1em] md:mt-28">
                <Link href="/#projects" className="inline-flex items-center gap-2.5 hover:underline hover:underline-offset-4">
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    {t('backToPortfolio')}
                </Link>
                <a href={siteConfig.links.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 hover:underline hover:underline-offset-4">
                    {t('moreOnGithub')}
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
            </div>
        </div>
    );
}
