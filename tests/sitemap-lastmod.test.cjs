const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { loadSource } = require('./render-screen.cjs');

const root = path.resolve(__dirname, '..');
const origin = 'https://mechanichead.com';
const {
  buildSitemapEntries: sitemap,
  DEPRIORITIZED_SITEMAP_ROUTES,
  getSitemapSections,
  NON_INDEXABLE_ROUTES,
} = loadSource('lib/sitemap-registry.ts');
const sitemapIndexRoute = loadSource('app/sitemap.xml/route.ts');
const sectionRoutes = {
  pages: loadSource('app/sitemap-pages.xml/route.ts'),
  guides: loadSource('app/sitemap-guides.xml/route.ts'),
  compare: loadSource('app/sitemap-compare.xml/route.ts'),
};
const { default: robots } = loadSource('app/robots.ts');
const { compareEntries } = loadSource('lib/compare-data.ts');
const { guideEntries } = loadSource('lib/guides-data.ts');
const { longGuidesRegistry } = loadSource('lib/long-guides-registry.ts');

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
    expectedDates.set(new URL('/guides/' + slug, origin).href, updatedAt);
  }
  for (const { slug, updatedAt } of compareEntries) {
    expectedDates.set(new URL('/compare/' + slug, origin).href, updatedAt);
  }

  const entries = sitemap();
  const dated = entries.filter((entry) => Object.hasOwn(entry, 'lastModified'));
  assert.equal(dated.length, expectedDates.size);

  for (const entry of entries) {
    assert.equal(Object.hasOwn(entry, 'changeFrequency'), false, entry.url);
    assert.equal(Object.hasOwn(entry, 'priority'), false, entry.url);
    assert.equal(Object.hasOwn(entry, 'alternates'), false, entry.url);
    if (expectedDates.has(entry.url)) {
      assert.equal(entry.lastModified, expectedDates.get(entry.url), entry.url);
      assert.match(entry.lastModified, /^\d{4}-\d{2}-\d{2}$/);
    } else {
      assert.equal(Object.hasOwn(entry, 'lastModified'), false, entry.url);
    }
  }
});

test('sitemap sections emit focused core URLs including trilingual home and /demo', () => {
  const entries = sitemap();
  const urlSet = new Set(entries.map((entry) => entry.url));
  assert.equal(urlSet.size, entries.length, 'sitemap URLs must be unique');
  const expectedCount = 16 + longGuidesRegistry.length + guideEntries.length + compareEntries.length;
  assert.equal(entries.length, expectedCount);

  for (const url of localizedUrls('/')) {
    assert.equal(urlSet.has(url), true, `missing home URL ${url}`);
  }
  assert.equal(urlSet.has(`${origin}/demo`), true, 'missing /demo URL');

  const sections = getSitemapSections();
  assert.deepEqual(
    sections.map((section) => section.path),
    ['/sitemap-pages.xml', '/sitemap-guides.xml', '/sitemap-compare.xml'],
  );
  assert.equal(
    sections.reduce((sum, section) => sum + section.entries.length, 0),
    entries.length,
  );
});

test('all public app routes are explicitly registered as sitemap, deprioritized, or non-indexable', () => {
  const rules = robots().rules;
  const disallow = Array.isArray(rules) ? rules[0].disallow : rules.disallow;
  const entries = sitemap();
  const urlSet = new Set(entries.map((entry) => entry.url));
  const pages = discoverPageFiles(path.join(root, 'app'));
  const discoveredNonIndexable = new Set();
  const discoveredDeprioritized = new Set();

  const handledDynamic = new Map([
    ['/guides/[slug]', [
      ...longGuidesRegistry.map(({ slug }) => new URL('/guides/' + slug, origin).href),
      ...guideEntries.map(({ slug }) => new URL('/guides/' + slug, origin).href),
    ]],
    ['/compare/[slug]', compareEntries.map(({ slug }) => new URL('/compare/' + slug, origin).href)],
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

    if (DEPRIORITIZED_SITEMAP_ROUTES.has(route)) {
      discoveredDeprioritized.add(route);
      if (!isDynamic) {
        for (const url of localizedUrls(route)) {
          assert.equal(urlSet.has(url), false, `deprioritized route leaked into sitemap: ${url}`);
        }
      } else {
        const prefix = route.slice(0, route.indexOf('['));
        for (const url of urlSet) {
          assert.equal(url.startsWith(origin + prefix), false, `deprioritized dynamic route leaked: ${url}`);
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
    } else if (route === '/') {
      for (const url of localizedUrls('/')) {
        assert.equal(urlSet.has(url), true, `missing localized home URL ${url}`);
      }
    } else if (DEDICATED_LONG_GUIDES.has(route)) {
      const url = new URL(route, origin).href;
      assert.equal(urlSet.has(url), true, `missing dedicated guide URL ${url}`);
    } else {
      const url = new URL(route, origin).href;
      assert.equal(urlSet.has(url), true, `missing public static route URL ${url}`);
    }
  }

  assert.deepEqual(discoveredNonIndexable, NON_INDEXABLE_ROUTES);
  assert.deepEqual(discoveredDeprioritized, DEPRIORITIZED_SITEMAP_ROUTES);
});

test('sitemap.xml index and child sitemaps return clean Sitemaps 0.9 XML without xhtml namespace', async () => {
  const indexRes = sitemapIndexRoute.GET();
  assert.equal(indexRes.status, 200);
  assert.equal(indexRes.headers.get('content-type'), 'application/xml; charset=utf-8');
  const indexXml = await indexRes.text();
  assert.ok(indexXml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'));
  assert.equal(indexXml.includes('xmlns:xhtml'), false);
  assert.equal(indexXml.includes('xml-stylesheet'), false);
  assert.ok(indexXml.trimEnd().endsWith('</sitemapindex>'));

  const sections = getSitemapSections();
  assert.equal((indexXml.match(/<sitemap>/g) || []).length, sections.length);

  let totalLocs = 0;
  let totalLastmods = 0;
  for (const section of sections) {
    assert.ok(indexXml.includes(`<loc>${origin}${section.path}</loc>`), section.path);
    const res = sectionRoutes[section.key].GET();
    assert.equal(res.status, 200, section.key);
    assert.equal(res.headers.get('content-type'), 'application/xml; charset=utf-8', section.key);
    const xml = await res.text();
    assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'), section.key);
    assert.equal(xml.includes('xmlns:xhtml'), false, section.key);
    assert.equal(xml.includes('<xhtml:link'), false, section.key);
    assert.equal(xml.includes('xml-stylesheet'), false, section.key);
    assert.equal(xml.includes('<changefreq>'), false, section.key);
    assert.equal(xml.includes('<priority>'), false, section.key);
    assert.ok(xml.trimEnd().endsWith('</urlset>'), section.key);

    const locCount = (xml.match(/<loc>/g) || []).length;
    const lastmodCount = (xml.match(/<lastmod>/g) || []).length;
    assert.equal(locCount, section.entries.length, section.key);
    assert.equal(lastmodCount, section.entries.filter((e) => Object.hasOwn(e, 'lastModified')).length, section.key);
    totalLocs += locCount;
    totalLastmods += lastmodCount;
  }

  assert.equal(totalLocs, sitemap().length);
  assert.equal(totalLastmods, sitemap().filter((e) => Object.hasOwn(e, 'lastModified')).length);
});
