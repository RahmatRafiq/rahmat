'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

type Props = {
    id?: string;
    className?: string;
    /** Panels laid out left to right inside the track. */
    children: ReactNode;
    /** Extra classes for the track (gap, padding). */
    trackClassName?: string;
    /** Particle-world shape for this section (data-world-section). */
    worldSection?: string;
};

const DESKTOP_QUERY = '(min-width: 768px) and (prefers-reduced-motion: no-preference)';

/**
 * Pinned horizontal scroll: the section sticks to the viewport while vertical
 * scrolling slides its track sideways. The section is made exactly as tall as
 * the horizontal distance + one viewport, so the pin releases when the last
 * panel arrives.
 *
 * Per scroll it only writes one transform (no React state, no allocation).
 * On small screens or with reduced motion it renders as a normal swipeable
 * row instead (native horizontal scroll with snap).
 */
export default function HorizontalPin({ id, className = '', children, trackClassName = '', worldSection }: Props) {
    const sectionRef = useRef<HTMLElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);
    const [pinned, setPinned] = useState(false);
    const [distance, setDistance] = useState(0);

    // Decide mode on the client (SSR renders the swipeable row).
    useEffect(() => {
        const mq = window.matchMedia(DESKTOP_QUERY);
        const sync = () => setPinned(mq.matches);
        sync();
        mq.addEventListener('change', sync);
        return () => mq.removeEventListener('change', sync);
    }, []);

    // Horizontal distance = track width beyond the viewport.
    useEffect(() => {
        const track = trackRef.current;
        // Unpinned: distance is unused (no height, no transform), so leave it.
        if (!pinned || !track) return;
        const measure = () => setDistance(Math.max(0, track.scrollWidth - window.innerWidth));
        measure();
        const ro = new ResizeObserver(measure);
        ro.observe(track);
        window.addEventListener('resize', measure);
        return () => {
            ro.disconnect();
            window.removeEventListener('resize', measure);
        };
    }, [pinned]);

    // Scroll -> translateX, batched to one write per frame.
    useEffect(() => {
        const section = sectionRef.current;
        const track = trackRef.current;
        if (!pinned || !section || !track) {
            if (track) track.style.transform = '';
            return;
        }
        let raf = 0;
        const apply = () => {
            raf = 0;
            const top = section.getBoundingClientRect().top;
            const p = distance > 0 ? Math.min(1, Math.max(0, -top / distance)) : 0;
            track.style.transform = `translate3d(${-p * distance}px,0,0)`;
        };
        const onScroll = () => {
            if (!raf) raf = requestAnimationFrame(apply);
        };
        apply();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            if (raf) cancelAnimationFrame(raf);
        };
    }, [pinned, distance]);

    return (
        <section
            id={id}
            data-world-section={worldSection}
            ref={sectionRef}
            className={`relative ${className}`}
            style={pinned ? { height: `calc(100svh + ${distance}px)` } : undefined}
        >
            {/* overflow-clip, not hidden: a hidden box can still be scrolled sideways
                by the browser, which would offset the whole track. */}
            <div className={pinned ? 'sticky top-0 h-[100svh] overflow-clip flex items-center' : 'overflow-x-auto snap-x snap-mandatory scroll-px-6 no-visible-scrollbar'}>
                <div
                    ref={trackRef}
                    className={`flex w-max will-change-transform ${pinned ? '' : '[&>*]:snap-start'} ${trackClassName}`}
                >
                    {children}
                </div>
            </div>
        </section>
    );
}
