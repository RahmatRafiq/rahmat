import type { Metadata } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import "../globals.css";
import Layout from "../../components/Layout";
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '../../i18n/routing';
import { siteConfig } from '../../config/site';
import { FramerProvider } from "../../components/FramerProvider";
import SmoothScroll from "../../components/SmoothScroll";

// One family for display and text: Archivo's width axis gives the condensed
// cut for big headings (font-stretch) and the normal cut for reading, from a
// single variable font file. Plex Mono for labels and the terminal.
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  display: 'swap',
  variable: '--font-body',
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  display: 'swap',
  variable: '--font-mono-face',
  weight: ['400', '500'],
  // Small labels only: not worth a preload that competes with the first image.
  preload: false,
});

const appUrl = siteConfig.url;

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    // ~52 chars — fills the SERP title space (50–60) with full name + stack.
    default: `${siteConfig.fullName} | ${siteConfig.role}, Golang`,
    template: `%s | ${siteConfig.fullName}`
  },
  description: siteConfig.description,
  keywords: siteConfig.keywords,
  authors: [{ name: siteConfig.fullName, url: appUrl }],
  creator: siteConfig.fullName,
  publisher: siteConfig.fullName,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    alternateLocale: "id_ID",
    url: appUrl,
    title: `${siteConfig.name} | ${siteConfig.role}`,
    description: siteConfig.description,
    siteName: `${siteConfig.name} Portfolio`,
    images: [
      {
        url: "/rahmat.png",
        width: 800,
        height: 800,
        alt: `${siteConfig.name} Profile picture`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} | ${siteConfig.role}`,
    description: siteConfig.description,
    creator: siteConfig.links.twitter !== '#' ? siteConfig.links.twitter : `@${siteConfig.name.toLowerCase()}`,
    images: ["/rahmat.png"],
  },
  verification: {
    google: "km_q1pbpvPlUiJohpwzY7SMZ8wY3EeAnE5thD-ojNmo",
  },
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function RootLayout({
  children,
  params
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>
}>) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as typeof routing.locales[number])) {
    notFound();
  }

  setRequestLocale(locale);

  const messages = await getMessages();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: siteConfig.name,
    jobTitle: siteConfig.role,
    url: appUrl,
    sameAs: [
      siteConfig.links.github,
      siteConfig.links.linkedin
    ],
    knowsAbout: [
      'Golang', 'Laravel', 'Next.js', 'React', 'TypeScript', 'PostgreSQL', 'System Architecture'
    ]
  };

  return (
    <html lang={locale} className={`${archivo.variable} ${mono.variable}`}>
      <body className={`font-sans antialiased world-fallback selection:bg-primary/30`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <NextIntlClientProvider messages={messages}>
          <FramerProvider>
            <SmoothScroll>
              <Layout>{children}</Layout>
            </SmoothScroll>
          </FramerProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
