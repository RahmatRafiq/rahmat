'use client';

import React from 'react';
import { Drawer } from 'vaul';
import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ProjectMeta } from '../../data/projects';
import ProjectDetail from './ProjectDetail';

const DESKTOP = '(min-width: 768px)';

/**
 * Project summary in a drawer (vaul), driven by local UI state, not a route:
 * the URL stays on the homepage, the drawer is a quick look with a link to
 * the full page (/projects/<slug>) and a share button.
 *
 * Desktop: slides in from the right, half the screen wide, drag it right to
 * close. Phone: a bottom sheet, drag it down to close. Escape, the close
 * button and a tap on the dimmed page close it too; focus stays inside
 * while it is open.
 */
export default function ProjectPanel({
    project,
    open,
    onClose,
}: {
    /** Kept after closing, so the content stays during the slide out. */
    project: ProjectMeta | null;
    open: boolean;
    onClose: () => void;
}) {
    const t = useTranslations('Projects');
    const [desktop, setDesktop] = React.useState(() => typeof window !== 'undefined' && window.matchMedia(DESKTOP).matches);

    React.useEffect(() => {
        const mq = window.matchMedia(DESKTOP);
        const on = () => setDesktop(mq.matches);
        mq.addEventListener('change', on);
        return () => mq.removeEventListener('change', on);
    }, []);

    // Signals the world canvas to pause its render loop while open.
    React.useEffect(() => {
        if (!open) return;
        document.body.dataset.drawer = 'open';
        return () => {
            delete document.body.dataset.drawer;
        };
    }, [open]);

    return (
        <Drawer.Root
            open={open}
            onOpenChange={(o) => !o && onClose()}
            direction={desktop ? 'right' : 'bottom'}
        >
            <Drawer.Portal>
                <Drawer.Overlay className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-md" />
                <Drawer.Content
                    data-lenis-prevent
                    aria-describedby={undefined}
                    className={
                        desktop
                            ? 'fixed inset-y-0 right-0 z-[101] flex w-1/2 flex-col overflow-hidden rounded-l-lg border-l border-border bg-background shadow-2xl outline-none'
                            : 'fixed inset-x-0 bottom-0 z-[101] flex max-h-[88svh] flex-col overflow-hidden rounded-t-lg border-t border-border bg-background outline-none'
                    }
                >
                    {!desktop ? <div className="mx-auto mt-3 mb-1 h-1.5 w-12 shrink-0 rounded-full bg-foreground/25" aria-hidden="true" /> : null}
                    <Drawer.Title className="sr-only">{project ? t(project.titleKey) : ''}</Drawer.Title>
                    <Drawer.Close
                        className="absolute top-3 right-3 z-[110] rounded-full border border-border bg-background/70 p-2 text-foreground shadow-lg backdrop-blur-md transition-all hover:bg-background/90 active:scale-95"
                        aria-label="Close"
                    >
                        <X size={18} />
                    </Drawer.Close>
                    {/* Scrolls inside, not the drawer itself: vaul hangs an
                        overshoot area off the drawer's edge for its drag
                        bounce, which the drawer's own scroll would reach. */}
                    <div
                        className={
                            desktop
                                ? 'flex min-h-0 flex-1 flex-col'
                                : 'min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain no-visible-scrollbar'
                        }
                    >
                        {project ? <ProjectDetail project={project} variant="panel" /> : null}
                    </div>
                </Drawer.Content>
            </Drawer.Portal>
        </Drawer.Root>
    );
}
