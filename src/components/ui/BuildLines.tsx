'use client';

import { useRef } from 'react';
import { m, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';

type Line = { text: string; indent?: number; outline?: boolean };

/**
 * Giant condensed lines that assemble letter by letter as you scroll: each
 * letter drops into place in turn, so the heading is "built" while the
 * reader moves through it. Tied to scroll position (reversible, no clock).
 * Reduced motion: the heading is simply there.
 */
export default function BuildLines({ lines, label, className = '' }: { lines: Line[]; label: string; className?: string }) {
    const ref = useRef<HTMLHeadingElement>(null);
    const reduce = useReducedMotion();
    // Fully built by the time the heading's bottom reaches ~45% of the viewport.
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.95', 'end 0.45'] });
    const total = lines.reduce((n, l) => n + l.text.replace(/\s/g, '').length, 0);
    let index = 0;

    return (
        <h2
            ref={ref}
            aria-label={label}
            className={`overflow-clip font-[family-name:var(--font-display)] text-[clamp(4.5rem,15vw,15rem)] font-extrabold uppercase leading-[0.84] tracking-[-0.02em] [font-stretch:75%] [--indent:0.45] md:[--indent:1] ${className}`}
        >
            {lines.map((line, li) => (
                <span
                    key={li}
                    aria-hidden="true"
                    className={`block whitespace-nowrap ${line.outline ? 'text-transparent [-webkit-text-stroke:2px_color-mix(in_oklab,var(--color-foreground)_70%,transparent)]' : 'text-foreground'}`}
                    style={{ paddingLeft: `calc(${(line.indent ?? 0) * 100}% * var(--indent))` }}
                >
                    {[...line.text].map((ch, ci) => {
                        if (ch === ' ') return <span key={ci}>{' '}</span>;
                        const i = index++;
                        return reduce ? (
                            <span key={ci}>{ch}</span>
                        ) : (
                            <Letter key={ci} ch={ch} from={i / total} to={(i + 1) / total} progress={scrollYProgress} />
                        );
                    })}
                </span>
            ))}
        </h2>
    );
}

function Letter({ ch, from, to, progress }: { ch: string; from: number; to: number; progress: MotionValue<number> }) {
    // Each letter's own slice of the progress, stretched a little so
    // neighbours overlap and the build reads as a flowing sequence.
    const start = Math.max(0, from - 0.04);
    const end = Math.min(1, to + 0.06);
    const opacity = useTransform(progress, [start, end], [0, 1]);
    const y = useTransform(progress, [start, end], ['-0.45em', '0em']);
    const rotate = useTransform(progress, [start, end], [-8, 0]);
    return (
        <m.span className="inline-block will-change-transform" style={{ opacity, y, rotate }}>
            {ch}
        </m.span>
    );
}
