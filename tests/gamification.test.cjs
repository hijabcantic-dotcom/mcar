const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { after, test } = require('node:test');

const root = path.resolve(__dirname, '..');
const out = fs.mkdtempSync(path.join(root, '.gamification-test-'));
after(() => fs.rmSync(out, { recursive: true, force: true }));

for (const file of ['gamification', 'gamification-copy', 'recognition-card', 'business', 'customer-edit', 'dealer-workflow', 'form-draft', 'intake-shared']) {
  const source = fs.readFileSync(path.join(root, 'lib', file + '.ts'), 'utf8');
  const js = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 },
  }).outputText;
  fs.writeFileSync(path.join(out, file + '.js'), js.replace(/from '(\.\/[^']+)'/g, "from '$1.js'"));
}
const logic = import(path.join(out, 'gamification.js'));
const business = import(path.join(out, 'business.js'));
const cards = import(path.join(out, 'recognition-card.js'));

const minute = 60_000;
const now = Date.parse('2026-12-09T04:00:00Z');
const monday = Date.parse('2026-12-06T18:00:00Z');
const manager = { userId: 'manager', name: 'Manager', employeeId: null, role: 'manager', realRole: 'manager', isTest: false };
const sales = { userId: 'seller', name: 'Sales', employeeId: 'rep-1', role: 'sales', realRole: 'sales', isTest: false };
const activity = (id, key, at, note, values) => ({ id, key, at, note, values, actor: 'Sales' });
function employee(n, active = true) {
  return { id: 'rep-' + n, name: 'Salesperson ' + n, thai: 'เซลส์ ' + n, active };
}
function state(leads = [], appointments = [], employees = [employee(1)]) {
  return { sampleMode: false, leads, appointments, employees, invoices: [], audit: [] };
}
function lead(id, owner = sales.employeeId, assignedAt = now - 60 * minute, response = 5) {
  return {
    id, owner, name: 'Customer name for ' + id, thai: 'ลูกค้า ' + id, model: 'Customer vehicle',
    contact: '+66 88 123 4567', contacts: [{ kind: 'phone', value: '0891234567' }], price: 987654321,
    source: 'line', stage: 'contacted', createdAt: assignedAt - minute, assignedAt,
    acceptedAt: assignedAt + minute, firstAttemptAt: assignedAt + response * minute,
    contactedAt: null, quality: 'valid', billing: 'na', consent: true, duplicateOf: null,
    budget: '', purchaseWindow: '', nextTask: '', disputeReason: '', frozenInvoice: null, period: '2026-12',
    activities: [],
  };
}

test('ICT day and inclusive Monday–Sunday week boundaries', async () => {
  const { thaiDay, thaiWeekBounds } = await logic;
  assert.equal(thaiDay(monday), '2026-12-07');
  assert.deepEqual(thaiWeekBounds(monday), {
    weekStart: '2026-12-07', weekEnd: '2026-12-13',
    weekStartMs: Date.parse('2026-12-06T17:00:00Z'), weekEndMs: Date.parse('2026-12-13T16:59:59.999Z'),
  });
  const midnight = monday - 60 * minute;
  assert.equal(thaiDay(midnight - 1), '2026-12-06');
  assert.equal(thaiWeekBounds(midnight - 1).weekEndMs, midnight - 1);
  assert.equal(thaiWeekBounds(midnight).weekStartMs, midnight);
});

test('acceptance alone, pre-assignment timestamps and reverted first follow-ups earn no speed credit', async () => {
  const { buildShowroomRecognition, computeSpeedStreak } = await logic;
  const acceptedOnly = { ...lead('accept-only'), firstAttemptAt: null };
  const reversed = lead('reversed');
  reversed.activities = [
    activity('undo', 'statusCorrected', now, 'Undo', { correctedActivityId: 'first' }),
    activity('first', 'follow', reversed.firstAttemptAt, 'Made contact'),
  ];
  const data = state([acceptedOnly, lead('early', sales.employeeId, now - 60 * minute, -1), reversed]);
  assert.deepEqual(buildShowroomRecognition(data, sales, now).boards.speed, []);
  assert.deepEqual(computeSpeedStreak(data, sales.employeeId, now), {
    streakDays: 0, todayFastCount: 0, todayAssignedCount: 3, todayInProgress: false,
  });
});

test('the ring counts verified tasks once per lead and excludes blank and reverted notes', async () => {
  const { computeSalesDailyRing } = await logic;
  const { mutate } = await business;
  const followed = lead('followed');
  followed.activities = [3, 2, 1].map(n => activity('follow-' + n, 'follow', now - n * minute, 'Made contact'));
  const waiting = { ...lead('waiting'), acceptedAt: null, firstAttemptAt: null, stage: 'assigned' };
  const due = { ...lead('due'), nextFollowUpAt: now + 60 * minute, activities: [
    activity('undo', 'statusCorrected', now, 'Undo', { correctedActivityId: 'reverted' }),
    activity('reverted', 'follow', now - minute, 'Reverted'), activity('blank', 'follow', now - minute, '  '),
  ] };
  const booked = { id: 'drive-booked', leadId: followed.id, at: new Date(now + minute).toISOString(), note: 'Booking note', status: 'booked' };
  const cancelled = { ...booked, id: 'drive-cancelled', leadId: due.id };
  const data = state([followed, waiting, due], [booked, cancelled]);
  mutate(data, sales, 'appt.cancel', { id: cancelled.id, reason: 'Customer rescheduled' }, now);
  assert.deepEqual(computeSalesDailyRing(data, sales.employeeId, now), {
    day: '2026-12-09', tasks: { accept: { done: 2, pending: 1 }, follow: { done: 1, pending: 1 }, drive: { done: 1, pending: 1 } },
    totalDone: 4, totalPending: 3, ringPct: 57, status: 'in_progress',
  });
  const midnight = Date.parse('2026-12-08T17:00:00Z');
  followed.assignedAt = midnight - 60 * minute;
  followed.activities = [
    activity('repeat', 'follow', midnight + 4 * minute, 'Repeat'),
    activity('first', 'follow', midnight - 5 * minute, 'Made contact'),
  ];
  assert.equal(computeSalesDailyRing(state([followed]), sales.employeeId, now).tasks.follow.done, 0);
  followed.assignedAt = midnight;
  assert.equal(computeSalesDailyRing(state([followed]), sales.employeeId, now).tasks.follow.done, 1);
});

test('idle and cleared are distinct and unowned appointments do not count', async () => {
  const { computeSalesDailyRing } = await logic;
  const unowned = lead('other-rep', 'rep-2');
  const idle = computeSalesDailyRing(state([unowned], [{
    id: 'other-drive', leadId: unowned.id, status: 'arrived', at: new Date(now).toISOString(), note: '',
  }]), sales.employeeId, now);
  assert.equal(idle.status, 'idle');
  assert.equal(idle.ringPct, 0);
  assert.equal(idle.totalPending, 0);
  assert.equal(idle.totalDone, 0);
  const cleared = computeSalesDailyRing(state([lead('cleared')]), sales.employeeId, now);
  assert.equal(cleared.status, 'cleared');
  assert.equal(cleared.ringPct, 100);
});

test('a status correction removes closing credit while a valid order and delivery count once', async () => {
  const { buildShowroomRecognition } = await logic;
  const { mutate } = await business;
  const reversed = { ...lead('closing-reversed'), contactedAt: now - 20 * minute };
  const closed = { ...lead('closed', 'rep-2', monday), stage: 'delivered', activities: [
    activity('delivery', 'delivered', now - minute), activity('order', 'ordered', now - 2 * minute),
  ] };
  const data = state([reversed, closed], [], [employee(1), employee(2)]);
  mutate(data, sales, 'order', { id: reversed.id, confirmed: true }, now - minute);
  mutate(data, manager, 'status.correct', { id: reversed.id, eventId: reversed.statusCorrection.activityId, reason: 'Corrected' }, now);
  assert.deepEqual(buildShowroomRecognition(data, manager, now).boards.deals.map(e => [e.employeeId, e.count]), [['rep-2', 1]]);
});

test('weekly drive credit uses activity time, deduplicates lifecycle events and respects reversals', async () => {
  const { buildShowroomRecognition } = await logic;
  const { mutate } = await business;
  const visited = { ...lead('drive-visit', sales.employeeId, monday - 120 * minute), contactedAt: monday - 90 * minute };
  const other = lead('drive-cancel', 'rep-2', monday);
  const data = state([visited, other], [], [employee(1), employee(2)]);
  const at = new Date(now + 8 * 24 * 60 * minute).toISOString();
  mutate(data, sales, 'book', { id: visited.id, at }, monday - 90 * minute);
  const id = data.appointments[0].id;
  mutate(data, sales, 'appt.arrive', { id }, now - 3 * minute);
  assert.equal(buildShowroomRecognition(data, manager, now).boards.drives[0].count, 1);
  mutate(data, manager, 'status.correct', { id: visited.id, eventId: visited.statusCorrection.activityId, reason: 'Wrong appointment' }, now - 2 * minute);
  assert.deepEqual(buildShowroomRecognition(data, manager, now).boards.drives, []);
  mutate(data, sales, 'appt.arrive', { id }, now - minute);
  mutate(data, sales, 'appt.complete', { id, confirmed: true }, now);
  const otherSales = { ...sales, employeeId: other.owner };
  mutate(data, otherSales, 'book', { id: other.id, at }, now - minute);
  mutate(data, otherSales, 'appt.cancel', { id: data.appointments[1].id, reason: 'Customer request' }, now);
  assert.deepEqual(buildShowroomRecognition(data, manager, now).boards.drives.map(e => [e.employeeId, e.count]), [['rep-1', 1]]);
});

test('off-days do not break streaks and grace holds the preceding active streak', async () => {
  const { computeSpeedStreak } = await logic;
  const fast = lead('wednesday', sales.employeeId, now - 15 * minute, 15);
  const data = state([lead('monday', sales.employeeId, monday), fast]);
  assert.equal(computeSpeedStreak(data, sales.employeeId, now).streakDays, 2);
  data.leads.push({ ...lead('in-grace', sales.employeeId, now - 15 * minute), firstAttemptAt: null });
  assert.deepEqual(computeSpeedStreak(data, sales.employeeId, now), {
    streakDays: 1, todayFastCount: 1, todayAssignedCount: 2, todayInProgress: true,
  });
  assert.equal(computeSpeedStreak(data, sales.employeeId, now + 1).streakDays, 0);
  const old = lead('30-days-ago', sales.employeeId, now - 30 * 24 * 60 * minute);
  assert.equal(computeSpeedStreak(state([old]), sales.employeeId, now).streakDays, 0);
});

test('full-workspace Top 3 survives sales projection, excludes zeros and is strictly allowlisted', async () => {
  const { buildShowroomRecognition } = await logic;
  const { projectState } = await business;
  const { buildTop3CardData, buildDailyClearCardData, buildDailyClearCardFilename, buildTop3CardFilename } = await cards;
  const employees = [1, 2, 3, 4, 5, 6, 7].map(n => employee(n, n !== 7));
  const leads = [1, 2, 3, 4, 5, 7].map(n => {
    const item = lead('private-lead-' + n, 'rep-' + n, monday, n === 7 ? 1 : 7 - n);
    item.activities = [activity('order-' + n, 'ordered', now - minute),
      activity('book-' + n, 'booked', now - 2 * minute)];
    return item;
  });
  const appointments = leads.map((l, i) => ({
    id: 'private-drive-' + i, leadId: l.id, at: new Date(now + minute).toISOString(), status: 'booked', note: 'Private note',
  }));
  const fullData = state(leads, appointments, employees);
  const actor = { ...sales, employeeId: 'rep-5' };
  const recognition = buildShowroomRecognition(fullData, actor, now);
  const session = {
    data: projectState(fullData, actor), recognition, revision: 1,
    workspace: { id: 'primary', name: 'Fixture showroom' },
    viewer: { ...actor, locale: 'th', email: 'sales@example.invalid' },
  };
  assert.equal(session.data.leads.length, 1);
  assert.equal(session.data.leads[0].owner, actor.employeeId);
  assert.deepEqual(recognition.boards.speed.map(e => e.employeeId), ['rep-5', 'rep-4', 'rep-3']);
  assert.ok(recognition.boards.speed[0].isSelf);
  const preview = { ...actor, realRole: 'manager', isTest: true };
  assert.deepEqual(buildShowroomRecognition(fullData, preview, now), recognition);
  assert.deepEqual(projectState(fullData, preview), session.data);

  for (const [metric, entries] of Object.entries(session.recognition.boards)) {
    assert.equal(entries.length, 3);
    for (const entry of entries) {
      assert.ok(entry.count >= 1);
      assert.ok(!['rep-6', 'rep-7'].includes(entry.employeeId));
      assert.deepEqual(Object.keys(entry).sort(), [
        'count', 'employeeId', 'isSelf', ...(metric === 'speed' ? ['medianResponseMin'] : []), 'name', 'thai',
      ]);
    }
  }
  assert.equal(buildShowroomRecognition(state([leads[0]], [], employees), actor, now).boards.speed.length, 1);
  assert.deepEqual(Object.keys(session.recognition).sort(), ['boards', 'weekEnd', 'weekStart']);
  const serialized = JSON.stringify(session.recognition);
  const topCard = buildTop3CardData('th', session.workspace.name, recognition, 'speed');
  assert.equal(topCard.rows[0].name, 'เซลส์ 5');
  const dailyCard = buildDailyClearCardData('en', 'Sales', { day: '2026-12-09', totalDone: 1 }, { streakDays: 1 });
  for (const json of [serialized, JSON.stringify(topCard), JSON.stringify(dailyCard)]) {
    assert.doesNotMatch(json, /contact|price|private-lead|private-drive|987654321|0891234567|Customer name|ลูกค้า private-lead|Private note|\+66 88 123 4567/);
  }
  assert.equal(buildDailyClearCardFilename('../unsafe'), 'mcar-lead-daily-clear.png');
  assert.equal(buildTop3CardFilename('speed', recognition.weekStart), 'mcar-lead-top3-speed-2026-12-07.png');
});
