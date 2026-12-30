import type { MetadataRoute } from 'next';
import { publicPages, services, siteUrl } from '@/lib/content';

export default function sitemap(): MetadataRoute.Sitemap {
  return [...publicPages, ...services.map(({ slug }) => `/services/${slug}`)].map((path) => ({ url: new URL(path, siteUrl).href }));
}
