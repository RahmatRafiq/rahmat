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
import { projects, type ProjectMeta } from '../../data/projects';
import { smoothScrollTo } from '../SmoothScroll';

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
 * the centre; dots on the right jump between categories. Pure CSS 3D:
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

                {/* Centre title: section name first, then the current category. */}
                <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6">
                    <div key={active} className="max-w-[min(92vw,1100px)] text-center motion-safe:animate-fade-in">
                        <p className="bg-[radial-gradient(76%_95%_at_0%_100%,#ffffff_0%,#c7d2fe_100%)] bg-clip-text font-[family-name:var(--font-display)] text-[clamp(2.75rem,8.5vw,8.5rem)] font-bold uppercase leading-[0.9] tracking-[-0.04em] text-transparent [text-wrap:balance]">
                            {active >= 0 ? t(`cat${CATS[active] + 1}`) : t('title')}
                        </p>
                        <p className="mt-5 text-sm text-foreground/75 md:text-lg">
                            {active >= 0
                                ? `( ${TAGS_BY_CAT[active].join(' · ')} )`
                                : `( ${CATS.map((c) => t(`cat${c + 1}`)).join(' · ')} )`}
                        </p>
                    </div>
                </div>

                {/* "View all" stays put under the title while titles swap. */}
                <div className="pointer-events-none absolute inset-x-0 bottom-[16svh] z-20 flex justify-center md:bottom-[18svh]">
                    <Link
                        href="/projects"
                        className="pointer-events-auto inline-flex items-center gap-3 rounded-full bg-foreground px-6 py-3.5 text-sm font-semibold uppercase tracking-[0.08em] text-background shadow-[0_10px_40px_rgb(0_0_0/0.4)] transition-[transform,background-color] duration-300 hover:-translate-y-0.5 hover:bg-[var(--color-particle-a)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-particle-b)]"
                    >
                        {t('viewAll')}
                        <span className="font-[family-name:var(--font-mono)] text-xs font-normal opacity-60">({projects.length})</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                </div>

                <p className="absolute bottom-6 left-6 z-10 font-[family-name:var(--font-mono)] text-xs text-muted-foreground md:bottom-10 md:left-12">
                    <span className="text-[var(--color-particle-b)]">(02)</span> {t('title')} · {count}
                </p>

                <nav className="absolute right-4 top-1/2 z-20 grid -translate-y-1/2 gap-4 md:right-8" aria-label={t('title')}>
                    {CATS.map((c, ci) => (
                        <button
                            key={c}
                            type="button"
                            onClick={() => jumpTo(ci)}
                            aria-label={t(`cat${c + 1}`)}
                            aria-current={ci === active ? 'step' : undefined}
                            className={`group relative h-3 w-3 rounded-full transition-[background-color,box-shadow] duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-particle-b)] ${
                                ci === active ? 'bg-foreground shadow-[0_0_0_5px_rgb(237_233_254/0.15)]' : 'bg-foreground/35 hover:bg-foreground/70'
                            }`}
                        >
                            <span className="pointer-events-none absolute right-6 top-1/2 -translate-y-1/2 translate-x-1 whitespace-nowrap rounded-full border border-foreground/25 bg-[#0d0a24]/90 px-3 py-1.5 text-xs text-foreground opacity-0 transition-[opacity,translate] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
                                {t(`cat${c + 1}`)}
                            </span>
                        </button>
                    ))}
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
                className="group relative block aspect-[16/10] w-[var(--card)] overflow-hidden rounded-xl border border-foreground/20 bg-[#0d0a24] text-left shadow-[0_30px_80px_rgb(0_0_0/0.5)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-particle-b)]"
            >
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
