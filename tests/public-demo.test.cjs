const assert = module.require('node:assert/strict');
const { test } = module.require('node:test');
const { loadSource, renderScreen } = module.require('./render-screen.cjs');
const { createDemoState, demoReducer, visibleDemoLeads } = loadSource('lib/demo-state.ts');
const { demoLeadName } = loadSource('lib/demo-copy.ts');
const {
  buildDemoLineDrafts, buildDemoLeadSummary, buildDemoDailyBrief, computeDemoSalesRing, computeDemoTop3,
} = loadSource('lib/demo-ai.ts');
const { ProductScreen, ProductPhone } = loadSource('app/product-preview.tsx');
const { siteCopy } = loadSource('lib/site-copy.ts');

for (const lang of ['th', 'en', 'zh']) {
  test(`LINE drafts match the customer language, stage and appointment (${lang})`, () => {
    for (const lead of createDemoState('2026-12').leads) {
      const drafts = variant => buildDemoLineDrafts(lead, 'en', lang, 'ครับ', variant);
      const first = drafts(0);
      assert.deepEqual(first, drafts(0));
      assert.equal(new Set([...first, ...drafts(1)]).size, 4);
      for (const text of [...first, ...drafts(1)]) {
        assert.ok(text.includes(demoLeadName(lang, lead)));
        assert.ok(text.includes(lead.model));
        if (lead.testDrive) assert.match(text, /2026-12-18 14:00/);
        assert.doesNotMatch(text, /\[CUSTOMER\]|\{(model|p|time)\}/);
        if (lang === 'th') assert.match(text, /ครับ$/);
        else assert.doesNotMatch(text, /ครับ|ค่ะ/);
      }
      for (const text of buildDemoLineDrafts(lead, lang, 'th', 'ค่ะ', 0)) {
        assert.match(text, /ค่?ะ$/);
        assert.doesNotMatch(text, /(?:นะ|ไหม)ค่ะ/);
        assert.doesNotMatch(text, /ครับ/);
      }
    }
  });

  test(`Thai finance and trade-in notes have distinct localized summaries (${lang})`, () => {
    const [empty, , finance, trade] = createDemoState('2026-12').leads;
    assert.equal(buildDemoLeadSummary(empty, lang), null);
    const brief = buildDemoDailyBrief(createDemoState('2026-12'), lang);
    assert.ok(brief.length >= 2 && brief.length <= 3);
    assert.ok(brief.every(task => task.label && task.priority && task.count > 0));
    assert.deepEqual(brief, buildDemoDailyBrief(createDemoState('2026-12'), lang));
    const result = buildDemoLeadSummary(finance, lang);
    assert.match(result.summary, /15%.*72/);
    assert.match(buildDemoLeadSummary(trade, lang).summary, { zh: /置换/, en: /trade-in/, th: /ประเมิน/ }[lang]);
    assert.ok(result.blocker && result.nextStep);
    assert.match(result.thaiCoachingTip, /[ก-๛]/);
    assert.deepEqual(result, buildDemoLeadSummary(finance, lang));
    assert.notDeepEqual(result, buildDemoLeadSummary({ ...finance, notes: ['ติดต่อลูกค้าแล้ว'] }, lang));
  });

  test(`public pages link directly to the localized sandbox (${lang})`, async () => {
    for (const file of ['app/page.tsx', 'app/pilot/page.tsx']) {
      const page = await loadSource(file).default({ searchParams: Promise.resolve({ lang }) });
      const html = renderScreen(() => page);
      const main = html.match(/<main\b.*?<\/main>/s)[0];
      assert.equal(main.split(`href="/demo?lang=${lang}"`).length - 1, file === 'app/page.tsx' ? 2 : 1);
      assert.match(html, /<footer\b.*?href="\/pricing.*?href="\/demo.*?href="\/pilot/s);
    }
  });
}

test('brief, ring and rankings follow one sandbox lead through delivery', () => {
  let state = createDemoState('2026-12');
  const salesperson = 'arun';
  const act = (type, fields = {}) => {
    state = demoReducer(state, { id: 'sample-1', salesperson, type, ...fields });
  };
  const ring = () => computeDemoSalesRing(visibleDemoLeads(state, salesperson));
  const count = key => buildDemoDailyBrief(state, 'zh').find(task => task.filter === key)?.count ?? 0;
  const score = metric => computeDemoTop3(state, metric).find(row => row.salesperson === salesperson).value;
  assert.equal(count('unassigned'), 1);
  assert.equal(count('waiting'), 1);
  const previous = score('speed');
  act('assign');
  assert.equal(count('unassigned'), 0);
  assert.equal(count('waiting'), 2);
  assert.deepEqual(ring(), { total: 2, done: 1, remaining: 1, percent: 50 });
  act('accept');
  assert.equal(count('waiting'), 1);
  assert.ok(score('speed') < previous);
  assert.equal(ring().remaining, 1);
  act('note', { note: buildDemoLineDrafts(state.leads[0], 'zh', 'th', 'ครับ', 0)[0] });
  const summary = buildDemoLeadSummary(state.leads[0], 'zh');
  assert.match(summary.summary, /LINE/);
  assert.match(summary.thaiCoachingTip, /[ก-๛]/);
  act('advance');
  assert.equal(ring().percent, 100);
  const drives = score('drives');
  act('book', { time: '2026-12-20T10:30' });
  act('book', { time: '2026-12-21T10:30' });
  assert.equal(score('drives'), drives + 1);
  assert.equal(count('booked'), 2);
  const deals = score('deals');
  act('advance');
  assert.equal(score('deals'), deals + 1);
  assert.equal(score('drives'), drives + 1);
  assert.equal(count('booked'), 1);
});

test('Thai desktop and phone previews show real labels, local names and AI insights', () => {
  const props = { c: siteCopy.th, lang: 'th' };
  const [overview, drives, insights] = [0, 1, 2].map(step => renderScreen(ProductScreen, { ...props, step }));
  const phone = renderScreen(ProductPhone, props);
  for (const name of ['นรินทร์', 'สุดา', 'ธนวัฒน์', 'พลอย', 'มะลิ', 'อรุณ', 'สมชาย']) assert.ok(overview.includes(name));
  assert.match(overview, /สรุป AI/);
  assert.match(drives, /10:30.*สุดา.*13:00.*พลอย.*15:30.*นรินทร์/);
  assert.match(insights, /Top 3.*มะลิ.*อรุณ.*สมชาย.*สรุปความคืบหน้าด้วย AI/);
  assert.match(phone, /งานวันนี้ 2\/3.*นรินทร์.*LINE.*สุดา.*10:30/);
  for (const html of [overview, drives, insights, phone]) {
    assert.doesNotMatch(html, /Narin|Suda|Thanawat|Ploy|Mali|Arun|Somchai|฿\s*3,500|phone-note-lines/);
  }
});

test('interactive demo SSR mirrors the real CRM shell with single-focus guidance', async () => {
  const { default: Page } = loadSource('app/demo/page.tsx');
  const { demoGuidedCopy } = loadSource('lib/demo-copy.ts');
  for (const lang of ['th', 'en', 'zh']) {
    const page = await Page({ searchParams: Promise.resolve({ lang }) });
    const html = renderScreen(() => page);
    for (const className of ['demo-guide-bar', 'demo-crm-shell', 'demo-sidebar', 'demo-lead-table', 'demo-aha-cta', 'demo-tasks', 'demo-sellers', 'demo-source-bars', 'demo-scope-note']) {
      assert.ok(html.includes(className), `${lang}: missing ${className}`);
    }
    const g = demoGuidedCopy[lang];
    for (const label of [g.addCustomer, g.navTeam, g.navAudit, g.navSettings, g.scopeNote]) {
      assert.ok(html.includes(label), `${lang}: missing ${label}`);
    }
    for (const legacy of ['referral-card', '邀请同行展厅', 'id="sales-ai"', 'demo-conversion', 'demo-sales-companion']) {
      assert.ok(!html.includes(legacy), `${lang}: unexpected ${legacy}`);
    }
  }
});
