import type { MetadataRoute } from 'next';
import { SITE_ORIGIN } from '../lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{
      userAgent: '*',
      allow: [
        '/', '/pilot', '/excel-migration', '/guide', '/guides', '/compare', '/calculator', '/loan-calculator', '/pdpa-template',
        '/margin-calculator', '/transfer-fee-calculator', '/script-templates', '/privacy', '/terms',
        '/llms.txt', '/pricing.md', '/pricing', '/refund', '/demo',
      ],
      disallow: ['/app', '/api/', '/login', '/register', '/auth/', '/r/', '/embed/'],
    }],
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
    host: SITE_ORIGIN,
  };
}
