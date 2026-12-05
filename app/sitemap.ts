import type { MetadataRoute } from 'next';
import { SITE_ORIGIN } from '../lib/seo';
import pages from '../lib/sitemap-pages.json';

const changeFrequencies = { weekly: 'weekly', monthly: 'monthly', yearly: 'yearly' } as const;

// Date of the latest substantive page update, independent of build time.
const lastModified = '2026-12-05';

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map(({ path, changeFrequency, priority }) => {
    const url = `${SITE_ORIGIN}${path}`;
    return {
      url,
      lastModified,
      changeFrequency: changeFrequencies[changeFrequency as keyof typeof changeFrequencies],
      priority,
      alternates: { languages: { th: url, en: `${url}?lang=en`, 'zh-Hans': `${url}?lang=zh` } },
    };
  });
}
