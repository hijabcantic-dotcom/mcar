import { compareEntries } from './compare-data';
import { guideEntries } from './guides-data';
import { longGuidesRegistry } from './long-guides-registry';
import { REFUND_EFFECTIVE_DATE } from './refund-copy';
import { SITE_ORIGIN } from './seo';
import { thaiCarModels } from './thai-car-models';

export type SitemapEntry = {
  url: string;
  lastModified?: string;
};

export type SitemapSectionKey = 'pages' | 'guides' | 'compare' | 'models';

export type SitemapSection = {
  key: SitemapSectionKey;
  path: string;
  entries: SitemapEntry[];
  lastModified?: string;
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
  const dateField = lastModified ? { lastModified } : {};
  return [base, `${base}?lang=en`, `${base}?lang=zh`].map((url) => ({
    url,
    ...dateField,
  }));
}

function latestDate(entries: readonly SitemapEntry[]): string | undefined {
  let latest: string | undefined;
  for (const { lastModified } of entries) {
    if (lastModified && (!latest || lastModified > latest)) {
      latest = lastModified;
    }
  }
  return latest;
}

function makeSection(key: SitemapSectionKey, path: string, entries: SitemapEntry[]): SitemapSection {
  const lastModified = latestDate(entries);
  return {
    key,
    path,
    entries,
    ...(lastModified ? { lastModified } : {}),
  };
}

export function getSitemapSections(): SitemapSection[] {
  const pagesEntries = PUBLIC_STATIC_ROUTES.flatMap(({ path, lastModified }) =>
    expandQueryLocalizedRoute(path, lastModified),
  );

  const guidesEntries: SitemapEntry[] = [
    ...longGuidesRegistry.map((item) => ({
      url: new URL(`/guides/${item.slug}`, SITE_ORIGIN).href,
      lastModified: item.updatedAt,
    })),
    ...guideEntries.flatMap((entry) =>
      expandQueryLocalizedRoute(`/guides/${entry.slug}`, entry.updatedAt),
    ),
  ];

  const compareSitemapEntries = compareEntries.flatMap((entry) =>
    expandQueryLocalizedRoute(`/compare/${entry.slug}`, entry.updatedAt),
  );

  const modelsEntries = thaiCarModels.flatMap((model) =>
    expandQueryLocalizedRoute(`/loan-calculator/${model.slug}`),
  );

  return [
    makeSection('pages', '/sitemap-pages.xml', pagesEntries),
    makeSection('guides', '/sitemap-guides.xml', guidesEntries),
    makeSection('compare', '/sitemap-compare.xml', compareSitemapEntries),
    makeSection('models', '/sitemap-models.xml', modelsEntries),
  ];
}

export function getSitemapSection(key: SitemapSectionKey): SitemapSection {
  const section = getSitemapSections().find((item) => item.key === key);
  if (!section) throw new Error(`Unknown sitemap section: ${key}`);
  return section;
}

export function buildSitemapEntries(): SitemapEntry[] {
  return getSitemapSections().flatMap((section) => section.entries);
}

export function buildSitemapUrls(): string[] {
  return buildSitemapEntries().map((entry) => entry.url);
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function renderSitemapIndexXml(): string {
  const blocks = getSitemapSections().map((section) => {
    const loc = new URL(section.path, SITE_ORIGIN).href;
    const lines = [
      '  <sitemap>',
      `    <loc>${escapeXml(loc)}</loc>`,
    ];
    if (section.lastModified) {
      lines.push(`    <lastmod>${escapeXml(section.lastModified)}</lastmod>`);
    }
    lines.push('  </sitemap>');
    return lines.join('\n');
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...blocks,
    '</sitemapindex>',
    '',
  ].join('\n');
}

export function renderSitemapUrlsetXml(entries: readonly SitemapEntry[]): string {
  const blocks = entries.map((entry) => {
    const lines = [
      '  <url>',
      `    <loc>${escapeXml(entry.url)}</loc>`,
    ];
    if (entry.lastModified) {
      lines.push(`    <lastmod>${escapeXml(entry.lastModified)}</lastmod>`);
    }
    lines.push('  </url>');
    return lines.join('\n');
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...blocks,
    '</urlset>',
    '',
  ].join('\n');
}

export function renderSitemapSectionXml(key: SitemapSectionKey): string {
  return renderSitemapUrlsetXml(getSitemapSection(key).entries);
}
