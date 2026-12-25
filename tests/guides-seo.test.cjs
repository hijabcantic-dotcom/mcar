const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { after, test } = require('node:test');
const ts = require('typescript');
const { loadSource, renderScreen } = require('./render-screen.cjs');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'mcar-guides-'));
after(() => fs.rmSync(out, { recursive: true, force: true }));

for (const file of [
  'guides-data', 'loan-model-copy', 'loan-calculator-copy', 'loan-calculator-math', 'thai-car-models',
  'margin-calculator-copy', 'margin-calculator-math',
]) {
  const { outputText } = ts.transpileModule(read(`lib/${file}.ts`), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  fs.writeFileSync(path.join(out, file + '.js'), outputText);
}

const { getGuideEntry, guideEntries } = require(path.join(out, 'guides-data.js'));
const { thaiCarModels } = require(path.join(out, 'thai-car-models.js'));
const { calculateThaiCarLoan } = require(path.join(out, 'loan-calculator-math.js'));

const expectedSlugs = [
  'thai-used-car-loan-flat-rate-vat-7',
  'thailand-dlt-used-car-transfer-fee-stamp-duty',
  'thai-car-dealership-pdpa-compliance-checklist',
  'stop-losing-line-car-buyer-leads-bilingual-showroom',
  'used-car-dealership-gross-margin-breakeven-thailand',
  'thailand-chinese-ev-installment-comparison-2026',
];

test('all six guides have localized summaries, structured sections, tools and FAQs', () => {
  assert.deepEqual(guideEntries.map(({ slug }) => slug), expectedSlugs);
  for (const guide of guideEntries) {
    assert.equal(getGuideEntry(guide.slug), guide);
    assert.equal(guide.updatedAt, '2026-12-12');
    assert.ok(guide.sections.length >= 2);
    assert.ok(guide.faqs.length >= 2 && guide.faqs.length <= 3);
    assert.ok(guide.relatedTools.length >= 1);
    assert.ok(guide.relatedGuides.length >= 1);
    for (const slug of guide.relatedGuides) {
      assert.notEqual(slug, guide.slug);
      assert.ok(getGuideEntry(slug), slug);
    }

    const blocks = guide.sections.flatMap(({ blocks }) => blocks);
    assert.ok(blocks.some(({ type }) => type === 'table'));
    for (const locale of ['th', 'en', 'zh']) {
      const checkText = (value) => assert.ok(value?.trim(), `${guide.slug} missing ${locale} text`);
      checkText(guide.title[locale]);
      checkText(guide.summary[locale]);
      checkText(guide.category[locale]);
      checkText(guide.cardSummary[locale]);
      assert.ok(guide.cardSummary[locale].length < guide.summary[locale].length);
      const segmenter = new Intl.Segmenter(locale, { granularity: 'word' });
      const wordCount = Array.from(segmenter.segment(guide.summary[locale])).filter(({ isWordLike }) => isWordLike).length;
      assert.ok(wordCount >= 40 && wordCount <= 60, `${guide.slug} ${locale} summary has ${wordCount} words`);
      for (const { heading } of guide.sections) checkText(heading[locale]);
      for (const { q, a } of guide.faqs) {
        checkText(q[locale]);
        checkText(a[locale]);
      }
      for (const { label } of [...guide.relatedTools, ...(guide.references ?? [])]) checkText(label[locale]);
      for (const block of blocks) {
        if (block.type === 'table') {
          checkText(block.caption[locale]);
          assert.ok(block.rows.length >= 2);
          for (const column of block.columns) checkText(column[locale]);
          for (const row of block.rows) {
            assert.equal(row.length, block.columns.length);
            for (const cell of row) {
              if (typeof cell === 'object') checkText(('label' in cell ? cell.label : cell)[locale]);
              else if (typeof cell === 'string') checkText(cell);
              else assert.ok(Number.isFinite(cell));
            }
          }
        } else if (block.type === 'paragraph') {
          checkText(block.text[locale]);
        } else {
          if (block.heading) checkText(block.heading[locale]);
          assert.ok(block.items.length > 0);
          for (const item of block.items) checkText(item[locale]);
        }
      }
    }
  }
});

test('guide hub and detail render the shared four-column footer and collapsed FAQs', () => {
  const { GuidesHubScreen, GuideDetailScreen } = loadSource('app/guides/guides-screen.tsx');
  const [entry] = guideEntries;
  const hub = renderScreen(GuidesHubScreen, { initialLang: 'zh' });
  const detail = renderScreen(GuideDetailScreen, { initialLang: 'zh', entry });
  for (const html of [hub, detail]) {
    const footer = html.match(/<footer class="site-footer">(.*?)<\/footer>/s)?.[1];
    assert.ok(footer);
    assert.match(footer, /class="site-footer-grid"/);
    assert.match(footer, /class="site-footer-brand"><span class="brand-identity"/);
    const social = footer.match(/<div class="site-footer-social">(.*?)<\/div>/s)[1];
    assert.match(social, /href="https:\/\/line\.me\/ti\/p\/SaLf-kzz_r" target="_blank" rel="noopener noreferrer" aria-label="通过 LINE 联系 MCar Lead"/);
    assert.match(social, /href="https:\/\/www\.facebook\.com\/profile\.php\?id=100094296596299" target="_blank" rel="noopener noreferrer" aria-label="访问 MCar Lead Facebook 主页"/);
    assert.equal([...footer.matchAll(/<nav class="site-footer-column"/g)].length, 3);
    assert.match(footer, /href="\/loan-calculator\?lang=(?:en|zh)"/);
    assert.match(footer, /href="\/pdpa-template\?lang=(?:en|zh)"/);
    assert.match(footer, /href="\/compare\?lang=zh"/);
    assert.match(footer, /class="site-footer-legal"><span>© \d{4} MCar Lead<\/span>/);
    assert.match(html, /href="\/guides\?lang=zh" aria-current="page">指南<\/a>/);
  }
  const faqRows = [...detail.matchAll(/<details\b([^>]*)>/g)];
  assert.equal(faqRows.length, entry.faqs.length);
  assert.ok(faqRows.every(([, attributes]) => !/\bopen\b/.test(attributes)));
});

test('the EV table uses the live loan calculator inputs and outputs for all six model rows', () => {
  const guide = getGuideEntry('thailand-chinese-ev-installment-comparison-2026');
  const evTable = guide.sections.flatMap(({ blocks }) => blocks).find(({ type }) => type === 'table');
  const modelSlugs = ['byd-atto-3', 'byd-dolphin', 'deepal-s07', 'gwm-ora-good-cat', 'mg4-electric', 'aion-y-plus'];

  assert.deepEqual(evTable.rows.map(([cell]) => cell.href), modelSlugs.map((slug) => `/loan-calculator/${slug}`));
  for (const [index, slug] of modelSlugs.entries()) {
    const model = thaiCarModels.find((entry) => entry.slug === slug);
    assert.ok(model, slug);
    const { priceThb, downPaymentPct, termMonths, annualFlatRatePct, includeVat7 } = model;
    const quote = calculateThaiCarLoan({ carPriceThb: priceThb, downPaymentPct, termMonths, annualFlatRatePct, includeVat7 });
    const [link, price, downThb, downPct, term, rate, vat, monthly] = evTable.rows[index];
    assert.equal(link.label.en, model.name);
    assert.equal(price, priceThb);
    assert.equal(downThb, quote.downPaymentThb);
    assert.equal(downPct, `${downPaymentPct}%`);
    assert.equal(term, termMonths);
    assert.equal(rate, `${annualFlatRatePct.toFixed(2)}%`);
    assert.equal(vat.en, includeVat7 ? 'including 7% VAT' : 'excluding 7% VAT');
    assert.equal(monthly, quote.monthlyInstallmentThb, slug);
  }
});

test('the flat-rate worked examples match the published ATTO 3 and Yaris quote amounts', () => {
  const guide = getGuideEntry('thai-used-car-loan-flat-rate-vat-7');
  const quotes = guide.sections.flatMap(({ blocks }) => blocks).find(({ type }) => type === 'table');
  const numericRow = (label) => quotes.rows.find(([cell]) => cell.en === label).slice(1);
  assert.deepEqual(numericRow('Total interest'), [93731, 93731, 68659, 68659]);
  assert.deepEqual(numericRow('VAT added per month'), [0, 635, 0, 436]);
  assert.deepEqual(numericRow('Shown monthly payment'), [9078, 9713, 6230, 6666]);
  assert.deepEqual(numericRow('Total installments'), [653616, 699336, 373800, 399960]);
  assert.deepEqual(numericRow('Down payment plus installments'), [793596, 839316, 427650, 453810]);
});

test('the hub and all guides are discoverable and have no retired URLs', () => {
  const entries = loadSource('lib/sitemap-registry.ts').buildSitemapEntries();
  const byUrl = new Map(entries.map((entry) => [entry.url, entry]));
  const llms = read('public/llms.txt');
  const robots = read('app/robots.ts');
  assert.doesNotMatch(read('lib/guides-data.ts'), /\/demo\b/i);
  assert.doesNotMatch(llms, /\/demo\b/i);
  assert.match(robots.match(/allow:\s*\[([^\]]*)\]/)[1], /'\/guides'/);
  assert.match(llms, /^## Practical Guides & Reference Data$/m);
  assert.ok(llms.includes('(https://mechanichead.com/guides)'));
  for (const query of ['', '?lang=en', '?lang=zh']) {
    assert.ok(byUrl.has(`https://mechanichead.com/guides${query}`));
  }

  for (const slug of expectedSlugs) {
    const path = `/guides/${slug}`;
    const expectedDate = getGuideEntry(slug).updatedAt;
    for (const query of ['', '?lang=en', '?lang=zh']) {
      assert.equal(byUrl.get(`https://mechanichead.com${path}${query}`)?.lastModified, expectedDate, path + query);
    }
    assert.ok(llms.includes(`(https://mechanichead.com${path}?lang=en)`), path);
  }
});

test('all six guide cards use six unique existing visual covers', () => {
  const { GuidesHubScreen } = loadSource('app/guides/guides-screen.tsx');
  const html = renderScreen(GuidesHubScreen, { initialLang: 'zh' });
  const srcs = Array.from(html.matchAll(/src="(\/images\/visuals\/[^"]+\.jpg)"/g), (m) => m[1]);
  assert.equal(srcs.length, 6);
  assert.deepEqual(srcs, guideEntries.map(({ coverImage }) => coverImage));
  assert.equal(new Set(srcs).size, 6, `Expected 6 unique covers, got: ${srcs.join(', ')}`);
  for (const src of srcs) {
    assert.ok(fs.existsSync(path.join(root, 'public', src)), `Missing image asset: ${src}`);
  }
});

test('every guide publishes its rendered cover and organization attribution in localized metadata', async () => {
  const { default: Page, generateMetadata } = loadSource('app/guides/[slug]/page.tsx');
  const origin = 'https://mechanichead.com';
  for (const entry of guideEntries) {
    const lang = 'zh';
    const props = { params: Promise.resolve({ slug: entry.slug }), searchParams: Promise.resolve({ lang }) };
    const image = { url: origin + entry.coverImage, width: 1440, height: 810 };
    const metadata = await generateMetadata(props);
    assert.deepEqual(metadata.openGraph.images, [{ ...image, alt: entry.title[lang] }]);

    const page = await Page(props);
    const html = renderScreen(() => page);
    assert.ok(html.includes(`src="${entry.coverImage}"`));
    const schema = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    const article = schema['@graph'].find((node) => node['@type'] === 'Article');
    assert.deepEqual(article.image, { '@type': 'ImageObject', ...image });
    assert.equal(article.datePublished, entry.updatedAt);
    assert.equal(article.dateModified, entry.updatedAt);
    assert.deepEqual(article.author, { '@type': 'Organization', name: 'MCar Lead', url: origin });
    assert.deepEqual(article.publisher, {
      ...article.author,
      '@id': `${origin}/#organization`,
      logo: { '@type': 'ImageObject', url: `${origin}/apple-touch-icon.png`, width: 180, height: 180 },
    });
  }
});

const { getLongGuideMeta, longGuidesRegistry } = loadSource('lib/long-guides-registry.ts');
const { loadLongGuide } = loadSource('lib/long-guide-markdown.ts');
const { guidesHubCopy } = loadSource('lib/guides-data.ts');
const origin = 'https://mechanichead.com';
const languageTags = { th: 'th', en: 'en', zh: 'zh-Hans' };
const pillarEditions = [
  { th: 'thai-used-car-crm-tent-rot', en: 'used-car-dealer-crm', zh: 'used-car-dealer-crm-zh' },
  ...[
    'line-crm-used-car-showroom-thailand',
    'how-to-calculate-used-car-installment-thailand',
    'crm-software-used-car-dealer-thailand',
    'customer-database-sales-management-used-car-thailand',
  ].map((th) => ({ th, en: th + '-en', zh: th + '-zh' })),
];
const structuredData = (html) => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'];

test('all 22 long guides have localized previews and five symmetric edition groups', () => {
  const files = fs.readdirSync(path.join(root, 'content/guides')).filter((name) => name.endsWith('.md'));
  assert.equal(longGuidesRegistry.length, 22);
  assert.deepEqual(longGuidesRegistry.map((item) => item.slug + '.md').sort(), files.sort());
  assert.equal(longGuidesRegistry.filter((item) => item.editions).length, 15);
  for (const editions of pillarEditions) {
    for (const [lang, slug] of Object.entries(editions)) {
      const item = getLongGuideMeta(slug);
      assert.equal(item.lang, lang, slug);
      assert.deepEqual(item.editions, editions, slug);
    }
  }
  for (const item of longGuidesRegistry) {
    assert.ok(fs.existsSync(path.join(root, 'public', item.coverImage)), item.slug);
    for (const field of [item.tag, item.cardTitle, item.cardSummary]) {
      assert.match(field.th, /[ก-๙]/u, item.slug);
      assert.match(field.zh, /\p{Script=Han}/u, item.slug);
      assert.match(field.en, /[A-Za-z]/, item.slug);
      assert.doesNotMatch(field.zh, /[ก-๙]|2569|^[A-Za-z][A-Za-z -]+[:：]/u, item.slug);
      assert.doesNotMatch(field.en, /[ก-๙]|2569|\p{Script=Han}/u, item.slug);
    }
  }
});

test('all 22 long guides have FAQs and consistent table column counts', () => {
  assert.equal(longGuidesRegistry.length, 22);
  for (const { slug, fallbackDescription, imageSlug } of longGuidesRegistry) {
    const guide = loadLongGuide(slug, fallbackDescription, imageSlug);
    assert.ok(guide.faqs.length > 0, `${slug} missing FAQs`);
    assert.ok(guide.faqs.every(({ q, aText }) => q.trim() && aText.trim()), slug);
    const tables = guide.blocks.filter(({ type }) => type === 'table');
    assert.ok(tables.length > 0, `${slug} missing tables`);
    for (const [index, { headers, rows }] of tables.entries()) {
      for (const [rowIndex, row] of rows.entries()) {
        assert.equal(row.length, headers.length, `${slug} table ${index + 1}, row ${rowIndex + 1}`);
      }
    }
    if (slug === 'line-crm-used-car-showroom-thailand' || slug === 'line-oa-guide-used-car-showroom-thailand') {
      assert.ok(tables.some(({ rows }) => rows.some(([cell]) => cell[0].text === 'MyCustomer | CRM')), slug);
    }
  }
});

test('mixed FAQ formats keep all answer paragraphs and stop at section boundaries', (t) => {
  t.mock.method(fs, 'readFileSync', () => [
    '## Frequently asked questions', '**First?** Inline answer.',
    '**Second?**', 'First paragraph.', 'Another [link](/guides).',
    '### Third?', 'One.', 'Two.', '---', '**Outside?** Ordinary text.',
    '## 常见问题', '**第四问？**', '回答。', '## Sources', '### References', 'Source text.',
    '## Frequently asked questions', '### Last?', 'Final answer.',
  ].join('\n\n'), { times: 1 });
  const guide = loadLongGuide('mixed-faq', '');
  assert.deepEqual(guide.faqs.map(({ q, aText }) => [q, aText]), [
    ['First?', 'Inline answer.'], ['Second?', 'First paragraph. Another link.'],
    ['Third?', 'One. Two.'], ['第四问？', '回答。'], ['Last?', 'Final answer.'],
  ]);
  assert.ok(guide.faqs[1].a.some((part) => part.type === 'link' && part.href === '/guides'));
  assert.deepEqual(guide.blocks.map(({ type }) => type),
    ['h2', 'faq', 'hr', 'paragraph', 'h2', 'faq', 'h2', 'h3', 'paragraph', 'h2', 'faq']);
  assert.equal(guide.blocks.find(({ text }) => text === 'Sources').id, 'sources-4');
});

test('all nine translations parse the full FAQ and reuse existing cover and body images', () => {
  const translations = longGuidesRegistry.filter(({ slug }) => /-(en|zh)$/.test(slug));
  assert.equal(translations.length, 9);
  for (const item of translations) {
    const { slug, imageSlug, fallbackDescription } = item;
    const base = slug.replace(/-(en|zh)$/, '');
    assert.equal(imageSlug, base);
    assert.equal(item.updatedAt, base === 'customer-database-sales-management-used-car-thailand' ? '2026-12-23' : '2026-12-18');
    assert.equal(item.coverImage, getLongGuideMeta(base).coverImage);
    const guide = loadLongGuide(slug, fallbackDescription, imageSlug);
    assert.equal(guide.slug, slug);
    assert.equal(guide.faqs.length, base === 'used-car-dealer-crm' ? 4 : 6, slug);
    assert.ok(guide.faqs.every(({ q, aText }) => q.trim() && aText.trim()), slug);
    const faqIndex = guide.blocks.findIndex((block) => block.type === 'faq');
    assert.match(guide.blocks[faqIndex - 1].text, /常见问题|frequently asked questions/i);
    const figures = guide.blocks.filter((block) => block.type === 'figure');
    assert.ok(figures.length > 0, slug);
    for (const { src } of [guide.coverImage, ...figures]) {
      assert.ok(src.startsWith(`/images/guides/${base}/`), src);
      assert.ok(fs.existsSync(path.join(root, 'public', src)), src);
    }
  }
});

test('localized hubs list native guides first and label only untranslated originals, in schema order', async () => {
  const { default: Page } = loadSource('app/guides/page.tsx');
  for (const [lang, counts] of Object.entries({ th: [16, 2], en: [13, 5], zh: [11, 7] })) {
    const page = await Page({ searchParams: Promise.resolve({ lang }) });
    const html = renderScreen(() => page);
    const [primary, other] = html.split('class="guides-section guides-other-lang"');
    assert.ok(other.includes(guidesHubCopy[lang].otherLangTitle));
    assert.ok(other.indexOf('guides-other-lang-intro') < other.indexOf('editorial-cta'));
    const links = (part) => [...part.matchAll(/class="editorial-card guides-card" href="([^"]+)"/g)].map((m) => m[1]);
    const native = links(primary);
    const originals = links(other);
    assert.deepEqual([native.length, originals.length], counts);
    const query = lang === 'th' ? '' : '?lang=' + lang;
    assert.deepEqual(native.slice(-6), expectedSlugs.map((slug) => '/guides/' + slug + query));
    const all = [...native, ...originals];
    for (const item of longGuidesRegistry) {
      const href = '/guides/' + item.slug;
      assert.equal(native.includes(href), item.lang === lang, href);
      assert.equal(originals.includes(href), item.lang !== lang && !item.editions?.[lang], href);
      if (originals.includes(href)) {
        const card = other.split('href="' + href + '"')[1].split('</a>')[0];
        assert.ok(card.includes(guidesHubCopy[lang].originalLanguage[item.lang]), href);
        assert.ok(card.includes(item.cardTitle[lang]), href);
      }
    }
    const list = structuredData(html)[0].mainEntity.itemListElement;
    assert.deepEqual(list.map(({ url }) => url), all.map((href) => origin + href));
  }
});

test('long guide pages, sitemap and llms.txt agree on canonical paths and all language editions', async () => {
  const dynamic = loadSource('app/guides/[slug]/page.tsx');
  const dedicated = new Set(['thai-used-car-crm-tent-rot', 'used-car-dealer-crm']);
  const sitemap = loadSource('lib/sitemap-registry.ts').buildSitemapEntries();
  const llms = read('public/llms.txt');
  const slugs = [...expectedSlugs, ...longGuidesRegistry.map((item) => item.slug)];
  const expectedGuideUrls = [
    ...expectedSlugs.flatMap((slug) => ['', '?lang=en', '?lang=zh'].map((q) => `${origin}/guides/${slug}${q}`)),
    ...longGuidesRegistry.map(({ slug }) => `${origin}/guides/${slug}`),
  ].sort();
  assert.deepEqual(dynamic.generateStaticParams().map(({ slug }) => slug).sort(), slugs.filter((slug) => !dedicated.has(slug)).sort());
  assert.deepEqual(sitemap.map(({ url }) => url).filter((u) => u.startsWith(`${origin}/guides/`)).sort(), expectedGuideUrls);
  assert.deepEqual(sitemap[0].alternates.languages, {
    th: `${origin}/`,
    en: `${origin}/?lang=en`,
    'zh-Hans': `${origin}/?lang=zh`,
    'x-default': `${origin}/`,
  });

  for (const { slug, lang, editions } of longGuidesRegistry) {
    const route = dedicated.has(slug) ? loadSource(`app/guides/${slug}/page.tsx`) : dynamic;
    const props = { params: Promise.resolve({ slug }), searchParams: Promise.resolve({}) };
    const canonical = '/guides/' + slug;
    const languages = editions
      ? { th: '/guides/' + editions.th, en: '/guides/' + editions.en, 'zh-Hans': '/guides/' + editions.zh }
      : { [languageTags[lang]]: canonical };
    languages['x-default'] = languages.th ?? canonical;
    const metadata = await route.generateMetadata(props);
    assert.deepEqual(metadata.alternates, { canonical, languages }, slug);
    const entry = sitemap.find(({ url }) => url === origin + canonical);
    assert.deepEqual(entry.alternates.languages,
      Object.fromEntries(Object.entries(languages).map(([tag, href]) => [tag, origin + href])), slug);
    assert.ok(llms.includes(`(${entry.url})`), slug);

    const page = await route.default(props);
    const html = renderScreen(() => page);
    const [article, crumbs, faq] = structuredData(html);
    assert.equal(article.inLanguage, languageTags[lang]);
    assert.equal(article.image.url, metadata.openGraph.images[0].url);
    assert.ok(html.includes(`src="${article.image.url.slice(origin.length)}"`));
    const query = lang === 'th' ? '' : '?lang=' + lang;
    assert.deepEqual(crumbs.itemListElement.map(({ item }) => item), [origin + '/' + query, origin + '/guides' + query, entry.url]);
    assert.equal(crumbs.itemListElement[1].name, guidesHubCopy[lang].eyebrow);
    const pills = [...html.matchAll(/class="long-guide-edition" href="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(pills.sort(), Object.values(editions ?? {}).filter((s) => s !== slug).map((s) => '/guides/' + s).sort());
    assert.equal(faq.inLanguage, languageTags[lang]);
    assert.equal(faq.mainEntity.length, html.match(/<details>/g).length);
    assert.ok(html.indexOf('class="editorial-faq"') < html.lastIndexOf('<h2 id='), slug);
  }
});
