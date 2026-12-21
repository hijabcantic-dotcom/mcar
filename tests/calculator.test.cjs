const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');
const { after, test } = require('node:test');

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'mcar-calculator-'));
after(() => fs.rmSync(out, { recursive: true, force: true }));

for (const file of [
  'calculator-math', 'calculator-copy', 'seo', 'site-config', 'loan-calculator-copy', 'pdpa-template-copy', 'guide-copy',
  'recruitment-copy', 'pricing-config', 'pricing-copy', 'refund-copy', 'site-copy', 'loan-calculator-math', 'loan-model-copy', 'margin-calculator-copy',
  'transfer-fee-copy', 'script-templates-copy',
]) {
  const source = fs.readFileSync(path.join(__dirname, '..', 'lib', file + '.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  fs.writeFileSync(path.join(out, file + '.js'), outputText);
}

const { DEFAULT_CALCULATOR_INPUT, calculateLeadLoss, buildLeadTrackerCsv } = require(path.join(out, 'calculator-math'));
const { calculatorCopy } = require(path.join(out, 'calculator-copy'));
const { buildPageMetadata, calculatorJsonLd, SITE_ORIGIN } = require(path.join(out, 'seo'));

test('calculator produces the default estimates without rounding missed sales into currency', () => {
  assert.deepEqual(DEFAULT_CALCULATOR_INPUT, { monthlyLeads: 120, missedPct: 20, closePct: 8, profitPerCarThb: 35000 });
  assert.deepEqual(calculateLeadLoss(DEFAULT_CALCULATOR_INPUT), {
    input: DEFAULT_CALCULATOR_INPUT,
    missedLeadsPerMonth: 24,
    lostDealsPerMonth: 1.9,
    monthlyProfitLossThb: 67200,
    annualProfitLossThb: 806400,
  });
});

test('calculator rounds missed leads first and then estimates sales and profit', () => {
  const input = { monthlyLeads: 103, missedPct: 15, closePct: 12.5, profitPerCarThb: 42000 };
  assert.deepEqual(calculateLeadLoss(input), {
    input,
    missedLeadsPerMonth: 15,
    lostDealsPerMonth: 1.9,
    monthlyProfitLossThb: 78750,
    annualProfitLossThb: 945000,
  });
});

test('calculator clamps all four fields to their lower and upper bounds', () => {
  assert.deepEqual(calculateLeadLoss({ monthlyLeads: 0, missedPct: -5, closePct: 0, profitPerCarThb: 4000 }), {
    input: { monthlyLeads: 1, missedPct: 1, closePct: 1, profitPerCarThb: 5000 },
    missedLeadsPerMonth: 0,
    lostDealsPerMonth: 0,
    monthlyProfitLossThb: 0,
    annualProfitLossThb: 0,
  });

  assert.deepEqual(calculateLeadLoss({ monthlyLeads: 6000, missedPct: 90, closePct: 75, profitPerCarThb: 900000 }), {
    input: { monthlyLeads: 5000, missedPct: 80, closePct: 50, profitPerCarThb: 500000 },
    missedLeadsPerMonth: 4000,
    lostDealsPerMonth: 2000,
    monthlyProfitLossThb: 1000000000,
    annualProfitLossThb: 12000000000,
  });
});

test('calculator falls back per field for NaN and infinities', () => {
  const input = { monthlyLeads: NaN, missedPct: Infinity, closePct: -Infinity, profitPerCarThb: 42000 };
  assert.deepEqual(calculateLeadLoss(input), calculateLeadLoss({ ...DEFAULT_CALCULATOR_INPUT, profitPerCarThb: 42000 }));
  assert.deepEqual(calculateLeadLoss({ ...DEFAULT_CALCULATOR_INPUT, profitPerCarThb: NaN }), calculateLeadLoss(DEFAULT_CALCULATOR_INPUT));
});

const locales = {
  th: {
    title: 'คำนวณลีดตกหล่นและแจกฟรีตาราง Excel เต็นท์รถ',
    description: 'เครื่องมือฟรีคำนวณยอดขายที่หายไปจากลีดตกหล่น พร้อมดาวน์โหลดตาราง Excel ติดตามลูกค้าและนัดทดลองขับสำหรับโชว์รูมและเต็นท์รถมือสองในไทย',
    language: 'th',
    openGraphLocale: 'th_TH',
    header: 'วันที่รับลีด,ชื่อลูกค้า,เบอร์โทร / LINE,ช่องทางที่มา,รุ่นรถที่สนใจ,ฝ่ายขายผู้รับผิดชอบ,สถานะการติดตาม,วันนัดทดลองขับ,หมายเหตุ',
    names: ['คุณสมชาย ใจดี', 'คุณวิภา สุขสันต์'],
  },
  en: {
    title: 'Dealership Lead-Loss Calculator & Free Excel Template',
    description: 'Free interactive calculator for car showrooms in Thailand to estimate missed-lead revenue loss, plus a downloadable Excel lead and test-drive tracker template.',
    language: 'en',
    openGraphLocale: 'en_US',
    header: 'Lead Date,Customer Name,Phone / LINE,Lead Source,Vehicle of Interest,Assigned Salesperson,Follow-Up Status,Test Drive Date,Notes',
    names: ['Somchai Jaidee', 'Wipa Suksan'],
  },
  zh: {
    title: '车行漏单损失计算器与免费客户跟进 Excel 模板',
    description: '免费测算泰国二手车行与新能源展厅因漏跟进造成的月度毛利损失，并一键下载无乱码中泰英客户跟进与试驾预约 Excel 模板。',
    language: 'zh-Hans',
    openGraphLocale: 'zh_CN',
    header: '获客日期,客户姓名,电话 / LINE,线索来源,意向车型,跟进销售,当前状态,预约试驾时间,备注',
    names: ['Somchai Jaidee', 'Wipa Suksan'],
  },
};

for (const [lang, { title, description, language, openGraphLocale, header, names }] of Object.entries(locales)) {
  test(`lead tracker CSV has a UTF-8 BOM, localized headers, and two sample rows (${lang})`, () => {
    const csv = buildLeadTrackerCsv(lang);
    assert.deepEqual([...Buffer.from(csv).subarray(0, 3)], [0xef, 0xbb, 0xbf]);
    const [headerRow, firstRow, secondRow, end] = csv.slice(1).split('\r\n');
    assert.equal(headerRow, header);
    assert.equal(firstRow.split(',').length, 9);
    assert.equal(secondRow.split(',').length, 9);
    assert.equal(firstRow.split(',')[1], names[0]);
    assert.equal(secondRow.split(',')[1], names[1]);
    assert.equal(secondRow.split(',')[7], '');
    assert.equal(end, '');
  });

  test(`calculator publishes localized metadata and WebApplication, FAQ and breadcrumb schema (${lang})`, () => {
    const query = lang === 'th' ? '' : `?lang=${lang}`;
    const canonical = '/calculator' + query;
    const metadata = buildPageMetadata('calculator', lang);
    assert.equal(metadata.title, title);
    assert.equal(metadata.description, description);
    assert.deepEqual(metadata.alternates, {
      canonical,
      languages: {
        th: '/calculator',
        en: '/calculator?lang=en',
        'zh-Hans': '/calculator?lang=zh',
        'x-default': '/calculator',
      },
    });
    assert.equal(metadata.openGraph.locale, openGraphLocale);
    assert.equal(metadata.openGraph.url, canonical);
    assert.equal(metadata.twitter.description, description);

    const schema = calculatorJsonLd(lang);
    assert.equal(schema['@context'], 'https://schema.org');
    assert.equal(schema['@graph'].length, 3);
    const app = schema['@graph'].find((node) => node['@type'] === 'WebApplication');
    assert.equal(app.name, title);
    assert.equal(app.description, description);
    assert.equal(app.url, SITE_ORIGIN + canonical);
    assert.equal(app.inLanguage, language);
    assert.deepEqual(app.offers, { '@type': 'Offer', price: '0', priceCurrency: 'THB' });

    const faq = schema['@graph'].find((node) => node['@type'] === 'FAQPage');
    assert.equal(faq.inLanguage, language);
    assert.deepEqual(faq.mainEntity, calculatorCopy[lang].faqQ.map((name, index) => ({
      '@type': 'Question',
      name,
      acceptedAnswer: { '@type': 'Answer', text: calculatorCopy[lang].faqA[index] },
    })));

    const crumbs = schema['@graph'].find((node) => node['@type'] === 'BreadcrumbList');
    assert.deepEqual(crumbs.itemListElement.map(({ position, name, item }) => [position, name, item]), [
      [1, 'MCar Lead', SITE_ORIGIN + '/' + query],
      [2, title, SITE_ORIGIN + canonical],
    ]);
  });
}
