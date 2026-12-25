const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { loadSource } = require('./render-screen.cjs');

const root = path.resolve(__dirname, '..');
const origin = 'https://mechanichead.com';
const { buildSitemapEntries: sitemap, NON_INDEXABLE_ROUTES } = loadSource('lib/sitemap-registry.ts');
const sitemapRoute = loadSource('app/sitemap.xml/route.ts');
const sitemapXslRoute = loadSource('app/sitemap.xsl/route.ts');
const { default: robots } = loadSource('app/robots.ts');
const { compareEntries } = loadSource('lib/compare-data.ts');
const { guideEntries } = loadSource('lib/guides-data.ts');
const { longGuidesRegistry } = loadSource('lib/long-guides-registry.ts');
const { thaiCarModels } = loadSource('lib/thai-car-models.ts');
const { REFUND_EFFECTIVE_DATE } = loadSource('lib/refund-copy.ts');

const DEDICATED_LONG_GUIDES = new Set([
  '/guides/thai-used-car-crm-tent-rot',
  '/guides/used-car-dealer-crm',
]);

function discoverPageFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...discoverPageFiles(full));
    } else if (entry.name === 'page.tsx' || entry.name === 'page.ts') {
      results.push(full);
    }
  }
  return results.sort();
}

function fileToRoute(file) {
  const relDir = path.relative(path.join(root, 'app'), path.dirname(file));
  if (!relDir) return '/';
  return '/' + relDir.split(path.sep).join('/');
}

function isDisallowed(route, disallow) {
  return disallow.some((prefix) => (
    prefix.endsWith('/')
      ? route.startsWith(prefix)
      : route === prefix || route.startsWith(prefix + '/')
  ));
}

function localizedUrls(route) {
  const base = new URL(route, origin).href;
  return [base, `${base}?lang=en`, `${base}?lang=zh`];
}

test('sitemap emits verified lastModified dates and omits ignored tags', () => {
  const expectedDates = new Map();
  for (const { slug, updatedAt } of longGuidesRegistry) {
    expectedDates.set(new URL('/guides/' + slug, origin).href, updatedAt);
  }
  for (const { slug, updatedAt } of guideEntries) {
    for (const url of localizedUrls('/guides/' + slug)) expectedDates.set(url, updatedAt);
  }
  for (const { slug, updatedAt } of compareEntries) {
    for (const url of localizedUrls('/compare/' + slug)) expectedDates.set(url, updatedAt);
  }
  for (const url of localizedUrls('/refund')) expectedDates.set(url, REFUND_EFFECTIVE_DATE);

  const entries = sitemap();
  const dated = entries.filter((entry) => Object.hasOwn(entry, 'lastModified'));
  assert.equal(dated.length, expectedDates.size);

  for (const entry of entries) {
    assert.equal(Object.hasOwn(entry, 'changeFrequency'), false, entry.url);
    assert.equal(Object.hasOwn(entry, 'priority'), false, entry.url);
    if (expectedDates.has(entry.url)) {
      assert.equal(entry.lastModified, expectedDates.get(entry.url), entry.url);
      assert.match(entry.lastModified, /^\d{4}-\d{2}-\d{2}$/);
    } else {
      assert.equal(Object.hasOwn(entry, 'lastModified'), false, entry.url);
    }
  }
});

test('sitemap emits unique localized URLs with reciprocal hreflang alternates', () => {
  const entries = sitemap();
  const byUrl = new Map(entries.map((entry) => [entry.url, entry]));
  assert.equal(byUrl.size, entries.length, 'sitemap URLs must be unique');

  const homeLanguages = {
    th: `${origin}/`,
    en: `${origin}/?lang=en`,
    'zh-Hans': `${origin}/?lang=zh`,
    'x-default': `${origin}/`,
  };
  for (const url of localizedUrls('/')) {
    assert.deepEqual(byUrl.get(url)?.alternates.languages, homeLanguages, url);
  }

  const demoLanguages = {
    th: `${origin}/demo`,
    en: `${origin}/demo?lang=en`,
    'zh-Hans': `${origin}/demo?lang=zh`,
    'x-default': `${origin}/demo`,
  };
  for (const url of localizedUrls('/demo')) {
    assert.deepEqual(byUrl.get(url)?.alternates.languages, demoLanguages, url);
  }

  for (const entry of entries) {
    const languages = entry.alternates?.languages;
    assert.ok(languages, `missing alternates for ${entry.url}`);
    assert.ok(languages['x-default'], `missing x-default for ${entry.url}`);
    const altUrls = Object.values(languages);
    assert.ok(altUrls.includes(entry.url), `non-self-referencing alternates for ${entry.url}`);
    for (const altUrl of altUrls) {
      const target = byUrl.get(altUrl);
      assert.ok(target, `missing alternate <url> ${altUrl} referenced by ${entry.url}`);
      assert.deepEqual(
        target.alternates.languages,
        languages,
        `non-reciprocal alternates between ${entry.url} and ${altUrl}`,
      );
    }
  }
});

test('all indexable static and dynamic app routes are automatically covered in sitemap', () => {
  const rules = robots().rules;
  const disallow = Array.isArray(rules) ? rules[0].disallow : rules.disallow;
  const entries = sitemap();
  const urlSet = new Set(entries.map((entry) => entry.url));
  const pages = discoverPageFiles(path.join(root, 'app'));
  const discoveredNonIndexable = new Set();

  const handledDynamic = new Map([
    ['/guides/[slug]', [
      ...longGuidesRegistry.map(({ slug }) => new URL('/guides/' + slug, origin).href),
      ...guideEntries.flatMap(({ slug }) => localizedUrls('/guides/' + slug)),
    ]],
    ['/compare/[slug]', compareEntries.flatMap(({ slug }) => localizedUrls('/compare/' + slug))],
    ['/loan-calculator/[slug]', thaiCarModels.flatMap(({ slug }) => localizedUrls('/loan-calculator/' + slug))],
  ]);

  for (const file of pages) {
    const route = fileToRoute(file);
    const source = fs.readFileSync(file, 'utf8');
    const isNoIndex = /\bindex\s*:\s*false\b/.test(source);
    const blocked = isDisallowed(route, disallow);
    const isDynamic = route.includes('[');

    if (isNoIndex || blocked) {
      discoveredNonIndexable.add(route);
      if (!isDynamic) {
        for (const url of localizedUrls(route)) {
          assert.equal(urlSet.has(url), false, `non-indexable route leaked into sitemap: ${url}`);
        }
      } else {
        const prefix = route.slice(0, route.indexOf('['));
        for (const url of urlSet) {
          assert.equal(url.startsWith(origin + prefix), false, `non-indexable dynamic route leaked: ${url}`);
        }
      }
      continue;
    }

    if (isDynamic) {
      const expectedUrls = handledDynamic.get(route);
      assert.ok(expectedUrls, `unregistered public dynamic route ${route} (${path.relative(root, file)})`);
      for (const url of expectedUrls) {
        assert.equal(urlSet.has(url), true, `missing dynamic sitemap URL ${url} for ${route}`);
      }
    } else if (DEDICATED_LONG_GUIDES.has(route)) {
      const url = new URL(route, origin).href;
      assert.equal(urlSet.has(url), true, `missing dedicated guide URL ${url}`);
    } else {
      for (const url of localizedUrls(route)) {
        assert.equal(urlSet.has(url), true, `missing public static route URL ${url}`);
      }
    }
  }

  assert.deepEqual(discoveredNonIndexable, NON_INDEXABLE_ROUTES);
});

test('sitemap.xml and sitemap.xsl route handlers return well-formed XML with XSL stylesheet', async () => {
  const xmlRes = sitemapRoute.GET();
  assert.equal(xmlRes.status, 200);
  assert.equal(xmlRes.headers.get('content-type'), 'application/xml; charset=utf-8');
  const xml = await xmlRes.text();
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>\n'));
  assert.ok(xml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'));
  assert.equal((xml.match(/<loc>/g) || []).length, sitemap().length);
  assert.equal((xml.match(/<lastmod>/g) || []).length, sitemap().filter((e) => Object.hasOwn(e, 'lastModified')).length);
  assert.equal((xml.match(/<changefreq>/g) || []).length, 0);
  assert.equal((xml.match(/<priority>/g) || []).length, 0);
  assert.ok(xml.includes('<loc>https://mechanichead.com/</loc>'));
  assert.ok(xml.includes('<loc>https://mechanichead.com/demo</loc>'));
  assert.ok(xml.trimEnd().endsWith('</urlset>'));

  const xslRes = sitemapXslRoute.GET();
  assert.equal(xslRes.status, 200);
  assert.equal(xslRes.headers.get('content-type'), 'application/xml; charset=utf-8');
  const xsl = await xslRes.text();
  assert.ok(xsl.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(xsl.includes('<xsl:stylesheet version="1.0"'));
  assert.ok(xsl.includes('xmlns:sitemap="http://www.sitemaps.org/schemas/sitemap/0.9"'));
  assert.ok(xsl.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'));
  assert.ok(xsl.trimEnd().endsWith('</xsl:stylesheet>'));
});
