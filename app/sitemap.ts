import type { MetadataRoute } from 'next';
import { SITE_ORIGIN } from '../lib/seo';
import pages from '../lib/sitemap-pages.json';

const changeFrequencies = { weekly: 'weekly', monthly: 'monthly', yearly: 'yearly' } as const;

// Date of the latest substantive page update, independent of build time.
const lastModified = '2026-12-11';

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map(({ path, changeFrequency, priority }) => {
    const url = new URL(path, SITE_ORIGIN).href;
    const alternates = { th: url, en: `${url}?lang=en`, 'zh-Hans': `${url}?lang=zh`, 'x-default': url };
    return {
      url,
      lastModified,
      changeFrequency: changeFrequencies[changeFrequency as keyof typeof changeFrequencies],
      priority,
      alternates: { languages: alternates },
    };
  });
}
