'use client';

import { useTranslations } from 'next-intl';
import HorizontalPin from '../ui/HorizontalPin';
import { COMPANIES, ROLE_SPANS, accumulatedDuration } from '../../data/experience';

/**
 * Work history as a pinned horizontal run: an intro panel, then one tall
 * column per role, newest first, so scrolling down walks back in time.
 * Columns alternate height so the row reads as a staggered timeline.
 */
export default function Experience() {
    const t = useTranslations('Experience');

    const { years, months } = accumulatedDuration(new Date());
    const durationText = [
        years > 0 ? `${years} ${t('year')}` : '',
        months > 0 ? `${months} ${t('month')}` : '',
    ].filter(Boolean).join(' ');

    const jobs = COMPANIES.map((c, i) => ({
        ...c,
        year: ROLE_SPANS[i][0],
        role: t(`job${i}_role`),
        period: t(`job${i}_period`),
        description: [t(`job${i}_desc1`), t(`job${i}_desc2`), t(`job${i}_desc3`)],
    }));

    return (
        <HorizontalPin id="experience" worldSection="experience" trackClassName="items-stretch px-6 md:px-16 lg:px-24">
            <div className="flex w-[min(36rem,88vw)] shrink-0 flex-col justify-center py-24 pr-10 md:pr-20">
                <p className="section-index mb-5" aria-hidden="true">(01)</p>
                <h2 className="mb-8 max-w-[11ch] font-[family-name:var(--font-display)] font-bold leading-[0.95] tracking-[-0.035em] text-[clamp(2.75rem,5vw,5rem)] break-words">
                    {t('title')}
                </h2>
                <p className="max-w-[40ch] text-lg leading-relaxed text-muted-foreground md:text-xl">
                    {t('subtitle', { duration: durationText })}
                </p>
            </div>

            {jobs.map((job, i) => (
                <article
                    key={job.company}
                    className={`flex w-[min(28rem,84vw)] shrink-0 flex-col justify-center border-l border-foreground/15 px-8 py-24 md:px-10 ${
                        i % 2 === 0 ? 'md:pt-[26svh]' : 'md:pb-[26svh]'
                    }`}
                >
                    <p className="mb-4 flex items-center gap-3 text-sm text-muted-foreground">
                        <span className="font-[family-name:var(--font-mono)] text-[var(--color-particle-b)]">
                            {String(i + 1).padStart(2, '0')}
                        </span>
                        {job.period}
                    </p>
                    <p
                        className="font-[family-name:var(--font-display)] font-bold leading-none tracking-[-0.04em] text-[clamp(3.75rem,6.5vw,6.5rem)] text-foreground"
                        aria-hidden="true"
                    >
                        {job.year}
                    </p>
                    <h3 className="mt-6 font-[family-name:var(--font-display)] text-2xl font-bold leading-tight md:text-3xl">
                        {job.role}
                    </h3>
                    <p className="mt-1 text-base text-muted-foreground">
                        {job.company} <span className="text-foreground/30" aria-hidden="true">/</span> {job.location}
                    </p>
                    <ul className="mt-6 space-y-3 text-sm leading-relaxed text-muted-foreground">
                        {job.description.map((d) => (
                            <li key={d} className="flex gap-3">
                                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--color-particle-b)]" aria-hidden="true" />
                                {d}
                            </li>
                        ))}
                    </ul>
                </article>
            ))}
            <div className="w-[8vw] shrink-0" aria-hidden="true" />
        </HorizontalPin>
    );
}
