const assert = require('node:assert/strict');
const { test } = require('node:test');
const { loadSource, renderScreen } = require('./render-screen.cjs');

test('sales tabs sort deterministically and include all follow-ups due on the Bangkok calendar day', () => {
  const { salesLeadTabs } = loadSource('lib/dealer-workflow.ts');
  const now = Date.parse('2026-12-13T18:30:00Z'); // 01:30 on Dec 14 in Bangkok
  const lead = (id, fields = {}) => ({
    id, stage: 'contacted', acceptedAt: now - 8000, firstAttemptAt: now - 7000,
    createdAt: now - 9000, activities: [], ...fields,
  });
  const leads = [
    lead('unaccepted-newer', { stage: 'assigned', acceptedAt: null, createdAt: now - 8500 }),
    lead('tomorrow', { nextFollowUpAt: Date.parse('2026-12-14T17:00:00Z') }),
    lead('due-tonight', { nextFollowUpAt: Date.parse('2026-12-14T16:59:59Z') }),
    lead('uncontacted', { stage: 'following', firstAttemptAt: null }),
    lead('lost', { stage: 'lost', nextFollowUpAt: now - 10000 }),
    lead('delivered-closed', { stage: 'delivered', nextFollowUpAt: now - 9000 }),
    lead('delivered-open', { stage: 'delivered', postDeliveryFollowUp: true, nextFollowUpAt: now - 5000 }),
    lead('unaccepted-older', { stage: 'assigned', acceptedAt: null }),
    lead('due-earlier', { nextFollowUpAt: now - 6000 }),
    lead('contacted'),
  ];
  const ids = items => items.map(item => item.id);
  const before = ids(leads);
  const lists = salesLeadTabs(leads, now);
  assert.deepEqual(ids(lists.todo), [
    'due-earlier', 'delivered-open', 'unaccepted-older', 'unaccepted-newer', 'due-tonight', 'uncontacted',
  ]);
  assert.deepEqual(ids(lists.active), ['due-earlier', 'due-tonight', 'tomorrow', 'uncontacted', 'contacted']);
  assert.equal(lists.all.length, leads.length);
  assert.deepEqual(ids(leads), before);
});

test('demo localizes salesperson and unchanged fixture names without changing stored lead names', () => {
  const { demoCopy, demoLeadName, demoSalespersonLabel } = loadSource('lib/demo-copy.ts');
  const { createDemoState, demoSalespeople } = loadSource('lib/demo-state.ts');
  const { translate } = loadSource('lib/i18n.ts');
  const { leads } = createDemoState('2026-12');

  assert.deepEqual(leads.map(lead => demoLeadName('th', lead)), [
    'นรินทร์ พ.', 'พิม ส.', 'กัญญา ท.', 'วิชัย ก.', 'สุดา ร.',
  ]);
  assert.equal(demoLeadName('th', { ...leads[0], name: 'Customer edit' }), 'Customer edit');
  assert.equal(demoLeadName('th', { ...leads[0], id: 'user-entry' }), 'Narin P.');
  assert.deepEqual(Object.keys(demoSalespeople).map(id => demoSalespersonLabel('th', id)), ['มะลิ', 'อรุณ', 'สมชาย']);
  for (const lang of ['th', 'en', 'zh']) {
    const copy = demoCopy[lang];
    assert.equal(copy.awaitingAcceptance, translate(lang, 'stage.assigned'));
    assert.equal(copy.stages.assigned, translate(lang, 'stage.following'));
    assert.deepEqual([copy.tabTodo, copy.tabActive, copy.tabAll], [
      translate(lang, 'toHandle'), translate(lang, 'active'), translate(lang, 'all'),
    ]);
    if (lang === 'th') continue;
    assert.deepEqual(leads.map(lead => demoLeadName(lang, lead)), leads.map(lead => lead.name));
    assert.deepEqual(Object.keys(demoSalespeople).map(id => demoSalespersonLabel(lang, id)), Object.values(demoSalespeople));
  }
});

test('Thai sales and intake labels use the compact terms', () => {
  const { translate } = loadSource('lib/i18n.ts');
  const { mobileCopy } = loadSource('lib/mobile-copy.ts');
  const { intakeCopy } = loadSource('lib/intake-copy.ts');

  assert.equal(translate('th', 'active'), 'กำลังติดตาม');
  assert.equal(mobileCopy.th.workload, 'กำลังติดตาม');
  assert.equal(translate('th', 'toHandle'), 'ต้องทำ');
  assert.equal(intakeCopy.th.pending, 'รอตรวจสอบ');
});

test('the public demo route renders the interactive demo and its localized metadata', async () => {
  const { default: Page, generateMetadata } = loadSource('app/demo/page.tsx');
  const { demoCopy } = loadSource('lib/demo-copy.ts');
  const props = { searchParams: Promise.resolve({ lang: 'th' }) };
  const page = await Page(props);
  const html = renderScreen(() => page, {});

  assert.match(html, /id="demo-main"/);
  assert.ok(html.includes(demoCopy.th.sales));
  assert.ok(html.includes('นรินทร์ พ.'));
  assert.equal((await generateMetadata(props)).title, demoCopy.th.title);
});
