import type { MetadataRoute } from 'next';
import { SITE_ORIGIN } from '../lib/seo';

// Date of the latest substantive page update, independent of build time.
const lastModified = '2026-12-04';

const pages = [
  { path: '/', changeFrequency: 'weekly', priority: 1.0 },
  { path: '/pilot', changeFrequency: 'weekly', priority: 0.95 },
  { path: '/guide', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/calculator', changeFrequency: 'monthly', priority: 0.85 },
  { path: '/loan-calculator', changeFrequency: 'monthly', priority: 0.85 },
  { path: '/pdpa-template', changeFrequency: 'monthly', priority: 0.85 },
  { path: '/privacy', changeFrequency: 'yearly', priority: 0.4 },
  { path: '/terms', changeFrequency: 'yearly', priority: 0.4 },
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map(({ path, changeFrequency, priority }) => {
    const url = `${SITE_ORIGIN}${path}`;
    return {
      url,
      lastModified,
      changeFrequency,
      priority,
      alternates: { languages: { th: url, en: `${url}?lang=en`, 'zh-Hans': `${url}?lang=zh` } },
    };
  });
}
