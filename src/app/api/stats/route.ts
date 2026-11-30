import { NextResponse } from 'next/server';

const GITHUB_USERNAME = 'RahmatRafiq';
const HOUR = { next: { revalidate: 3600 } } as RequestInit;

/**
 * Cached for an hour, but a failed answer is never reused: the data cache
 * outlives deploys, so a cached 404 would otherwise stick around after the
 * link or key is fixed.
 */
async function fetchHourly(url: string, init: RequestInit = {}): Promise<Response> {
    const res = await fetch(url, { ...init, ...HOUR });
    return res.ok ? res : fetch(url, { ...init, cache: 'no-store' });
}

type Lang = { name: string; percent: number };

/** Not programming languages: left out of the language share. */
const HIDDEN_LANGUAGES = new Set(['Markdown', 'Text', 'JSON', 'CSV', 'Diff', 'Other']);

/**
 * The languages shown: hidden entries dropped, the top few kept, their
 * shares rescaled and rounded so the whole numbers on screen add up to
 * exactly 100 (largest remainder rounding).
 */
function codeLanguages(langs: Lang[], top = 5): Lang[] {
    const kept = langs
        .filter((l) => !HIDDEN_LANGUAGES.has(l.name) && l.percent > 0)
        .sort((a, b) => b.percent - a.percent)
        .slice(0, top);
    const total = kept.reduce((a, l) => a + l.percent, 0);
    if (!total) return [];
    const exact = kept.map((l) => (l.percent / total) * 100);
    const whole = exact.map(Math.floor);
    let left = 100 - whole.reduce((a, n) => a + n, 0);
    exact
        .map((x, i) => ({ i, r: x - whole[i] }))
        .sort((a, b) => b.r - a.r)
        .forEach(({ i }) => {
            if (left > 0) {
                whole[i] += 1;
                left -= 1;
            }
        });
    return kept.map((l, i) => ({ ...l, percent: whole[i] })).filter((l) => l.percent > 0);
}

/**
 * Coding stats for the "So far" section.
 *
 * WakaTime: API keys now only work for editor plugins, so the site reads the
 * public JSON from WakaTime's Share/Embed links instead (no key needed):
 *   WAKATIME_LANGUAGES_URL  share link, chart "Languages", JSON or SVG
 *   WAKATIME_ACTIVITY_URL   share link, chart "Coding Activity" (last 7 days), JSON or SVG
 * WAKATIME_API_KEY is still tried when no share links are set.
 *
 * GitHub: PR count via search (works without a token), contributions this
 * year via GraphQL (needs GITHUB_TOKEN with read:user).
 */
export async function GET() {
    // Pasted values often carry stray whitespace, quotes or a trailing comma.
    const env = (k: string) => process.env[k]?.trim().replace(/^["']+|["',;\s]+$/g, '') || undefined;
    const GITHUB_TOKEN = env('GITHUB_TOKEN');

    try {
        // One failing source (network, rate limit) must not take down the rest.
        const [waka, github] = await Promise.all([
            wakaStats(env).catch(() => ({ languages: [] as Lang[], dailySec: [] as number[], status: { waka: 'error' } as Record<string, number | string> })),
            githubStats(GITHUB_TOKEN).catch(() => ({ prs: null, contributions: null, status: { github: 'error' } as Record<string, number | string> })),
        ]);
        const dailySec = waka.dailySec.slice(-7);
        const maxSec = Math.max(...dailySec, 1);
        const totalSec = dailySec.reduce((a, s) => a + s, 0);

        return NextResponse.json(
            {
                languages: codeLanguages(waka.languages).map((l) => ({ name: l.name, percent: l.percent, color: getColor(l.name) })),
                total_time: dailySec.length ? humanize(totalSec) : null,
                chart: dailySec.map((s) => Math.round((s / maxSec) * 100)),
                chart_hours: dailySec.map((s) => (s / 3600).toFixed(1)),
                total_prs: github.prs,
                contributions: github.contributions,
                // HTTP status per source (no secrets), so a failing source shows up.
                sources: { ...waka.status, ...github.status },
            },
            { headers: { 'Cache-Control': 's-maxage=600, stale-while-revalidate=3600' } },
        );
    } catch (err) {
        console.error('Stats API error:', err);
        return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
    }
}

async function wakaStats(env: (k: string) => string | undefined) {
    const status: Record<string, number | string> = {};
    let languages: Lang[] = [];
    let dailySec: number[] = [];

    const langUrl = env('WAKATIME_LANGUAGES_URL');
    const actUrl = env('WAKATIME_ACTIVITY_URL');

    if (langUrl || actUrl) {
        const [langRes, actRes] = await Promise.all([
            langUrl ? fetchHourly(langUrl) : null,
            actUrl ? fetchHourly(actUrl) : null,
        ]);
        if (langRes) {
            status.waka_languages = langRes.status;
            // Public share link (not a secret): shown when it fails, to spot a mistyped value.
            if (!langRes.ok) status.waka_languages_url = JSON.stringify(langUrl);
            if (langRes.ok) {
                languages = /\.svg(\?|$)/.test(langUrl!)
                    ? parseLanguagesSvg(await langRes.text())
                    : (((await langRes.json())?.data ?? []) as Lang[]);
            }
        }
        if (actRes) {
            status.waka_activity = actRes.status;
            if (!actRes.ok) status.waka_activity_url = JSON.stringify(actUrl);
            if (actRes.ok) {
                if (/\.svg(\?|$)/.test(actUrl!)) {
                    // SVG share link: each bar carries its time as <desc class="value">.
                    dailySec = parseActivitySvg(await actRes.text());
                } else {
                    const days = ((await actRes.json())?.data ?? []) as { grand_total?: { total_seconds?: number } }[];
                    dailySec = days.map((d) => d.grand_total?.total_seconds ?? 0);
                }
            }
        }
        return { languages, dailySec, status };
    }

    const key = env('WAKATIME_API_KEY');
    if (!key) return { languages, dailySec, status: { waka: 'not configured' } };

    const auth = { headers: { Authorization: `Basic ${Buffer.from(key).toString('base64')}` }, ...HOUR } as RequestInit;
    const [langRes, sumRes] = await Promise.all([
        fetch('https://api.wakatime.com/api/v1/users/current/stats/last_30_days', auth),
        fetch('https://api.wakatime.com/api/v1/users/current/summaries?range=last_7_days', auth),
    ]);
    status.waka_30d = langRes.status;
    status.waka_daily = sumRes.status;
    if (langRes.ok) languages = (await langRes.json())?.data?.languages ?? [];
    else status.waka_error = (await langRes.text().catch(() => '')).slice(0, 200);
    if (sumRes.ok) {
        dailySec = ((await sumRes.json())?.data ?? []).map(
            (d: { grand_total: { total_seconds: number } }) => d.grand_total.total_seconds,
        );
    }
    return { languages, dailySec, status };
}

async function githubStats(token: string | undefined) {
    const status: Record<string, number> = {};
    const search = `https://api.github.com/search/issues?q=type:pr+author:${GITHUB_USERNAME}&per_page=1`;
    const accept = { Accept: 'application/vnd.github+json' };

    let prRes = await fetch(search, { headers: { ...accept, ...(token ? { Authorization: `Bearer ${token}` } : {}) }, ...HOUR } as RequestInit);
    // An expired token makes GitHub refuse even public search; retry without it.
    if (prRes.status === 401 && token) prRes = await fetch(search, { headers: accept, ...HOUR } as RequestInit);
    status.github_prs = prRes.status;
    const prData = prRes.ok ? await prRes.json() : null;

    let contributions: string | null = null;
    if (token) {
        try {
            const res = await fetch('https://api.github.com/graphql', {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    query: `query { user(login: "${GITHUB_USERNAME}") { contributionsCollection { contributionCalendar { totalContributions } } } }`,
                }),
                ...HOUR,
            } as RequestInit);
            status.github_graphql = res.status;
            if (res.ok) {
                const total = (await res.json())?.data?.user?.contributionsCollection?.contributionCalendar?.totalContributions;
                if (total != null) contributions = String(total);
            }
        } catch {
            status.github_graphql = 0;
        }
    }

    return { prs: prData?.total_count != null ? String(prData.total_count) : null, contributions, status };
}

/** Languages from a WakaTime "Languages" SVG: its legend reads "Go (18.95%)". */
function parseLanguagesSvg(svg: string): Lang[] {
    return [...svg.matchAll(/class="legend reactive activate-serie">[\s\S]*?<text[^>]*>([^<]*?)\s*\(([\d.]+)%\)<\/text>/g)].map(
        (m) => ({ name: m[1].trim(), percent: Number(m[2]) }),
    );
}

/** Seconds per bar, oldest first, from a WakaTime "Coding Activity" SVG. */
function parseActivitySvg(svg: string): number[] {
    return [...svg.matchAll(/<desc class="value">([^<]*)<\/desc>/g)].map((m) => parseDuration(m[1]));
}

/** "7 hrs 20 mins", "1 hr", "45 mins", "30 secs" -> seconds. */
function parseDuration(text: string): number {
    let sec = 0;
    for (const [, n, unit] of text.matchAll(/([\d.]+)\s*(hr|min|sec)/g)) {
        sec += Number(n) * (unit === 'hr' ? 3600 : unit === 'min' ? 60 : 1);
    }
    return sec;
}

/** 13020 -> "3 hrs 37 mins", the format WakaTime itself uses. */
function humanize(sec: number): string {
    const h = Math.floor(sec / 3600);
    const m = Math.round((sec % 3600) / 60);
    return h ? `${h} hrs ${m} mins` : `${m} mins`;
}

function getColor(name: string): string {
    const map: Record<string, string> = {
        Go: '#00ADD8', Golang: '#00ADD8',
        PHP: '#FF2D20', 'Blade Template': '#FF2D20',
        TypeScript: '#3178C6', JavaScript: '#F7DF1E',
        CSS: '#1572B6', HTML: '#E34F26',
        SQL: '#4479A1', MySQL: '#4479A1', PostgreSQL: '#336791',
        Bash: '#4EAA25', Shell: '#4EAA25',
        Markdown: '#083FA1', JSON: '#6c6c6c',
        Dart: '#00B4AB', YAML: '#CB171E',
    };
    return map[name] ?? '#6366F1';
}
