'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import HorizontalPin from '../ui/HorizontalPin';
import { accumulatedDuration, COMPANIES } from '../../data/experience';
import { projects } from '../../data/projects';

interface WakaStats {
    total_time: string | null;
    total_prs: string | null;
    contributions: string | null;
}

type Figure = { value: string; unit?: string; label: string; live?: boolean };

/** "12 hrs 30 mins" -> { value: "12", unit: "hrs 30 mins" }. */
function splitLeadingNumber(text: string | null): { value: string; unit?: string } | null {
    if (!text) return null;
    const m = text.trim().match(/^([\d.,]+)\s*(.*)$/);
    if (!m) return { value: text };
    return { value: m[1], unit: m[2] || undefined };
}

/**
 * "In numbers": a pinned horizontal run of oversized figures on a full-bleed
 * solid colour band (the band token). Career figures come from the site's own data; live figures
 * (WakaTime, GitHub) are appended when the stats API answers and simply
 * left out when it doesn't.
 */
export default function Stats() {
    const t = useTranslations('Stats');
    const tExp = useTranslations('Experience');
    const [live, setLive] = useState<WakaStats | null>(null);

    useEffect(() => {
        const ctrl = new AbortController();
        fetch('/api/stats', { signal: ctrl.signal })
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => setLive(d))
            .catch(() => {});
        return () => ctrl.abort();
    }, []);

    // Same breakdown as the Experience intro ("2 years 11 months"), never a
    // decimal: 2.9 reads as "2 years 9 months".
    const { years, months } = accumulatedDuration(new Date());
    const durationUnit = [
        years > 0 ? tExp('year') : '',
        months > 0 ? `${months} ${tExp('month')}` : '',
    ].filter(Boolean).join(' ');

    const figures: Figure[] = [
        years > 0
            ? { value: String(years), unit: durationUnit, label: t('n_years') }
            : { value: String(months), unit: tExp('month'), label: t('n_years') },
        { value: String(COMPANIES.length), label: t('n_orgs') },
        { value: String(projects.length), label: t('n_projects') },
    ];
    const week = splitLeadingNumber(live?.total_time ?? null);
    if (week) figures.push({ ...week, label: t('n_week'), live: true });
    if (live?.contributions) figures.push({ value: live.contributions, label: t('n_contrib'), live: true });
    if (live?.total_prs) figures.push({ value: live.total_prs, label: t('n_prs'), live: true });

    return (
        <div className="bg-band text-band-foreground">
            <HorizontalPin id="stats" worldSection="stats" trackClassName="items-stretch px-6 md:px-16 lg:px-24">
                <div className="flex w-[min(34rem,88vw)] shrink-0 flex-col justify-center py-24 pr-10 md:pr-24">
                    <p className="mb-5 font-[family-name:var(--font-mono)] text-sm text-band-foreground/80">
                        (05) {t('in_numbers')}
                    </p>
                    <h2 className="max-w-[8ch] font-[family-name:var(--font-display)] font-bold leading-[0.95] tracking-[-0.035em] text-[clamp(2.75rem,5.5vw,5.5rem)]">{t('built')}</h2>
                    {figures.some((f) => f.live) ? (
                        <p className="mt-8 flex items-center gap-2 text-sm text-band-foreground/80">
                            <span className="h-1.5 w-1.5 rounded-full bg-band-foreground" aria-hidden="true" />
                            {t('live')}
                        </p>
                    ) : null}
                </div>

                {figures.map((f, i) => (
                    <div
                        key={f.label}
                        className={`flex min-w-[min(22rem,70vw)] shrink-0 flex-col justify-center border-l border-band-foreground/25 px-8 py-24 md:px-10 md:pr-16 ${
                            i % 2 === 0 ? 'md:pt-[28svh]' : 'md:pb-[28svh]'
                        }`}
                    >
                        <p className="mb-6 font-[family-name:var(--font-mono)] text-sm text-band-foreground/70" aria-hidden="true">
                            {String(i + 1).padStart(2, '0')}
                        </p>
                        <p className="font-[family-name:var(--font-display)] font-bold tabular-nums leading-[0.8] tracking-[-0.05em] text-[clamp(6rem,15vw,13rem)]">
                            {f.value}
                        </p>
                        {f.unit ? <p className="mt-3 text-xl font-semibold text-band-foreground/70">{f.unit}</p> : null}
                        <p className="mt-5 max-w-[20ch] text-lg leading-snug text-band-foreground/80">{f.label}</p>
                    </div>
                ))}
                <div className="w-[8vw] shrink-0" aria-hidden="true" />
            </HorizontalPin>
        </div>
    );
}
