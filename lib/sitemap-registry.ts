import { longGuideLanguages } from '../app/guides/guides-paths';
import { compareEntries } from './compare-data';
import { guideEntries } from './guides-data';
import { longGuidesRegistry } from './long-guides-registry';
import { REFUND_EFFECTIVE_DATE } from './refund-copy';
import { SITE_ORIGIN } from './seo';
import { thaiCarModels } from './thai-car-models';

export type SitemapEntry = {
  url: string;
  lastModified?: string;
  alternates: { languages: Record<string, string> };
};

type StaticRoute = {
  path: string;
  lastModified?: string;
};

export const PUBLIC_STATIC_ROUTES: readonly StaticRoute[] = [
  { path: '/' },
  { path: '/pricing' },
  { path: '/pilot' },
  { path: '/demo' },
  { path: '/excel-migration' },
  { path: '/guide' },
  { path: '/guides' },
  { path: '/calculator' },
  { path: '/loan-calculator' },
  { path: '/pdpa-template' },
  { path: '/margin-calculator' },
  { path: '/transfer-fee-calculator' },
  { path: '/script-templates' },
  { path: '/compare' },
  { path: '/privacy' },
  { path: '/terms' },
  { path: '/refund', lastModified: REFUND_EFFECTIVE_DATE },
];

export const NON_INDEXABLE_ROUTES: ReadonlySet<string> = new Set([
  '/app',
  '/login',
  '/register',
  '/auth/verify',
  '/embed/loan-calculator',
  '/r/[slug]',
]);

function expandQueryLocalizedRoute(path: string, lastModified?: string): SitemapEntry[] {
  const base = new URL(path, SITE_ORIGIN).href;
  const languages = {
    th: base,
    en: `${base}?lang=en`,
    'zh-Hans': `${base}?lang=zh`,
    'x-default': base,
  };
  const dateField = lastModified ? { lastModified } : {};
  return [base, languages.en, languages['zh-Hans']].map((url) => ({
    url,
    ...dateField,
    alternates: { languages },
  }));
}

export function buildSitemapEntries(): SitemapEntry[] {
  const staticEntries = PUBLIC_STATIC_ROUTES.flatMap(({ path, lastModified }) =>
    expandQueryLocalizedRoute(path, lastModified),
  );

  const longGuideEntries: SitemapEntry[] = longGuidesRegistry.map((item) => ({
    url: new URL(`/guides/${item.slug}`, SITE_ORIGIN).href,
    lastModified: item.updatedAt,
    alternates: { languages: longGuideLanguages(item, SITE_ORIGIN) },
  }));

  const shortGuideEntries = guideEntries.flatMap((entry) =>
    expandQueryLocalizedRoute(`/guides/${entry.slug}`, entry.updatedAt),
  );

  const compareSitemapEntries = compareEntries.flatMap((entry) =>
    expandQueryLocalizedRoute(`/compare/${entry.slug}`, entry.updatedAt),
  );

  const loanModelEntries = thaiCarModels.flatMap((model) =>
    expandQueryLocalizedRoute(`/loan-calculator/${model.slug}`),
  );

  return [
    ...staticEntries,
    ...longGuideEntries,
    ...shortGuideEntries,
    ...compareSitemapEntries,
    ...loanModelEntries,
  ];
}

export function buildSitemapUrls(): string[] {
  return buildSitemapEntries().map((entry) => entry.url);
}
