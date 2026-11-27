'use client';

import type { ReactNode } from 'react';
import { Atom, Container, Database, Server, Zap, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import RevealLines, { SectionHead } from '../ui/RevealLines';

const GROUPS = [
    { key: 'cat1_title', skills: ['Golang', 'Laravel', 'TypeScript', 'React', 'Next.js', 'Tailwind', 'Fiber'] },
    { key: 'cat2_title', skills: ['PostgreSQL', 'MySQL', 'Supabase', 'Redis', 'MongoDB'] },
    { key: 'cat3_title', skills: ['REST API', 'Swagger', 'JWT', 'Spatie', 'Webhooks'] },
    { key: 'cat4_title', skills: ['Docker', 'Linux', 'GitHub Actions', 'MCP', 'CI/CD'] },
] as const;
const TOOL_COUNT = GROUPS.reduce((n, g) => n + g.skills.length, 0);

/* Inline icon tiles in the lead sentence: one shape, one colour, so they
   read as a quiet notation for the tools rather than decoration. */
const TILES = {
    go: Zap,
    lv: Server,
    re: Atom,
    db: Database,
    dk: Container,
} satisfies Record<string, LucideIcon>;

/**
 * Skills, told in type: the four areas as giant lines, one large sentence
 * with the main tools marked by small icon tiles, then every tool by area
 * with its count. No cards, no entrance effects.
 */
export default function Skills() {
    const t = useTranslations('Skills');
    const tile = (key: keyof typeof TILES) => <IconTile id={key} />;

    return (
        <section id="skills" data-world-section="skills" className="relative w-full py-28 md:py-36">
            <div className="mx-auto max-w-[1600px] px-6 md:px-16 lg:px-24">
                <SectionHead index="03" title={t('title')} note={t('note', { count: TOOL_COUNT })} />
            </div>

            <RevealLines
                as="h2"
                label={t('title')}
                className="mt-8 md:mt-12"
                lines={[
                    { text: 'Backend', indent: 0.04 },
                    { text: 'Frontend', indent: 0.22, tone: 'outline' },
                    { text: 'Data', indent: 0.1 },
                    { text: 'DevOps', indent: 0.34, tone: 'accent' },
                ]}
            />

            <div className="mx-auto max-w-[1600px] px-6 md:px-16 lg:px-24">
                <p className="mt-16 max-w-[30ch] text-[clamp(1.6rem,3.1vw,3.4rem)] leading-[1.22] tracking-[-0.02em] md:ml-[33%] md:mt-24">
                    {t.rich('lead', {
                        go: () => tile('go'),
                        lv: () => tile('lv'),
                        re: () => tile('re'),
                        db: () => tile('db'),
                        dk: () => tile('dk'),
                        dim: (chunks: ReactNode) => <span className="text-muted-foreground">{chunks}</span>,
                    })}
                </p>

                <ul className="mt-20 md:mt-28">
                    {GROUPS.map((g) => (
                        <li
                            key={g.key}
                            className="grid gap-x-8 gap-y-2 border-t border-foreground/15 py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:items-end"
                        >
                            <p className="flex items-end gap-4">
                                <span className="font-[family-name:var(--font-display)] text-[clamp(3rem,6vw,5.5rem)] font-extrabold leading-[0.8] [font-stretch:75%]">
                                    {String(g.skills.length).padStart(2, '0')}
                                </span>
                                <span className="pb-1 text-sm text-muted-foreground">{t(g.key)}</span>
                            </p>
                            <p className="text-lg text-foreground/90 md:pb-1 md:text-xl">{g.skills.join(', ')}</p>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}

function IconTile({ id }: { id: keyof typeof TILES }) {
    const Icon = TILES[id];
    return (
        <span
            aria-hidden="true"
            className="mx-[0.08em] inline-grid h-[1.05em] w-[1.05em] place-items-center rounded-[0.24em] border border-foreground/15 bg-muted align-[-0.16em] text-[var(--color-particle-b)]"
        >
            <Icon className="h-[58%] w-[58%]" strokeWidth={2} />
        </span>
    );
}
