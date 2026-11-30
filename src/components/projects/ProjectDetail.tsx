'use client';

import React from 'react';
import { m } from 'framer-motion';
import { ArrowUpRight, Github, Package, ChevronRight, Share2, Check } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '../../lib/utils';
import { Link } from '../../i18n/routing';
import { PROJECT_ICONS, type ProjectMeta } from '../../data/projects';

/** Icon-only share button: copies the project's full-page URL to the clipboard. */
export function ShareIconButton({ slug, copiedLabel }: { slug: string; copiedLabel: string }) {
    const locale = useLocale();
    const [copied, setCopied] = React.useState(false);

    const handleShare = async () => {
        const url =
            typeof window !== 'undefined'
                ? `${window.location.origin}/${locale}/projects/${slug}`
                : `/${locale}/projects/${slug}`;
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // Clipboard blocked (e.g. insecure context) — select-free fallback.
            window.prompt(copiedLabel, url);
        }
    };

    return (
        <button
            onClick={handleShare}
            aria-label={copied ? copiedLabel : 'Share'}
            title={copied ? copiedLabel : 'Share'}
            className={cn(iconBtn, copied ? 'bg-success/15 border-success/30 text-success' : 'bg-secondary border-border text-foreground hover:bg-muted')}
        >
            {copied ? <Check size={18} /> : <Share2 size={18} />}
        </button>
    );
}

interface ProjectDetailProps {
    project: ProjectMeta;
    variant: 'page' | 'panel';
}

/** Shared pill-button sizing — compact in the panel, roomy on the full page. */
const btnBase = 'w-full rounded-md font-bold transition-all flex items-center justify-center';
const btnSize = (compact?: boolean) => (compact ? 'py-3.5 text-[10px] gap-2.5' : 'py-6 text-xs gap-4');

function ActionLinks({ project, t, compact }: { project: ProjectMeta; t: ReturnType<typeof useTranslations>; compact?: boolean }) {
    const iconSize = compact ? 16 : 20;
    return (
        <>
            {project.links.demo && (
                <a
                    href={project.links.demo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(btnBase, btnSize(compact), 'bg-primary text-primary-foreground hover:bg-accent shadow-2xl shadow-black/20 group/btn')}
                >
                    {t('livePreview')}
                    <ArrowUpRight size={iconSize} className="group-hover/btn:translate-x-1 group-hover/btn:-translate-y-1 transition-transform" />
                </a>
            )}
            {project.links.github && (
                <a
                    href={project.links.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(btnBase, btnSize(compact), 'bg-secondary border border-border text-foreground hover:bg-muted')}
                >
                    <Github size={iconSize} />
                    GitHub Repository
                </a>
            )}
            {project.links.npm && (
                <a
                    href={project.links.npm}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(btnBase, btnSize(compact), 'bg-[#CB3837]/20 border border-[#CB3837]/30 text-[#CB3837] hover:bg-[#CB3837]/30')}
                >
                    <Package size={iconSize} />
                    NPM Package
                </a>
            )}
        </>
    );
}

/** Secondary actions as small round icon buttons (used in the compact panel). */
const iconBtn = 'h-[52px] w-[52px] rounded-lg flex items-center justify-center border transition-all active:scale-95';

/** Markdown renderer styled for the dark theme (paragraphs, bullet lists, bold). */
export function MarkdownDescription({ markdown, size }: { markdown: string; size: 'panel' | 'page' }) {
    const base = size === 'page' ? 'text-lg md:text-xl' : 'text-sm';
    return (
        <div className={cn('flex flex-col gap-5 text-muted-foreground font-medium leading-[1.7]', base)}>
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                    p: ({ children }) => <p className="text-muted-foreground">{children}</p>,
                    strong: ({ children }) => <strong className="text-foreground font-bold">{children}</strong>,
                    ul: ({ children }) => <ul className="flex flex-col gap-3 list-none">{children}</ul>,
                    ol: ({ children }) => <ol className="flex flex-col gap-3 list-decimal pl-5">{children}</ol>,
                    li: ({ children }) => (
                        <li className="flex gap-3 items-start">
                            <span className="mt-[0.6em] h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                            <span className="flex-1">{children}</span>
                        </li>
                    ),
                    a: ({ children, href }) => (
                        <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4 hover:text-primary">
                            {children}
                        </a>
                    ),
                    h2: ({ children }) => <h2 className="text-foreground font-black text-2xl mt-4">{children}</h2>,
                    h3: ({ children }) => <h3 className="text-foreground font-black text-xl mt-2">{children}</h3>,
                }}
            >
                {markdown}
            </ReactMarkdown>
        </div>
    );
}

export default function ProjectDetail({ project, variant }: ProjectDetailProps) {
    const t = useTranslations('Projects');
    const categories = [t('cat1'), t('cat2'), t('cat3'), t('cat4')];
    const Icon = PROJECT_ICONS[project.iconName];
    const title = t(project.titleKey);
    const summary = t(project.summaryKey);
    const description = t(project.descKey);
    const category = categories[project.categoryIndex];

    if (variant === 'panel') {
        // Summary only, in the same style as the full project page: display
        // title, plain facts, the same buttons. The full page is one click away.
        const facts: [string, string][] = [
            [t('metaCategory'), category],
            [t('metaYear'), project.year],
            [t('metaStack'), project.tags.join(', ')],
        ];
        const outline =
            'inline-flex items-center gap-2.5 rounded-lg border border-foreground/25 px-5 py-4 text-sm font-medium uppercase tracking-[0.06em] transition-colors hover:border-foreground';
        return (
            // Desktop: the image takes whatever height the text leaves, so the
            // drawer fits the screen with no scrolling. Phone: a fixed ratio
            // in a sheet that can scroll.
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                <figure className="m-0 aspect-[16/10] w-full shrink-0 overflow-hidden bg-card md:aspect-auto md:min-h-[8rem] md:flex-1 md:shrink">
                    {project.image ? (
                        <img src={project.image} alt={title} className="h-full w-full object-cover object-top" />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center">
                            {Icon && <Icon size={64} className="text-muted-foreground" />}
                        </div>
                    )}
                </figure>

                <div className="grid min-w-0 shrink-0 gap-6 px-6 py-8 md:gap-5 md:px-10">
                    <h2 className="break-words font-[family-name:var(--font-display)] text-[clamp(2.5rem,4vw,4.5rem)] font-extrabold uppercase leading-[0.88] [font-stretch:75%]">
                        {title}
                    </h2>
                    <p className="text-base leading-relaxed text-foreground/85">{summary}</p>

                    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-2.5 border-t border-foreground/15 pt-5 text-[0.95rem]">
                        {facts.map(([k, v]) => (
                            <div key={k} className="contents">
                                <dt className="text-muted-foreground">{k}</dt>
                                <dd>{v}</dd>
                            </div>
                        ))}
                    </dl>

                    <div className="flex flex-wrap items-center gap-3">
                        <Link
                            href={`/projects/${project.slug}`}
                            className="inline-flex items-center gap-3 rounded-lg bg-foreground px-6 py-4 text-sm font-medium uppercase tracking-[0.06em] text-background transition-transform duration-300 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-highlight"
                        >
                            {t('viewDetails')}
                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        {project.links.demo ? (
                            <a href={project.links.demo} target="_blank" rel="noopener noreferrer" className={outline}>
                                {t('livePreview')}
                                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                            </a>
                        ) : null}
                        {project.links.github ? (
                            <a href={project.links.github} target="_blank" rel="noopener noreferrer" className={outline}>
                                <Github className="h-4 w-4" aria-hidden="true" />
                                GitHub
                            </a>
                        ) : null}
                        <ShareIconButton slug={project.slug} copiedLabel={t('shareCopied')} />
                    </div>
                </div>
            </div>
        );
    }

    // variant === 'page' — wide 2-column layout, full Markdown description
    return (
        <div className="flex flex-col">
            <div className="relative w-full aspect-video md:aspect-[21/9] overflow-hidden bg-muted">
                {project.image ? (
                    <m.img
                        initial={{ opacity: 0, scale: 1.05 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.8 }}
                        src={project.image}
                        alt={title}
                        className="w-full h-full object-cover object-center"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        {Icon && <Icon size={120} className="text-muted-foreground" />}
                    </div>
                )}
                <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-background to-transparent" />
            </div>

            <div className="px-8 md:px-24 py-20">
                <div className="flex items-center gap-6 mb-10">
                    <span className="text-[10px] font-black px-6 py-2 rounded-full bg-primary/20 text-primary border border-primary/20">
                        {category}
                    </span>
                    <span className="text-[10px] font-black text-muted-foreground border-l border-border pl-6">
                        {project.year}
                    </span>
                </div>

                <h1 className="text-4xl md:text-6xl font-bold mb-12 tracking-tight leading-[1.05]">{title}</h1>

                <div className="flex flex-wrap gap-4 mb-16">
                    {project.tags.map((tag) => (
                        <span key={tag} className="px-6 py-3 rounded-full bg-secondary border border-border text-[10px] font-black text-muted-foreground">
                            {tag}
                        </span>
                    ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
                    <div className="lg:col-span-8 max-w-none">
                        <MarkdownDescription markdown={description} size="page" />

                        {project.features && project.features.length > 0 && (
                            <div className="mt-14">
                                <h3 className="text-[10px] font-black text-muted-foreground mb-8">{t('keyFeatures')}</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    {project.features.map((feat) => {
                                        const FeatIcon = PROJECT_ICONS[feat.iconName];
                                        return (
                                            <div key={feat.titleKey} className="flex gap-4 p-5 rounded-lg bg-secondary border border-border">
                                                <div className="p-3 rounded-xl bg-primary/15 border border-primary/20 h-fit">
                                                    {FeatIcon && <FeatIcon className="w-5 h-5 text-primary" />}
                                                </div>
                                                <div className="flex flex-col gap-1">
                                                    <span className="text-foreground font-black text-sm">{t(feat.titleKey)}</span>
                                                    <span className="text-muted-foreground text-sm leading-relaxed">{t(feat.textKey)}</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {project.detailImages && project.detailImages.length > 0 && (
                            <div className="flex flex-col gap-8 mt-12 w-full">
                                {project.detailImages.map((img, i) => (
                                    <div key={i} className="rounded-lg overflow-hidden border border-border group bg-secondary relative w-full aspect-video shadow-2xl">
                                        <img src={img} alt={`${title} detailed screenshot ${i + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="lg:col-span-4 flex flex-col gap-6">
                        <h4 className="text-[10px] font-black text-muted-foreground mb-4">Project Actions</h4>
                        <ActionLinks project={project} t={t} />
                    </div>
                </div>
            </div>
        </div>
    );
}
