'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { ArrowLeft, ArrowUpRight, Github, Package } from 'lucide-react';
import { Link } from '../../i18n/routing';
import { PROJECT_ICONS, projects, type ProjectMeta } from '../../data/projects';
import { MarkdownDescription, ShareIconButton } from './ProjectDetail';

/**
 * One project as a case page: the facts stay pinned on the left while the
 * work itself (screenshots, write-up, features) scrolls on the right, then a
 * large "next project" link. Same layout idea as the reference case pages,
 * in the site's own dark palette.
 */
export default function ProjectCase({ project }: { project: ProjectMeta }) {
    const t = useTranslations('Projects');
    const title = t(project.titleKey);
    const Icon = PROJECT_ICONS[project.iconName];
    const images = [project.image, ...(project.detailImages ?? [])].filter((s): s is string => !!s);
    const next = projects[(projects.indexOf(project) + 1) % projects.length];

    const facts: [string, string][] = [
        [t('metaCategory'), t(`cat${project.categoryIndex + 1}`)],
        [t('metaYear'), project.year],
        [t('metaStack'), project.tags.join(', ')],
    ];

    return (
        <article className="mx-auto max-w-[1600px] px-6 md:px-16 lg:px-24">
            <div className="grid items-start gap-y-12 lg:grid-cols-12 lg:gap-x-5">
                {/* Facts, pinned while the work scrolls. */}
                <aside className="grid gap-6 lg:sticky lg:top-28 lg:col-span-4 lg:pr-5 lg:pb-10">
                    <Link
                        href="/projects"
                        className="inline-flex w-fit items-center gap-2.5 text-sm font-medium uppercase tracking-[0.1em] text-muted-foreground hover:text-foreground hover:underline hover:underline-offset-4"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        {t('backToProjects')}
                    </Link>
                    <h1 className="break-words font-[family-name:var(--font-display)] text-[clamp(3.5rem,5.6vw,7rem)] font-extrabold uppercase leading-[0.88] [font-stretch:75%]">
                        {title}
                    </h1>
                    <p className="text-base leading-relaxed text-foreground/85 md:text-lg">{t(project.summaryKey)}</p>

                    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-2.5 border-t border-foreground/15 pt-5 text-[0.95rem]">
                        {facts.map(([k, v]) => (
                            <div key={k} className="contents">
                                <dt className="text-muted-foreground">{k}</dt>
                                <dd>{v}</dd>
                            </div>
                        ))}
                    </dl>

                    <div className="flex flex-wrap items-center gap-3">
                        {project.links.demo ? (
                            <a
                                href={project.links.demo}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-3 rounded-[14px] bg-foreground px-6 py-4 text-sm font-medium uppercase tracking-[0.06em] text-background transition-transform duration-300 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-particle-b)]"
                            >
                                {t('livePreview')}
                                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                            </a>
                        ) : null}
                        {project.links.github ? (
                            <a
                                href={project.links.github}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2.5 rounded-[14px] border border-foreground/25 px-5 py-4 text-sm font-medium uppercase tracking-[0.06em] transition-colors hover:border-foreground"
                            >
                                <Github className="h-4 w-4" aria-hidden="true" />
                                GitHub
                            </a>
                        ) : null}
                        {project.links.npm ? (
                            <a
                                href={project.links.npm}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2.5 rounded-[14px] border border-foreground/25 px-5 py-4 text-sm font-medium uppercase tracking-[0.06em] transition-colors hover:border-foreground"
                            >
                                <Package className="h-4 w-4" aria-hidden="true" />
                                npm
                            </a>
                        ) : null}
                        <ShareIconButton slug={project.slug} copiedLabel={t('shareCopied')} />
                    </div>
                </aside>

                {/* The work. */}
                <div className="grid gap-4 lg:col-span-8 lg:border-l lg:border-foreground/15 lg:pl-5">
                    {images.length > 0 ? (
                        images.map((src, i) => (
                            <figure key={src} className="m-0 overflow-hidden bg-[#0d0a24]">
                                <Image
                                    src={src}
                                    alt={i === 0 ? title : `${title} — ${i + 1}`}
                                    width={1600}
                                    height={1000}
                                    sizes="(min-width: 1024px) 60vw, 100vw"
                                    priority={i === 0}
                                    className="h-auto w-full"
                                />
                            </figure>
                        ))
                    ) : (
                        <div className="flex aspect-[16/10] flex-col justify-between bg-[#0d0a24] bg-[radial-gradient(120%_90%_at_100%_0%,rgb(139_156_255/0.35),transparent_60%)] p-8 md:p-12">
                            {Icon ? <Icon className="h-10 w-10 text-[var(--color-particle-b)]" aria-hidden="true" /> : <span />}
                            <span className="font-[family-name:var(--font-mono)] text-sm text-foreground/70">{project.tags.join(' / ')}</span>
                        </div>
                    )}

                    <div className="mt-10 max-w-[68ch] md:mt-14">
                        <MarkdownDescription markdown={t(project.descKey)} size="page" />
                    </div>

                    {project.features && project.features.length > 0 ? (
                        <section className="mt-12 md:mt-16" aria-labelledby="case-features">
                            <h2 id="case-features" className="mb-2 font-[family-name:var(--font-mono)] text-sm text-muted-foreground">
                                {t('keyFeatures')}
                            </h2>
                            <ol>
                                {project.features.map((f, i) => (
                                    <li key={f.titleKey} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 border-t border-foreground/15 py-6 md:grid-cols-[3rem_minmax(0,1fr)_minmax(0,1.4fr)] md:gap-x-8">
                                        <span className="font-[family-name:var(--font-mono)] text-sm text-[var(--color-particle-b)]">{String(i + 1).padStart(2, '0')}</span>
                                        <span className="font-[family-name:var(--font-display)] text-xl font-bold md:text-2xl">{t(f.titleKey)}</span>
                                        <span className="col-start-2 mt-2 text-muted-foreground md:col-start-auto md:mt-0">{t(f.textKey)}</span>
                                    </li>
                                ))}
                            </ol>
                        </section>
                    ) : null}
                </div>
            </div>

            {/* Next project */}
            <Link
                href={`/projects/${next.slug}`}
                className="group mt-24 grid items-end gap-y-4 border-t border-foreground/15 pt-10 pb-6 md:mt-36 md:grid-cols-12 md:gap-x-5 md:pt-16"
            >
                <span className="font-[family-name:var(--font-mono)] text-sm text-muted-foreground md:col-span-12">{t('nextProject')}</span>
                <span className="font-[family-name:var(--font-display)] text-[clamp(3.5rem,9vw,10rem)] font-extrabold uppercase leading-[0.86] transition-colors [font-stretch:75%] group-hover:text-[var(--color-particle-a)] md:col-span-7">
                    {t(next.titleKey)}
                </span>
                <span className="relative block aspect-[1400/1095] overflow-hidden bg-[#0d0a24] md:col-span-4 md:col-start-9">
                    {next.image ? (
                        <Image
                            src={next.image}
                            alt=""
                            fill
                            sizes="(min-width: 768px) 30vw, 100vw"
                            className="object-cover object-left-top transition-transform duration-[900ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-[1.04] motion-reduce:transition-none"
                        />
                    ) : (
                        <span className="flex h-full items-end bg-[radial-gradient(120%_90%_at_100%_0%,rgb(139_156_255/0.35),transparent_60%)] p-6 font-[family-name:var(--font-mono)] text-sm text-foreground/70">
                            {next.tags.join(' / ')}
                        </span>
                    )}
                </span>
            </Link>
        </article>
    );
}
