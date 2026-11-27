import { ImageResponse } from 'next/og';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { routing } from '../../../../i18n/routing';
import { siteConfig } from '../../../../config/site';
import { getProjectBySlug, getAllSlugs } from '../../../../data/projects';
import { palette } from '../../../../config/theme';

export const alt = 'Project';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

type Params = Promise<{ locale: string; slug: string }>;

export function generateStaticParams() {
    const slugs = getAllSlugs();
    return routing.locales.flatMap((locale) =>
        slugs.map((slug) => ({ locale, slug }))
    );
}

export default async function Image({ params }: { params: Params }) {
    const { locale, slug } = await params;
    const project = getProjectBySlug(slug);
    if (!project) notFound();
    const t = await getTranslations({ locale, namespace: 'Projects' });
    const title = t(project.titleKey);

    return new ImageResponse(
        (
            <div
                style={{
                    height: '100%',
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    background: palette.ink,
                    padding: '80px',
                    fontFamily: 'sans-serif',
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        color: palette.periwinkle,
                        fontSize: 28,
                        fontWeight: 800,
                        letterSpacing: '0.2em',
                        textTransform: 'uppercase',
                    }}
                >
                    {siteConfig.name} · {siteConfig.role}
                </div>

                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 24,
                    }}
                >
                    <div
                        style={{
                            fontSize: 84,
                            fontWeight: 900,
                            color: palette.paper,
                            lineHeight: 1.05,
                            letterSpacing: '-0.03em',
                            maxWidth: 1000,
                        }}
                    >
                        {title}
                    </div>
                    <div
                        style={{
                            height: 10,
                            width: 220,
                            borderRadius: 999,
                            background: palette.periwinkle,
                        }}
                    />
                </div>

                <div
                    style={{
                        display: 'flex',
                        color: palette.mist,
                        fontSize: 30,
                        fontWeight: 700,
                    }}
                >
                    Selected Work · {project.year}
                </div>
            </div>
        ),
        { ...size }
    );
}
