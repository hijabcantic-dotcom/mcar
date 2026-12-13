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

test('sample leads preserve the workflow and billing fixtures and give Mali a follow-up to do', () => {
  const { seedState } = loadSource('lib/business.ts');
  const { leadMatchesFilter, salesLeadTabs } = loadSource('lib/dealer-workflow.ts');
  const now = Date.parse('2026-12-13T04:00:00Z');
  const { leads, appointments } = seedState(now);
  const ids = items => items.map(item => item.id);
  const lead = id => leads.find(item => item.id === id);
  const queue = filter => ids(leads.filter(item => leadMatchesFilter(item, filter, now)));

  assert.deepEqual(leads.map(l => [l.id, l.stage, l.owner, l.source, l.quality, l.billing, l.price]), [
    ['LD-1001', 'new', null, 'platform', 'valid', 'pending', 250],
    ['LD-1002', 'new', null, 'facebook', 'valid', 'na', 0],
    ['LD-1003', 'assigned', 'arun', 'line', 'valid', 'na', 0],
    ['LD-1004', 'contacted', 'mali', 'platform', 'valid', 'accepted', 250],
    ['LD-1005', 'scheduled', 'mali', 'website', 'valid', 'na', 0],
    ['LD-1006', 'scheduled', 'arun', 'platform', 'valid', 'accepted', 250],
    ['LD-1007', 'tested', 'arun', 'platform', 'valid', 'disputed', 250],
    ['LD-1008', 'ordered', 'mali', 'facebook', 'valid', 'na', 0],
    ['LD-1009', 'delivered', 'arun', 'platform', 'valid', 'accepted', 250],
    ['LD-1010', 'new', null, 'platform', 'pending', 'pending', 250],
    ['LD-1011', 'contacted', 'mali', 'platform', 'valid', 'pending', 250],
    ['LD-1012', 'lost', 'arun', 'line', 'valid', 'na', 0],
  ]);
  assert.deepEqual(appointments.map(a => [a.id, a.leadId, a.status, Date.parse(a.at) - now]), [
    ['AP-01', 'LD-1005', 'booked', 90 * 60000],
    ['AP-02', 'LD-1006', 'booked', 240 * 60000],
    ['AP-03', 'LD-1007', 'completed', -60 * 60000],
  ]);
  assert.deepEqual(queue('unassigned'), ['LD-1001', 'LD-1002']);
  assert.deepEqual(queue('verify'), ['LD-1010']);
  assert.deepEqual(queue('first'), ['LD-1003']);
  assert.deepEqual(queue('awaiting'), ['LD-1003']);
  assert.deepEqual(queue('due'), ['LD-1011']);
  assert.deepEqual(ids(salesLeadTabs(leads.filter(l => l.owner === 'mali'), now).todo), ['LD-1011']);
  assert.equal(lead('LD-1011').nextFollowUpAt, now - 15 * 60000);
  assert.equal(lead('LD-1011').nextTask, 'ส่งตารางผ่อน BYD SEALION 7 และยืนยันวันนัดดูรถ');

  for (const [id, actor, method, topic] of [
    ['LD-1004', 'Mali', 'line', 'จุดชาร์จที่คอนโด'],
    ['LD-1005', 'Mali', 'phone', 'พื้นที่เบาะหลัง'],
    ['LD-1006', 'Arun', 'line', 'ส่งมอบภายในเดือนนี้'],
    ['LD-1007', 'Arun', 'visit', 'เทิร์นรถคันเก่า'],
    ['LD-1011', 'Mali', 'line', 'เงินดาวน์ 15% กับ 20%'],
  ]) {
    const l = lead(id);
    const [follow, created] = l.activities;
    assert.equal(follow.key, 'follow', id);
    assert.equal(follow.at, l.createdAt + 240000, id);
    assert.equal(follow.actor, actor, id);
    assert.deepEqual(follow.values, { method, result: 'connected' }, id);
    assert.match(follow.note, /\p{Script=Thai}/u, id);
    assert.ok(follow.note.includes(l.model) && follow.note.includes(topic), id);
    assert.equal(created.key, 'created', id);
  }
  for (const [id, kind, value, contacts] of [
    ['LD-1005', 'phone', '081-555-0105', [{ kind: 'phone', value: '081-555-0105' }, { kind: 'line', value: 'ploy.ev' }]],
    ['LD-1006', 'line', 'anan.auto', [{ kind: 'line', value: 'anan.auto' }]],
    ['LD-1011', 'line', 'mint.sealion', [{ kind: 'line', value: 'mint.sealion' }]],
  ]) {
    const l = lead(id);
    assert.deepEqual([l.contactKind, l.contact, l.contacts], [kind, value, contacts], id);
  }
  const suda = lead('LD-1004');
  assert.equal(suda.contact, 'SAMPLE-004');
  assert.ok(!Object.hasOwn(suda, 'contactKind') && !Object.hasOwn(suda, 'contacts'));
});

test('LINE actions, the sales all-clear state and first-contact status use the approved copy', () => {
  const { mobileCopy } = loadSource('lib/mobile-copy.ts');
  const { dealerCopy } = loadSource('lib/dealer-copy.ts');
  for (const [lang, ...expected] of [
    ['zh', '复制 LINE ID', '已复制 LINE ID', '今日待办已清零', '查看进行中的 {n} 位客户', '等待首联'],
    ['en', 'Copy LINE ID', 'LINE ID copied', 'All caught up for today.', 'View {n} active leads', 'Awaiting first contact'],
    ['th', 'คัดลอก LINE ID', 'คัดลอก LINE ID แล้ว', 'เคลียร์งานที่ต้องทำวันนี้ครบแล้ว', 'ดูลูกค้าที่กำลังติดตาม {n} ราย', 'รอติดต่อครั้งแรก'],
  ]) {
    const copy = mobileCopy[lang];
    assert.deepEqual([copy.copyLine, copy.lineCopied, copy.todoAllClear, copy.viewActiveLeads, dealerCopy[lang].waiting], expected, lang);
  }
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
