// Actual roles as [startYear, startMonth1Indexed, endYearOrNull, endMonth1Indexed].
// end === null means ongoing (counts up to today). Index matches the jobN_*
// message keys in the Experience namespace (job0 = most recent).
export const ROLE_SPANS: Array<[number, number, number | null, number | null]> = [
    [2025, 6, null, null], // job0 Cybersecurity      (Jun 2025 – Present)
    [2025, 10, 2026, 1],   // job1 Logistics Tech     (Oct 2025 – Jan 2026)
    [2024, 5, 2025, 8],    // job2 Yayasan Gunungsari (May 2024 – Aug 2025)
    [2024, 8, 2024, 10],   // job3 Project Based      (Aug 2024 – Oct 2024)
    [2023, 2, 2023, 6],    // job4 bangbeli.id        (Feb 2023 – Jun 2023)
];

export const COMPANIES = [
    { company: 'Cybersecurity Company', location: 'Cimanggis, Depok, ID' },
    { company: 'Logistics Tech Company', location: 'Yogyakarta, ID' },
    { company: 'Yayasan Pendidikan Gunungsari', location: 'Makassar, ID' },
    { company: 'Project Based', location: 'Remote' },
    { company: 'bangbeli.id', location: 'Malang, ID' },
];

/**
 * Distinct active months across all roles (overlaps counted once): real
 * accumulated experience, not the calendar span including gaps.
 */
export function accumulatedDuration(now: Date, spans = ROLE_SPANS): { years: number; months: number } {
    const monthIndex = (y: number, m1: number) => y * 12 + (m1 - 1);
    const active = new Set<number>();
    const nowIdx = monthIndex(now.getFullYear(), now.getMonth() + 1);
    for (const [sy, sm, ey, em] of spans) {
        const start = monthIndex(sy, sm);
        // Ongoing role ends at the current month (inclusive); fixed role end is exclusive.
        const end = ey === null ? nowIdx + 1 : monthIndex(ey, em as number);
        for (let i = start; i < end; i++) active.add(i);
    }
    const total = active.size;
    return { years: Math.floor(total / 12), months: total % 12 };
}
