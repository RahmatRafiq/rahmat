import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { siteConfig } from '../../../config/site';
import ProjectsIndex from '../../../components/projects/ProjectsIndex';

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: 'Projects' });
    const url = `${siteConfig.url}/${locale}/projects`;
    return {
        title: t('allWork'),
        alternates: {
            canonical: url,
            languages: { id: `${siteConfig.url}/id/projects`, en: `${siteConfig.url}/en/projects` },
        },
    };
}

export default async function ProjectsPage({ params }: { params: Params }) {
    const { locale } = await params;
    setRequestLocale(locale);

    return (
        <div className="relative min-h-screen pt-32 pb-24 md:pt-44">
            <ProjectsIndex />
        </div>
    );
}
