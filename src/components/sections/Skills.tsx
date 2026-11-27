'use client';

import { useRef } from 'react';
import { m, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { useTranslations } from 'next-intl';

const GROUPS = [
    { key: 'cat1_title', skills: ['Golang', 'Laravel', 'TypeScript', 'React', 'Next.js', 'Tailwind', 'Fiber'] },
    { key: 'cat2_title', skills: ['PostgreSQL', 'MySQL', 'Supabase', 'Redis', 'MongoDB'] },
    { key: 'cat3_title', skills: ['REST API', 'Swagger', 'JWT', 'Spatie', 'Webhooks'] },
    { key: 'cat4_title', skills: ['Docker', 'Linux', 'GitHub Actions', 'MCP', 'CI/CD'] },
] as const;

/**
 * The stack as moving type: four rows of oversized tool names that slide
 * sideways with page scroll, alternate rows in opposite directions. Motion
 * is tied to scroll position only (no clock), so it stops when the reader
 * stops and costs nothing while idle. Reduced motion: rows wrap and stay put.
 */
export default function Skills() {
    const t = useTranslations('Skills');
    const ref = useRef<HTMLElement>(null);
    const reduce = useReducedMotion();
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });

    return (
        <section ref={ref} id="skills" data-world-section="skills" className="relative w-full overflow-clip py-32">
            <div className="mx-auto mb-14 max-w-[1600px] px-6 md:px-16 lg:px-24">
                <p className="section-index mb-5" aria-hidden="true">(03)</p>
                <h2 className="display-title max-w-[16ch]">{t('title')}</h2>
            </div>

            <div className="flex flex-col gap-8 md:gap-10">
                {GROUPS.map((g, i) => (
                    <Row key={g.key} label={t(g.key)} skills={g.skills} reverse={i % 2 === 1} progress={scrollYProgress} still={!!reduce} />
                ))}
            </div>
        </section>
    );
}

function Row({
    label,
    skills,
    reverse,
    progress,
    still,
}: {
    label: string;
    skills: readonly string[];
    reverse: boolean;
    progress: MotionValue<number>;
    still: boolean;
}) {
    const x = useTransform(progress, [0, 1], reverse ? ['-28%', '0%'] : ['0%', '-28%']);
    // Repeated so the row still fills the viewport at either end of its travel.
    const words = still ? skills : [...skills, ...skills, ...skills];

    return (
        <div>
            <p className="mx-auto mb-2 max-w-[1600px] px-6 text-sm text-muted-foreground md:px-16 lg:px-24">{label}</p>
            <m.ul
                style={still ? undefined : { x }}
                className={`flex gap-x-[0.4em] font-[family-name:var(--font-display)] text-[clamp(2.75rem,8vw,7.5rem)] font-bold leading-[1.02] tracking-[-0.04em] ${
                    still ? 'flex-wrap px-6 md:px-16 lg:px-24' : 'w-max whitespace-nowrap'
                }`}
            >
                {words.map((s, i) => (
                    <li
                        key={`${s}-${i}`}
                        aria-hidden={i >= skills.length ? true : undefined}
                        className={
                            i % 2 === 1
                                ? 'text-transparent [-webkit-text-stroke:1.5px_rgb(237_233_254/0.55)]'
                                : 'text-foreground'
                        }
                    >
                        {s}
                    </li>
                ))}
            </m.ul>
        </div>
    );
}
