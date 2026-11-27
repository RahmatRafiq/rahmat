import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '../../../../i18n/routing';
import { siteConfig } from '../../../../config/site';
import { getProjectBySlug, getAllSlugs } from '../../../../data/projects';
import ProjectCase from '../../../../components/projects/ProjectCase';

type Params = Promise<{ locale: string; slug: string }>;

export function generateStaticParams() {
    const slugs = getAllSlugs();
    return routing.locales.flatMap((locale) =>
        slugs.map((slug) => ({ locale, slug }))
    );
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
    const { locale, slug } = await params;
    const project = getProjectBySlug(slug);
    if (!project) return {};

    const t = await getTranslations({ locale, namespace: 'Projects' });
    const name = t(project.titleKey);
    // Richer SEO title: project name + its key tech tags, so with the layout
    // template ("… | Rahmat Rafiq") it fills the 50–60 char SERP title space.
    // The bare name still drives OG/Twitter (cleaner for share cards).
    const title = `${name} · ${project.tags.slice(0, 3).join(', ')}`;
    // Meta description uses the plain-text summary, not the Markdown body.
    const description = t(project.summaryKey);
    const url = `${siteConfig.url}/${locale}/projects/${slug}`;

    // OG/Twitter previews need a JPG/PNG (WhatsApp & others don't render WebP).
    // The page uses the .webp for speed; share previews use a .jpg sibling with
    // an absolute URL and explicit dimensions so crawlers always render it.
    const ogImage = project.image
        ? {
              url: `${siteConfig.url}${project.image.replace(/\.webp$/, '.jpg')}`,
              width: 1200,
              height: 630,
              alt: name,
          }
        : undefined;

    return {
        title,
        description,
        alternates: {
            canonical: url,
            languages: {
                id: `${siteConfig.url}/id/projects/${slug}`,
                en: `${siteConfig.url}/en/projects/${slug}`,
            },
        },
        openGraph: {
            type: 'article',
            url,
            // Clean project name for share cards (the SERP title keeps the tags).
            title: name,
            description,
            // Projects with a screenshot use the JPG; screenshot-less projects
            // fall back to the generated opengraph-image route (omit images).
            ...(ogImage ? { images: [ogImage] } : {}),
        },
        twitter: {
            card: 'summary_large_image',
            title: name,
            description,
            ...(ogImage ? { images: [ogImage.url] } : {}),
        },
    };
}

export default async function ProjectPage({ params }: { params: Params }) {
    const { locale, slug } = await params;
    setRequestLocale(locale);

    const project = getProjectBySlug(slug);
    if (!project) notFound();

    return (
        <div className="relative min-h-screen pt-28 pb-16 md:pt-36">
            <ProjectCase project={project} />
        </div>
    );
}
