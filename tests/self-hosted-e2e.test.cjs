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

function rawHttp(port, method, reqPath, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: reqPath, method, headers }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

test('self-hosted SQLite (WAL) + CRM_TRUST_PROXY + X-Real-IP + online backup verification', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcar-selfhost-'));
  const dbPath = path.join(dir, 'mcar.sqlite');
  const backupDir = path.join(dir, 'backups');
  const snapshotPath = path.join(dir, 'snapshot.json');
  const dbUrl = 'file:' + dbPath;
  const publicHost = '163-7-1-71.sslip.io';
  const publicOrigin = `https://${publicHost}`;
  const mailKey = Buffer.alloc(32, 11).toString('base64');
  const port = await findFreePort();

  const { snapshot, tokens } = buildSyntheticSnapshot(Date.now());
  fs.writeFileSync(snapshotPath, JSON.stringify(snapshot, null, 2));

  // Use CRM_DATABASE_URL only (no TURSO_* env vars at all).
  const baseEnv = { ...process.env, CRM_DATABASE_URL: dbUrl };
  delete baseEnv.TURSO_DATABASE_URL;
  delete baseEnv.TURSO_AUTH_TOKEN;

  let step = spawnSync(process.execPath, [path.join(root, 'scripts/migrate-vercel-db.mjs')], { cwd: root, env: baseEnv, encoding: 'utf8' });
  assert.equal(step.status, 0, step.stderr);

  step = spawnSync(process.execPath, [path.join(root, 'scripts/import-vercel-db.mjs'), '--source-json', snapshotPath, '--rekey-clear-secrets'], { cwd: root, env: baseEnv, encoding: 'utf8' });
  assert.equal(step.status, 0, step.stderr);

  const nextBin = path.join(root, 'node_modules/next/dist/bin/next');
  let logs = '';
  const server = spawn(process.execPath, [nextBin, 'start', '-H', '127.0.0.1', '-p', String(port)], {
    cwd: root,
    env: {
      ...baseEnv,
      NODE_ENV: 'production',
      CRM_TRUST_PROXY: '1',
      CRM_PUBLIC_ORIGIN: publicOrigin,
      CRM_OWNER_EMAIL: 'manager@example.invalid',
      CRM_MAIL_SETTINGS_KEY: mailKey,
      CRM_SUPPORT_LINE_URL: '',
      CRM_GA_MEASUREMENT_ID: '',
      CRM_GTM_ID: '',
      CRM_GSC_VERIFICATION: '',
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
        const r = await rawHttp(port, 'GET', '/api/health', { Host: publicHost });
        if (r.status === 200) {
          assert.deepEqual(JSON.parse(r.body), { ok: true, database: 'libSQL' });
          ready = true;
          break;
        }
      } catch {}
      await new Promise(r => setTimeout(r, 250));
    }
    assert.ok(ready, `Next.js server failed to start: ${logs}`);

    const pilot = await rawHttp(port, 'GET', '/pilot', { Host: publicHost });
    assert.equal(pilot.status, 200);
    assert.doesNotMatch(pilot.body, /googletagmanager\.com\/(gtag|gtm)|mcar-ga4|mcar-gtm|recruit-line-link|google-site-verification/);

    const funnelEvent = await rawHttp(port, 'POST', '/api/recruit/events', {
      Host: publicHost, Origin: publicOrigin, 'Content-Type': 'application/json',
    }, JSON.stringify({ event: 'pilot_view', lang: 'th', utmSource: 'selfhost' }));
    assert.equal(funnelEvent.status, 200, funnelEvent.body);
    assert.deepEqual(JSON.parse(funnelEvent.body), { ok: true });

    // 1. Wrong Host header is rejected with 421 ORIGIN_REJECTED when CRM_TRUST_PROXY=1.
    const badHost = await rawHttp(port, 'GET', '/api/health', { Host: 'wrong.example' });
    assert.equal(badHost.status, 421);
    assert.deepEqual(JSON.parse(badHost.body), { error: 'ORIGIN_REJECTED' });

    // 2. HTTPS __Host-mcar_session cookie works through reverse proxy.
    const mgrRes = await rawHttp(port, 'GET', '/api/session', {
      Host: publicHost,
      Cookie: `__Host-mcar_session=${tokens.managerToken}`,
    });
    assert.equal(mgrRes.status, 200, mgrRes.body);
    const mgrJson = JSON.parse(mgrRes.body);
    assert.equal(mgrJson.viewer.role, 'manager');
    assert.equal(mgrJson.data.leads.length, 4);

    // 3. Proxied POST with matching https Origin + X-Real-IP succeeds.
    const requestId = randomUUID();
    const payload = JSON.stringify({
      requestId,
      dealership: 'โชว์รูมจาการ์ตา',
      city: 'กรุงเทพฯ',
      contactName: 'ทดสอบ',
      email: 'selfhost-qa@example.invalid',
      phone: '+66 81 222 3333',
      kind: 'new',
      teamSize: '2-3',
      enquiries: '30-100',
      tools: 'LINE',
      goal: 'Self-hosted check',
      feedback: true,
      privacy: true,
      locale: 'th',
      website: '',
    });
    const postRes = await rawHttp(
      port,
      'POST',
      '/api/recruit/applications',
      {
        Host: publicHost,
        Origin: publicOrigin,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
        'X-Real-IP': '203.0.113.55',
        'X-Request-Id': 'req-jkt-001',
      },
      payload,
    );
    assert.equal(postRes.status, 200, postRes.body);
    assert.deepEqual(JSON.parse(postRes.body), { id: requestId, received: true });

    // 4. SQLite file is in WAL mode.
    const dbCheck = new DatabaseSync(dbPath, { readOnly: true });
    try {
      const mode = dbCheck.prepare('PRAGMA journal_mode').get();
      assert.equal(String(mode.journal_mode).toLowerCase(), 'wal');
    } finally {
      dbCheck.close();
    }

    // 5. Online WAL-safe backup runs while Next.js is still live and passes verify-migration --target-only.
    const bkpRes = spawnSync(
      process.execPath,
      [path.join(root, 'deploy/backup-sqlite.mjs'), '--source', dbPath, '--out-dir', backupDir, '--keep', '3'],
      { cwd: root, env: baseEnv, encoding: 'utf8' },
    );
    assert.equal(bkpRes.status, 0, bkpRes.stderr);
    const bkpInfo = JSON.parse(bkpRes.stdout);
    assert.equal(bkpInfo.ok, true);
    assert.ok(fs.existsSync(bkpInfo.backup));

    const verifyBkp = spawnSync(
      process.execPath,
      [path.join(root, 'scripts/verify-migration.mjs'), '--target-only', '--json'],
      { cwd: root, env: { ...baseEnv, CRM_DATABASE_URL: 'file:' + bkpInfo.backup }, encoding: 'utf8' },
    );
    assert.equal(verifyBkp.status, 0, verifyBkp.stderr);
    const verifyJson = JSON.parse(verifyBkp.stdout);
    assert.equal(verifyJson.ok, true);
    assert.equal(verifyJson.tablesChecked, 25);
    assert.equal(verifyJson.tables.crm_pilot_applications.targetCount, 2);
    assert.equal(verifyJson.tables.crm_pilot_funnel_daily.targetCount, 3);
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
