'use client';

import { useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import {
    AnimatePresence,
    m,
    useMotionValueEvent,
    useReducedMotion,
    useScroll,
    useTransform,
    type MotionValue,
} from 'framer-motion';
import { useTranslations } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import { Link } from '../../i18n/routing';
import { CAT_SLUGS, projects, type ProjectMeta } from '../../data/projects';
import { smoothScrollTo } from '../SmoothScroll';
import WindowFrame from '../projects/WindowFrame';

// Lazy-loaded: the panel (and its heavy react-markdown dependency) is only
// fetched when a project is opened, keeping the homepage bundle light.
const ProjectPanel = dynamic(() => import('../projects/ProjectPanel'), { ssr: false });

/* ── Tunnel layout (static, computed once) ───────────────────────────────
 * Every project sits somewhere along a corridor that runs away from the
 * viewer, spiralling around the centre. Projects are grouped by category;
 * each group is a stretch of corridor with a gap before the next. Scrolling
 * moves the camera forward: each card's depth relative to the camera is
 * (camera - depth), so a card grows as you approach and fades out as it
 * passes. Units are CSS px along the Z axis.
 */
const PERSPECTIVE = 900;
const LEAD = 1300; // depth of the first card at scroll 0
const GAP = 620; // between cards of one category
const CAT_GAP = 1500; // extra space before the next category
const SCROLL_PER_DEPTH = 0.55; // px of page scroll per px of camera travel
const FADE_IN: [number, number] = [-3400, -2300];
const FADE_OUT: [number, number] = [260, 560];

type Placed = { project: ProjectMeta; cat: number; depth: number; angle: number };

const CATS = [0, 1, 2, 3].filter((c) => projects.some((p) => p.categoryIndex === c));
const PLACED: Placed[] = [];
const CAT_START: number[] = [];
let cursor = LEAD;
CATS.forEach((c, ci) => {
    CAT_START.push(cursor - 1100);
    projects
        .filter((p) => p.categoryIndex === c)
        .forEach((project, i) => {
            PLACED.push({ project, cat: ci, depth: cursor, angle: ci * 1.9 + i * 2.25 });
            cursor += GAP;
        });
    cursor += CAT_GAP;
});
// End just as the last card reaches the viewer, not a gap's length later,
// so the final category never sits on an empty screen.
const TOTAL = cursor - CAT_GAP - GAP + 250;
const TAGS_BY_CAT = CATS.map((c) =>
    [...new Set(projects.filter((p) => p.categoryIndex === c).flatMap((p) => p.tags))].slice(0, 4),
);

/**
 * Selected work as a corridor of screenshots you scroll through, chapter by
 * chapter (one per category). The current category's name sits large in
 * the centre as a folder path; a rail on the right shows how far along
 * you are and jumps between categories. Pure CSS 3D:
 * no extra WebGL context, ten absolutely positioned cards, one scroll
 * observer. Reduced motion gets a plain grid instead.
 */
export default function Projects() {
    const t = useTranslations('Projects');
    const reduce = useReducedMotion();
    const [selected, setSelected] = useState<ProjectMeta | null>(null);

    return (
        <section id="projects" data-world-section="projects" className="relative w-full">
            <h2 className="sr-only">{t('title')}</h2>
            {reduce ? <ProjectsGrid onOpen={setSelected} /> : <Tunnel onOpen={setSelected} />}
            <AnimatePresence>
                {selected && <ProjectPanel project={selected} onClose={() => setSelected(null)} />}
            </AnimatePresence>
        </section>
    );
}

function Tunnel({ onOpen }: { onOpen: (p: ProjectMeta) => void }) {
    const t = useTranslations('Projects');
    const ref = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
    const camera = useTransform(scrollYProgress, [0, 1], [0, TOTAL]);
    const [active, setActive] = useState(-1);

    useMotionValueEvent(camera, 'change', (z) => {
        let next = -1;
        for (let i = 0; i < CAT_START.length; i++) if (z >= CAT_START[i]) next = i;
        if (next !== active) setActive(next);
    });

    const jumpTo = (ci: number) => {
        const el = ref.current;
        if (!el) return;
        const top = el.getBoundingClientRect().top + window.scrollY;
        const span = el.offsetHeight - window.innerHeight;
        smoothScrollTo(top + (CAT_START[ci] / TOTAL) * span + 2);
    };

    const count = active >= 0 ? projects.filter((p) => p.categoryIndex === CATS[active]).length : projects.length;

    return (
        <div ref={ref} style={{ height: `calc(100svh + ${Math.round(TOTAL * SCROLL_PER_DEPTH)}px)` }}>
            <div
                className="sticky top-0 h-[100svh] overflow-clip [--card:clamp(9.5rem,21vw,22rem)] [--rx:31vw] [--ry:27svh] max-md:[--rx:24vw] max-md:[--ry:30svh]"
                style={{ perspective: `${PERSPECTIVE}px` }}
            >
                {PLACED.map((item) => (
                    <TunnelCard key={item.project.slug} item={item} camera={camera} onOpen={onOpen} />
                ))}

                {/* Centre title, as a folder you are browsing: the section first, then each category. */}
                <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6">
                    <div key={active} className="max-w-[min(92vw,1100px)] text-center motion-safe:animate-fade-in">
                        <p className="font-[family-name:var(--font-mono)] text-xs text-[var(--color-particle-b)] md:text-sm">
                            ~/projects/{active >= 0 ? `${CAT_SLUGS[CATS[active]]}/` : ''}
                        </p>
                        <p className="mt-3 font-[family-name:var(--font-display)] text-[clamp(2.75rem,8vw,8rem)] font-extrabold uppercase leading-[0.86] text-foreground [font-stretch:75%] [text-wrap:balance]">
                            {active >= 0 ? t(`cat${CATS[active] + 1}`) : t('title')}
                            <sup className="ml-[0.15em] align-super font-[family-name:var(--font-mono)] text-[clamp(0.8rem,1.3vw,1.25rem)] font-normal text-[var(--color-particle-a)] [font-stretch:100%]">
                                [{count}]
                            </sup>
                        </p>
                        <p className="mt-4 font-[family-name:var(--font-mono)] text-xs text-foreground/70 md:text-sm">
                            {active >= 0
                                ? `--stack ${TAGS_BY_CAT[active].join(',').toLowerCase()}`
                                : CATS.map((c) => `${CAT_SLUGS[c]}/`).join('  ')}
                        </p>
                    </div>
                </div>

                {/* "View all" stays put under the title while titles swap. */}
                <div className="pointer-events-none absolute inset-x-0 bottom-[16svh] z-20 flex justify-center md:bottom-[18svh]">
                    <Link
                        href="/projects"
                        className="pointer-events-auto inline-flex items-center gap-3 rounded-lg border border-foreground/25 bg-[#0d0a24]/85 px-5 py-3 font-[family-name:var(--font-mono)] text-sm text-foreground shadow-[0_10px_40px_rgb(0_0_0/0.4)] backdrop-blur-sm transition-[transform,border-color] duration-300 hover:-translate-y-0.5 hover:border-[var(--color-particle-a)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-particle-b)]"
                    >
                        <span className="text-[var(--color-particle-a)]" aria-hidden="true">$</span>
                        {t('viewAll')}
                        <span className="text-xs text-muted-foreground">({projects.length})</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                </div>

                <p className="absolute bottom-6 left-6 z-10 font-[family-name:var(--font-mono)] text-xs text-muted-foreground md:bottom-10 md:left-12">
                    <span className="text-[var(--color-particle-b)]">(02)</span> {t('title')}
                </p>

                {/* Progress rail: fills as you travel; each category is a stop you can jump to. */}
                <nav className="absolute right-5 top-1/2 z-20 h-[48svh] -translate-y-1/2 md:right-10" aria-label={t('title')}>
                    <span className="absolute inset-y-0 right-0 w-px bg-foreground/15" aria-hidden="true" />
                    <m.span
                        className="absolute inset-y-0 right-0 w-px origin-top bg-[var(--color-particle-b)]"
                        style={{ scaleY: scrollYProgress }}
                        aria-hidden="true"
                    />
                    {CATS.map((c, ci) => {
                        const on = ci === active;
                        return (
                            <button
                                key={c}
                                type="button"
                                onClick={() => jumpTo(ci)}
                                aria-label={t(`cat${c + 1}`)}
                                aria-current={on ? 'step' : undefined}
                                className="group absolute right-0 flex -translate-y-1/2 translate-x-[3px] items-center gap-3 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-particle-b)]"
                                style={{ top: `${(CAT_START[ci] / TOTAL) * 100}%` }}
                            >
                                <span
                                    className={`hidden whitespace-nowrap font-[family-name:var(--font-mono)] text-xs transition-colors md:inline ${
                                        on ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground'
                                    }`}
                                >
                                    {CAT_SLUGS[c]}/
                                </span>
                                <span
                                    className={`h-[7px] w-[7px] rotate-45 border transition-colors ${
                                        on ? 'border-[var(--color-particle-a)] bg-[var(--color-particle-a)]' : 'border-foreground/50 bg-background group-hover:border-foreground'
                                    }`}
                                    aria-hidden="true"
                                />
                            </button>
                        );
                    })}
                </nav>
            </div>
        </div>
    );
}

function TunnelCard({ item, camera, onOpen }: { item: Placed; camera: MotionValue<number>; onOpen: (p: ProjectMeta) => void }) {
    const t = useTranslations('Projects');
    const { project, depth, angle } = item;
    const z = useTransform(camera, (c) => c - depth);
    const opacity = useTransform(z, [FADE_IN[0], FADE_IN[1], FADE_OUT[0], FADE_OUT[1]], [0, 1, 1, 0]);
    // Out of range: hidden, so cards behind the camera or far away cost
    // nothing to paint and cannot be clicked.
    const visibility = useTransform(z, (r) => (r < FADE_IN[0] || r > FADE_OUT[1] ? 'hidden' : 'visible'));
    const title = t(project.titleKey);

    return (
        <div
            className="absolute"
            style={{
                left: `calc(50% + ${Math.cos(angle).toFixed(3)} * var(--rx))`,
                top: `calc(50% + ${Math.sin(angle).toFixed(3)} * var(--ry))`,
                transformStyle: 'preserve-3d',
            }}
        >
            <m.button
                type="button"
                onClick={() => onOpen(project)}
                aria-label={title}
                style={{ x: '-50%', y: '-50%', z, opacity, visibility }}
                className="group relative block w-[var(--card)] rounded-lg text-left shadow-[0_30px_80px_rgb(0_0_0/0.5)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-particle-b)]"
            >
                <WindowFrame name={`${project.slug}/`}>
                    <span className="relative block aspect-[16/10] overflow-hidden">
                        {project.image ? (
                            <Image src={project.image} alt="" fill sizes="22rem" className="object-cover object-left-top" />
                        ) : (
                            <span className="flex h-full flex-col justify-between bg-[radial-gradient(120%_90%_at_100%_0%,rgb(91_95_240/0.4),transparent_60%)] p-4 md:p-6">
                                <span className="font-[family-name:var(--font-display)] text-base font-bold leading-tight md:text-2xl">{title}</span>
                                <span className="font-[family-name:var(--font-mono)] text-[0.65rem] text-foreground/70 md:text-xs">{project.tags.join(' / ')}</span>
                            </span>
                        )}
                        <span className="absolute inset-x-0 bottom-0 translate-y-full bg-[#0d0a24]/90 px-3 py-2 text-xs font-semibold text-foreground transition-transform duration-300 group-hover:translate-y-0 group-focus-visible:translate-y-0">
                            {title} <span className="text-muted-foreground">· {project.year}</span>
                        </span>
                    </span>
                </WindowFrame>
            </m.button>
        </div>
    );
}

/** Reduced-motion version: the same projects, grouped by category, static. */
function ProjectsGrid({ onOpen }: { onOpen: (p: ProjectMeta) => void }) {
    const t = useTranslations('Projects');
    return (
        <div className="mx-auto max-w-[1400px] px-6 py-32 md:px-16 lg:px-24">
            <p className="section-index mb-5" aria-hidden="true">(02)</p>
            <p className="display-title mb-14">{t('title')}</p>
            {CATS.map((c) => (
                <div key={c} className="mb-14">
                    <h3 className="mb-5 font-[family-name:var(--font-display)] text-2xl font-bold">{t(`cat${c + 1}`)}</h3>
                    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {projects
                            .filter((p) => p.categoryIndex === c)
                            .map((p) => (
                                <li key={p.slug}>
                                    <button type="button" onClick={() => onOpen(p)} aria-label={t(p.titleKey)} className="block w-full text-left">
                                        <span className="relative block aspect-[16/10] overflow-hidden rounded-xl border border-foreground/15 bg-[#0d0a24]">
                                            {p.image ? <Image src={p.image} alt="" fill sizes="(min-width:1024px) 30vw, 100vw" className="object-cover object-left-top" /> : null}
                                        </span>
                                        <span className="mt-3 block font-semibold">{t(p.titleKey)}</span>
                                        <span className="text-sm text-muted-foreground">{p.year}</span>
                                    </button>
                                </li>
                            ))}
                    </ul>
                </div>
            ))}
        </div>
    );
}
