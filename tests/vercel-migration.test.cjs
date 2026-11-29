const assert = require('node:assert/strict');
const { createHash, randomUUID } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { test } = require('node:test');

const root = path.resolve(__dirname, '..');

function runScript(script, args, env = {}) {
  return spawnSync(process.execPath, [path.join(root, script), ...args], {
    cwd: root,
    env: { ...process.env, ...env },
    encoding: 'utf8',
  });
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function buildSyntheticSnapshot(now) {
  const managerUserId = 'mgr-qa-001';
  const activeSalesUserId = 'sales-qa-mali';
  const disabledSalesUserId = 'sales-qa-disabled';
  const entryId = 'entry-qa-001';
  const convertedIntakeId = 'intake-qa-conv-001';
  const pendingIntakeId = 'intake-qa-pend-001';
  const inviteActiveId = 'invite-qa-active';
  const inviteUsedId = 'invite-qa-used';

  const workspaceData = {
    sampleMode: true,
    employees: [
      { id: 'mali', name: 'Mali', thai: 'มะลิ', active: true },
      { id: 'arun', name: 'Arun', thai: 'อรุณ', active: false },
    ],
    leads: [
      {
        id: 'LD-1004',
        name: 'Suda',
        thai: 'สุดา',
        model: 'BYD DOLPHIN',
        source: 'platform',
        stage: 'contacted',
        owner: 'mali',
        createdAt: now - 30 * 86400000,
        assignedAt: now - 30 * 86400000 + 60000,
        acceptedAt: now - 30 * 86400000 + 120000,
        firstAttemptAt: now - 30 * 86400000 + 180000,
        contactedAt: now - 30 * 86400000 + 180000,
        quality: 'valid',
        billing: 'accepted',
        consent: true,
        duplicateOf: null,
        price: 250,
        budget: '600,000–900,000',
        purchaseWindow: '30',
        contact: 'SAMPLE-004',
        nextTask: '',
        disputeReason: '',
        frozenInvoice: 'INV-202610',
        period: '2026-10',
        activities: [{ id: 'act-1', at: now - 30 * 86400000, actor: 'MCar Lead', key: 'created', values: { source: 'platform' } }],
      },
      {
        id: 'LD-1007',
        name: 'Chai',
        thai: 'ชัย',
        model: 'BYD SEALION 7',
        source: 'platform',
        stage: 'tested',
        owner: 'arun',
        createdAt: now - 29 * 86400000,
        assignedAt: now - 29 * 86400000 + 60000,
        acceptedAt: now - 29 * 86400000 + 120000,
        firstAttemptAt: now - 29 * 86400000 + 180000,
        contactedAt: now - 29 * 86400000 + 180000,
        quality: 'valid',
        billing: 'disputed',
        consent: true,
        duplicateOf: null,
        price: 250,
        budget: '900,000–1,200,000',
        purchaseWindow: '30',
        contact: 'SAMPLE-007',
        nextTask: '',
        disputeReason: 'sampleDuplicate',
        frozenInvoice: null,
        period: '2026-10',
        activities: [{ id: 'act-2', at: now - 29 * 86400000, actor: 'MCar Lead', key: 'created', values: { source: 'platform' } }],
      },
      {
        id: 'LD-2001',
        name: 'Ploy',
        thai: 'พลอย',
        model: 'DEEPAL S05',
        source: 'website',
        acquisition: 'store',
        stage: 'scheduled',
        owner: 'mali',
        createdAt: now - 86400000,
        assignedAt: now - 86400000 + 60000,
        acceptedAt: now - 86400000 + 120000,
        firstAttemptAt: now - 86400000 + 180000,
        contactedAt: now - 86400000 + 180000,
        quality: 'valid',
        billing: 'na',
        consent: true,
        duplicateOf: null,
        price: 0,
        budget: '',
        purchaseWindow: '',
        contact: 'qa.ploy@example.invalid',
        contactKind: 'email',
        contacts: [{ kind: 'email', value: 'qa.ploy@example.invalid' }],
        consentEvidence: 'public-form-v1 / ' + entryId,
        consentAt: now - 86400000,
        consentBy: managerUserId,
        intake: {
          id: convertedIntakeId,
          kind: 'form',
          channel: 'website',
          campaign: 'QA Bangkok Campaign',
          adId: '',
          formId: '',
          raw: 'Synthetic inquiry',
          note: 'Synthetic inquiry',
          receivedAt: now - 86400000,
        },
        nextTask: 'Confirm test drive',
        nextFollowUpAt: now + 3600000,
        disputeReason: '',
        frozenInvoice: null,
        period: '2026-11',
        activities: [{ id: 'act-3', at: now - 86400000, actor: 'Manager', key: 'created', values: { source: 'website' } }],
      },
      {
        id: 'LD-2002',
        name: 'Narin',
        thai: 'นรินทร์',
        model: 'BYD ATTO 3',
        source: 'platform',
        stage: 'new',
        owner: null,
        createdAt: now - 3600000,
        assignedAt: null,
        acceptedAt: null,
        firstAttemptAt: null,
        contactedAt: null,
        quality: 'valid',
        billing: 'accepted',
        consent: true,
        duplicateOf: null,
        price: 250,
        budget: '',
        purchaseWindow: '',
        contact: 'SAMPLE-202',
        nextTask: '',
        disputeReason: '',
        frozenInvoice: null,
        period: '2026-11',
        activities: [{ id: 'act-4', at: now - 3600000, actor: 'MCar Lead', key: 'created', values: { source: 'platform' } }],
      },
    ],
    appointments: [
      { id: 'AP-2001', leadId: 'LD-2001', at: new Date(now + 7200000).toISOString(), status: 'booked', note: 'Showroom check-in' },
    ],
    invoices: [
      {
        id: 'INV-202610',
        period: '2026-10',
        at: now - 15 * 86400000,
        subscription: 5000,
        lines: [{ id: 'LD-1004', name: 'Suda', model: 'BYD DOLPHIN', price: 250 }],
        leadTotal: 250,
        total: 5250,
      },
    ],
    audit: [
      { id: 'aud-1', at: now - 15 * 86400000, actor: 'Manager', key: 'invoiced', values: { invoice: 'INV-202610', total: 5250 } },
    ],
  };

  const managerToken = 'a'.repeat(64);
  const salesToken = 'b'.repeat(64);

  return {
    tokens: { managerToken, salesToken },
    snapshot: {
      schema: 'mcar-full-export-v1',
      tables: {
        crm_workspaces: [
          {
            id: 'primary',
            name: 'MCar Lead',
            owner_user_id: managerUserId,
            revision: 21,
            data: JSON.stringify(workspaceData),
            last_mutation: 'mut-qa-21',
            created_at: now - 40 * 86400000,
            updated_at: now - 3600000,
          },
        ],
        crm_members: [
          { user_id: managerUserId, workspace_id: 'primary', role: 'manager', employee_id: null, name: 'QA Manager', email: 'manager@example.invalid', locale: 'zh', active: 1, created_at: now - 40 * 86400000 },
          { user_id: activeSalesUserId, workspace_id: 'primary', role: 'sales', employee_id: 'mali', name: 'Mali', email: 'mali@example.invalid', locale: 'th', active: 1, created_at: now - 20 * 86400000 },
          { user_id: disabledSalesUserId, workspace_id: 'primary', role: 'sales', employee_id: 'arun', name: 'Arun', email: 'arun@example.invalid', locale: 'en', active: 0, created_at: now - 20 * 86400000 },
        ],
        crm_invites: [
          { id: inviteUsedId, workspace_id: 'primary', token_hash: sha256('inv-used'), email: 'mali@example.invalid', name: 'Mali', employee_id: 'mali', expires_at: now + 86400000, used_by: activeSalesUserId, revoked: 0, created_at: now - 21 * 86400000, request_id: 'req-inv-used', locale: 'th' },
          { id: inviteActiveId, workspace_id: 'primary', token_hash: sha256('inv-pending'), email: 'pending@example.invalid', name: 'Pending', employee_id: 'arun', expires_at: now + 7 * 86400000, used_by: null, revoked: 0, created_at: now - 3600000, request_id: 'req-inv-pending', locale: 'th' },
        ],
        crm_trial_views: [],
        crm_mutation_receipts: [
          { id: `${managerUserId}:req-21`, user_id: managerUserId, revision: 21, created_at: now - 3600000 },
        ],
        crm_mail_settings: [
          { workspace_id: 'primary', from_address: 'MCar Lead <invite@mechanichead.com>', key_cipher: 'v1:synthetic-cipher-key', webhook_cipher: null, updated_at: now - 10 * 86400000 },
        ],
        crm_mail_jobs: [
          { id: 'job-delivered', workspace_id: 'primary', invitation_id: inviteUsedId, status: 'delivered', payload: null, config_hash: 'hash-1', provider_id: 'prov-1', attempts: 1, lease_until: 0, next_attempt_at: 0, first_attempt_at: now - 21 * 86400000, last_code: null, event_at: now - 21 * 86400000, created_at: now - 21 * 86400000, updated_at: now - 21 * 86400000 },
          { id: 'job-pending', workspace_id: 'primary', invitation_id: inviteActiveId, status: 'pending', payload: null, config_hash: null, provider_id: null, attempts: 0, lease_until: 0, next_attempt_at: 0, first_attempt_at: null, last_code: null, event_at: 0, created_at: now - 3600000, updated_at: now - 3600000 },
        ],
        crm_mail_events: [
          { id: 'evt-1', provider_id: 'prov-1', status: 'delivered', at: now - 21 * 86400000 },
        ],
        crm_auth_accounts: [
          { id: 'acc-mgr', email: 'manager@example.invalid', name: 'QA Manager', member_user_id: managerUserId, created_at: now - 40 * 86400000 },
          { id: 'acc-mali', email: 'mali@example.invalid', name: 'Mali', member_user_id: activeSalesUserId, created_at: now - 20 * 86400000 },
          { id: 'acc-outsider', email: 'outsider@example.invalid', name: 'Outsider', member_user_id: null, created_at: now - 5 * 86400000 },
        ],
        crm_auth_sessions: [
          { token_hash: sha256(managerToken), account_id: 'acc-mgr', expires_at: now + 86400000, created_at: now - 1000 },
          { token_hash: sha256(salesToken), account_id: 'acc-mali', expires_at: now + 86400000, created_at: now - 1000 },
        ],
        crm_auth_challenges: [],
        crm_auth_config: [
          { id: 1, client_id: '123-synthetic.apps.googleusercontent.com', secret_cipher: 'v1:synthetic-google-cipher', enabled: 1 },
        ],
        crm_auth_google_states: [],
        crm_auth_google_ids: [
          { subject: 'google-sub-mgr', account_id: 'acc-mgr' },
          { subject: 'google-sub-outsider', account_id: 'acc-outsider' },
        ],
        crm_business_backups: [
          { id: 'bkp-1', workspace_id: 'primary', revision: 21, data: JSON.stringify(workspaceData), reason: 'manual', actor_user_id: managerUserId, created_at: now - 3600000 },
        ],
        crm_intake_entries: [
          { id: entryId, workspace_id: 'primary', slug: 'c'.repeat(32), name: 'QA Bangkok Campaign', channel: 'website', model: 'DEEPAL S05', locale: 'th', active: 1, sample_mode: 1, created_by: managerUserId, request_id: 'req-entry-1', created_at: now - 10 * 86400000 },
        ],
        crm_intake_batches: [],
        crm_intake_items: [
          { id: convertedIntakeId, workspace_id: 'primary', entry_id: entryId, sample_mode: 1, channel: 'website', kind: 'form', payload: JSON.stringify({ name: 'Ploy', model: 'DEEPAL S05', phone: '', line: '', email: 'qa.ploy@example.invalid', consent: true, evidence: 'public-form-v1 / ' + entryId, note: 'Synthetic inquiry', campaign: 'QA Bangkok Campaign', adId: '', formId: '' }), raw_text: 'Synthetic inquiry', status: 'converted', lead_id: 'LD-2001', version: 2, created_by: 'public:' + entryId, request_id: 'req-intake-conv', fingerprint: 'fp-conv', ip_hash: 'ip-1', batch_id: null, created_at: now - 86400000, updated_at: now - 86400000 },
          { id: pendingIntakeId, workspace_id: 'primary', entry_id: entryId, sample_mode: 1, channel: 'website', kind: 'form', payload: JSON.stringify({ name: 'Pending Buyer', model: 'BYD ATTO 3', phone: '0812345678', line: '', email: '', consent: true, evidence: 'public-form-v1 / ' + entryId, note: '', campaign: 'QA Bangkok Campaign', adId: '', formId: '' }), raw_text: '', status: 'pending', lead_id: null, version: 1, created_by: 'public:' + entryId, request_id: 'req-intake-pend', fingerprint: 'fp-pend', ip_hash: 'ip-2', batch_id: null, created_at: now - 1800000, updated_at: now - 1800000 },
        ],
        crm_line_connections: [],
        crm_line_threads: [],
        crm_line_messages: [],
        crm_line_events: [],
        crm_pilot_applications: [
          { id: randomUUID(), payload_hash: 'app-hash-1', dealership: 'โชว์รูมตัวอย่าง', contact_name: 'สมชาย', email: 'dealer@example.invalid', phone: '+66 81 111 2222', city: 'กรุงเทพฯ', kind: 'new', team_size: '2-3', enquiries: '30-100', tools: 'LINE + Excel', goal: 'Follow-up speed', locale: 'th', terms_version: '2026-11-11', ip_hash: 'ip-app', status: 'new', version: 1, created_at: now - 7200000, updated_at: now - 7200000 },
        ],
        crm_pilot_funnel_daily: [
          { id: '2020-01-02|pilot_view|th|example', day: '2020-01-02', event: 'pilot_view', lang: 'th', utm_source: 'example', count: 9, updated_at: now },
          { id: '2020-01-01|pilot_line_click|en|direct', day: '2020-01-01', event: 'pilot_line_click', lang: 'en', utm_source: 'direct', count: 4, updated_at: now },
        ],
        crm_auth_events: [],
      },
    },
  };
}

test('migrate, import, and verify 25 tables with positive and negative reconciliation checks', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcar-vercel-mig-'));
  const targetPath = path.join(dir, 'target.sqlite');
  const rekeyPath = path.join(dir, 'rekey.sqlite');
  const snapshotPath = path.join(dir, 'source.json');
  const legacyPath = path.join(dir, 'legacy.sqlite');
  const legacyTargetUrl = 'file:' + path.join(dir, 'legacy-target.sqlite');
  const targetUrl = 'file:' + targetPath;
  const rekeyUrl = 'file:' + rekeyPath;

  try {
    const { snapshot } = buildSyntheticSnapshot(Date.now());
    fs.writeFileSync(snapshotPath, JSON.stringify(snapshot, null, 2));

    // 1. Schema migration is idempotent.
    let res = runScript('scripts/migrate-vercel-db.mjs', [], { TURSO_DATABASE_URL: targetUrl });
    assert.equal(res.status, 0, res.stderr);
    res = runScript('scripts/migrate-vercel-db.mjs', [], { TURSO_DATABASE_URL: targetUrl });
    assert.equal(res.status, 0, res.stderr);

    // 2. Dry-run succeeds without writing rows.
    res = runScript('scripts/import-vercel-db.mjs', ['--source-json', snapshotPath, '--dry-run', '--json'], { TURSO_DATABASE_URL: targetUrl });
    assert.equal(res.status, 0, res.stderr);
    const dryReport = JSON.parse(res.stdout);
    assert.equal(dryReport.dryRun, true);
    assert.equal(dryReport.plannedRows.crm_workspaces, 1);
    assert.equal(dryReport.plannedRows.crm_members, 3);
    assert.equal(dryReport.plannedRows.crm_pilot_funnel_daily, 2);

    // 3. Full import succeeds, and a second run without --replace is safely refused.
    res = runScript('scripts/import-vercel-db.mjs', ['--source-json', snapshotPath, '--json'], { TURSO_DATABASE_URL: targetUrl });
    assert.equal(res.status, 0, res.stderr);
    const importReport = JSON.parse(res.stdout);
    assert.equal(importReport.ok, true);
    assert.equal(importReport.importedRows.crm_pilot_applications, 1);
    assert.equal(importReport.importedRows.crm_pilot_funnel_daily, 2);
    const legacyDb = new DatabaseSync(targetPath, { readOnly: true });
    try {
      const attribution = legacyDb.prepare('SELECT utm_source, utm_medium, utm_campaign FROM crm_pilot_applications').get();
      assert.deepEqual({ ...attribution }, { utm_source: '', utm_medium: '', utm_campaign: '' });
    } finally {
      legacyDb.close();
    }

    res = runScript('scripts/import-vercel-db.mjs', ['--source-json', snapshotPath], { TURSO_DATABASE_URL: targetUrl });
    assert.notEqual(res.status, 0, 'non-empty target must refuse overwrite without --replace');
    assert.match(res.stderr, /not empty/i);

    // 4. Positive verification: 25 tables + exact billing + cross-table integrity pass.
    res = runScript('scripts/verify-migration.mjs', ['--source-json', snapshotPath, '--json'], { TURSO_DATABASE_URL: targetUrl });
    assert.equal(res.status, 0, res.stderr);
    const okReport = JSON.parse(res.stdout);
    assert.equal(okReport.ok, true);
    assert.equal(okReport.tablesChecked, 25);
    assert.deepEqual(okReport.tables.crm_pilot_funnel_daily, { sourceCount: 2, targetCount: 2, digestMatch: true, status: 'match' });
    assert.equal(okReport.mismatches.length, 0);
    assert.equal(okReport.workspaces.primary.revision, 21);
    assert.equal(okReport.workspaces.primary.billing.periods['2026-10'].total, 5250);
    assert.equal(okReport.workspaces.primary.billing.periods['2026-10'].locked, true);
    assert.equal(okReport.workspaces.primary.billing.periods['2026-11'].leadTotal, 250);
    assert.equal(okReport.workspaces.primary.billing.periods['2026-11'].total, 5250);
    assert.ok(okReport.warnings.some(w => w.includes('Unexpired auth sessions')));
    assert.ok(okReport.warnings.some(w => w.includes('Non-terminal mail jobs')));

    // A SQLite backup from before attribution and funnel analytics can still be imported and verified.
    const original = new DatabaseSync(targetPath);
    try {
      original.prepare('VACUUM INTO ?').run(legacyPath);
    } finally {
      original.close();
    }
    const legacySqlite = new DatabaseSync(legacyPath);
    try {
      for (const column of ['utm_source', 'utm_medium', 'utm_campaign']) {
        legacySqlite.exec(`ALTER TABLE crm_pilot_applications DROP COLUMN ${column}`);
      }
      legacySqlite.exec('DROP TABLE crm_pilot_funnel_daily');
    } finally {
      legacySqlite.close();
    }
    res = runScript('scripts/migrate-vercel-db.mjs', [], { TURSO_DATABASE_URL: legacyTargetUrl });
    assert.equal(res.status, 0, res.stderr);
    res = runScript('scripts/import-vercel-db.mjs', ['--source-sqlite', legacyPath, '--json'], { TURSO_DATABASE_URL: legacyTargetUrl });
    assert.equal(res.status, 0, res.stderr);
    assert.equal(JSON.parse(res.stdout).importedRows.crm_pilot_funnel_daily, 0);
    res = runScript('scripts/verify-migration.mjs', ['--source-sqlite', legacyPath, '--json'], { TURSO_DATABASE_URL: legacyTargetUrl });
    assert.equal(res.status, 0, res.stderr);
    assert.equal(JSON.parse(res.stdout).ok, true);

    // 5. --rekey-clear-secrets imports non-secret tables and verifies cleanly with --rekey-cleared-secrets.
    res = runScript('scripts/migrate-vercel-db.mjs', [], { TURSO_DATABASE_URL: rekeyUrl });
    assert.equal(res.status, 0, res.stderr);
    res = runScript('scripts/import-vercel-db.mjs', ['--source-json', snapshotPath, '--rekey-clear-secrets', '--json'], { TURSO_DATABASE_URL: rekeyUrl });
    assert.equal(res.status, 0, res.stderr);
    const rekeyImport = JSON.parse(res.stdout);
    assert.equal(rekeyImport.importedRows.crm_mail_settings, 0);
    assert.equal(rekeyImport.importedRows.crm_auth_config, 0);
    assert.ok(rekeyImport.reconfigureRequired.length >= 2);

    res = runScript('scripts/verify-migration.mjs', ['--source-json', snapshotPath, '--rekey-cleared-secrets', '--json'], { TURSO_DATABASE_URL: rekeyUrl });
    assert.equal(res.status, 0, res.stderr);
    const rekeyVerify = JSON.parse(res.stdout);
    assert.equal(rekeyVerify.ok, true);
    assert.equal(rekeyVerify.tables.crm_mail_settings.status, 'cleared_expected');
    assert.equal(rekeyVerify.tables.crm_auth_config.status, 'cleared_expected');

    // 6. Negative test A: tamper invoice amount -> verify fails and reports mismatch + invoice math error.
    const db = new DatabaseSync(targetPath);
    try {
      const ws = db.prepare("SELECT data FROM crm_workspaces WHERE id='primary'").get();
      const tampered = JSON.parse(ws.data);
      tampered.invoices[0].total = 9999;
      db.prepare("UPDATE crm_workspaces SET data=? WHERE id='primary'").run(JSON.stringify(tampered));
      db.prepare('UPDATE crm_pilot_funnel_daily SET count=count+1').run();
    } finally {
      db.close();
    }
    res = runScript('scripts/verify-migration.mjs', ['--source-json', snapshotPath, '--json'], { TURSO_DATABASE_URL: targetUrl });
    assert.notEqual(res.status, 0);
    const tamperedReport = JSON.parse(res.stdout);
    assert.equal(tamperedReport.ok, false);
    assert.ok(tamperedReport.mismatches.some(m => m.includes('INV-202610')));
    assert.equal(tamperedReport.tables.crm_pilot_funnel_daily.digestMatch, false);

    // 7. Negative test B: re-import cleanly, then break converted intake link -> target-only audit catches broken link.
    res = runScript('scripts/import-vercel-db.mjs', ['--source-json', snapshotPath, '--replace'], { TURSO_DATABASE_URL: targetUrl });
    assert.equal(res.status, 0, res.stderr);
    const db2 = new DatabaseSync(targetPath);
    try {
      db2.prepare("UPDATE crm_intake_items SET lead_id='LD-MISSING' WHERE id='intake-qa-conv-001'").run();
    } finally {
      db2.close();
    }
    res = runScript('scripts/verify-migration.mjs', ['--target-only', '--json'], { TURSO_DATABASE_URL: targetUrl });
    assert.notEqual(res.status, 0);
    const brokenLinkReport = JSON.parse(res.stdout);
    assert.equal(brokenLinkReport.ok, false);
    assert.ok(brokenLinkReport.mismatches.some(m => m.includes('LD-MISSING') || m.includes('intake-qa-conv-001')));

    // 8. Negative test C: break auth account -> member link -> target-only audit catches identity drift.
    res = runScript('scripts/import-vercel-db.mjs', ['--source-json', snapshotPath, '--replace'], { TURSO_DATABASE_URL: targetUrl });
    assert.equal(res.status, 0, res.stderr);
    const db3 = new DatabaseSync(targetPath);
    try {
      db3.prepare("UPDATE crm_auth_accounts SET member_user_id='missing-user' WHERE id='acc-mali'").run();
    } finally {
      db3.close();
    }
    res = runScript('scripts/verify-migration.mjs', ['--target-only', '--json'], { TURSO_DATABASE_URL: targetUrl });
    assert.notEqual(res.status, 0);
    const brokenMemberReport = JSON.parse(res.stdout);
    assert.equal(brokenMemberReport.ok, false);
    assert.ok(brokenMemberReport.mismatches.some(m => m.includes('missing-user')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

module.exports = { buildSyntheticSnapshot };
