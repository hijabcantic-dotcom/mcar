import type { MetadataRoute } from 'next';
import { longGuidesRegistry } from '../lib/long-guides-registry';
import { SITE_ORIGIN } from '../lib/seo';
import pages from '../lib/sitemap-pages.json';

const changeFrequencies = { weekly: 'weekly', monthly: 'monthly', yearly: 'yearly' } as const;

// Date of the latest substantive page update, independent of build time.
const lastModified = '2026-12-18';

const longGuideAlternates: Record<string, Record<string, string>> = Object.fromEntries(
  longGuidesRegistry.map((item) => {
    const selfUrl = `${SITE_ORIGIN}/guides/${item.slug}`;
    const languages: Record<string, string> = {
      [item.lang]: selfUrl,
      'x-default': selfUrl,
    };
    if (item.pairedSlug) {
      languages[item.lang === 'th' ? 'en' : 'th'] = `${SITE_ORIGIN}/guides/${item.pairedSlug}`;
    }
    return [`/guides/${item.slug}`, languages];
  }),
);

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map(({ path, changeFrequency, priority }) => {
    const url = new URL(path, SITE_ORIGIN).href;
    const alternates = longGuideAlternates[path] ?? {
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
