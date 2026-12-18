const assert = require('node:assert/strict');
const { test } = require('node:test');
const { loadSource } = require('./render-screen.cjs');
const pages = require('../lib/sitemap-pages.json');

const origin = 'https://mechanichead.com';
const { default: sitemap } = loadSource('app/sitemap.ts');
const { guideEntries } = loadSource('lib/guides-data.ts');
const { longGuidesRegistry } = loadSource('lib/long-guides-registry.ts');

test('sitemap emits editorial dates for guides and omits unverified dates', () => {
  const sourceDates = new Map([...guideEntries, ...longGuidesRegistry]
    .map(({ slug, updatedAt }) => [new URL('/guides/' + slug, origin).href, updatedAt]));
  const entries = sitemap();
  const dated = entries.filter((entry) => Object.hasOwn(entry, 'lastModified'));
  assert.ok(dated.length > 0 && dated.length < entries.length);
  for (const entry of entries) {
    if (sourceDates.has(entry.url)) {
      assert.equal(entry.lastModified, sourceDates.get(entry.url), entry.url);
      assert.match(entry.lastModified, /^\d{4}-\d{2}-\d{2}$/);
    } else {
      assert.equal(Object.hasOwn(entry, 'lastModified'), false, entry.url);
    }
  }
});

test('sitemap retains its URLs, change frequencies, priorities, and locale links', () => {
  const entries = sitemap();
  assert.deepEqual(entries.map(({ url }) => url), pages.map(({ path }) => new URL(path, origin).href));
  assert.deepEqual(entries.map(({ changeFrequency, priority }) => ({ changeFrequency, priority })),
    pages.map(({ changeFrequency, priority }) => ({ changeFrequency, priority })));
  const loan = entries.find(({ url }) => url === origin + '/loan-calculator');
  assert.deepEqual(loan.alternates.languages, {
    th: loan.url, en: loan.url + '?lang=en', 'zh-Hans': loan.url + '?lang=zh', 'x-default': loan.url,
  });
  for (const { slug, lang, pairedSlug } of longGuidesRegistry) {
    const url = origin + '/guides/' + slug;
    const expected = { [lang]: url, 'x-default': url };
    if (pairedSlug) expected[lang === 'th' ? 'en' : 'th'] = origin + '/guides/' + pairedSlug;
    assert.deepEqual(entries.find((entry) => entry.url === url).alternates.languages, expected);
  }
});
