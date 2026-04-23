import { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
    const baseUrl = 'https://blizflow.online';

    // List of all static routes in the application
    const routes = [
        '',
        '/about',
        '/features',
        '/pricing',
        '/download',
        '/blog',
        '/contact',
        '/careers',
        '/community',
        '/cookies',
        '/docs',
        '/guides',
        '/privacy',
        '/refund',
        '/terms',
        '/security',
        '/support',
        '/tutorials',
        '/pos',
        '/changelog',
        '/help-center',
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
