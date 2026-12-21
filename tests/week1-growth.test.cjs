const ready = (async () => {
  const [assert, fs, os, path, testModule, { default: ts }] = await Promise.all([
    import('node:assert/strict'), import('node:fs'), import('node:os'), import('node:path'),
    import('node:test'), import('typescript'),
  ]);
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'mcar-growth-'));
  testModule.after(() => fs.rmSync(out, { recursive: true, force: true }));

  for (const file of [
    'demo-state', 'demo-copy', 'intake-shared', 'inquiry-notify', 'loan-quote-card', 'loan-calculator-math', 'loan-calculator-copy',
    'seo', 'site-config', 'calculator-copy', 'pdpa-template-copy', 'guide-copy', 'recruitment-copy', 'pricing-config', 'pricing-copy', 'refund-copy', 'site-copy',
    'loan-model-copy', 'margin-calculator-copy', 'transfer-fee-copy', 'script-templates-copy',
  ]) {
    const source = fs.readFileSync(path.join(__dirname, '..', 'lib', file + '.ts'), 'utf8');
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 },
    });
    fs.writeFileSync(path.join(out, file + '.mjs'), outputText.replace(/from '(\.\/[^']+)'/g, "from '$1.mjs'"));
  }
  const [demo, { demoCopy }, loan, card, notify, seo] = await Promise.all(
    ['demo-state', 'demo-copy', 'loan-calculator-math', 'loan-quote-card', 'inquiry-notify', 'seo']
      .map((file) => import(path.join(out, file + '.mjs'))),
  );
  return { assert, test: testModule.test, demo, demoCopy, loan, card, notify, seo };
})();

void ready.then(({ assert, test, demo, demoCopy, loan, card, notify, seo }) => {
  test('demo models and Bangkok statement period are seeded consistently', () => {
    const period = demo.demoMonth(new Date('2026-11-30T17:00:00.000Z'));
    const state = demo.createDemoState(period);
    assert.equal(period, '2026-12');
    assert.deepEqual(state.leads.map((lead) => lead.model), demo.demoModels);
    assert.deepEqual(demo.managerDemoKpis(state), { total: 5, unassigned: 1, booked: 1, delivered: 1 });
    assert.deepEqual(demo.demoMonthlyStatement(state), { period, accepted: 3, pending: 2, totalThb: 600 });
    assert.deepEqual(demo.demoMonthlyStatement(state, '2026-11'), { period: '2026-11', accepted: 0, pending: 0, totalThb: 0 });
    assert.equal(demo.visibleDemoLeads(state, 'manager').length, 5);
    for (const salesperson of ['mali', 'arun', 'somchai']) {
      const visible = demo.visibleDemoLeads(state, salesperson);
      assert.ok(visible.length);
      assert.ok(visible.every((lead) => lead.salesperson === salesperson));
    }
  });

  test('demo only allows the assigned salesperson to accept and progress a lead', () => {
    const initial = demo.createDemoState('2026-12');
    const id = initial.leads[0].id;
    const salesperson = 'arun';
    const update = (state, type, payload) => demo.demoReducer(state, { id, salesperson, type, ...payload });
    let state = update(initial, 'assign');
    assert.equal(state.leads[0].stage, 'assigned');
    assert.equal(state.leads[0].accepted, false);
    assert.equal(initial.leads[0].stage, 'new');
    assert.equal(update(state, 'assign', { salesperson: 'mali' }), state);
    assert.equal(update(state, 'accept', { salesperson: 'mali' }), state);
    assert.equal(update(state, 'advance'), state);
    state = update(state, 'accept');
    assert.equal(state.leads[0].accepted, true);
    assert.equal(demo.demoMonthlyStatement(state).totalThb, 800);
    state = update(state, 'advance');
    assert.equal(state.leads[0].stage, 'contacted');
    assert.equal(update(state, 'advance'), state);
    assert.equal(update(state, 'book', { time: 'bad time' }), state);
    assert.equal(update(state, 'book', { time: '2026-02-31T10:30' }), state);
    state = update(state, 'note', { note: ' Customer prefers Saturday ' });
    assert.deepEqual(state.leads[0].notes, ['Customer prefers Saturday']);
    state = update(state, 'book', { time: '2026-12-19T10:30' });
    assert.equal(state.leads[0].stage, 'test_drive');
    assert.equal(state.leads[0].testDrive, '2026-12-19T10:30');
    state = update(state, 'advance');
    assert.equal(state.leads[0].stage, 'delivered');
    assert.equal(demo.managerDemoKpis(state).delivered, 2);
    assert.deepEqual(demo.restoreDemoState(JSON.stringify(state)), state);
    assert.deepEqual(demo.demoReducer(state, { type: 'reset', period: '2026-12' }), initial);
    assert.equal(demo.restoreDemoState('invalid'), null);
    assert.equal(demo.restoreDemoState(JSON.stringify({ period: '2026-12', leads: [null] })), null);
  });

  test('demo can add a lead through the form or parse trilingual sample chat', () => {
    let state = demo.createDemoState('2026-12');
    state = demo.demoReducer(state, { type: 'add', id: 'manual', name: ' Nida ', model: 'Isuzu D-Max' });
    assert.equal(state.leads[0].name, 'Nida');
    for (const [i, chat] of ['Name: Jess\nModel: BYD DOLPHIN', 'ชื่อ: นิดา\nรุ่นรถ: BYD DOLPHIN', '姓名：小丽\n车型：BYD DOLPHIN'].entries()) {
      state = demo.demoReducer(state, { type: 'add', id: `chat-${i}`, name: '', model: '', chat });
      assert.equal(state.leads[0].model, 'BYD DOLPHIN');
      assert.deepEqual(state.leads[0].notes, [chat]);
      assert.equal(state.leads[0].stage, 'new');
      assert.equal(state.leads[0].salesperson, null);
    }
    assert.equal(demo.demoReducer(state, { type: 'add', id: 'missing', name: '', model: '' }), state);
  });

  for (const lang of ['th', 'en', 'zh']) {
    test(`quote card localizes result, metadata and VAT status (${lang})`, () => {
      const result = loan.calculateThaiCarLoan(loan.DEFAULT_LOAN_INPUT);
      const meta = { dealerName: ' Bangkok Auto ', modelName: ' BYD ATTO 3 ' };
      const data = card.buildLoanQuoteCardData(lang, result, meta);
      assert.equal(data.dealerName, 'Bangkok Auto');
      assert.equal(data.modelName, 'BYD ATTO 3');
      assert.equal(data.monthlyAmount, '9,029');
      assert.equal(data.vatBadge, loan.vatStatus[lang].included);
      assert.deepEqual(data.breakdown.map(({ value }) => (
        value.match(/[\d,.]+/g)
      )), [['550,000'], ['55,000', '10'], ['495,000'], ['72'], ['3.79'], ['591']]);
      assert.match(data.watermark, /^.+ · MCar Lead · mechanichead\.com\/loan-calculator$/);
      assert.equal(card.buildLoanQuoteCardData(lang, result).dealerName, 'MCar Lead');
      assert.equal(loan.buildLoanQuoteText(lang, result, meta),
        'Bangkok Auto\nBYD ATTO 3\n' + loan.buildLoanQuoteText(lang, result));
      const withoutVat = loan.calculateThaiCarLoan({ ...loan.DEFAULT_LOAN_INPUT, includeVat7: false });
      assert.equal(card.buildLoanQuoteCardData(lang, withoutVat).vatBadge, loan.vatStatus[lang].excluded);
      assert.equal(card.buildLoanQuoteCardData(lang, withoutVat).monthlyAmount, '8,438');
    });

    test(`demo metadata and structured data use localized page URL and content (${lang})`, () => {
      const path = lang === 'th' ? '/demo' : `/demo?lang=${lang}`;
      const meta = seo.buildPageMetadata('demo', lang);
      assert.equal(meta.title, demoCopy[lang].title);
      assert.equal(meta.description, demoCopy[lang].intro);
      assert.deepEqual(meta.alternates, {
        canonical: path,
        languages: { th: '/demo', en: '/demo?lang=en', 'zh-Hans': '/demo?lang=zh', 'x-default': '/demo' },
      });
      const schema = seo.demoJsonLd(lang);
      assert.equal(schema['@context'], 'https://schema.org');
      const [app, breadcrumbs] = schema['@graph'];
      assert.equal(app['@type'], 'WebApplication');
      assert.equal(app.name, meta.title);
      assert.equal(app.url, seo.SITE_ORIGIN + path);
      assert.equal(app.inLanguage, lang === 'zh' ? 'zh-Hans' : lang);
      assert.equal(app.offers.price, '0');
      assert.equal(breadcrumbs['@type'], 'BreadcrumbList');
      assert.equal(breadcrumbs.itemListElement[1].item, app.url);
    });
  }

  test('quote filenames are portable and retain model names in Thai and Chinese', () => {
    assert.equal(card.buildLoanQuoteCardFilename(), 'mcar-lead-quote.png');
    assert.equal(card.buildLoanQuoteCardFilename(' ../BYD ATTO 3? '), 'mcar-lead-quote-byd-atto-3.png');
    assert.equal(card.buildLoanQuoteCardFilename('รถใหม่ / 新车'), 'mcar-lead-quote-รถใหม่-新车.png');
    assert.equal(card.buildLoanQuoteCardFilename('a'.repeat(80)), `mcar-lead-quote-${'a'.repeat(48)}.png`);
  });

  test('quote card renderer draws to a 1080 × 1350 canvas and exports PNG', () => {
    const methods = ['fillText', 'beginPath', 'roundRect', 'fill', 'fillRect'];
    const labels = [];
    const ctx = Object.fromEntries(methods.map((method) => [method, () => {}]));
    ctx.fillText = (label) => labels.push(label);
    ctx.createLinearGradient = () => ({ addColorStop() {} });
    const canvas = {
      getContext(type) { assert.equal(type, '2d'); return ctx; },
      toDataURL(type) { assert.equal(type, 'image/png'); return 'data:image/png;base64,sample'; },
    };
    const result = loan.calculateThaiCarLoan(loan.DEFAULT_LOAN_INPUT);
    const data = card.buildLoanQuoteCardData('th', result, { modelName: 'BYD DOLPHIN' });
    assert.equal(card.renderLoanQuoteCardPng(canvas, data), 'data:image/png;base64,sample');
    assert.equal(canvas.width, 1080);
    assert.equal(canvas.height, 1350);
    for (const label of [data.dealerName, data.modelName, data.monthlyAmount, data.vatBadge, data.watermark]) {
      assert.ok(labels.includes(label), label);
    }
  });

  const summary = {
    type: 'web_inquiry', requestId: '12345678-1234-1234-1234-123456789abc', dealership: 'Siam Auto',
    contactName: 'Mali', email: 'mali@example.com', phone: '@mali', goal: 'Please call me',
    locale: 'th', utmSource: 'web_widget', utmMedium: 'quick_inquiry', utmCampaign: '/demo',
  };

  test('webhook URLs accept HTTPS providers and reject credentials, whitespace and non-public hosts', () => {
    for (const url of ['https://open.feishu.cn/bot', 'https://open.larksuite.com/bot', 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=abc', 'https://hooks.slack.com/services/path', 'https://8.8.8.8/hook', 'https://[2606:4700::1111]/hook']) {
      assert.equal(notify.validateNotifyWebhookUrl(url), true, url);
    }
    for (const url of [
      '', 'http://hooks.slack.com', ' https://hooks.slack.com', 'https://hooks.slack.com/a b',
      'https://user:pass@hooks.slack.com', 'https://@hooks.slack.com', 'https:///hooks.slack.com',
      'https://localhost.', 'https://foo.localhost', 'https://127.1', 'https://0x7f000001',
      'https://10.0.0.1', 'https://169.254.169.254', 'https://192.168.0.1', 'https://172.31.0.1',
      'https://100.64.1.2', 'https://[::1]', 'https://[fc00::1]', 'https://[fe80::1]', 'https://[::ffff:192.168.1.1]',
    ]) {
      assert.equal(notify.validateNotifyWebhookUrl(url), false, url);
    }
  });

  test('webhook payloads match providers and the sender posts once without redirects', async (t) => {
    const generic = notify.buildNotifyWebhookPayload('https://discord.com/api/webhooks/path', summary);
    assert.equal(generic.source, 'mcar-lead');
    assert.match(generic.content, /New web inquiry[\s\S]*Please call me[\s\S]*\/demo/);
    for (const domain of ['open.feishu.cn', 'open.larksuite.com']) {
      assert.deepEqual(notify.buildNotifyWebhookPayload(`https://${domain}/hook`, summary), {
        msg_type: 'text', content: { text: generic.content },
      });
    }
    assert.deepEqual(notify.buildNotifyWebhookPayload('https://qyapi.weixin.qq.com/hook', summary), {
      msgtype: 'text', text: { content: generic.content },
    });
    const timeout = t.mock.method(AbortSignal, 'timeout');
    const url = 'https://discord.com/api/webhooks/path';
    const env = { CRM_NOTIFY_WEBHOOK_URL: url };
    const fetcher = t.mock.fn(async (destination, options) => {
      assert.equal(destination, url);
      assert.equal(options.method, 'POST');
      assert.equal(options.redirect, 'error');
      assert.equal(options.headers['Content-Type'], 'application/json');
      assert.deepEqual(JSON.parse(options.body), generic);
      assert.ok(options.signal instanceof AbortSignal);
      return new Response(null, { status: 204 });
    });
    assert.equal(await notify.sendNotifyWebhook(env, summary, fetcher), true);
    assert.equal(timeout.mock.calls[0].arguments[0], 5000);
    assert.equal(await notify.sendNotifyWebhook({}, summary, fetcher), false);
    assert.equal(await notify.sendNotifyWebhook({ CRM_NOTIFY_WEBHOOK_URL: 'https://[::1]/hook' }, summary, fetcher), false);
    assert.equal(fetcher.mock.callCount(), 1);
    assert.equal(await notify.sendNotifyWebhook(env, summary, async () => { throw new Error('offline'); }), false);
    assert.equal(await notify.sendNotifyWebhook(env, summary, async () => new Response(null, { status: 429 })), false);
  });
});
