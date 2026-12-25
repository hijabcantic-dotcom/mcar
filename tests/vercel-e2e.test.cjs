const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { test } = require('node:test');

const root = path.resolve(__dirname, '..');
const { buildSyntheticSnapshot } = require('./vercel-migration.test.cjs');

function findFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

function rawHttpGet(port, reqPath, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: reqPath, method: 'GET', headers }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('error', reject);
    req.end();
  });
}

test('isolated Next.js + libSQL E2E: pages, www redirect, no dead legacy link, Thai pilot dedupe, role isolation & billing', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcar-vercel-e2e-'));
  const dbPath = path.join(dir, 'e2e.sqlite');
  const snapshotPath = path.join(dir, 'snapshot.json');
  const dbUrl = 'file:' + dbPath;
  const mailKey = Buffer.alloc(32, 9).toString('base64');
  const port = await findFreePort();
  const origin = `http://127.0.0.1:${port}`;
  const lineUrl = 'https://lin.ee/pilot-test-fixture';
  const facebookUrl = 'https://fb.com/pilot-test-fixture';
  const supportEmail = 'pilot-support@example.invalid';
  const gaId = 'G-TEST1234';
  const verification = Buffer.from('runtime verification fixture').toString('base64url');

  const { snapshot, tokens } = buildSyntheticSnapshot(Date.now());
  fs.writeFileSync(snapshotPath, JSON.stringify(snapshot, null, 2));

  // Migrate, import with --rekey-clear-secrets (uses env credentials), and verify.
  let step = spawnSync(process.execPath, [path.join(root, 'scripts/migrate-vercel-db.mjs')], {
    cwd: root, env: { ...process.env, TURSO_DATABASE_URL: dbUrl }, encoding: 'utf8',
  });
  assert.equal(step.status, 0, step.stderr);

  step = spawnSync(process.execPath, [path.join(root, 'scripts/import-vercel-db.mjs'), '--source-json', snapshotPath, '--rekey-clear-secrets'], {
    cwd: root, env: { ...process.env, TURSO_DATABASE_URL: dbUrl }, encoding: 'utf8',
  });
  assert.equal(step.status, 0, step.stderr);

  step = spawnSync(process.execPath, [path.join(root, 'scripts/verify-migration.mjs'), '--source-json', snapshotPath, '--rekey-cleared-secrets', '--json'], {
    cwd: root, env: { ...process.env, TURSO_DATABASE_URL: dbUrl }, encoding: 'utf8',
  });
  assert.equal(step.status, 0, step.stderr);
  const reconciliation = JSON.parse(step.stdout);
  assert.equal(reconciliation.tablesChecked, 25);
  assert.equal(reconciliation.tables.crm_pilot_funnel_daily.status, 'match');

  const nextBin = path.join(root, 'node_modules/next/dist/bin/next');
  let logs = '';
  const server = spawn(process.execPath, [nextBin, 'start', '-H', '127.0.0.1', '-p', String(port)], {
    cwd: root,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      TURSO_DATABASE_URL: dbUrl,
      CRM_PUBLIC_ORIGIN: 'https://mechanichead.com',
      CRM_OWNER_EMAIL: 'manager@example.invalid',
      CRM_MAIL_SETTINGS_KEY: mailKey,
      CRM_SUPPORT_LINE_URL: lineUrl,
      CRM_SUPPORT_FACEBOOK_URL: facebookUrl,
      CRM_SUPPORT_EMAIL: supportEmail,
      CRM_GA_MEASUREMENT_ID: gaId,
      CRM_GSC_VERIFICATION: verification,
      RESEND_API_KEY: '',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stdout.on('data', d => { logs = (logs + d).slice(-4000); });
  server.stderr.on('data', d => { logs = (logs + d).slice(-4000); });

  try {
    let ready = false;
    for (let i = 0; i < 120; i++) {
      if (server.exitCode !== null) throw new Error(`next start exited early: ${logs}`);
      try {
        const r = await fetch(origin + '/api/health', { signal: AbortSignal.timeout(500) });
        if (r.ok) {
          const j = await r.json();
          assert.deepEqual(j, { ok: true, database: 'libSQL' });
          ready = true;
          break;
        }
      } catch {}
      await new Promise(r => setTimeout(r, 250));
    }
    assert.ok(ready, `Next.js server failed to start: ${logs}`);

    // 1. Public & app routes return 200 and no /signin-with-chatgpt dead link exists in app HTML/chunks.
    for (const p of ['/', '/?lang=th', '/pilot?lang=th', '/guide?lang=th', '/calculator', '/login?lang=th', '/app?lang=th', '/privacy?lang=th']) {
      const r = await fetch(origin + p);
      assert.equal(r.status, 200, `Expected 200 for ${p}, got ${r.status}`);
      const html = await r.text();
      assert.ok(!html.includes('/signin-with-chatgpt'), `Dead ChatGPT login link found on ${p}`);
      if (p === '/') {
        assert.match(html, /<html lang="th"/);
        assert.ok(html.includes(`https://www.googletagmanager.com/gtag/js?id=${gaId}`));
        assert.ok(html.includes(`window.gtag('config', '${gaId}')`));
        assert.ok(html.includes(`href="mailto:${supportEmail}"`));
        assert.ok(html.includes(`name="google-site-verification" content="${verification}"`));
      }
      if (['/', '/pilot?lang=th', '/guide?lang=th', '/calculator'].includes(p)) {
        const footer = html.match(/<footer[^>]*>.*?<\/footer>/s)?.[0];
        assert.ok(footer?.includes('href="/loan-calculator"'), p);
        assert.ok(footer?.includes('href="/pdpa-template"'), p);
        assert.ok(footer.includes(`href="${lineUrl}" target="_blank" rel="noopener noreferrer" aria-label="ติดต่อ MCar Lead ทาง LINE"`), p);
        assert.ok(footer.includes(`href="${facebookUrl}" target="_blank" rel="noopener noreferrer" aria-label="ดูเพจ Facebook ของ MCar Lead"`), p);
        assert.match(footer, /<\/svg>LINE<\/a>.*?<\/svg>Facebook<\/a>/s);
      }
      if (p.startsWith('/pilot')) {
        assert.ok(html.includes(`href="${lineUrl}" target="_blank" rel="noopener noreferrer">สอบถามผ่าน LINE</a>`));
        assert.ok(html.includes(`href="mailto:${supportEmail}"`));
        assert.match(html, /สำรวจหน้าจอการทำงาน/);
        assert.match(html, /ดูวิดีโอแนะนำ 33 วินาที/);
        const modes = [...html.matchAll(/<button(?=[^>]*data-slot="tabs-trigger")[^>]*>([^<]*)<\/button>/g)];
        assert.equal(modes[0]?.[1], 'สำรวจหน้าจอการทำงาน');
        assert.match(modes[0][0], /aria-selected="true"/);
        assert.match(modes[1]?.[1], /ดูวิดีโอแนะนำ 33 วินาที/);
        assert.match(modes[1][0], /aria-selected="false"/);
        const structuredData = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)].map(match => JSON.parse(match[1]));
        const nodes = structuredData.flatMap(data => data['@graph'] ?? [data]);
        const faq = nodes.find(node => node['@type'] === 'FAQPage');
        assert.match(faq.mainEntity[0].acceptedAnswer.text, /ทดลองใช้ฟรี 30 วันนับจากวันที่เปิดพื้นที่ทำงาน.*ไม่ต้องใช้บัตรเครดิต.*ไม่มีการเรียกเก็บเงินอัตโนมัติ/);
        assert.match(faq.mainEntity[3].acceptedAnswer.text, /รายเดือนต่อโชว์รูม.*15 นาที.*ส่งออกข้อมูลได้ทุกเมื่อ/);
        assert.ok(html.includes(faq.mainEntity[3].acceptedAnswer.text));
      }
      if (p.startsWith('/privacy')) {
        assert.ok(html.includes(`href="mailto:${supportEmail}"`));
        assert.ok(html.includes(`href="${lineUrl}" target="_blank" rel="noopener noreferrer">LINE</a>`));
        const content = html.match(/<main class="site-privacy">.*?<\/main>/s)[0];
        assert.equal(content.split(supportEmail).length - 1, 4);
        assert.doesNotMatch(content, /\{supportEmail\}/);
        assert.match(content, /เซิร์ฟเวอร์คลาวด์เฉพาะพร้อมการเข้ารหัส HTTPS/);
      }
    }

    const toolRoutes = [
      ['/loan-calculator', 'seo_loan_calc', 'Thailand Used-Car Installment Calculator', /9,029/],
      ['/pdpa-template', 'seo_pdpa', 'Free Thailand PDPA Customer Consent Form Generator', /Customer and test-drive privacy notice and consent/],
    ];
    for (const [route, source, title, initialResult] of toolRoutes) {
      const response = await fetch(origin + route + '?lang=en');
      assert.equal(response.status, 200, route);
      const html = await response.text();
      assert.match(html, /<html lang="en"/);
      assert.ok(html.includes(`href="https://mechanichead.com${route}?lang=en"`));
      assert.ok(html.includes(title));
      assert.match(html, initialResult);
      assert.ok(html.includes(`href="/pilot?utm_source=${source}&amp;utm_medium=tool&amp;utm_campaign=organic_seo&amp;lang=en"`));
      assert.ok(html.includes('href="/calculator?lang=en"'));
    }

    const sitemapIndexResponse = await fetch(origin + '/sitemap.xml');
    assert.equal(sitemapIndexResponse.status, 200);
    const sitemapIndex = await sitemapIndexResponse.text();
    assert.ok(sitemapIndex.includes('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'));
    assert.doesNotMatch(sitemapIndex, /xmlns:xhtml/);
    for (const child of ['/sitemap-pages.xml', '/sitemap-guides.xml', '/sitemap-compare.xml', '/sitemap-models.xml']) {
      assert.ok(sitemapIndex.includes(`<loc>https://mechanichead.com${child}</loc>`), child);
    }

    const pagesSitemapResponse = await fetch(origin + '/sitemap-pages.xml');
    assert.equal(pagesSitemapResponse.status, 200);
    const pagesSitemap = await pagesSitemapResponse.text();
    assert.doesNotMatch(pagesSitemap, /xmlns:xhtml/);
    const urlBlocks = pagesSitemap.split('</url>');
    for (const [route] of toolRoutes) {
      for (const query of ['', '?lang=en', '?lang=zh']) {
        const loc = `https://mechanichead.com${route}${query}`;
        const entry = urlBlocks.find((item) => item.includes(`<loc>${loc}</loc>`));
        assert.ok(entry, `${loc} is present in sitemap-pages.xml`);
        assert.doesNotMatch(entry, /<lastmod>/);
        assert.doesNotMatch(entry, /<changefreq>/);
        assert.doesNotMatch(entry, /<priority>/);
      }
    }

    const crawlerHome = await fetch(origin, { headers: { 'User-Agent': 'Google-Site-Verification/1.0' } });
    const crawlerHead = (await crawlerHome.text()).match(/<head>.*?<\/head>/s)?.[0];
    assert.ok(crawlerHead?.includes(`name="google-site-verification" content="${verification}"`));

    const video = await fetch(origin + '/demo/mcar-walkthrough-th.mp4', { headers: { Range: 'bytes=0-63' } });
    assert.equal(video.status, 206);
    assert.equal(video.headers.get('content-type'), 'video/mp4');
    assert.equal((await video.arrayBuffer()).byteLength, 64);
    const poster = await fetch(origin + '/demo/mcar-walkthrough-poster.png', { method: 'HEAD' });
    assert.equal(poster.status, 200);
    assert.equal(poster.headers.get('content-type'), 'image/png');

    // Also verify built client chunks under .next/static do not contain /signin-with-chatgpt.
    const staticDir = path.join(root, '.next/static');
    if (fs.existsSync(staticDir)) {
      const stack = [staticDir];
      while (stack.length) {
        const cur = stack.pop();
        for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
          const full = path.join(cur, entry.name);
          if (entry.isDirectory()) stack.push(full);
          else if (entry.name.endsWith('.js')) {
            const text = fs.readFileSync(full, 'utf8');
            assert.ok(!text.includes('/signin-with-chatgpt'), `Dead ChatGPT login link found in built chunk ${entry.name}`);
          }
        }
      }
    }

    // 2. www.mechanichead.com redirects with 308 to https://mechanichead.com preserving path and query.
    const wwwRoot = await rawHttpGet(port, '/', { Host: 'www.mechanichead.com' });
    assert.equal(wwwRoot.status, 308);
    assert.equal(new URL(wwwRoot.headers.location).href, 'https://mechanichead.com/');

    const wwwPilot = await rawHttpGet(port, '/pilot?lang=th', { Host: 'www.mechanichead.com' });
    assert.equal(wwwPilot.status, 308);
    assert.equal(wwwPilot.headers.location, 'https://mechanichead.com/pilot?lang=th');

    // 3. Thai pilot recruitment submission: 8 concurrent requests with same requestId insert exactly 1 row.
    const requestId = randomUUID();
    const payload = {
      requestId,
      dealership: 'โชว์รูมทดสอบ Vercel',
      city: 'กรุงเทพฯ',
      contactName: 'สมหญิง',
      email: 'pilot-e2e@example.invalid',
      phone: '+66 82 000 1111',
      kind: 'both',
      teamSize: '2-3',
      enquiries: '30-100',
      tools: 'LINE + Excel',
      goal: '测试并发去重',
      feedback: true,
      privacy: true,
      locale: 'th',
      website: '',
    };
    const responses = await Promise.all(
      Array.from({ length: 8 }, () =>
        fetch(origin + '/api/recruit/applications', {
          method: 'POST',
          headers: {
            Origin: origin,
            'Content-Type': 'application/json',
            'x-vercel-forwarded-for': '198.51.100.77',
          },
          body: JSON.stringify(payload),
        }),
      ),
    );
    for (const r of responses) {
      assert.equal(r.status, 200);
      assert.deepEqual(await r.json(), { id: requestId, received: true });
    }
    const dbCheck = new DatabaseSync(dbPath, { readOnly: true });
    try {
      const count = dbCheck.prepare('SELECT count(*) AS n FROM crm_pilot_applications WHERE id=?').get(requestId).n;
      assert.equal(count, 1);
    } finally {
      dbCheck.close();
    }

    // 4. Anonymous access is rejected (401).
    const anon = await fetch(origin + '/api/session');
    assert.equal(anon.status, 401);

    // 5. Manager session sees full imported leads, locked invoice, members, and the new Thai application.
    const mgrCookie = `mcar_session=${tokens.managerToken}`;
    const mgrSession = await fetch(origin + '/api/session', { headers: { Cookie: mgrCookie } });
    assert.equal(mgrSession.status, 200);
    const mgrData = await mgrSession.json();
    assert.equal(mgrData.revision, 21);
    assert.equal(mgrData.viewer.role, 'manager');
    assert.equal(mgrData.data.leads.length, 4);
    assert.equal(mgrData.data.invoices.length, 1);
    assert.equal(mgrData.data.invoices[0].id, 'INV-202610');
    assert.equal(mgrData.data.invoices[0].total, 5250);

    const funnelEvent = await fetch(origin + '/api/recruit/events', {
      method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'pilot_video_play', lang: 'th', utmSource: 'e2e' }),
    });
    assert.equal(funnelEvent.status, 200);
    assert.deepEqual(await funnelEvent.json(), { ok: true });

    const mgrApps = await fetch(origin + '/api/recruit/applications', { headers: { Cookie: mgrCookie } });
    assert.equal(mgrApps.status, 200);
    const appsJson = await mgrApps.json();
    assert.equal(appsJson.total, 2);
    assert.ok(appsJson.applications.some(a => a.id === requestId && a.dealership === payload.dealership));
    assert.equal(appsJson.funnel.totals.pilot_video_play, 1);

    // 6. Sales session sees only own leads, zero billing/invoices/audit, and is denied manager routes.
    const salesCookie = `mcar_session=${tokens.salesToken}`;
    const salesSession = await fetch(origin + '/api/session', { headers: { Cookie: salesCookie } });
    assert.equal(salesSession.status, 200);
    const salesData = await salesSession.json();
    assert.equal(salesData.viewer.role, 'sales');
    assert.equal(salesData.data.leads.length, 2);
    assert.ok(salesData.data.leads.every(l => l.owner === 'mali' && l.billing === 'na' && l.price === 0));
    assert.equal(salesData.data.invoices.length, 0);
    assert.equal(salesData.data.audit.length, 0);

    const salesMembers = await fetch(origin + '/api/members', { headers: { Cookie: salesCookie } });
    assert.equal(salesMembers.status, 403);
    const salesApps = await fetch(origin + '/api/recruit/applications', { headers: { Cookie: salesCookie } });
    assert.equal(salesApps.status, 403);
  } finally {
    server.kill('SIGINT');
    await Promise.race([
      new Promise(resolve => server.once('exit', resolve)),
      new Promise(resolve => setTimeout(resolve, 3000)),
    ]);
    if (server.exitCode === null) server.kill('SIGTERM');
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
