const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const { after, test } = require('node:test');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const work = path.join(root, 'work');
fs.mkdirSync(work, { recursive: true });
const out = fs.mkdtempSync(path.join(work, 'ai-copilot-'));
after(() => fs.rmSync(out, { recursive: true, force: true }));

const emitted = new Set();
function transpileLib(file) {
  file = path.posix.normalize(file);
  if (emitted.has(file)) return;
  emitted.add(file);
  const source = fs.readFileSync(path.join(root, 'lib', file + '.ts'), 'utf8');
  const js = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 },
  }).outputText.replace(/from '(\.{1,2}\/[^']+)'/g, (_, dependency) => {
    const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), dependency));
    transpileLib(resolved);
    let relative = path.posix.relative(path.posix.dirname(file), resolved);
    if (!relative.startsWith('.')) relative = './' + relative;
    return "from '" + relative + ".js'";
  });
  const emittedFile = path.join(out, file + '.js');
  fs.mkdirSync(path.dirname(emittedFile), { recursive: true });
  fs.writeFileSync(emittedFile, js);
}
fs.writeFileSync(path.join(out, 'package.json'), '{"type":"module"}');
transpileLib('server');

const lib = file => import(path.join(out, file + '.js'));
const minute = 60_000;
const hour = 60 * minute;
const fixed = Date.parse('2026-12-13T17:05:00Z');
const sourceName = 'Jane Doe';
const thaiName = 'สมหญิง';
const repName = 'Alex Rep';

function lead(id, now = fixed, fields = {}) {
  return {
    id, name: sourceName, thai: thaiName, model: 'BYD DOLPHIN', stage: 'contacted', source: 'line',
    owner: 'rep-1', createdAt: now - hour, assignedAt: now - 50 * minute, acceptedAt: now - 45 * minute,
    firstAttemptAt: now - 35 * minute, contactedAt: now - 35 * minute, quality: 'valid', consent: true,
    duplicateOf: null, budget: '', purchaseWindow: '', nextTask: '', billing: 'na', disputeReason: '',
    frozenInvoice: null, period: '2026-12', price: 73410, contact: 'private-account',
    contacts: [{ kind: 'line', value: 'private-secondary' }], consentEvidence: 'private-consent',
    activities: [], ...fields,
  };
}
const event = (id, key, at, note, values) => ({ id, key, at, note, values, actor: repName });
const appointment = (leadId, at, status = 'booked') => ({ id: 'ap-' + leadId, leadId, at: new Date(at).toISOString(), status, note: 'private-appt' });

function state(leads = [], appointments = [], sampleMode = false) {
  return {
    sampleMode, leads, appointments, audit: [], invoices: [{ id: 'private-invoice' }],
    employees: [{ id: 'rep-1', name: repName, thai: 'อเล็กซ์', active: true }, { id: 'rep-2', name: 'Other Rep', thai: '', active: true }],
  };
}

const drafts = { drafts: [
  { angle: 'gentle', label: 'Gentle', message: 'Hi [CUSTOMER], any questions about the vehicle?' },
  { angle: 'next_step', label: 'Next step', message: 'Would you like to arrange a test drive?' },
] };
const summary = {
  summary: 'The customer asked about vehicle options.', blocker: 'Budget unclear.',
  suggestedAction: 'Confirm their budget.', coachingTh: 'ช่วยสอบถามเรื่องงบได้ไหม ขอบคุณมาก',
};
const geminiResponse = value => Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(value) }] } }] });

test('PII redaction handles Thai and international contact formats and restores the name only on the client', async () => {
  const { redactForAi, restoreCustomerName } = await lib('ai-redact');
  const aliases = [[sourceName, '[CUSTOMER]'], [thaiName, '[CUSTOMER]'], [repName, '[REP_1]'], ['อเล็กซ์', '[REP_1]']];
  const raw = 'JANE DOE / สมหญิง / alex rep / อเล็กซ์ / 081-234-5678 / ๐๙๑ ๒๓๔ ๕๖๗๘ / +66 (81) 123-4567 / +86 138 0013 8000 / +1 (415) 555-2671 / jane.doe+qa@example.invalid / LINE ID: buyer_15 / @buyer / https://line.me/ti/p/~buyer / lin.ee/Buyer / 1-2345-67890-12-3 / 1234567890123 / 1234567890';
  const redacted = redactForAi(raw, aliases);
  assert.equal(redacted, [
    '[CUSTOMER]', '[CUSTOMER]', '[REP_1]', '[REP_1]', '[PHONE]', '[PHONE]', '[PHONE]', '[PHONE]', '[PHONE]',
    '[EMAIL]', '[LINE_ID]', '[LINE_ID]', '[LINE_ID]', '[LINE_ID]', '[ID_NUMBER]', '[ID_NUMBER]', '[NUMBER]',
  ].join(' / '));
  assert.equal(redactForAi(redacted, aliases), redacted);
  assert.equal(redactForAi('National ID: 1‑2345‑67890‑12‑3'), '[ID_NUMBER]');
  assert.equal(redactForAi('081 234 5678 123456789'), '[PHONE] [NUMBER]');
  assert.equal(redactForAi('คุณสมหญิงค่ะ; Ana (QA)', [...aliases, ['Ana (QA)', '[REP_2]']]), 'คุณ[CUSTOMER]ค่ะ; [REP_2]');
  assert.equal(restoreCustomerName('คุณ[CUSTOMER]', lead('a'), 'th'), 'คุณ' + thaiName);
  assert.equal(restoreCustomerName('Hi [CUSTOMER]', lead('a'), 'en'), 'Hi ' + sourceName);
  assert.equal(restoreCustomerName('[CUSTOMER]', { name: '$&', thai: '' }, 'zh'), '$&');
  assert.equal(restoreCustomerName('Hello there', lead('a'), 'en'), 'Hello there');
});

test('draft scenario rules respect priority, 48-hour bookings, valid follow-ups and due time', async () => {
  const { detectFollowScenario } = await lib('ai-service');
  const candidate = lead('a', fixed, { firstAttemptAt: null, stage: 'tested' });
  assert.equal(detectFollowScenario(candidate, [appointment('a', fixed + 48 * hour)], fixed), 'drive_reminder');
  assert.equal(detectFollowScenario(candidate, [appointment('a', fixed + 48 * hour + 1)], fixed), 'post_drive_close');
  assert.equal(detectFollowScenario({ ...candidate, stage: 'following' }, [], fixed), 'first_contact');
  const recent = event('follow', 'follow', fixed - hour, 'Tried again');
  const undone = event('undo', 'statusCorrected', fixed, 'Correction', { correctedActivityId: recent.id });
  const previous = lead('a', fixed, { firstAttemptAt: fixed - 25 * hour, activities: [undone, recent] });
  assert.equal(detectFollowScenario(previous, [], fixed), 'post_quote_nudge');
  assert.equal(detectFollowScenario({ ...previous, activities: [recent] }, [], fixed), 'general_followup');
  assert.equal(detectFollowScenario({ ...previous, activities: [recent], nextFollowUpAt: fixed }, [], fixed), 'post_quote_nudge');
});

test('ICT anomalies exclude corrected and closed activity and constrain refs to the exact category', async () => {
  const { scanDailyAnomalies, anonymizeBrief, filterBriefItems } = await lib('ai-brief');
  const skipped = lead('closed', fixed, { stage: 'delivered', nextFollowUpAt: fixed - hour });
  const unaccepted = lead('late', fixed, { acceptedAt: null, firstAttemptAt: null });
  const accepted = lead('awaiting-follow', fixed, { firstAttemptAt: fixed - 20 * minute, contactedAt: null,
    activities: [event('undo', 'statusCorrected', fixed, '', { correctedActivityId: 'attempt' }),
      event('attempt', 'follow', fixed - 20 * minute, 'Reversed')],
  });
  const silent = lead('silent', fixed, { stage: 'tested', createdAt: fixed - 80 * hour,
    assignedAt: fixed - 75 * hour, acceptedAt: fixed - 74 * hour, firstAttemptAt: fixed - 73 * hour, contactedAt: null,
    activities: [event('undo', 'statusCorrected', fixed, '', { correctedActivityId: 'order' }),
      event('order', 'ordered', fixed - hour), event('test', 'tested', fixed - 50 * hour)],
  });
  const reversedDrive = { ...silent, id: 'reversed-drive', stage: 'scheduled', activities: [
    event('undo2', 'statusCorrected', fixed, '', { correctedActivityId: 'test2' }),
    event('test2', 'tested', fixed - 50 * hour),
  ] };
  const overdue = lead('due', fixed, { nextFollowUpAt: fixed });
  const stalled = lead('stalled', fixed - 6 * 24 * hour);
  const newLead = lead('new', fixed, { stage: 'new', owner: null });
  const pool = scanDailyAnomalies(state(
    [skipped, unaccepted, accepted, silent, reversedDrive, overdue, stalled, newLead],
    [appointment('silent', fixed - 52 * hour, 'completed'), appointment('reversed-drive', fixed - 52 * hour, 'completed')],
  ), fixed);
  assert.equal(pool.day, '2026-12-14');
  assert.deepEqual(pool.unacceptedOverdue.map(l => l.leadId), ['late', 'awaiting-follow']);
  assert.deepEqual(pool.postDriveSilent.map(l => l.leadId), ['silent']);
  assert.deepEqual(pool.overdueFollowup.map(l => l.leadId), ['stalled', 'due']);
  assert.equal(pool.unassignedPending, 1);
  const refs = anonymizeBrief(pool);
  assert.doesNotMatch(JSON.stringify(refs.context), /"late"|"silent"|rep-1|Jane Doe/);
  const speed = { category: 'speed', priority: 'high', title: 'First contact overdue', action: 'Check with the rep' };
  assert.deepEqual(filterBriefItems([
    { ...speed, leadRefs: ['L999', 'l1', 'L3', 'L1', 'L1'] },
    { ...speed, title: 'Ask about L25', leadRefs: ['L2'] },
    { ...speed, leadRefs: ['L0'] },
  ], refs), [{ ...speed, leadIds: ['late'] }]);
});

test('Gemini and OpenAI-compatible JSON adapters validate shape and redact failures', async () => {
  const { aiConfig, generateAiJson } = await lib('ai-client');
  const env = { MCAR_AI_API_KEY: 'fixture-key', MCAR_AI_MODEL: 'model/id', MCAR_AI_BASE_URL: 'https://mock.invalid/v1/' };
  const config = aiConfig(env);
  const validate = value => typeof value?.answer === 'string' ? value : undefined;
  const answer = { answer: 'OK' };
  assert.deepEqual(await generateAiJson(config, 'schema', { safe: 1 }, validate, async (url, options) => {
    assert.equal(url, 'https://mock.invalid/v1/models/model%2Fid:generateContent');
    assert.equal(options.headers['x-goog-api-key'], 'fixture-key');
    assert.deepEqual(JSON.parse(options.body).generationConfig, { responseMimeType: 'application/json', temperature: 0.4 });
    return geminiResponse(answer);
  }), answer);
  const openai = aiConfig({ ...env, MCAR_AI_PROVIDER: 'openai_compat' });
  assert.deepEqual(await generateAiJson(openai, 'schema', {}, validate, async (url, options) => {
    assert.equal(url, 'https://mock.invalid/v1/chat/completions');
    assert.equal(options.headers.Authorization, 'Bearer fixture-key');
    assert.deepEqual(JSON.parse(options.body).response_format, { type: 'json_object' });
    return Response.json({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(answer) } }] });
  }), answer);
  const unavailable = { code: 'AI_UNAVAILABLE', status: 503 };
  await assert.rejects(generateAiJson(config, '', {}, validate, async () => geminiResponse({ answer: 42 })), unavailable);
  await assert.rejects(generateAiJson(openai, '', {}, validate, async () =>
    Response.json({ choices: [{ message: { content: '```json\n{}\n```' } }] })), unavailable);
  await assert.rejects(generateAiJson(config, '', {}, validate, async () => new Response('invalid JSON')), unavailable);
  let signal;
  await assert.rejects(generateAiJson({ ...config, timeoutMs: 5 }, '', {}, validate, async (_, options) => {
    signal = options.signal;
    return new Promise(() => {});
  }), unavailable);
  assert.equal(signal.aborted, true);
});

test('AI routes enforce scope, preserve safe defaults, and use SQLite cache and atomic ICT quota', async t => {
  const now = Date.now();
  const origin = 'https://mcar.example.invalid';
  const sha = value => createHash('sha256').update(value).digest('hex');
  const sqlite = path.join(out, 'fixture.sqlite');
  const settings = ['CRM_DATABASE_URL', 'CRM_DATABASE_AUTH_TOKEN', 'TURSO_AUTH_TOKEN', 'VERCEL', 'MCAR_AI_PROVIDER',
    'MCAR_AI_API_KEY', 'MCAR_AI_BASE_URL', 'MCAR_AI_MODEL', 'MCAR_AI_DAILY_LIMIT', 'MCAR_AI_TIMEOUT_MS'];
  const previous = Object.fromEntries(settings.map(key => [key, process.env[key]]));
  const oldFetch = globalThis.fetch;
  for (const key of settings) delete process.env[key];
  process.env.CRM_DATABASE_URL = 'file:' + sqlite;
  const sql = new DatabaseSync(sqlite);
  t.after(() => {
    sql.close();
    globalThis.fetch = oldFetch;
    for (const key of settings) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  });
  for (const file of fs.readdirSync('drizzle').filter(file => file.endsWith('.sql')).sort()) {
    sql.exec(fs.readFileSync('drizzle/' + file, 'utf8'));
  }
  const { handle } = await lib('server');
  const alice = lead('alice', now, {
    budget: 'Jane Doe 081-234-5678', nextTask: 'Call Alex Rep', model: 'BYD DOLPHIN',
    intake: { id: 'intake-private', kind: 'manual', raw: 'private-source-text', note: 'Request from สมหญิง' },
    activities: [
      event('a', 'follow', now - minute, 'email jane@example.invalid or @alice'),
      event('b', 'follow', now - 2 * minute, 'ID 1-2345-67890-12-3 and Alex Rep'),
      event('c', 'follow', now - 3 * minute, 'a'.repeat(320) + '+66 81 234 5678'),
      event('d', 'follow', now - 4 * minute, 'stale-note'),
    ],
  });
  const bob = lead('bob', now, { owner: 'rep-2', acceptedAt: null, firstAttemptAt: null });
  const closed = lead('closed', now, { stage: 'lost' });
  const healthyData = state([alice, closed]);
  const setState = (data, workspace = 'primary') => sql.prepare('UPDATE crm_workspaces SET data=? WHERE id=?')
    .run(JSON.stringify(data), workspace);
  for (const workspace of ['primary', 'other']) {
    sql.prepare('INSERT INTO crm_workspaces(id,name,owner_user_id,revision,data,created_at,updated_at) VALUES(?,?,?,?,?,?,?)')
      .run(workspace, 'Showroom', 'manager-' + workspace, 1, JSON.stringify(healthyData), now, now);
  }
  function actor(userId, role, employeeId, workspace = 'primary') {
    const token = sha(userId);
    const email = userId + '@example.invalid';
    sql.prepare('INSERT INTO crm_members(user_id,workspace_id,role,employee_id,name,email,locale,active,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
      .run(userId, workspace, role, employeeId, role === 'manager' ? 'Manager Name' : repName, email, 'en', 1, now);
    sql.prepare('INSERT INTO crm_auth_accounts(id,email,name,member_user_id,created_at) VALUES(?,?,?,?,?)').run(userId, email, userId, userId, now);
    sql.prepare('INSERT INTO crm_auth_sessions(token_hash,account_id,expires_at,created_at) VALUES(?,?,?,?)')
      .run(sha(token), userId, now + hour, now);
    return '__Host-mcar_session=' + token;
  }
  const manager = actor('manager-primary', 'manager', null);
  const sales = actor('sales', 'sales', 'rep-1');
  const other = actor('manager-other', 'manager', null, 'other');
  async function api(route, body, cookie = manager, headers = {}) {
    const method = body === undefined ? 'GET' : 'POST';
    const response = await handle(new Request(origin + '/api/' + route, {
      method, headers: { Origin: origin, 'Content-Type': 'application/json', cookie, ...headers },
      ...(method === 'POST' ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
    }), route.split('?')[0]);
    return [response.status, await response.json(), ...(route === 'trial-view' ? [response.headers.get('set-cookie')] : [])];
  }
  const draft = 'ai/follow-draft', summarize = 'ai/lead-summary', brief = 'ai/daily-brief';
  const forbidden = [403, { error: 'FORBIDDEN' }], leadId = { leadId: 'alice' };
  setState(state([alice, bob, closed]));

  assert.deepEqual(await api(summarize, leadId, sales), forbidden);
  assert.deepEqual(await api(brief, {}, sales), forbidden);
  assert.deepEqual(await api(brief + '?locale=th', undefined, sales), forbidden);
  assert.deepEqual(await api(draft, { leadId: 'bob' }, sales), [404, { error: 'NOT_FOUND' }]);
  assert.deepEqual(await api(draft, { leadId: 'closed' }, sales), [409, { error: 'LEAD_CLOSED' }]);
  for (const [route, body] of [[draft, leadId], [summarize, leadId], [brief, {}]]) {
    assert.deepEqual(await api(route, body, manager, { Origin: 'https://foreign.invalid' }), [403, { error: 'ORIGIN_REJECTED' }]);
    assert.deepEqual(await api(route, body, manager, { 'Content-Type': 'application/jsonx' }), [415, { error: 'BAD_INPUT' }]);
    assert.deepEqual(await api(route, { ...body, extra: true }), [400, { error: 'BAD_INPUT' }]);
    assert.deepEqual(await api(route, { ...body, refresh: 'x'.repeat(1200) }), [413, { error: 'BAD_INPUT' }]);
  }
  assert.equal((await api(draft, { ...leadId, targetLang: 'fr' }))[0], 400);
  assert.equal((await api(draft, { ...leadId, politeParticle: null }))[0], 400);
  assert.equal((await api(draft, '[]'))[0], 400);
  assert.equal((await api('state'))[1].aiEnabled, false);
  assert.deepEqual(await api(draft, leadId, sales), [503, { error: 'AI_NOT_CONFIGURED' }]);
  assert.deepEqual(await api(summarize, leadId), [503, { error: 'AI_NOT_CONFIGURED' }]);
  assert.deepEqual(await api(brief, {}), [503, { error: 'AI_NOT_CONFIGURED' }]);

  const declined={...alice,activities:[event('declined','follow',now,'不要再联系我'),...alice.activities]};
  setState(state([declined,bob,closed]));
  assert.equal((await api(draft,leadId,sales))[0],409);
  assert.equal((await api(summarize,leadId,manager))[0],409);
  setState(state([alice,bob,closed]));
  const calls = [];
  globalThis.fetch = async (url, options) => {
    const context = JSON.parse(JSON.parse(options.body).contents[0].parts[0].text);
    calls.push(context);
    if (context.customerToken) return geminiResponse(drafts);
    if (context.intakeNote) return geminiResponse(summary);
    return geminiResponse({ headline: 'Follow-up needed', items: [{
      category: 'speed', priority: 'high', title: 'A lead needs a first contact',
      action: 'Check who is available', leadRefs: ['L1', 'L999', 'l1'],
    }] });
  };

  setState(state([alice, bob, closed], [], true));
  assert.equal((await api('session'))[1].aiEnabled, true);
  for (const locale of ['th', 'en', 'zh']) {
    const [status, result] = await api(draft, { ...leadId, targetLang: locale, politeParticle: 'kha' }, sales, { 'Accept-Language': locale });
    assert.equal(status, 200);
    assert.equal(result.demoPreview, true);
    assert.equal(result.cached, false);
    assert.equal(result.drafts.length, 2);
    const [refreshStatus, refreshed] = await api(draft, { ...leadId, targetLang: locale, politeParticle: 'kha', refresh: true }, sales, { 'Accept-Language': locale });
    assert.equal(refreshStatus, 200);
    assert.deepEqual(refreshed.drafts, result.drafts);
    assert.equal((await api(summarize, { ...leadId, locale }))[1].demoPreview, true);
    assert.equal((await api(brief, { locale }))[1].demoPreview, true);
  }
  assert.equal(calls.length, 0);
  assert.equal(sql.prepare('SELECT count(*) AS n FROM crm_ai_usage').get().n, 0);
  const [trialStatus, trial, trialCookie] = await api('trial-view', { employeeId: 'rep-1' });
  assert.equal(trialStatus, 200);
  assert.equal(trial.ok, true);
  const preview = manager + '; ' + trialCookie.split(';')[0];
  assert.equal((await api('session', undefined, preview))[1].viewer.isTest, true);
  assert.deepEqual(await api(summarize, leadId, preview), forbidden);
  assert.deepEqual(await api(brief, {}, preview), forbidden);
  assert.deepEqual(await api(draft, { leadId: 'bob' }, preview), [404, { error: 'NOT_FOUND' }]);
  assert.equal((await api(draft, leadId, preview))[1].demoPreview, true);
  assert.deepEqual(await api('mutate', {}, preview), [403, { error: 'READ_ONLY_VIEW' }]);

  process.env.MCAR_AI_API_KEY = 'fixture-live-key';
  process.env.MCAR_AI_DAILY_LIMIT = '5';
  setState(healthyData);
  const session = (await api('session'))[1];
  assert.equal(session.aiEnabled, true);
  assert.doesNotMatch(JSON.stringify(session), /fixture-live-key|gemini-3\.5-flash-lite/);
  assert.deepEqual(await api(brief + '?locale=en'), [200, null]);
  const [healthyStatus, healthy] = await api(brief, {});
  assert.equal(healthyStatus, 200);
  assert.equal(healthy.healthy, true);
  assert.deepEqual(healthy.items, []);
  assert.equal(calls.length, 0);
  assert.equal((await api(brief + '?locale=en'))[1].cached, true);
  const [emptyStatus, empty] = await api(summarize, { leadId: 'closed' });
  assert.equal(emptyStatus, 200);
  assert.equal(empty.coachingTh, '');
  assert.equal(calls.length, 0);

  const [draftStatus, generated] = await api(draft, leadId, sales);
  assert.equal(draftStatus, 200);
  assert.equal(generated.cached, false);
  assert.equal(generated.remainingToday, 4);
  assert.deepEqual(generated.drafts, drafts.drafts);
  const hit = (await api(draft, leadId, sales))[1];
  assert.equal(hit.cached, true);
  assert.equal(hit.remainingToday, 4);
  const refreshed = (await api(draft, { ...leadId, refresh: true }, sales))[1];
  assert.equal(refreshed.cached, false);
  assert.equal(refreshed.remainingToday, 3);
  assert.equal((await api(summarize, leadId))[1].remainingToday, 2);
  setState(state([alice, bob, closed]));
  const [briefStatus, briefing] = await api(brief, {});
  assert.equal(briefStatus, 200);
  assert.deepEqual(briefing.items[0].leadIds, ['bob']);
  assert.equal(briefing.remainingToday, 1);
  assert.equal(calls.length, 4);
  const external = JSON.stringify(calls);
  for (const privateValue of [sourceName, thaiName, repName, 'jane@example.invalid', '@alice', '1-2345-67890-12-3',
    '081-234-5678', 'private-account', 'private-secondary', 'private-consent', '73410', 'private-invoice',
    'sales@example.invalid', 'private-source-text', 'fixture-live-key']) {
    assert.ok(!external.includes(privateValue), 'External requests omit ' + privateValue);
  }
  assert.match(external, /\[CUSTOMER\].*\[PHONE\].*\[REP_1\]/);
  assert.deepEqual(calls[0].recentNotes.map(note => note.length <= 300), [true, true, true]);
  assert.ok(!calls[0].recentNotes.includes('stale-note'));
  assert.deepEqual(Object.keys(calls[3].candidates), ['speed', 'post_drive', 'overdue', 'unassigned']);
  assert.doesNotMatch(JSON.stringify(calls[3]), /bob|rep-2/);

  const raced = await Promise.all(Array.from({ length: 4 }, () => api(draft, { ...leadId, refresh: true }, sales)));
  assert.deepEqual(raced.map(([status]) => status).sort(), [200, 429, 429, 429]);
  for (const [status, body] of raced) if (status === 429) assert.deepEqual(body, { error: 'AI_QUOTA_EXCEEDED' });
  assert.equal(calls.length, 5);
  assert.equal((await api(draft, leadId, sales))[1].cached, true);
  const [isolatedStatus, isolated] = await api(draft, leadId, other);
  assert.equal(isolatedStatus, 200);
  assert.equal(isolated.cached, false);
  assert.equal(isolated.remainingToday, 4);
  const { thaiDay } = await lib('form-draft');
  assert.deepEqual({ ...sql.prepare("SELECT day,count FROM crm_ai_usage WHERE workspace_id='primary'").get() },
    { day: thaiDay(now), count: 5 });

  // Cached results stay available at the daily limit and expire at their own TTLs.
  const { createAiService } = await lib('ai-service');
  const { getDatabase } = await lib('database');
  const scope = { db: getDatabase(), workspaceId: 'primary', data: state([alice, bob, closed]), locale: 'en' };
  const cache = sql.prepare("SELECT kind,created_at,expires_at FROM crm_ai_cache WHERE workspace_id='primary'").all();
  for (const kind of [draft, summarize, brief].map(route => route.slice(3))) {
    const ttl = { 'follow-draft': 6 * hour, 'lead-summary': 24 * hour, 'daily-brief': hour / 2 }[kind];
    assert.ok(cache.some(row => row.kind === kind && row.expires_at - row.created_at === ttl));
  }
  assert.equal(await createAiService({ ...scope, now: now + hour }).dailyBrief({}, true), null);
  const tomorrow = await createAiService({ ...scope, now: now + 24 * hour }).followDraft(alice, leadId);
  assert.equal(tomorrow.cached, false);
  assert.equal(tomorrow.remainingToday, 4);

  const desk='ai/sales-plan', safe={signals:[['family','monthly']],trace:['unsure','family','finance']};
  assert.equal((await api(desk,safe,preview))[0],403);
  assert.equal((await api(desk,{...safe,text:'untrusted'}))[0],400);
  assert.equal((await api(desk,{...safe,trace:['real name']}))[0],400);
  assert.equal((await api(desk,{...safe,signals:[['phone']]}))[0],400);
  assert.equal((await api(desk,{...safe,leadId:'bob'},sales))[0],400);
  assert.equal((await api(desk,safe,sales,{Origin:'https://foreign.invalid'}))[0],403);
  assert.equal((await api(desk,safe,sales))[0],429);
  process.env.MCAR_AI_DAILY_LIMIT='6';
  let upstream=0;
  globalThis.fetch=async(url,options)=>{
    upstream++;
    assert.deepEqual(JSON.parse(JSON.parse(options.body).contents[0].parts[0].text),safe);
    return geminiResponse({items:[{intent:'warm',focus:'monthly',invented:'drop me'}]});
  };
  const [status,plan]=await api(desk,safe,sales);
  assert.equal(status,200);
  assert.deepEqual(plan.items,[{intent:'warm',focus:'monthly'}]);
  assert.equal((await api(desk,safe,manager))[1].cached,true);
  assert.equal(upstream,1);
  assert.equal((await api(desk,safe,other))[1].cached,false);
  assert.equal(upstream,2);
});

test('copilot and follow-up form render their localized entry points without a browser', async () => {
  const { loadSource, renderScreen } = require('./render-screen.cjs');
  const { LeadDraftPanel, ManagerLeadSummary, ManagerDailyBriefCard } = loadSource('app/ai-copilot.tsx');
  const { FollowFields } = loadSource('app/mobile-fields.tsx');
  const { aiCopy } = await lib('ai-copy');
  const customer = lead('rendered');
  for (const lang of ['th', 'en', 'zh']) {
    const copy = aiCopy[lang];
    const props = { lang, lead: customer, onToast() {} };
    const draft = renderScreen(LeadDraftPanel, { ...props, followDisabled: true, unacceptedHint: copy.acceptToFillHint, onUse() {} });
    assert.ok(draft.includes(copy.draftBtn));
    assert.ok(draft.includes(`<label class="ai-lang-field"><span>${copy.replyLangLabel}</span><select`));
    assert.ok(draft.includes(`>${copy.targetLangs.th}</option>`));
    assert.ok(draft.includes(`<span>${copy.particleLabel}</span>`));
    assert.ok(!draft.includes(copy.acceptToFillHint));
    const noNotes = renderScreen(ManagerLeadSummary, props);
    assert.ok(noNotes.includes(copy.summaryEmpty));
    assert.ok(!noNotes.includes(copy.summaryBtn));
    assert.ok(renderScreen(ManagerDailyBriefCard, { lang, leads: [customer], onSelect() {} }).includes(copy.briefBtn));
    assert.match(renderScreen(FollowFields, { ...props, scope: 'qa', initialNote: 'Prefilled from AI' }),
      /<textarea[^>]*name="note"[^>]*>Prefilled from AI<\/textarea>/);
  }
});
