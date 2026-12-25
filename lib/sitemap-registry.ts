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

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function renderSitemapXml(): string {
  const entries = buildSitemapEntries();
  const blocks = entries.map((entry) => {
    const lines = [
      '  <url>',
      `    <loc>${escapeXml(entry.url)}</loc>`,
    ];
    if (entry.lastModified) {
      lines.push(`    <lastmod>${escapeXml(entry.lastModified)}</lastmod>`);
    }
    for (const [hreflang, href] of Object.entries(entry.alternates.languages)) {
      lines.push(
        `    <xhtml:link rel="alternate" hreflang="${escapeXml(hreflang)}" href="${escapeXml(href)}" />`,
      );
    }
    lines.push('  </url>');
    return lines.join('\n');
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...blocks,
    '</urlset>',
    '',
  ].join('\n');
}
