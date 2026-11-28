import type { ReactNode } from 'react';

export type RevealLine = {
    text: ReactNode;
    /** Left indent as a share of the row width, e.g. 0.2 = 20%. */
    indent?: number;
    /** Visual variant of the line. */
    tone?: 'solid' | 'outline' | 'accent';
};

/**
 * Giant condensed uppercase lines, stepped in from the left. Static on
 * purpose: the page has one moving centrepiece (the particle world), so
 * type stays still and readable.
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
    return (
        <div className={`overflow-clip [--indent:0.45] md:[--indent:1] ${className}`}>
            <Tag
                className={`font-[family-name:var(--font-display)] ${size === 'xl' ? 'text-[clamp(3rem,15vw,15rem)]' : 'text-[clamp(2.25rem,9vw,9.5rem)]'} font-extrabold uppercase leading-[0.84] tracking-[-0.02em] [font-stretch:75%]`}
            >
                {label ? <span className="sr-only">{label}</span> : null}
                {lines.map((line, i) => (
                    <span
                        key={i}
                        aria-hidden={label ? true : undefined}
                        className={`block whitespace-nowrap ${toneClass(line.tone)}`}
                        style={{ paddingLeft: `calc(${(line.indent ?? 0) * 100}% * var(--indent))` }}
                    >
                        {line.text}
                    </span>
                ))}
            </Tag>
        </div>
    );
}

const toneClass = (tone: RevealLine['tone']) =>
    tone === 'outline'
        ? 'text-transparent [-webkit-text-stroke:2px_color-mix(in_oklab,var(--color-foreground)_70%,transparent)]'
        : tone === 'accent'
          ? 'text-accent'
          : 'text-foreground';

/** Section head row: the section name on the left, a short note on the right. */
export function SectionHead({ title, note }: { title: string; note?: string }) {
    return (
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-foreground/15 pt-4 text-sm">
            <p>
                <span className="text-foreground">{title}</span>
            </p>
            {note ? <p className="text-muted-foreground">{note}</p> : null}
        </div>
    );
}
