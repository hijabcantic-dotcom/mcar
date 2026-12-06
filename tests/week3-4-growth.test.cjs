const assertPromise = import('node:assert/strict');
const testPromise = import('node:test');

async function main() {
  const [{ default: assert }, { test }, { execFileSync }, fs, path, os, { default: ts }] = await Promise.all([
    assertPromise, testPromise, import('node:child_process'), import('node:fs'), import('node:path'),
    import('node:os'), import('typescript'),
  ]);
  const root = path.resolve(__dirname, '..');

  test('Week 3–4 referral codes, attribution and funnel events', async t => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'mcar-week34-'));
    t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
    for (const name of ['referral', 'pilot-funnel', 'analytics']) {
      const source = fs.readFileSync(path.join(root, 'lib', name + '.ts'), 'utf8');
      const { outputText } = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
      });
      fs.writeFileSync(path.join(folder, name + '.mjs'), outputText.replace(/from '(\.\/[^']+)'/g, "from '$1.mjs'"));
    }

    const referral = await import(path.join(folder, 'referral.mjs'));
    const { resolveReferralCode, buildReferralUrl, buildReferralShareMessage, referralCodeForDealership } = referral;
    await t.test('referral codes normalize safely and consistently', () => {
      for (const [input, expected] of [
        ['  mCar Bangkok / Rama II  ', 'MCAR-BANGKOK-RAMA-II'],
        [['ab_cd', 'other'], 'AB_CD'],
        ['M\u0000CAR\u202e BKK', 'MCAR-BKK'],
        ['<MCAR&lang=zh>', 'MCAR-LANG-ZH'], ['mcar_', 'MCAR_'],
        ['กข', ''], ['a', ''], ['__', ''], ['', ''], [undefined, ''],
        ['a'.repeat(32), 'A'.repeat(32)], ['a'.repeat(33), ''],
      ]) assert.equal(resolveReferralCode(input), expected);
      assert.equal(referralCodeForDealership('Alpha Motors'), 'ALPHA-MOTORS');
      assert.match(referralCodeForDealership('โชว์รูมกรุงเทพ'), /^MCAR-[A-Z0-9]+$/);
    });

    await t.test('each language has a localized 30-day invite and bonus terms', () => {
      const base = 'https://mechanichead.com/pilot?ref=MCAR-BKK&utm_source=dealer_referral&utm_medium=referral&utm_campaign=ref_MCAR-BKK';
      for (const [lang, terms] of Object.entries({
        th: /30 วัน.*2 สัปดาห์.*3 เดือน/, en: /30 days.*2 weeks.*3 bonus months/, zh: /30 天.*2 周.*3 个月/,
      })) {
        const url = base + (lang === 'th' ? '' : '&lang=' + lang);
        assert.equal(buildReferralUrl('mcar bkk', lang), url);
        const invite = buildReferralShareMessage(lang, 'mcar bkk');
        assert.match(invite, terms);
        assert.ok(invite.endsWith(url));
      }
      assert.equal(buildReferralUrl('?', 'en'), '');
      assert.equal(buildReferralShareMessage('zh', ''), '');
    });

    await t.test('referral params write into existing UTM slots and preserve explicit tracking', async () => {
      const { captureAttribution, readAttribution } = await import(path.join(folder, 'analytics.mjs'));
      const values = new Map();
      globalThis.window = {
        location: { search: '?ref=mcar+bkk&ref=other' },
        sessionStorage: { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) },
      };
      try {
        captureAttribution();
        const referralUtm = { utm_source: 'dealer_referral', utm_medium: 'referral', utm_campaign: 'ref_MCAR-BKK' };
        assert.deepEqual(readAttribution(), referralUtm);
        window.location.search = '?ref=%3F';
        captureAttribution();
        assert.deepEqual(readAttribution(), referralUtm);
        window.location.search = '?ref=mcar-bkk&utm_source=directory&utm_medium=listing';
        captureAttribution();
        assert.deepEqual(readAttribution(), { utm_source: 'directory', utm_medium: 'listing', utm_campaign: 'ref_MCAR-BKK' });
        window.location.search += '&utm_campaign=launch';
        captureAttribution();
        assert.equal(readAttribution().utm_campaign, 'launch');
      } finally {
        delete globalThis.window;
      }
    });

    await t.test('all nine funnel events use the existing allowlist', async () => {
      const funnel = await import(path.join(folder, 'pilot-funnel.mjs'));
      const events = ['pilot_view', 'pilot_video_play', 'pilot_cta_click', 'pilot_line_click', 'pilot_form_start',
        'pilot_submit_success', 'demo_view', 'quote_png_download', 'inquiry_submit_success'];
      assert.deepEqual([...funnel.pilotFunnelEvents], events);
      assert.ok(events.every(funnel.isPilotFunnelEvent));
      assert.equal(funnel.isPilotFunnelEvent('unknown'), false);
    });
  });

  test('outreach drafts match the model catalog, localize opt-outs and support a safe preview', t => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'mcar-drafts-'));
    t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
    const run = (...args) => execFileSync(process.execPath, ['scripts/generate-outreach-emails.mjs',
      '--input', 'growth/outreach/dealers-template.csv', ...args], { cwd: root, encoding: 'utf8' });
    const output = path.join(folder, 'drafts.md');
    const preview = run('--format', 'jsonl', '--output', output, '--dry-run');
    assert.equal(fs.existsSync(output), false);
    const drafts = preview.trim().split('\n').map(JSON.parse);
    assert.deepEqual(drafts.map(draft => new URL(draft.loanUrl).pathname), [
      '/loan-calculator/byd-atto-3', '/loan-calculator/deepal-s07', '/loan-calculator/gwm-ora-good-cat',
      '/loan-calculator/mg4-electric', '/loan-calculator', '/loan-calculator/toyota-yaris',
    ]);
    const optOut = { th: /ไม่รับอีเมล/, en: /opt out/, zh: /退订/ };
    assert.deepEqual(new Set(drafts.map(draft => draft.locale)), new Set(['th', 'en', 'zh']));
    for (const draft of drafts) {
      assert.match(draft.to, /\.invalid$/);
      assert.equal(draft.placeholder, true);
      assert.match(draft.body, optOut[draft.locale]);
      assert.equal(draft.demoUrl, 'https://mechanichead.com/pilot?lang=' + draft.locale + '#preview');
    }
    assert.match(drafts[0].body, /Bang Na Electric Showroom/);
    assert.match(drafts[4].body, /For mixed stock, it’s handy/);
    run('--format', 'markdown', '--output', output);
    assert.match(fs.readFileSync(output, 'utf8'), /## Free finance quote images.*\n\nTo:.*\(placeholder\)/);
  });

  test('standalone OSS kit passes on Node without project dependencies', () => {
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT;
    const result = execFileSync(process.execPath, ['--test', '--test-reporter=tap', 'test.mjs'], {
      cwd: path.join(root, 'growth/github-oss-kit'), encoding: 'utf8', env,
    });
    assert.match(result, /# fail 0\b/);
  });
}

void main();
