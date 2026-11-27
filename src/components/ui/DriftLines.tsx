'use client';

import { useRef, type ReactNode } from 'react';
import { m, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';

export type DriftLine = {
    text: ReactNode;
    /** Left indent as a share of the row width, e.g. 0.2 = 20%. */
    indent?: number;
    /** Sideways travel while the block crosses the viewport; sign = direction. */
    drift?: number;
    /** Visual variant of the line. */
    tone?: 'solid' | 'outline' | 'accent';
};

/**
 * Giant, condensed, uppercase lines that slide sideways in alternating
 * directions as the block scrolls through the viewport. Motion is tied to
 * scroll position only (no clock). Reduced motion: the lines stay put.
 */
export default function DriftLines({ lines, as: Tag = 'p', className = '', label, size = 'xl' }: {
    lines: DriftLine[];
    /** xl: section titles; lg: closing lines with longer words. */
    size?: 'xl' | 'lg';
    as?: 'p' | 'h2';
    className?: string;
    /** Accessible text when lines carry decoration. */
    label?: string;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const reduce = useReducedMotion();
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });

    return (
        <div ref={ref} className={`overflow-clip [--indent:0.45] md:[--indent:1] ${className}`}>
            <Tag
                aria-label={label}
                className={`font-[family-name:var(--font-display)] ${size === 'xl' ? 'text-[clamp(4.5rem,15vw,15rem)]' : 'text-[clamp(2.25rem,9vw,9.5rem)]'} font-extrabold uppercase leading-[0.84] tracking-[-0.02em] [font-stretch:75%]`}
            >
                {lines.map((line, i) => (
                    <Line key={i} line={line} progress={scrollYProgress} still={!!reduce} hidden={!!label} />
                ))}
            </Tag>
        </div>
    );
}

function Line({ line, progress, still, hidden }: { line: DriftLine; progress: MotionValue<number>; still: boolean; hidden: boolean }) {
    const d = line.drift ?? 0;
    const x = useTransform(progress, [0, 1], [`${-d * 9}vw`, `${d * 9}vw`]);
    const tone =
        line.tone === 'outline'
            ? 'text-transparent [-webkit-text-stroke:2px_rgb(237_233_254/0.7)]'
            : line.tone === 'accent'
              ? 'text-[var(--color-particle-a)]'
              : 'text-foreground';

    return (
        <m.span
            aria-hidden={hidden || undefined}
            className={`block whitespace-nowrap ${tone}`}
            style={{ paddingLeft: `calc(${(line.indent ?? 0) * 100}% * var(--indent))`, ...(still ? {} : { x }) }}
        >
            {line.text}
        </m.span>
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
