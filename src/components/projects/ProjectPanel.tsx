'use client';

import React from 'react';
import { m, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { type ProjectMeta } from '../../data/projects';
import ProjectDetail from './ProjectDetail';

/**
 * Half-screen summary panel driven by local UI state (NOT a route).
 * The URL stays on the homepage; the panel is a quick peek with a CTA to the
 * real full page (/projects/<slug>) and a share button.
 *
 * Desktop (>=md): a slim panel (~440px) that sizes to its content and sits
 *   vertically centred near the right edge — no empty half-screen.
 * Mobile (<md): bottom sheet.
 */
export default function ProjectPanel({
    project,
    onClose,
}: {
    project: ProjectMeta;
    onClose: () => void;
}) {
    const reduce = useReducedMotion();
    // Slides in from the right on desktop, up from the bottom on phones.
    const [desktop] = React.useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches);
    const away = reduce ? { opacity: 0 } : desktop ? { x: '100%' } : { y: '100%' };
    const here = reduce ? { opacity: 1 } : desktop ? { x: 0 } : { y: 0 };

    React.useEffect(() => {
        document.body.style.overflow = 'hidden';
        // Signals the world canvas to pause its render loop while open.
        document.body.dataset.drawer = 'open';
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = 'unset';
            delete document.body.dataset.drawer;
            window.removeEventListener('keydown', onKey);
        };
    }, [onClose]);

    return (
        <>
            {/* Backdrop */}
            <m.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-xl"
            />

            {/* Full-height side drawer (desktop) / bottom sheet (mobile). Its
                content is compact enough to show everything without scrolling. */}
            <m.div
                initial={away}
                animate={here}
                exit={away}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                data-lenis-prevent
                className="fixed z-[101] bg-background overflow-y-auto
                           inset-x-0 bottom-0 top-[12vh] rounded-t-lg border-t border-border
                           md:inset-y-0 md:right-0 md:left-auto md:top-0 md:w-1/2 md:rounded-none md:rounded-l-lg md:border-t-0 md:border-l md:shadow-2xl
                           flex flex-col"
            >
                {/* Close button pinned to the panel corner */}
                <button
                    onClick={onClose}
                    className="absolute top-3 right-3 z-[110] p-2 rounded-full bg-background/70 backdrop-blur-md border border-border text-foreground hover:bg-background/90 active:scale-95 transition-all shadow-lg"
                    aria-label="Close"
                >
                    <X size={18} />
                </button>
                <ProjectDetail project={project} variant="panel" />
            </m.div>
        </>
    );
}
