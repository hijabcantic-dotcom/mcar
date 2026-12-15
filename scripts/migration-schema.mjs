import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';

/**
 * All 25 tables in siam-lead-crm / mcar-lead-vercel,
 * ordered topologically so foreign-key parents are always inserted before children.
 */
export const TABLES = [
  {
    name: 'crm_workspaces',
    pk: 'id',
    columns: ['id', 'name', 'owner_user_id', 'revision', 'data', 'last_mutation', 'created_at', 'updated_at'],
    secret: false,
  },
  {
    name: 'crm_members',
    pk: 'user_id',
    columns: ['user_id', 'workspace_id', 'role', 'employee_id', 'name', 'email', 'locale', 'active', 'created_at'],
    secret: false,
  },
  {
    name: 'crm_invites',
    pk: 'id',
    columns: ['id', 'workspace_id', 'token_hash', 'email', 'name', 'employee_id', 'role', 'expires_at', 'used_by', 'revoked', 'created_at', 'request_id', 'locale'],
    defaults: { role: 'sales' },
    secret: false,
  },
  {
    name: 'crm_trial_views',
    pk: 'token_hash',
    columns: ['token_hash', 'user_id', 'employee_id', 'expires_at'],
    secret: false,
  },
  {
    name: 'crm_mutation_receipts',
    pk: 'id',
    columns: ['id', 'user_id', 'revision', 'created_at'],
    secret: false,
  },
  {
    name: 'crm_mail_settings',
    pk: 'workspace_id',
    columns: ['workspace_id', 'from_address', 'key_cipher', 'webhook_cipher', 'updated_at'],
    secret: true,
  },
  {
    name: 'crm_mail_jobs',
    pk: 'id',
    columns: ['id', 'workspace_id', 'invitation_id', 'status', 'payload', 'config_hash', 'provider_id', 'attempts', 'lease_until', 'next_attempt_at', 'first_attempt_at', 'last_code', 'event_at', 'created_at', 'updated_at'],
    secret: false,
  },
  {
    name: 'crm_mail_events',
    pk: 'id',
    columns: ['id', 'provider_id', 'status', 'at'],
    secret: false,
  },
  {
    name: 'crm_auth_accounts',
    pk: 'id',
    columns: ['id', 'email', 'name', 'member_user_id', 'created_at'],
    secret: false,
  },
  {
    name: 'crm_auth_sessions',
    pk: 'token_hash',
    columns: ['token_hash', 'account_id', 'expires_at', 'created_at'],
    secret: false,
  },
  {
    name: 'crm_auth_challenges',
    pk: 'id',
    columns: ['id', 'email', 'name', 'locale', 'code_hash', 'token_hash', 'ip_hash', 'created_at', 'expires_at', 'attempts', 'used_at'],
    secret: false,
  },
  {
    name: 'crm_auth_config',
    pk: 'id',
    columns: ['id', 'client_id', 'secret_cipher', 'enabled'],
    secret: true,
  },
  {
    name: 'crm_auth_google_states',
    pk: 'state_hash',
    columns: ['state_hash', 'binder_hash', 'verifier_cipher', 'nonce', 'client_id', 'locale', 'expires_at', 'used_at', 'created_at', 'ip_hash'],
    secret: true,
  },
  {
    name: 'crm_auth_google_ids',
    pk: 'subject',
    columns: ['subject', 'account_id'],
    secret: false,
  },
  {
    name: 'crm_business_backups',
    pk: 'id',
    columns: ['id', 'workspace_id', 'revision', 'data', 'reason', 'actor_user_id', 'created_at'],
    secret: false,
  },
  {
    name: 'crm_intake_entries',
    pk: 'id',
    columns: ['id', 'workspace_id', 'slug', 'name', 'channel', 'model', 'locale', 'active', 'sample_mode', 'created_by', 'request_id', 'created_at'],
    secret: false,
  },
  {
    name: 'crm_intake_batches',
    pk: 'id',
    columns: ['id', 'workspace_id', 'created_by', 'fingerprint', 'summary', 'created_at'],
    secret: false,
  },
  {
    name: 'crm_intake_items',
    pk: 'id',
    columns: ['id', 'workspace_id', 'entry_id', 'sample_mode', 'channel', 'kind', 'payload', 'raw_text', 'status', 'lead_id', 'version', 'created_by', 'request_id', 'fingerprint', 'ip_hash', 'batch_id', 'created_at', 'updated_at'],
    secret: false,
  },
  {
    name: 'crm_line_connections',
    pk: 'id',
    columns: ['id', 'workspace_id', 'bot_id', 'name', 'basic_id', 'secret_cipher', 'token_cipher', 'enabled', 'sample_mode', 'verified_at', 'received_at', 'updated_at'],
    secret: true,
  },
  {
    name: 'crm_line_threads',
    pk: 'id',
    columns: ['id', 'connection_id', 'sample_mode', 'user_id', 'intake_id', 'created_at'],
    secret: false,
  },
  {
    name: 'crm_line_messages',
    pk: 'id',
    columns: ['id', 'connection_id', 'sample_mode', 'intake_id', 'user_id', 'message_id', 'event_id', 'type', 'body', 'withdrawn', 'sent_at', 'received_at'],
    secret: false,
  },
  {
    name: 'crm_line_events',
    pk: 'id',
    columns: ['id', 'connection_id', 'applied', 'created_at'],
    secret: false,
  },
  {
    name: 'crm_pilot_applications',
    pk: 'id',
    columns: ['id', 'payload_hash', 'dealership', 'contact_name', 'email', 'phone', 'city', 'kind', 'team_size', 'enquiries', 'tools', 'goal', 'locale', 'terms_version', 'ip_hash', 'status', 'version', 'created_at', 'updated_at', 'utm_source', 'utm_medium', 'utm_campaign'],
    defaults: { utm_source: '', utm_medium: '', utm_campaign: '' },
    secret: false,
  },
  {
    name: 'crm_pilot_funnel_daily',
    pk: 'id',
    columns: ['id', 'day', 'event', 'lang', 'utm_source', 'count', 'updated_at'],
    defaults: { utm_source: '', count: 0 },
    legacyOptional: true,
    secret: false,
  },
  {
    name: 'crm_auth_events',
    pk: 'id',
    columns: ['id', 'stage', 'reason', 'provider_status', 'request_ref', 'created_at'],
    secret: false,
  },
];

export const TABLE_MAP = new Map(TABLES.map(t => [t.name, t]));
export const SECRET_TABLES = new Set(TABLES.filter(t => t.secret).map(t => t.name));
export const LINE_DEPENDENT_TABLES = new Set(['crm_line_threads', 'crm_line_messages', 'crm_line_events']);

export function normalizeRow(tableDef, raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`Invalid row object in table ${tableDef.name}`);
  }
  const out = {};
  for (const col of tableDef.columns) {
    out[col] = raw[col] ?? tableDef.defaults?.[col] ?? null;
  }
  return out;
}

export function sortRows(tableDef, rows) {
  return [...rows].sort((a, b) => {
    const av = String(a[tableDef.pk] ?? '');
    const bv = String(b[tableDef.pk] ?? '');
    return av < bv ? -1 : av > bv ? 1 : 0;
  });
}

export function tableDigest(tableDef, rows) {
  const canonical = sortRows(tableDef, rows.map(r => normalizeRow(tableDef, r)));
  return createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
}

export async function loadSourceTables({ sourceJson, sourceSqlite }) {
  if (Boolean(sourceJson) === Boolean(sourceSqlite)) {
    throw new Error('Provide exactly one of --source-json or --source-sqlite.');
  }
  const tables = {};
  if (sourceJson) {
    const raw = JSON.parse(await readFile(sourceJson, 'utf8'));
    const container = raw && typeof raw === 'object' && raw.tables && typeof raw.tables === 'object' ? raw.tables : raw;
    if (!container || typeof container !== 'object' || Array.isArray(container)) {
      throw new Error('Invalid JSON snapshot: expected { tables: { ... } } or table map.');
    }
    const unknown = Object.keys(container).filter(k => !TABLE_MAP.has(k));
    if (unknown.length) {
      throw new Error(`Unknown table(s) in source JSON: ${unknown.join(', ')}`);
    }
    for (const def of TABLES) {
      const list = container[def.name] ?? [];
      if (!Array.isArray(list)) throw new Error(`Expected array for table ${def.name}`);
      tables[def.name] = list.map(r => normalizeRow(def, r));
    }
    return tables;
  }

  const sqlite = new DatabaseSync(sourceSqlite, { readOnly: true });
  try {
    const existing = new Set(
      sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name),
    );
    for (const def of TABLES) {
      if (!existing.has(def.name)) {
        if (def.legacyOptional) {
          tables[def.name] = [];
          continue;
        }
        throw new Error(`Source SQLite is missing table ${def.name}`);
      }
      let columns = def.columns;
      if (def.defaults) {
        const available = new Set(sqlite.prepare(`PRAGMA table_info(\`${def.name}\`)`).all().map(row => row.name));
        columns = columns.filter(col => available.has(col) || !Object.hasOwn(def.defaults, col));
      }
      const cols = columns.map(c => `\`${c}\``).join(', ');
      const rows = sqlite.prepare(`SELECT ${cols} FROM \`${def.name}\``).all();
      tables[def.name] = rows.map(r => normalizeRow(def, r));
    }
  } finally {
    sqlite.close();
  }
  return tables;
}

export async function loadLibsqlTables(client) {
  const res = await client.execute("SELECT name FROM sqlite_master WHERE type='table'");
  const existing = new Set(res.rows.map(r => String(r.name)));
  const missing = TABLES.map(t => t.name).filter(name => !existing.has(name));
  if (missing.length) {
    throw new Error(`Target database is missing table(s): ${missing.join(', ')}. Run npm run db:migrate first.`);
  }
  const tables = {};
  for (const def of TABLES) {
    const cols = def.columns.map(c => `\`${c}\``).join(', ');
    const result = await client.execute(`SELECT ${cols} FROM \`${def.name}\``);
    tables[def.name] = result.rows.map(row => normalizeRow(def, row));
  }
  return tables;
}

function isEligible(lead) {
  return lead.source === 'platform' && lead.quality === 'valid' && lead.consent === true && !lead.duplicateOf;
}

/**
 * Mirrors lib/statement.ts statementView() per billing period for exact reconciliation.
 */
export function summarizeWorkspaceBilling(data) {
  const leads = Array.isArray(data.leads) ? data.leads : [];
  const invoices = Array.isArray(data.invoices) ? data.invoices : [];
  const periods = [...new Set([...leads.map(l => l.period), ...invoices.map(i => i.period)].filter(Boolean))].sort();
  const byPeriod = {};
  for (const period of periods) {
    const invoice = invoices.find(i => i.period === period) || null;
    const rows = leads.filter(l => l.period === period);
    const accepted = invoice ? invoice.lines : rows.filter(l => isEligible(l) && l.billing === 'accepted');
    const leadTotal = invoice ? invoice.leadTotal : accepted.reduce((sum, l) => sum + Number(l.price || 0), 0);
    const subscription = invoice ? invoice.subscription : (data.sampleMode ? 5000 : Number(data.pricing?.subscription || 0));
    const total = invoice ? invoice.total : subscription + leadTotal;
    byPeriod[period] = {
      period,
      leadCount: rows.length,
      platformCount: rows.filter(l => l.source === 'platform').length,
      ownCount: rows.filter(l => l.source !== 'platform').length,
      acceptedCount: accepted.length,
      pendingCount: rows.filter(l => l.source === 'platform' && l.billing === 'pending').length,
      disputedCount: rows.filter(l => l.source === 'platform' && l.billing === 'disputed').length,
      rejectedCount: rows.filter(l => l.source === 'platform' && l.billing === 'rejected').length,
      locked: Boolean(invoice),
      invoiceId: invoice?.id ?? null,
      subscription,
      leadTotal,
      total,
    };
  }
  return {
    sampleMode: Boolean(data.sampleMode),
    pricing: data.pricing ?? null,
    employeeCount: Array.isArray(data.employees) ? data.employees.length : 0,
    activeEmployeeCount: Array.isArray(data.employees) ? data.employees.filter(e => e.active).length : 0,
    leadCount: leads.length,
    appointmentCount: Array.isArray(data.appointments) ? data.appointments.length : 0,
    invoiceCount: invoices.length,
    auditCount: Array.isArray(data.audit) ? data.audit.length : 0,
    periods: byPeriod,
  };
}

export function auditIntegrity(tables, now = Date.now()) {
  const errors = [];
  const warnings = [];
  const workspaces = tables.crm_workspaces || [];
  const wsById = new Map(workspaces.map(w => [w.id, w]));
  const parsedWorkspaces = new Map();

  for (const ws of workspaces) {
    let data;
    try {
      data = JSON.parse(ws.data);
    } catch {
      errors.push(`Workspace ${ws.id}: invalid JSON in data column`);
      continue;
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      errors.push(`Workspace ${ws.id}: data is not a JSON object`);
      continue;
    }
    for (const key of ['employees', 'leads', 'appointments', 'invoices', 'audit']) {
      if (!Array.isArray(data[key])) errors.push(`Workspace ${ws.id}: missing array data.${key}`);
    }
    parsedWorkspaces.set(ws.id, data);

    const employees = new Map((data.employees || []).map(e => [e.id, e]));
    const leadIds = new Set();
    const leadsById = new Map();
    for (const lead of data.leads || []) {
      if (leadIds.has(lead.id)) errors.push(`Workspace ${ws.id}: duplicate lead id ${lead.id}`);
      leadIds.add(lead.id);
      leadsById.set(lead.id, lead);
      if (lead.owner && !employees.has(lead.owner)) {
        errors.push(`Workspace ${ws.id}: lead ${lead.id} references unknown employee ${lead.owner}`);
      }
    }

    const apptIds = new Set();
    for (const appt of data.appointments || []) {
      if (apptIds.has(appt.id)) errors.push(`Workspace ${ws.id}: duplicate appointment id ${appt.id}`);
      apptIds.add(appt.id);
      if (!leadsById.has(appt.leadId)) {
        errors.push(`Workspace ${ws.id}: appointment ${appt.id} references unknown lead ${appt.leadId}`);
      }
    }

    const invoiceById = new Map();
    const invoicePeriods = new Set();
    for (const inv of data.invoices || []) {
      if (invoicePeriods.has(inv.period)) errors.push(`Workspace ${ws.id}: duplicate invoice period ${inv.period}`);
      invoicePeriods.add(inv.period);
      invoiceById.set(inv.id, inv);
      const computedLeadTotal = (inv.lines || []).reduce((sum, line) => sum + Number(line.price || 0), 0);
      if (computedLeadTotal !== inv.leadTotal) {
        errors.push(`Workspace ${ws.id}: invoice ${inv.id} leadTotal=${inv.leadTotal} !== sum(lines)=${computedLeadTotal}`);
      }
      if (Number(inv.subscription || 0) + computedLeadTotal !== inv.total) {
        errors.push(`Workspace ${ws.id}: invoice ${inv.id} total=${inv.total} !== subscription+leadTotal=${Number(inv.subscription || 0) + computedLeadTotal}`);
      }
    }
    for (const lead of data.leads || []) {
      if (lead.frozenInvoice && !invoiceById.has(lead.frozenInvoice)) {
        errors.push(`Workspace ${ws.id}: lead ${lead.id} references missing frozenInvoice ${lead.frozenInvoice}`);
      }
    }
  }

  // Members <-> Workspace employees & Auth Accounts
  const membersById = new Map();
  for (const m of tables.crm_members || []) {
    membersById.set(m.user_id, m);
    const data = parsedWorkspaces.get(m.workspace_id);
    if (!data) {
      errors.push(`Member ${m.user_id}: unknown workspace ${m.workspace_id}`);
      continue;
    }
    if (m.role === 'sales') {
      const emp = (data.employees || []).find(e => e.id === m.employee_id);
      if (!emp) {
        errors.push(`Member ${m.user_id}: sales employee_id ${m.employee_id} missing from workspace employees`);
      } else if (Boolean(m.active) !== Boolean(emp.active)) {
        warnings.push(`Member ${m.user_id}: active=${m.active} differs from employee ${emp.id} active=${emp.active}`);
      }
    }
  }

  const accountsById = new Map();
  for (const a of tables.crm_auth_accounts || []) {
    accountsById.set(a.id, a);
    if (a.member_user_id) {
      const m = membersById.get(a.member_user_id);
      if (!m) {
        errors.push(`Auth account ${a.id}: member_user_id ${a.member_user_id} missing from crm_members`);
      } else if (m.email.toLowerCase() !== a.email.toLowerCase()) {
        errors.push(`Auth account ${a.id}: email ${a.email} differs from linked member ${m.user_id} email ${m.email}`);
      }
    }
  }

  for (const g of tables.crm_auth_google_ids || []) {
    if (!accountsById.has(g.account_id)) {
      errors.push(`Google identity ${g.subject}: account_id ${g.account_id} missing from crm_auth_accounts`);
    }
  }

  let activeSessions = 0;
  for (const s of tables.crm_auth_sessions || []) {
    if (!accountsById.has(s.account_id)) {
      errors.push(`Auth session ${s.token_hash.slice(0, 8)}...: account_id ${s.account_id} missing from crm_auth_accounts`);
    }
    if (Number(s.expires_at) > now) activeSessions++;
  }
  if (activeSessions > 0) {
    warnings.push(`Unexpired auth sessions present: ${activeSessions} (verify session continuity or re-login plan during cutover)`);
  }

  // Invites & mail jobs
  const invitesById = new Map();
  for (const inv of tables.crm_invites || []) {
    invitesById.set(inv.id, inv);
    const data = parsedWorkspaces.get(inv.workspace_id);
    if (!data) {
      errors.push(`Invite ${inv.id}: unknown workspace ${inv.workspace_id}`);
    } else if (!(data.employees || []).some(e => e.id === inv.employee_id)) {
      errors.push(`Invite ${inv.id}: employee_id ${inv.employee_id} missing from workspace employees`);
    }
    if (inv.used_by && !membersById.has(inv.used_by)) {
      errors.push(`Invite ${inv.id}: used_by ${inv.used_by} missing from crm_members`);
    }
  }

  const terminalMail = new Set(['submitted', 'delivered', 'bounced', 'complained', 'delivery_failed', 'cancelled']);
  let pendingMailJobs = 0;
  for (const job of tables.crm_mail_jobs || []) {
    if (!wsById.has(job.workspace_id)) {
      errors.push(`Mail job ${job.id}: unknown workspace ${job.workspace_id}`);
    }
    if (job.invitation_id && !invitesById.has(job.invitation_id)) {
      errors.push(`Mail job ${job.id}: invitation_id ${job.invitation_id} missing from crm_invites`);
    }
    if (!terminalMail.has(job.status)) pendingMailJobs++;
  }
  if (pendingMailJobs > 0) {
    warnings.push(`Non-terminal mail jobs present: ${pendingMailJobs} (inspect before cutover)`);
  }

  // Intake items <-> Workspace leads cross-table links
  const intakeById = new Map((tables.crm_intake_items || []).map(item => [item.id, item]));
  for (const item of tables.crm_intake_items || []) {
    const data = parsedWorkspaces.get(item.workspace_id);
    if (!data) {
      errors.push(`Intake item ${item.id}: unknown workspace ${item.workspace_id}`);
      continue;
    }
    const activeMode = data.sampleMode ? 1 : 0;
    if (item.status === 'converted') {
      if (!item.lead_id) {
        errors.push(`Intake item ${item.id}: status='converted' but lead_id is null`);
      } else if (item.sample_mode === activeMode && !(data.leads || []).some(l => l.id === item.lead_id)) {
        errors.push(`Intake item ${item.id}: converted lead_id ${item.lead_id} missing from active workspace leads`);
      }
    }
  }
  for (const [wsId, data] of parsedWorkspaces.entries()) {
    for (const lead of data.leads || []) {
      if (lead.intake?.id) {
        const item = intakeById.get(lead.intake.id);
        if (!item) {
          errors.push(`Workspace ${wsId}: lead ${lead.id} references missing intake item ${lead.intake.id}`);
        } else if (item.status !== 'converted' || item.lead_id !== lead.id) {
          errors.push(`Workspace ${wsId}: lead ${lead.id} intake ${item.id} has status=${item.status}, lead_id=${item.lead_id}`);
        }
      }
    }
  }

  // LINE threads/messages -> intake_items
  for (const th of tables.crm_line_threads || []) {
    if (!intakeById.has(th.intake_id)) {
      errors.push(`LINE thread ${th.id}: intake_id ${th.intake_id} missing from crm_intake_items`);
    }
  }
  for (const msg of tables.crm_line_messages || []) {
    if (msg.intake_id && !intakeById.has(msg.intake_id)) {
      errors.push(`LINE message ${msg.id}: intake_id ${msg.intake_id} missing from crm_intake_items`);
    }
  }

  return { errors, warnings, activeSessions, pendingMailJobs };
}
