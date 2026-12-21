const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { after, test } = require('node:test');
const ts = require('typescript');
const { loadSource, renderScreen } = require('./render-screen.cjs');

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'mcar-seo-tools-'));
after(() => fs.rmSync(out, { recursive: true, force: true }));

for (const file of [
  'loan-calculator-math', 'loan-calculator-copy', 'pdpa-template-copy',
  'seo', 'site-config', 'calculator-copy', 'guide-copy', 'recruitment-copy', 'pricing-config', 'pricing-copy', 'refund-copy', 'site-copy',
  'loan-model-copy', 'margin-calculator-copy', 'transfer-fee-copy', 'script-templates-copy',
]) {
  const source = fs.readFileSync(path.join(__dirname, '..', 'lib', file + '.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  fs.writeFileSync(path.join(out, file + '.js'), outputText);
}

const { DEFAULT_LOAN_INPUT, calculateThaiCarLoan, buildLoanQuoteText } = require(path.join(out, 'loan-calculator-math'));
const { loanCalculatorCopy } = require(path.join(out, 'loan-calculator-copy'));
const { buildPdpaNotice, pdpaCopy } = require(path.join(out, 'pdpa-template-copy'));
const { buildPageMetadata, loanCalculatorJsonLd, pdpaTemplateJsonLd, SITE_ORIGIN } = require(path.join(out, 'seo'));

test('all free public tools and the loan model pages retain their zero-baht WebApplication offers', () => {
  const seo = loadSource('lib/seo.ts');
  const { thaiCarModels } = loadSource('lib/thai-car-models.ts');
  const schemas = [seo.calculatorJsonLd, seo.loanCalculatorJsonLd, seo.transferFeeCalculatorJsonLd,
    seo.pdpaTemplateJsonLd, seo.marginCalculatorJsonLd, seo.scriptTemplatesJsonLd, seo.demoJsonLd];
  for (const lang of ['th', 'en', 'zh']) {
    const pages = [...schemas.map((jsonLd) => jsonLd(lang)), ...thaiCarModels.map((model) => seo.loanModelJsonLd(model, lang))];
    for (const page of pages) {
      const application = page['@graph'].find((node) => node['@type'] === 'WebApplication');
      assert.deepEqual(application.offers, { '@type': 'Offer', price: '0', priceCurrency: 'THB' }, application.url);
    }
  }
});

test('tool methodology renders after each workspace and its supporting content, before the CTA', () => {
  const loanFile = 'app/loan-calculator/loan-calculator-screen.tsx';
  const { thaiCarModels } = loadSource('lib/thai-car-models.ts');
  const loanGuide = '/guides/thai-used-car-loan-flat-rate-vat-7';
  const evGuide = '/guides/thailand-chinese-ev-installment-comparison-2026';
  const leadsGuide = '/guides/stop-losing-line-car-buyer-leads-bilingual-showroom';
  const excelComparison = '/compare/excel-line-vs-mcar-lead';
  const screens = [
    [loanFile, [loanGuide, evGuide], {}, 'loan-embed-box'],
    [loanFile, [loanGuide, evGuide], { model: thaiCarModels[0] }, 'loan-embed-box'],
    ['app/transfer-fee-calculator/transfer-fee-screen.tsx', ['/guides/thailand-dlt-used-car-transfer-fee-stamp-duty'], {}, 'calculator-inputs seo-tool-documents'],
    ['app/pdpa-template/pdpa-template-screen.tsx', ['/guides/thai-car-dealership-pdpa-compliance-checklist']],
    ['app/margin-calculator/margin-calculator-screen.tsx', ['/guides/used-car-dealership-gross-margin-breakeven-thailand']],
    ['app/script-templates/script-templates-screen.tsx', [leadsGuide, excelComparison]],
    ['app/calculator/calculator-screen.tsx', [leadsGuide, excelComparison]],
  ];

  for (const [file, links, props, afterWorkspace] of screens) {
    const { default: Screen } = loadSource(file);
    for (const lang of ['th', 'en', 'zh']) {
      const query = lang === 'th' ? '' : `?lang=${lang}`;
      const html = renderScreen(Screen, { initialLang: lang, ...props });
      const note = html.match(/<section class="seo-tool-guide-note"[^>]*>(.*?)<\/section>/s);
      assert.ok(note, file);
      const workspace = html.indexOf('class="calculator-workspace"');
      assert.ok(workspace !== -1 && workspace < note.index, file);
      if (afterWorkspace) {
        const extra = html.indexOf(`class="${afterWorkspace}"`);
        assert.ok(extra > workspace && extra < note.index, file);
      }
      assert.ok(html.indexOf('class="calculator-trial') > note.index, file);
      assert.match(note[1], /<h2[^>]*>[^<]+<\/h2><p>[^<]+<\/p>/);
      assert.deepEqual([...note[1].matchAll(/href="([^"]+)"/g)].map(([, href]) => href), links.map((href) => href + query));
      if (file === loanFile && lang === 'en') assert.match(note[1], /principal.*annual flat rate.*nearest baht.*7% VAT/);
    }
  }
});

const defaultResult = {
  input: { carPriceThb: 550000, downPaymentPct: 10, termMonths: 72, annualFlatRatePct: 3.79, includeVat7: true },
  downPaymentThb: 55000,
  principalThb: 495000,
  totalInterestThb: 112563,
  monthlyBeforeVatThb: 8438,
  monthlyVatThb: 591,
  monthlyInstallmentThb: 9029,
  totalPaymentWithVatThb: 650088,
};

test('Thai car loan computes default flat rate and rounds VAT on the monthly installment', () => {
  assert.deepEqual(calculateThaiCarLoan(DEFAULT_LOAN_INPUT), defaultResult);
});

test('Thai car loan skips VAT when disabled', () => {
  const input = { ...DEFAULT_LOAN_INPUT, includeVat7: false };
  assert.deepEqual(calculateThaiCarLoan(input), {
    ...defaultResult,
    input,
    monthlyVatThb: 0,
    monthlyInstallmentThb: 8438,
    totalPaymentWithVatThb: 607536,
  });
});

test('Thai car loan clamps numeric fields and snaps the term to a whole month', () => {
  assert.deepEqual(calculateThaiCarLoan({
    carPriceThb: 1, downPaymentPct: -1, termMonths: 5, annualFlatRatePct: -1, includeVat7: false,
  }).input, {
    carPriceThb: 50000, downPaymentPct: 0, termMonths: 12, annualFlatRatePct: 0, includeVat7: false,
  });
  assert.deepEqual(calculateThaiCarLoan({
    carPriceThb: 10000001, downPaymentPct: 81, termMonths: 90, annualFlatRatePct: 16, includeVat7: true,
  }).input, {
    carPriceThb: 10000000, downPaymentPct: 80, termMonths: 84, annualFlatRatePct: 15, includeVat7: true,
  });
  assert.equal(calculateThaiCarLoan({ ...DEFAULT_LOAN_INPUT, termMonths: 59.6 }).input.termMonths, 60);
});

test('Thai car loan falls back per field for NaN and infinities', () => {
  const result = calculateThaiCarLoan({
    carPriceThb: NaN, downPaymentPct: Infinity, termMonths: -Infinity, annualFlatRatePct: NaN, includeVat7: false,
  });
  assert.deepEqual(result.input, { ...DEFAULT_LOAN_INPUT, includeVat7: false });
  assert.equal(calculateThaiCarLoan({ ...DEFAULT_LOAN_INPUT, termMonths: NaN }).input.termMonths, 72);
});

const locales = {
  th: { tag: 'th', monthly: 'ค่างวดต่อเดือน', excluded: 'ไม่รวม VAT 7%', controller: 'ผู้ควบคุมข้อมูลส่วนบุคคล', act: 'พ.ศ. 2562' },
  en: { tag: 'en', monthly: 'Monthly installment', excluded: 'excluding 7% VAT', controller: 'Data controller', act: 'B.E. 2562' },
  zh: { tag: 'zh-Hans', monthly: '预计每月还款', excluded: '不含 7% VAT', controller: '个人数据控制者', act: 'B.E. 2562' },
};

for (const [lang, { tag, monthly, excluded, controller, act }] of Object.entries(locales)) {
  test(`Thai car loan formats a customer quote with the selected VAT treatment (${lang})`, () => {
    const quote = buildLoanQuoteText(lang, calculateThaiCarLoan(DEFAULT_LOAN_INPUT));
    assert.ok(quote.includes(monthly));
    for (const amount of ['550,000', '55,000', '10%', '495,000', '72', '3.79%', '9,029']) {
      assert.ok(quote.includes(amount), amount);
    }
    assert.match(quote, /7% VAT|VAT 7%/);
    assert.ok(!quote.includes(excluded));
    const withoutVat = buildLoanQuoteText(lang, calculateThaiCarLoan({ ...DEFAULT_LOAN_INPUT, includeVat7: false }));
    assert.ok(withoutVat.includes('8,438'));
    assert.ok(withoutVat.includes(excluded));
  });

  test(`PDPA notice uses the custom dealer, contact and selected channel (${lang})`, () => {
    const notice = buildPdpaNotice(lang, {
      dealershipName: '  Bangkok Demo Auto  ', contactInfo: 'privacy@example.invalid', channel: 'showroom',
    });
    for (const value of [controller, 'Bangkok Demo Auto', 'privacy@example.invalid', act, pdpaCopy[lang].channels.showroom, '☐']) {
      assert.ok(notice.includes(value), value);
    }
    assert.ok(!notice.includes(pdpaCopy[lang].channels.online));
    assert.ok(notice.endsWith(pdpaCopy[lang].disclaimer));

    const blank = buildPdpaNotice(lang, { dealershipName: '', contactInfo: ' ', channel: 'all' });
    assert.ok(blank.includes(`[${pdpaCopy[lang].dealerLabel}]`));
    assert.ok(blank.includes(`[${pdpaCopy[lang].contactLabel}]`));
    assert.ok(blank.includes(pdpaCopy[lang].channels.all));
  });

  for (const [page, route, copy, jsonLd] of [
    ['loanCalculator', '/loan-calculator', loanCalculatorCopy[lang], loanCalculatorJsonLd],
    ['pdpaTemplate', '/pdpa-template', pdpaCopy[lang], pdpaTemplateJsonLd],
  ]) {
    test(`${route} publishes localized metadata, WebApplication, FAQs and breadcrumbs (${lang})`, () => {
      const query = lang === 'th' ? '' : `?lang=${lang}`;
      const canonical = route + query;
      const metadata = buildPageMetadata(page, lang);
      assert.equal(metadata.title, copy.title);
      assert.equal(metadata.description, copy.intro);
      assert.equal(metadata.openGraph.url, canonical);
      assert.deepEqual(metadata.alternates, {
        canonical,
        languages: { th: route, en: route + '?lang=en', 'zh-Hans': route + '?lang=zh', 'x-default': route },
      });

      const schema = jsonLd(lang);
      assert.equal(schema['@context'], 'https://schema.org');
      const [application, faq, breadcrumbs] = schema['@graph'];
      assert.equal(schema['@graph'].length, 3);
      assert.equal(application['@type'], 'WebApplication');
      assert.equal(application.name, copy.title);
      assert.equal(application.description, copy.intro);
      assert.equal(application.url, SITE_ORIGIN + canonical);
      assert.equal(application.inLanguage, tag);
      assert.deepEqual(application.offers, { '@type': 'Offer', price: '0', priceCurrency: 'THB' });
      assert.equal(faq['@type'], 'FAQPage');
      assert.equal(faq.inLanguage, tag);
      assert.deepEqual(faq.mainEntity, copy.faqQ.map((name, i) => ({
        '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text: copy.faqA[i] },
      })));
      assert.equal(breadcrumbs['@type'], 'BreadcrumbList');
      assert.deepEqual(breadcrumbs.itemListElement.map(({ name, item, position }) => [name, item, position]), [
        ['MCar Lead', SITE_ORIGIN + '/' + query, 1],
        [copy.title, SITE_ORIGIN + canonical, 2],
      ]);
    });
  }
}
