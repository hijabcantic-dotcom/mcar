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
  assert.deepEqual(entries.map(({ url }) => url), pages.map(({ path }) => path==='/'?origin:new URL(path, origin).href));
  assert.deepEqual(entries.map(({ changeFrequency, priority }) => ({ changeFrequency, priority })),
    pages.map(({ changeFrequency, priority }) => ({ changeFrequency, priority })));
  assert.deepEqual(entries.find(entry=>entry.url===origin).alternates.languages,{
    th:origin,en:origin+'/?lang=en','zh-Hans':origin+'/?lang=zh','x-default':origin,
  });
  const loan = entries.find(({ url }) => url === origin + '/loan-calculator');
  assert.deepEqual(loan.alternates.languages, {
    th: loan.url, en: loan.url + '?lang=en', 'zh-Hans': loan.url + '?lang=zh', 'x-default': loan.url,
  });
  for (const { slug, lang, editions } of longGuidesRegistry) {
    const url = origin + '/guides/' + slug;
    const expected = {};
    for (const [language, alternate] of Object.entries({...editions,[lang]:slug})) {
      expected[language === 'zh' ? 'zh-Hans' : language] = origin + '/guides/' + alternate;
    }
    expected['x-default'] = expected.th || url;
    assert.deepEqual(entries.find((entry) => entry.url === url).alternates.languages, expected);
  }
});
