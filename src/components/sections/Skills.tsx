'use client';

import type { ReactNode } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import { Atom, Container, Database, Server, Zap, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import DriftLines, { SectionHead } from '../ui/DriftLines';

const GROUPS = [
    { key: 'cat1_title', skills: ['Golang', 'Laravel', 'TypeScript', 'React', 'Next.js', 'Tailwind', 'Fiber'] },
    { key: 'cat2_title', skills: ['PostgreSQL', 'MySQL', 'Supabase', 'Redis', 'MongoDB'] },
    { key: 'cat3_title', skills: ['REST API', 'Swagger', 'JWT', 'Spatie', 'Webhooks'] },
    { key: 'cat4_title', skills: ['Docker', 'Linux', 'GitHub Actions', 'MCP', 'CI/CD'] },
] as const;
const TOOL_COUNT = GROUPS.reduce((n, g) => n + g.skills.length, 0);

/* Inline icon tiles in the lead sentence: each a different colour and shape. */
const TILES = {
    go: { Icon: Zap, className: 'rounded-full bg-[#3b2fe0]', tilt: -6 },
    lv: { Icon: Server, className: 'rounded-[0.22em] bg-[#1f7ae0] w-[1.35em]', tilt: 5 },
    re: { Icon: Atom, className: 'rounded-[32%] bg-[#5b5ff0]', tilt: -8 },
    db: { Icon: Database, className: 'rounded-full bg-[#0f9f8f]', tilt: 7 },
    dk: { Icon: Container, className: 'rounded-[0.3em] bg-[#8b9cff] text-[#0d0a24]', tilt: -4 },
} satisfies Record<string, { Icon: LucideIcon; className: string; tilt: number }>;

/**
 * Skills, told in type: giant drifting area names, one large sentence with
 * the main tools and small tilted icon tiles, then every tool by area with
 * its count. No cards.
 */
export default function Skills() {
    const t = useTranslations('Skills');
    const reduce = useReducedMotion();
    const tile = (key: keyof typeof TILES, index: number) => <IconTile id={key} index={index} still={!!reduce} />;

    return (
        <section id="skills" data-world-section="skills" className="relative w-full py-28 md:py-36">
            <div className="mx-auto max-w-[1600px] px-6 md:px-16 lg:px-24">
                <SectionHead index="03" title={t('title')} note={t('note', { count: TOOL_COUNT })} />
            </div>

            <DriftLines
                as="h2"
                label={t('title')}
                className="mt-8 md:mt-12"
                lines={[
                    { text: 'Backend', indent: 0.04, drift: -0.6 },
                    { text: 'Frontend', indent: 0.22, drift: 0.6, tone: 'outline' },
                    { text: 'Data', indent: 0.1, drift: -0.4 },
                    { text: 'DevOps', indent: 0.34, drift: 0.5, tone: 'accent' },
                ]}
            />

            <div className="mx-auto max-w-[1600px] px-6 md:px-16 lg:px-24">
                <p className="mt-16 max-w-[30ch] text-[clamp(1.6rem,3.1vw,3.4rem)] leading-[1.22] tracking-[-0.02em] md:ml-[33%] md:mt-24">
                    {t.rich('lead', {
                        go: () => tile('go', 0),
                        lv: () => tile('lv', 1),
                        re: () => tile('re', 2),
                        db: () => tile('db', 3),
                        dk: () => tile('dk', 4),
                        dim: (chunks: ReactNode) => <span className="text-muted-foreground">{chunks}</span>,
                    })}
                </p>

                <ul className="mt-20 md:mt-28">
                    {GROUPS.map((g, i) => (
                        <m.li
                            key={g.key}
                            className="relative grid gap-x-8 gap-y-2 py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:items-end"
                            initial={reduce ? false : 'hidden'}
                            whileInView="shown"
                            viewport={{ once: true, margin: '0px 0px -10% 0px' }}
                        >
                            {/* Rule draws in from the left when the row arrives. */}
                            <m.span
                                aria-hidden="true"
                                className="absolute inset-x-0 top-0 h-px origin-left bg-foreground/20"
                                variants={{ hidden: { scaleX: 0 }, shown: { scaleX: 1, transition: { duration: 0.9, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] } } }}
                            />
                            <p className="flex items-end gap-4">
                                <span className="font-[family-name:var(--font-display)] text-[clamp(3rem,6vw,5.5rem)] font-extrabold leading-[0.8] [font-stretch:75%]">
                                    {String(g.skills.length).padStart(2, '0')}
                                </span>
                                <span className="pb-1 text-sm text-muted-foreground">{t(g.key)}</span>
                            </p>
                            <p className="text-lg text-foreground/90 md:pb-1 md:text-xl">{g.skills.join(', ')}</p>
                        </m.li>
                    ))}
                </ul>
            </div>
        </section>
    );
}

function IconTile({ id, index, still }: { id: keyof typeof TILES; index: number; still: boolean }) {
    const { Icon, className, tilt } = TILES[id];
    return (
        <m.span
            aria-hidden="true"
            className="mx-[0.08em] inline-block align-[-0.2em]"
            initial={still ? false : { opacity: 0, scale: 0.2, rotate: -25 }}
            whileInView={{ opacity: 1, scale: 1, rotate: tilt }}
            viewport={{ once: true }}
            transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.15 + index * 0.08 }}
        >
            <span
                className={`grid h-[1.12em] w-[1.12em] place-items-center text-white transition-transform duration-300 hover:scale-[1.18] motion-safe:animate-tile-bob ${className}`}
                style={{ animationDelay: `${index * -0.6}s` }}
            >
                <Icon className="h-[62%] w-[62%]" strokeWidth={2.25} />
            </span>
        </m.span>
    );
}
