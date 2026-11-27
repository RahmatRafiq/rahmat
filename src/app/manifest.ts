import { palette } from '../config/theme';
import { MetadataRoute } from 'next';
import { siteConfig } from '../config/site';

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: `${siteConfig.name} | ${siteConfig.role}`,
        short_name: siteConfig.name,
        description: siteConfig.description,
        start_url: '/',
        display: 'standalone',
        background_color: palette.ink,
        theme_color: palette.ink,
        icons: [
            {
                src: '/favicon.ico',
                sizes: 'any',
                type: 'image/x-icon',
            },
            {
                src: '/rahmat.png',
                sizes: '800x800',
                type: 'image/png',
            }
        ],
    };
}
