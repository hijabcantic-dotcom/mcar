import type { MetadataRoute } from 'next';
import { SITE_ORIGIN } from '../lib/seo';
import pages from '../lib/sitemap-pages.json';

const changeFrequencies = { weekly: 'weekly', monthly: 'monthly', yearly: 'yearly' } as const;

// Date of the latest substantive page update, independent of build time.
const lastModified = '2026-12-16';

const pairedLongGuides: Record<string, { en: string; th: string; 'x-default': string }> = {
  '/guides/used-car-dealer-crm': {
    en: `${SITE_ORIGIN}/guides/used-car-dealer-crm`,
    th: `${SITE_ORIGIN}/guides/thai-used-car-crm-tent-rot`,
    'x-default': `${SITE_ORIGIN}/guides/used-car-dealer-crm`,
  },
  '/guides/thai-used-car-crm-tent-rot': {
    en: `${SITE_ORIGIN}/guides/used-car-dealer-crm`,
    th: `${SITE_ORIGIN}/guides/thai-used-car-crm-tent-rot`,
    'x-default': `${SITE_ORIGIN}/guides/thai-used-car-crm-tent-rot`,
  },
};

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map(({ path, changeFrequency, priority }) => {
    const url = new URL(path, SITE_ORIGIN).href;
    const alternates = pairedLongGuides[path] ?? {
      th: url,
      en: `${url}?lang=en`,
      'zh-Hans': `${url}?lang=zh`,
      'x-default': url,
    };
    return {
      url,
      lastModified,
      changeFrequency: changeFrequencies[changeFrequency as keyof typeof changeFrequencies],
      priority,
      alternates: { languages: alternates },
    };
  });
}
