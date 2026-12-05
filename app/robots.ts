import type { MetadataRoute } from 'next';
import { SITE_ORIGIN } from '../lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{
      userAgent: '*',
      allow: ['/', '/pilot', '/guide', '/demo', '/calculator', '/loan-calculator', '/pdpa-template', '/privacy', '/terms'],
      disallow: ['/app', '/api/', '/login', '/register', '/auth/', '/r/'],
    }],
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
    host: SITE_ORIGIN,
  };
}
