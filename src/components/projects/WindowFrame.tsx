import type { ReactNode } from 'react';

/**
 * A small app-window frame (title bar with three dots and a path) around a
 * project screenshot. Built from spans so it can sit inside a button or link.
 */
export default function WindowFrame({ name, children, className = '' }: { name: string; children: ReactNode; className?: string }) {
    return (
        <span className={`flex flex-col overflow-hidden rounded-lg border border-foreground/20 bg-[#0d0a24] ${className}`}>
            <span className="flex items-center gap-1.5 border-b border-foreground/10 bg-[#120e2e] px-2.5 py-1.5" aria-hidden="true">
                <span className="h-2 w-2 rounded-full bg-[#ff5f57]/80" />
                <span className="h-2 w-2 rounded-full bg-[#febc2e]/80" />
                <span className="h-2 w-2 rounded-full bg-[#28c840]/80" />
                <span className="ml-2 truncate font-[family-name:var(--font-mono)] text-[0.65rem] leading-none text-muted-foreground">{name}</span>
            </span>
            <span className="relative block">{children}</span>
        </span>
    );
}
