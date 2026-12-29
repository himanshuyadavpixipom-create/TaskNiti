import type { MetadataRoute } from 'next';

const base = process.env.APP_URL ?? 'http://localhost:3000';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/pricing', '/login', '/signup', '/terms', '/privacy', '/refund'].map((path) => ({ url: `${base}${path}` }));
}
