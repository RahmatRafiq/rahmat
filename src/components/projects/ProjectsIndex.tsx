'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { Link } from '../../i18n/routing';
import { siteConfig } from '../../config/site';
import { CAT_SLUGS, projects, PROJECT_ICONS } from '../../data/projects';
import WindowFrame from './WindowFrame';

const ALL = -1;

/**
 * The full work index (/projects), opened from "View all" in the homepage
 * tunnel, read like a directory listing: a prompt that reflects the current
 * filter, category flags, and every project as a small app window linking
 * to its page. Filtering is safe here: nothing is tied to scroll position.
 */
export default function ProjectsIndex() {
    const t = useTranslations('Projects');
    const [filter, setFilter] = useState(ALL);

    const chips = [
        { index: ALL, label: t('all'), flag: '--all' },
        ...[0, 1, 2, 3]
            .filter((c) => projects.some((p) => p.categoryIndex === c))
            .map((index) => ({ index, label: t(`cat${index + 1}`), flag: `--${CAT_SLUGS[index]}` })),
    ];
    const list = filter === ALL ? projects : projects.filter((p) => p.categoryIndex === filter);

    return (
        <div className="mx-auto max-w-[1600px] px-6 md:px-16 lg:px-24">
            {/* The prompt echoes the current filter. */}
            <p className="font-[family-name:var(--font-mono)] text-sm text-muted-foreground md:text-base" aria-hidden="true">
                <span className="text-[var(--color-particle-b)]">~</span> <span className="text-[var(--color-particle-a)]">$</span>{' '}
                <span className="text-foreground">ls projects/{filter === ALL ? '' : `${CAT_SLUGS[filter]}/`}</span>
                <span className="ml-1 inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-foreground/80 motion-safe:animate-[caret_1.1s_steps(1)_infinite]" />
            </p>
            <h1 className="mt-6 font-[family-name:var(--font-display)] text-[clamp(3rem,8vw,7.5rem)] font-extrabold leading-[0.9] tracking-[-0.02em] [font-stretch:75%]">
                {t('allWork')}
            </h1>
            <p className="mt-3 font-[family-name:var(--font-mono)] text-sm text-muted-foreground" aria-live="polite">
                total {list.length}
            </p>

            <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label={t('title')}>
                {chips.map((chip) => {
                    const on = filter === chip.index;
                    return (
                        <button
                            key={chip.index}
                            type="button"
                            role="tab"
                            aria-selected={on}
                            aria-label={chip.label}
                            title={chip.label}
                            onClick={() => setFilter(chip.index)}
                            className={`rounded-md border px-3 py-2 font-[family-name:var(--font-mono)] text-sm leading-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-particle-b)] ${
                                on
                                    ? 'border-[var(--color-particle-a)] bg-[var(--color-particle-a)]/15 text-foreground'
                                    : 'border-foreground/20 text-muted-foreground hover:border-foreground/60 hover:text-foreground'
                            }`}
                        >
                            {chip.flag}
                        </button>
                    );
                })}
            </div>

            <ul className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 md:mt-14 lg:grid-cols-3">
                {list.map((project) => {
                    const Icon = PROJECT_ICONS[project.iconName];
                    const title = t(project.titleKey);
                    return (
                        <li key={project.slug} className="motion-safe:animate-fade-in">
                            <Link href={`/projects/${project.slug}`} className="group block rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-particle-b)]">
                                <WindowFrame name={`${CAT_SLUGS[project.categoryIndex]}/${project.slug}/`} className="transition-[border-color,transform] duration-300 group-hover:-translate-y-1 group-hover:border-foreground/45 motion-reduce:group-hover:translate-y-0">
                                    <span className="relative block aspect-[16/10] overflow-hidden">
                                        {project.image ? (
                                            <Image
                                                src={project.image}
                                                alt={title}
                                                fill
                                                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                                                className="object-cover object-left-top"
                                            />
                                        ) : (
                                            // No screenshot: a typographic cover instead of an empty box.
                                            <span className="flex h-full flex-col justify-between bg-[radial-gradient(120%_90%_at_100%_0%,rgb(91_95_240/0.35),transparent_60%)] p-6">
                                                {Icon ? <Icon className="h-8 w-8 text-[var(--color-particle-b)]" aria-hidden="true" /> : <span />}
                                                <span className="font-[family-name:var(--font-mono)] text-xs text-foreground/70">{project.tags.join(' / ')}</span>
                                            </span>
                                        )}
                                    </span>
                                </WindowFrame>
                                <span className="mt-4 block font-[family-name:var(--font-display)] text-xl font-bold leading-tight transition-colors group-hover:text-[var(--color-particle-a)] md:text-2xl">
                                    {title}
                                </span>
                                <span className="mt-1.5 block font-[family-name:var(--font-mono)] text-xs text-muted-foreground">
                                    {project.year} · {t(`cat${project.categoryIndex + 1}`)}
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
