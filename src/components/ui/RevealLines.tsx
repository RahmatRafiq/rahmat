'use client';

import { useRef, type ReactNode } from 'react';
import { m, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';

export type RevealLine = {
    text: ReactNode;
    /** Left indent as a share of the row width, e.g. 0.2 = 20%. */
    indent?: number;
    /** Visual variant of the line. */
    tone?: 'solid' | 'outline' | 'accent';
};

/**
 * Giant condensed lines that start as faint ghosts and get written in by a
 * block cursor sweeping left to right, one line after another, as the block
 * scrolls up the viewport. Tied to scroll position (reversible, no clock).
 * Reduced motion: the lines are simply there.
 */
export default function RevealLines({ lines, as: Tag = 'p', className = '', label, size = 'xl' }: {
    lines: RevealLine[];
    /** xl: section titles; lg: closing lines with longer words. */
    size?: 'xl' | 'lg';
    as?: 'p' | 'h2';
    className?: string;
    /** Accessible text when lines carry decoration. */
    label?: string;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const reduce = useReducedMotion();
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.45'] });

    return (
        <div ref={ref} className={`overflow-clip [--indent:0.45] md:[--indent:1] ${className}`}>
            <Tag
                aria-label={label}
                className={`font-[family-name:var(--font-display)] ${size === 'xl' ? 'text-[clamp(4.5rem,15vw,15rem)]' : 'text-[clamp(2.25rem,9vw,9.5rem)]'} font-extrabold uppercase leading-[0.84] tracking-[-0.02em] [font-stretch:75%]`}
            >
                {lines.map((line, i) =>
                    reduce ? (
                        <span key={i} aria-hidden={!!label || undefined} className={`block whitespace-nowrap ${toneClass(line.tone)}`} style={indentStyle(line)}>
                            {line.text}
                        </span>
                    ) : (
                        <Line key={i} line={line} from={i / lines.length} to={(i + 1) / lines.length} progress={scrollYProgress} hidden={!!label} />
                    ),
                )}
            </Tag>
        </div>
    );
}

const toneClass = (tone: RevealLine['tone']) =>
    tone === 'outline'
        ? 'text-transparent [-webkit-text-stroke:2px_rgb(237_233_254/0.7)]'
        : tone === 'accent'
          ? 'text-[var(--color-particle-a)]'
          : 'text-foreground';

const indentStyle = (line: RevealLine) => ({ paddingLeft: `calc(${(line.indent ?? 0) * 100}% * var(--indent))` });

function Line({ line, from, to, progress, hidden }: { line: RevealLine; from: number; to: number; progress: MotionValue<number>; hidden: boolean }) {
    const reveal = useTransform(progress, [from, to], [0, 100]);
    const clipPath = useTransform(reveal, (r) => `inset(-0.15em ${100 - r}% -0.15em 0)`);
    const x = useTransform(reveal, (r) => `${r}%`);
    const cursor = useTransform(reveal, [0, 1, 97, 100], [0, 1, 1, 0]);

    return (
        <span aria-hidden={hidden || undefined} className="block whitespace-nowrap" style={indentStyle(line)}>
            <span className="relative inline-block">
                {/* Ghost of the line, waiting to be written. */}
                <span className={`block opacity-[0.09] ${toneClass(line.tone)}`}>{line.text}</span>
                <m.span className={`absolute inset-0 block ${toneClass(line.tone)}`} style={{ clipPath }}>
                    {line.text}
                </m.span>
                {/* Cursor riding the edge of the written part. */}
                <m.span aria-hidden="true" className="pointer-events-none absolute inset-y-[0.1em] left-0 w-full" style={{ x }}>
                    <m.span className="absolute inset-y-0 left-0 w-[0.38em] bg-[var(--color-particle-b)]" style={{ opacity: cursor }} />
                </m.span>
            </span>
        </span>
    );
}

/** Section head row: "(03) Title" on the left, a short note on the right. */
export function SectionHead({ index, title, note }: { index: string; title: string; note?: string }) {
    return (
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-foreground/15 pt-4 text-sm">
            <p>
                <span className="font-[family-name:var(--font-mono)] text-[var(--color-particle-b)]">({index})</span>{' '}
                <span className="text-foreground">{title}</span>
            </p>
            {note ? <p className="text-muted-foreground">{note}</p> : null}
        </div>
    );
}
