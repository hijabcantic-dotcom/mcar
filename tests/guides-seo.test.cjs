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
    assert.equal([...footer.matchAll(/<nav class="site-footer-column"/g)].length, 3);
    assert.match(footer, /href="\/loan-calculator\?lang=(?:en|zh)"/);
    assert.match(footer, /href="\/pdpa-template\?lang=(?:en|zh)"/);
    assert.match(footer, /href="\/compare\?lang=zh"/);
    assert.match(footer, /class="site-footer-legal"><span>© \d{4} MCar Lead<\/span>/);
    assert.match(html, /href="\/guides\?lang=zh" aria-current="true">指南<\/a>/);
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
  const pages = JSON.parse(read('lib/sitemap-pages.json'));
  const llms = read('public/llms.txt');
  const robots = read('app/robots.ts');
  assert.doesNotMatch(read('lib/guides-data.ts'), /\/demo\b/i);
  assert.doesNotMatch(llms, /\/demo\b/i);
  assert.match(robots.match(/allow:\s*\[([^\]]*)\]/)[1], /'\/guides'/);
  assert.match(llms, /^## Practical Guides & Reference Data$/m);
  assert.ok(llms.includes('(https://mechanichead.com/guides)'));
  assert.equal(pages.find(({ path }) => path === '/guides')?.priority, 0.85);

  for (const slug of expectedSlugs) {
    const path = `/guides/${slug}`;
    assert.equal(pages.find((page) => page.path === path)?.priority, 0.8, path);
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
