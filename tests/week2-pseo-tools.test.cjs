async function run() {
  const [assert, { execFileSync }, fs, os, path, { after, test }, { default: ts }] = await Promise.all([
    import('node:assert/strict'), import('node:child_process'), import('node:fs'), import('node:os'),
    import('node:path'), import('node:test'), import('typescript'),
  ]);

  const root = path.resolve(__dirname, '..');
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'mcar-week2-'));
  after(() => fs.rmSync(out, { recursive: true, force: true }));

  for (const file of [
    'seo', 'site-config', 'site-copy', 'guide-copy', 'recruitment-copy', 'pricing-config', 'pricing-copy', 'refund-copy', 'calculator-copy', 'pdpa-template-copy',
    'loan-calculator-copy', 'loan-calculator-math', 'loan-model-copy', 'thai-car-models',
    'margin-calculator-copy', 'margin-calculator-math', 'transfer-fee-copy', 'transfer-fee-math', 'script-templates-copy',
  ]) {
    const source = fs.readFileSync(path.join(root, 'lib', file + '.ts'), 'utf8');
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 },
    });
    fs.writeFileSync(path.join(out, file + '.mjs'), outputText.replace(/from '(\.\/[^']+)'/g, "from '$1.mjs'"));
  }

  const { getThaiCarModel, relatedThaiCarModels, thaiCarModels } = await import(path.join(out, 'thai-car-models.mjs'));
  const { getLoanModelCopy, loanInputForModel } = await import(path.join(out, 'loan-model-copy.mjs'));
  const { calculateThaiCarLoan, LOAN_LIMITS } = await import(path.join(out, 'loan-calculator-math.mjs'));
  const { marginCalculatorCopy } = await import(path.join(out, 'margin-calculator-copy.mjs'));
  const { buildMarginQuoteText, calculateDealershipMargin, DEFAULT_MARGIN_INPUT, MARGIN_LIMITS } =
    await import(path.join(out, 'margin-calculator-math.mjs'));
  const { transferFeeCopy } = await import(path.join(out, 'transfer-fee-copy.mjs'));
  const { buildTransferFeeQuoteText, calculateTransferFee, DEFAULT_TRANSFER_FEE_INPUT } =
    await import(path.join(out, 'transfer-fee-math.mjs'));
  const { renderScriptTemplate, scriptFields, scriptScenarios, scriptTemplates, scriptTemplatesCopy } =
    await import(path.join(out, 'script-templates-copy.mjs'));
  const seo = await import(path.join(out, 'seo.mjs'));
  const { loadSource } = require('./render-screen.cjs');
  const sitemapEntries = loadSource('lib/sitemap-registry.ts').buildSitemapEntries();

  const expectedSlugs = [
    'byd-atto-3', 'byd-dolphin', 'byd-seal', 'byd-sealion-6-dmi',
    'deepal-s07', 'deepal-s05', 'deepal-l07', 'gwm-ora-good-cat', 'gwm-haval-h6', 'gwm-tank-300',
    'mg4-electric', 'mg-zs-ev', 'aion-y-plus', 'neta-v-ii', 'omoda-c5-ev',
    'toyota-hilux-revo', 'toyota-yaris-ativ', 'toyota-yaris', 'toyota-corolla-cross', 'toyota-fortuner', 'toyota-camry',
    'honda-city', 'honda-civic', 'honda-hr-v', 'honda-cr-v', 'isuzu-d-max', 'isuzu-mu-x',
    'ford-ranger', 'nissan-almera', 'mitsubishi-xpander',
  ];
  const locales = { th: 'th', en: 'en', zh: 'zh-Hans' };
  const tools = [
    ['marginCalculator', '/margin-calculator', marginCalculatorCopy, seo.marginCalculatorJsonLd],
    ['transferFeeCalculator', '/transfer-fee-calculator', transferFeeCopy, seo.transferFeeCalculatorJsonLd],
    ['scriptTemplates', '/script-templates', scriptTemplatesCopy, seo.scriptTemplatesJsonLd],
  ];

  test('the 30 model slugs are unique and all example financing inputs are valid', () => {
    assert.equal(thaiCarModels.length, 30);
    assert.deepEqual(new Set(thaiCarModels.map(({ slug }) => slug)), new Set(expectedSlugs));
    assert.equal(getThaiCarModel('not-a-model'), undefined);
    assert.deepEqual(relatedThaiCarModels('not-a-model'), []);
    for (const model of thaiCarModels) {
      assert.equal(getThaiCarModel(model.slug), model);
      assert.ok(model.name && model.brand);
      assert.match(model.category, /^(ev|pickup|sedan|suv|mpv)$/);
      assert.equal(typeof model.includeVat7, 'boolean');
      assert.ok(Number.isInteger(model.termMonths));
      const input = loanInputForModel(model);
      for (const [field, { min, max }] of Object.entries(LOAN_LIMITS)) {
        assert.ok(input[field] >= min && input[field] <= max, `${model.slug}: ${field}`);
      }
      assert.deepEqual(calculateThaiCarLoan(input).input, input);
      assert.equal(new Set(Object.values(model.note)).size, 3);
      assert.match(model.note.th, /[ก-๙]/u);
      assert.match(model.note.zh, /[\p{Script=Han}]/u);
      const related = relatedThaiCarModels(model.slug);
      assert.equal(new Set(related.map(({ slug }) => slug)).size, 6);
      assert.ok(related.every(({ slug }) => slug !== model.slug && getThaiCarModel(slug)));
      assert.deepEqual(relatedThaiCarModels(model.slug, 2), related.slice(0, 2));
    }
  });

  for (const [lang, tag] of Object.entries(locales)) {
    const query = lang === 'th' ? '' : `?lang=${lang}`;
    test(`all 30 models publish localized metadata and three breadcrumb levels (${lang})`, () => {
      const titles = new Set();
      for (const model of thaiCarModels) {
        const path = '/loan-calculator/' + model.slug;
        const copy = getLoanModelCopy(model, lang);
        const metadata = seo.buildLoanModelMetadata(model, lang);
        titles.add(metadata.title);
        assert.ok(metadata.title.includes(model.name));
        assert.equal(metadata.title, copy.title);
        assert.equal(metadata.description, copy.intro);
        assert.equal(metadata.openGraph.url, path + query);
        assert.deepEqual(metadata.alternates, {
          canonical: path + query,
          languages: { th: path, en: path + '?lang=en', 'zh-Hans': path + '?lang=zh', 'x-default': path },
        });
        const { '@context': context, '@graph': graph } = seo.loanModelJsonLd(model, lang);
        assert.equal(context, 'https://schema.org');
        assert.deepEqual(graph.map((item) => item['@type']), ['WebApplication', 'FAQPage', 'BreadcrumbList']);
        const [app, faq, crumbs] = graph;
        assert.equal(app.name, metadata.title);
        assert.equal(app.inLanguage, tag);
        assert.equal(app.url, seo.SITE_ORIGIN + path + query);
        assert.ok(faq.mainEntity.some((item) => item.acceptedAnswer.text === model.note[lang]));
        assert.equal(faq.inLanguage, tag);
        assert.deepEqual(crumbs.itemListElement.map(({ position, name, item }) => [position, name, item]), [
          [1, 'MCar Lead', seo.SITE_ORIGIN + '/' + query],
          [2, seo.buildPageMetadata('loanCalculator', lang).title, seo.SITE_ORIGIN + '/loan-calculator' + query],
          [3, model.name, app.url],
        ]);
      }
      assert.equal(titles.size, 30);
    });

    test(`new tools publish localized metadata and FAQ schema (${lang})`, () => {
      for (const [key, path, copy, jsonLd] of tools) {
        const metadata = seo.buildPageMetadata(key, lang);
        assert.equal(metadata.title, copy[lang].title);
        assert.equal(metadata.description, copy[lang].intro);
        assert.equal(metadata.alternates.canonical, path + query);
        const [app, faq, breadcrumbs] = jsonLd(lang)['@graph'];
        assert.equal(app.url, seo.SITE_ORIGIN + path + query);
        assert.equal(app.inLanguage, tag);
        assert.deepEqual(faq.mainEntity.map(({ name }) => name), copy[lang].faqQ);
        assert.equal(breadcrumbs.itemListElement[1].item, app.url);
      }
    });

    test(`LINE scripts cover every scenario and interpolate all four fields (${lang})`, () => {
      assert.ok(scriptTemplates.length >= 12);
      assert.equal(new Set(scriptTemplates.map(({ id }) => id)).size, scriptTemplates.length);
      for (const scenario of scriptScenarios.slice(1)) {
        assert.ok(scriptTemplates.filter((template) => template.scenario === scenario).length >= 2);
      }
      const input = { dealershipName: ' Sam Auto ', salesName: 'Mali', customerName: 'Nida', vehicleModel: 'D-Max' };
      const blank = Object.fromEntries(scriptFields.map((field) => [field, ' ']));
      for (const template of scriptTemplates) {
        const rendered = renderScriptTemplate(template, lang, input);
        assert.ok(rendered.title);
        assert.doesNotMatch(rendered.text, /\{\{/);
        for (const value of Object.values(input)) assert.ok(rendered.text.includes(value.trim()), template.id);
        const fallback = renderScriptTemplate(template, lang, blank).text;
        for (const value of Object.values(scriptTemplatesCopy[lang].fallback)) assert.ok(fallback.includes(value), template.id);
      }
    });

    test(`margin and transfer quotes use localized labels and calculated values (${lang})`, () => {
      const marginQuote = buildMarginQuoteText(lang, calculateDealershipMargin());
      assert.ok(marginQuote.includes(marginCalculatorCopy[lang].netProfitThb));
      assert.match(marginQuote, /56,054\.79/);
      const transferQuote = buildTransferFeeQuoteText(lang, calculateTransferFee());
      assert.ok(transferQuote.includes(transferFeeCopy[lang].stampDutyThb));
      assert.match(transferQuote, /2,355/);
    });
  }

  test('margin totals use holding interest on acquisition and compute break-even, margin and ROI', () => {
    assert.deepEqual(calculateDealershipMargin(), {
      input: DEFAULT_MARGIN_INPUT,
      holdingCostThb: 3945.21,
      totalCostThb: 423945.21,
      breakEvenPriceThb: 423945.21,
      netProfitThb: 56054.79,
      grossMarginPct: 11.68,
      roiPct: 13.22,
    });
    assert.equal(calculateDealershipMargin({ targetSalePriceThb: 423945.21 }).netProfitThb, 0);
    assert.equal(calculateDealershipMargin({ targetSalePriceThb: 400000 }).netProfitThb, -23945.21);
  });

  test('margin sanitizes non-finite inputs, clamps bounds and handles zero denominators', () => {
    const fields = Object.keys(DEFAULT_MARGIN_INPUT);
    const allValues = (value) => Object.fromEntries(fields.map((field) => [field, value]));
    assert.deepEqual(calculateDealershipMargin(allValues(NaN)).input, DEFAULT_MARGIN_INPUT);
    assert.deepEqual(calculateDealershipMargin(allValues(Infinity)).input, DEFAULT_MARGIN_INPUT);
    assert.deepEqual(calculateDealershipMargin(allValues(1e9)).input, MARGIN_LIMITS);
    const zero = calculateDealershipMargin(allValues(-1));
    assert.deepEqual(zero.input, allValues(0));
    assert.equal(zero.grossMarginPct, 0);
    assert.equal(zero.roiPct, 0);
    assert.equal(calculateDealershipMargin({ holdingDays: 13.6 }).input.holdingDays, 14);
  });

  test('transfer fee rounds each started thousand up to ฿5 and adds the ฿105 DLT base', () => {
    const atThreshold = calculateTransferFee({ appraisedValueThb: 450000 });
    const overThreshold = calculateTransferFee({ appraisedValueThb: 450001 });
    assert.equal(atThreshold.applicationFeeThb, 5);
    assert.equal(atThreshold.transferFeeThb, 100);
    assert.equal(atThreshold.stampDutyThb, 2250);
    assert.equal(atThreshold.totalThb, 2355);
    assert.equal(overThreshold.stampDutyThb, 2255);
    assert.equal(overThreshold.totalThb, 2360);
    assert.equal(calculateTransferFee({ appraisedValueThb: 450000.01 }).stampDutyThb, 2255);
  });

  test('transfer fee adds each optional fee independently and sanitizes values', () => {
    assert.equal(calculateTransferFee({ includeInspection: true }).totalThb, 2405);
    assert.equal(calculateTransferFee({ includePlateChange: true }).totalThb, 2555);
    assert.equal(calculateTransferFee({ serviceFeeThb: 249.5 }).totalThb, 2604.5);
    assert.equal(calculateTransferFee({ includeInspection: true, includePlateChange: true, serviceFeeThb: 500 }).totalThb, 3105);
    assert.deepEqual(calculateTransferFee({ appraisedValueThb: NaN, serviceFeeThb: Infinity }).input, DEFAULT_TRANSFER_FEE_INPUT);
    assert.equal(calculateTransferFee({ appraisedValueThb: 0 }).input.appraisedValueThb, 10000);
    assert.equal(calculateTransferFee({ appraisedValueThb: 1e9 }).input.appraisedValueThb, 20000000);
    assert.equal(calculateTransferFee({ serviceFeeThb: -1 }).serviceFeeThb, 0);
  });

  test('IndexNow dry run covers the focused sitemap and excludes deprioritized model presets', () => {
    const { host, urlList } = JSON.parse(execFileSync(process.execPath, ['scripts/submit-indexnow.mjs', '--dry-run'], {
      cwd: root, encoding: 'utf8',
    }));
    assert.equal(host, 'mechanichead.com');
    const expected = sitemapEntries.map((entry) => entry.url);
    assert.deepEqual(urlList, expected);
    assert.equal(urlList.length, expected.length);
    assert.equal(new Set(urlList).size, urlList.length);
    const { longGuidesRegistry } = loadSource('lib/long-guides-registry.ts');
    for (const { slug } of longGuidesRegistry) {
      assert.ok(urlList.includes(`${seo.SITE_ORIGIN}/guides/${slug}`), slug);
      assert.equal(urlList.includes(`${seo.SITE_ORIGIN}/guides/${slug}?lang=en`), false, slug);
      assert.equal(urlList.includes(`${seo.SITE_ORIGIN}/guides/${slug}?lang=zh`), false, slug);
    }
    for (const [, toolPath] of tools) {
      assert.ok(urlList.includes(seo.SITE_ORIGIN + toolPath), toolPath);
      assert.equal(urlList.includes(`${seo.SITE_ORIGIN}${toolPath}?lang=en`), false, toolPath);
    }
    for (const slug of expectedSlugs) {
      assert.equal(urlList.includes(`${seo.SITE_ORIGIN}/loan-calculator/${slug}`), false, slug);
    }
  });
}

void run();
