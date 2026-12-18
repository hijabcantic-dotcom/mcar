import type { MetadataRoute } from 'next';
import { getGuideEntry } from '../lib/guides-data';
import { getLongGuideMeta, longGuidesRegistry } from '../lib/long-guides-registry';
import { SITE_ORIGIN } from '../lib/seo';
import { longGuideLanguages } from './guides/guides-paths';
import pages from '../lib/sitemap-pages.json';

const changeFrequencies = { weekly: 'weekly', monthly: 'monthly', yearly: 'yearly' } as const;

const longGuideAlternates: Record<string, Record<string, string>> = Object.fromEntries(
  longGuidesRegistry.map((item) => [`/guides/${item.slug}`, longGuideLanguages(item, SITE_ORIGIN)]),
);

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map(({ path, changeFrequency, priority }) => {
    const url = new URL(path, SITE_ORIGIN).href;
    // Reuse the same editorial dates as guide metadata. Other pages lack a verified date.
    const slug = path.startsWith('/guides/') ? path.slice('/guides/'.length) : undefined;
    const lastModified = slug ? getLongGuideMeta(slug)?.updatedAt ?? getGuideEntry(slug)?.updatedAt : undefined;
    const alternates = longGuideAlternates[path] ?? {
      th: url,
      en: `${url}?lang=en`,
      'zh-Hans': `${url}?lang=zh`,
      'x-default': url,
    };
    return {
      url,
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: changeFrequencies[changeFrequency as keyof typeof changeFrequencies],
      priority,
      alternates: { languages: alternates },
    };
  });
}
