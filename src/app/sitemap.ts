import { MetadataRoute } from 'next';
import { PRODUCTION_ORIGIN } from '@/config/domain';

export default function sitemap(): MetadataRoute.Sitemap {
    const baseUrl = PRODUCTION_ORIGIN;

    // List of all static routes in the application
    const routes = [
        '',
        '/features',
        '/privacy',
        '/terms',
        '/pos',

        '/sign-in',
        '/sign-up',
        '/forgot-password',
    ];

    const currentDate = new Date();

    return routes.map((route) => ({
        url: `${baseUrl}${route}`,
        lastModified: currentDate,
        changeFrequency: route === '' ? 'yearly' : 'monthly',
        priority: route === '' ? 1 : 0.8,
    }));
}
