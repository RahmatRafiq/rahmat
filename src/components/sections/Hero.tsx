'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { siteConfig } from '../../config/site';

/**
 * The particle field spells the name in the upper half of this section
 * (see ParticleField layout, hero row). The DOM keeps that area clear and
 * anchors the headline and actions at the bottom, so nothing competes with
 * the particles and the text never sits on top of them.
 */
export default function Hero() {
    const t = useTranslations('Hero');

    return (
        <section
            id="about"
            data-world-section="hero"
            className="relative min-h-[100svh] w-full flex flex-col justify-end pt-[34svh] md:pt-28 pb-14 md:pb-20"
            aria-label="Introduction"
        >
            {/* Reserved stage for the particle name; static fallback when no WebGL. */}
            <div className="pointer-events-none absolute inset-x-0 top-[14%] md:top-[18%] flex justify-center" aria-hidden="true">
                <span className="in-data-[world=on]:invisible font-[family-name:var(--font-display)] font-bold tracking-[-0.04em] text-[18vw] leading-none text-foreground/[0.06] select-none">
                    {siteConfig.name}
                </span>
            </div>

            <div className="relative w-full max-w-[1500px] mx-auto px-6 md:px-12 lg:px-16 grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-end">
                <div>
                    <p className="mb-5 flex items-center gap-3 text-sm text-muted-foreground">
                        <span className="relative flex h-2 w-2" aria-hidden="true">
                            <span className="absolute inline-flex h-full w-full rounded-full bg-[var(--color-particle-b)] opacity-60 motion-safe:animate-ping" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--color-particle-b)]" />
                        </span>
                        <span>{siteConfig.fullName}</span>
                        <span className="text-foreground/30" aria-hidden="true">/</span>
                        <span>{t('available')}</span>
                    </p>
                    <h1 className="font-[family-name:var(--font-display)] font-bold text-[clamp(2.4rem,5.6vw,5rem)] leading-[0.98] tracking-[-0.035em] max-w-[16ch]">
                        {t('title_crafting')} {t('title_scalable')} {t('title_seamless')}
                    </h1>
                </div>

                <div className="lg:pb-2">
                    <div className="flex items-start gap-4 mb-8">
                        <Image
                            src="/rahmat.png"
                            alt={t('profile_picture_alt')}
                            width={56}
                            height={56}
                            priority
                            className="h-14 w-14 shrink-0 rounded-full object-cover border border-border"
                        />
                        <p className="text-base md:text-lg leading-relaxed text-muted-foreground max-w-[42ch]">
                            {t('subtitle')}
                        </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3">
                        <Link
                            href="#projects"
                            className="inline-flex items-center justify-center rounded-full px-7 py-3.5 bg-foreground text-background font-semibold transition-colors hover:bg-[var(--color-particle-a)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-particle-b)]"
                        >
                            {t('viewWork')}
                        </Link>
                        <Link
                            href="#contact"
                            className="inline-flex items-center justify-center rounded-full px-7 py-3.5 border border-foreground/25 text-foreground font-semibold transition-colors hover:border-foreground/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-particle-b)]"
                        >
                            {t('getInTouch')}
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
}
