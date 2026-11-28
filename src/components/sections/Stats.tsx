'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import HorizontalPin from '../ui/HorizontalPin';
import { accumulatedDuration, COMPANIES } from '../../data/experience';
import { projects } from '../../data/projects';

interface WakaStats {
    total_time: string | null;
    total_prs: string | null;
    contributions: string | null;
    languages?: { name: string; percent: number }[];
    /** Hours per day, oldest first, today last. */
    chart_hours?: string[];
}

/** Hours as "3.6 h" or "46 min" below one hour. */
function formatHours(h: number): string {
    return h >= 1 ? `${h.toFixed(1)} h` : `${Math.round(h * 60)} min`;
}

function hoursFigure(h: number): { value: string; unit: string } {
    return h >= 1 ? { value: h.toFixed(1), unit: 'h' } : { value: String(Math.round(h * 60)), unit: 'min' };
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
    // Week total, average and best day all come from the same daily hours as
    // the activity chart, so the numbers always agree with the bars (WakaTime's
    // summary endpoint can lag behind its daily data).
    const daily = live?.chart_hours?.map(Number).filter((h) => Number.isFinite(h)) ?? [];
    const weekHours = daily.reduce((a, h) => a + h, 0);
    const week = daily.length ? hoursFigure(weekHours) : splitLeadingNumber(live?.total_time ?? null);
    // Live figures share one column, so the track stays short.
    const liveFigures: Figure[] = [];
    if (week) liveFigures.push({ ...week, label: t('n_week'), live: true });
    if (live?.contributions) liveFigures.push({ value: live.contributions, label: t('n_contrib'), live: true });
    if (live?.total_prs) liveFigures.push({ value: live.total_prs, label: t('n_prs'), live: true });

    return (
        <div data-tone="light" className="bg-band text-band-foreground">
            <HorizontalPin id="stats" worldSection="stats" trackClassName="items-stretch px-6 md:px-16 lg:px-24">
                <div className="flex w-[min(34rem,88vw)] shrink-0 flex-col justify-center py-24 pr-10 md:pr-24">
                    <h2 className="max-w-[8ch] font-[family-name:var(--font-display)] font-bold leading-[0.95] tracking-[-0.035em] text-[clamp(2.75rem,5.5vw,5.5rem)]">{t('built')}</h2>
                    {liveFigures.length ? (
                        <p className="mt-8 flex items-center gap-2 text-sm text-band-foreground/90">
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
                        <p className="font-[family-name:var(--font-display)] font-bold tabular-nums leading-[0.8] tracking-[-0.05em] text-[clamp(6rem,15vw,13rem)]">
                            {f.value}
                        </p>
                        {f.unit ? <p className="mt-3 text-xl font-semibold text-band-foreground/90">{f.unit}</p> : null}
                        <p className="mt-5 max-w-[20ch] text-lg leading-snug text-band-foreground/90">{f.label}</p>
                    </div>
                ))}
                {liveFigures.length ? (
                    <div className={PANEL}>
                        <ul className="space-y-8">
                            {liveFigures.map((f) => (
                                <li key={f.label}>
                                    <p className="font-[family-name:var(--font-display)] text-[clamp(3rem,6vw,5rem)] font-bold leading-[0.85] tracking-[-0.04em] tabular-nums">
                                        {f.value}
                                        {f.unit ? <span className="ml-2 text-xl font-semibold tracking-normal text-band-foreground/90">{f.unit}</span> : null}
                                    </p>
                                    <p className="mt-2 text-base text-band-foreground/90">{f.label}</p>
                                </li>
                            ))}
                        </ul>
                    </div>
                ) : null}
                {live?.languages?.length ? <LanguagesPanel languages={live.languages} title={t('languagePulse')} /> : null}
                {live?.chart_hours?.length ? (
                    <ActivityPanel
                        hours={live.chart_hours.map(Number)}
                        title={t('activityPulse')}
                        range={t('last7Days')}
                        notes={[
                            `${t('metric_daily')}: ${formatHours(weekHours / Math.max(1, daily.length))}`,
                            `${t('metric_best_day')}: ${formatHours(Math.max(0, ...daily))}`,
                        ]}
                    />
                ) : null}
                <div className="w-[8vw] shrink-0" aria-hidden="true" />
            </HorizontalPin>
        </div>
    );
}

const PANEL = 'flex w-[min(24rem,82vw)] shrink-0 flex-col justify-center border-l border-band-foreground/25 px-8 py-24 md:px-10';

/**
 * Share of coding time per language this week: one ranked list, one ink
 * colour (it is a single measure, so no per-language colours), the exact
 * percentage written beside each bar.
 */
function LanguagesPanel({ languages, title }: { languages: { name: string; percent: number }[]; title: string }) {
    const top = languages.slice(0, 5);
    const max = Math.max(...top.map((l) => l.percent), 1);
    return (
        <div className={PANEL}>
            <h3 className="mb-8 text-2xl font-bold md:text-3xl">{title}</h3>
            <ul className="space-y-5">
                {top.map((l) => (
                    <li key={l.name}>
                        <div className="mb-1.5 flex items-baseline justify-between gap-4 text-base">
                            <span>{l.name}</span>
                            <span className="tabular-nums text-band-foreground/90">{l.percent.toFixed(0)}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-band-foreground/15" aria-hidden="true">
                            <div className="h-full rounded-full bg-band-foreground" style={{ width: `${(l.percent / max) * 100}%` }} />
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
}

/**
 * Hours coded per day over the last week: seven bars, today on the right,
 * the busiest day labelled. Each bar names its day and hours on hover/focus
 * and for screen readers.
 */
function ActivityPanel({ hours, title, range, notes }: { hours: number[]; title: string; range: string; notes: string[] }) {
    const locale = useLocale();
    const days = hours.slice(-7);
    const max = Math.max(...days, 0.1);
    const peak = days.indexOf(Math.max(...days));
    const dayName = (i: number) => {
        const d = new Date();
        d.setDate(d.getDate() - (days.length - 1 - i));
        return d.toLocaleDateString(locale, { weekday: 'short' });
    };
    const fmt = formatHours;

    return (
        <div className={PANEL}>
            <h3 className="text-2xl font-bold md:text-3xl">{title}</h3>
            <p className="mt-1 mb-8 text-sm text-band-foreground/90">{range}</p>
            <ol className="flex h-40 items-end gap-2" aria-label={`${title}, ${range}`}>
                {days.map((h, i) => (
                    <li key={i} className="group relative flex h-full flex-1 flex-col items-center justify-end" tabIndex={0} aria-label={`${dayName(i)}: ${fmt(h)}`}>
                        {i === peak && h > 0 ? <span className="mb-1 text-xs tabular-nums">{fmt(h)}</span> : null}
                        <span
                            className="w-full rounded-t-[4px] bg-band-foreground transition-opacity group-hover:opacity-80"
                            style={{ height: `${Math.max(2, (h / max) * 100)}%`, opacity: h > 0 ? 1 : 0.25 }}
                            aria-hidden="true"
                        />
                        <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-band-foreground px-2 py-0.5 text-xs text-band group-hover:block group-focus-visible:block">
                            {fmt(h)}
                        </span>
                    </li>
                ))}
            </ol>
            <div className="mt-2 flex gap-2 text-xs text-band-foreground/90" aria-hidden="true">
                {days.map((_, i) => (
                    <span key={i} className="flex-1 text-center">{dayName(i)}</span>
                ))}
            </div>
            {notes.length ? (
                <ul className="mt-6 space-y-1 text-sm text-band-foreground/90">
                    {notes.map((n) => (
                        <li key={n}>{n}</li>
                    ))}
                </ul>
            ) : null}
        </div>
    );
}

