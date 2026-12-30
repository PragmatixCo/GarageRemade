import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/content';

export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV !== 'production' || process.env.ALLOW_SEARCH_INDEXING !== 'true') {
    return { rules: { userAgent: '*', disallow: '/' } };
  }
  return { rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/auth/', '/design-system/', '/design-review'] }, sitemap: `${siteUrl}/sitemap.xml` };
}
