import type { MetadataRoute } from 'next';

// Only include public pages. Workspace and shared record URLs stay private.
export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/features', '/privacy', '/terms'].map((path) => ({
    url: new URL(path, 'https://blizflow.subhanh.com').href,
  }));
}
