import { compareEntries } from './compare-data';
import { guideEntries } from './guides-data';
import { longGuidesRegistry } from './long-guides-registry';
import { SITE_ORIGIN } from './seo';

export type SitemapEntry = {
  url: string;
  lastModified?: string;
};

export type SitemapSectionKey = 'pages' | 'guides' | 'compare';

export type SitemapSection = {
  key: SitemapSectionKey;
  path: string;
  entries: SitemapEntry[];
  lastModified?: string;
};

type StaticRoute = {
  path: string;
  lastModified?: string;
  expandLocales?: boolean;
};

// Keep cold-start sitemaps focused on high-value commercial, tool, and editorial pages.
// Localized query variants (?lang=en, ?lang=zh) are discovered via reciprocal hreflang links.
export const PUBLIC_STATIC_ROUTES: readonly StaticRoute[] = [
  { path: '/', expandLocales: true },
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
];

// Live, indexable routes intentionally left out of primary sitemaps during cold-start
// indexing (legal boilerplate + 30 programmatic car-model presets linked from /loan-calculator).
export const DEPRIORITIZED_SITEMAP_ROUTES: ReadonlySet<string> = new Set([
  '/privacy',
  '/terms',
  '/refund',
  '/loan-calculator/[slug]',
]);

export const NON_INDEXABLE_ROUTES: ReadonlySet<string> = new Set([
  '/app',
  '/login',
  '/register',
  '/auth/verify',
  '/embed/loan-calculator',
  '/r/[slug]',
]);

function makeCanonicalEntry(path: string, lastModified?: string): SitemapEntry {
  return {
    url: new URL(path, SITE_ORIGIN).href,
    ...(lastModified ? { lastModified } : {}),
  };
}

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
  const pagesEntries = PUBLIC_STATIC_ROUTES.flatMap(({ path, lastModified, expandLocales }) =>
    expandLocales ? expandQueryLocalizedRoute(path, lastModified) : [makeCanonicalEntry(path, lastModified)],
  );

  const guidesEntries: SitemapEntry[] = [
    ...longGuidesRegistry.map((item) => makeCanonicalEntry(`/guides/${item.slug}`, item.updatedAt)),
    ...guideEntries.map((entry) => makeCanonicalEntry(`/guides/${entry.slug}`, entry.updatedAt)),
  ];

  const compareSitemapEntries = compareEntries.map((entry) =>
    makeCanonicalEntry(`/compare/${entry.slug}`, entry.updatedAt),
  );

  return [
    makeSection('pages', '/sitemap-pages.xml', pagesEntries),
    makeSection('guides', '/sitemap-guides.xml', guidesEntries),
    makeSection('compare', '/sitemap-compare.xml', compareSitemapEntries),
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
