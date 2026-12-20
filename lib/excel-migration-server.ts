import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { clientIp } from './client-network';
import { getDatabase, type Database } from './database';
import { excelMigrationCopy, migrationFileLimit } from './excel-migration-copy';
import { sendNotifyWebhook } from './inquiry-notify';

const maxBody = migrationFileLimit + 64 * 1024; // Allow multipart headers and contact fields.
const text = (max: number) => z.string().max(max).regex(/^[^\p{Cc}\u2028\u2029]*$/u).trim().min(1);
const application = z.object({
  dealership: text(120),
  contactName: text(80),
  email: text(254).email().toLowerCase(),
  phone: z.string().max(40).regex(/^[+\d ()@._a-zA-Z-]*$/).trim()
    .refine(value => !value || (value.length >= 3 && /[a-z0-9]/i.test(value))).default(''),
  locale: z.enum(['th', 'en', 'zh']),
  privacy: z.literal('true'),
  website: z.literal('').optional(),
});

type Submission = z.infer<typeof application> & {
  id: string; reference: string; originalFilename: string; storedPath: string; fileSize: number;
};

function reply(body: object, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

function error(code: string, status = 400) {
  return reply({ ok: false, error: code }, status);
}

// Enforce a bound before multipart parsing even when Content-Length is absent.
async function readForm(request: Request) {
  const contentType = request.headers.get('content-type') || '';
  if (!request.body || !/^multipart\/form-data\s*;/i.test(contentType)) return error('MIGRATION_INPUT');
  if (Number(request.headers.get('content-length')) > maxBody) return error('MIGRATION_SIZE', 413);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBody) {
      void reader.cancel().catch(() => {});
      return error('MIGRATION_SIZE', 413);
    }
    chunks.push(value);
  }
  return new Response(Buffer.concat(chunks), { headers: { 'Content-Type': contentType } }).formData();
}

function matchesFormat(ext: string, bytes: Buffer) {
  switch (ext) {
    case '.xlsx': return bytes.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]));
    case '.xls': return bytes.subarray(0, 4).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0]));
    case '.csv': return !bytes.includes(0);
    default: return false;
  }
}

async function ensureTable(db: Database) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS crm_excel_migration_requests (
      id TEXT PRIMARY KEY, reference TEXT NOT NULL, dealership TEXT NOT NULL, contact_name TEXT NOT NULL,
      email TEXT NOT NULL, phone TEXT NOT NULL, locale TEXT NOT NULL, original_filename TEXT NOT NULL,
      stored_path TEXT NOT NULL, file_size INTEGER NOT NULL, sha256 TEXT NOT NULL, ip_hash TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new', created_at INTEGER NOT NULL
    )`),
    db.prepare('CREATE INDEX IF NOT EXISTS migration_ip_time ON crm_excel_migration_requests(ip_hash, created_at)'),
    db.prepare('CREATE INDEX IF NOT EXISTS migration_email_time ON crm_excel_migration_requests(email, created_at)'),
  ]);
}

async function save(db: Database, item: Submission, bytes: Buffer, ipHash: string) {
  await ensureTable(db);
  const dir = path.dirname(item.storedPath);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const publicRoot = path.resolve('public');
  const actual = fs.realpathSync(dir);
  if (actual === publicRoot || actual.startsWith(publicRoot + path.sep)) throw new Error('Public upload directory');

  const file = await fs.promises.open(item.storedPath, 'wx', 0o600);
  let saved = false;
  try {
    try {
      await file.writeFile(bytes);
    } finally {
      await file.close();
    }
    const now = Date.now();
    // Check both rolling windows in the same write as the insert.
    const result = await db.prepare(`INSERT INTO crm_excel_migration_requests
      (id, reference, dealership, contact_name, email, phone, locale, original_filename,
       stored_path, file_size, sha256, ip_hash, created_at)
      SELECT ?,?,?,?,?,?,?,?,?,?,?,?,? WHERE
        (SELECT count(*) FROM crm_excel_migration_requests WHERE ip_hash=? AND created_at>?) < 5 AND
        (SELECT count(*) FROM crm_excel_migration_requests WHERE email=? AND created_at>?) < 3`)
      .bind(item.id, item.reference, item.dealership, item.contactName, item.email, item.phone, item.locale,
        item.originalFilename, item.storedPath, item.fileSize, createHash('sha256').update(bytes).digest('hex'),
        ipHash, now, ipHash, now - 3600000, item.email, now - 86400000).run();
    saved = result.meta.changes === 1;
    return saved;
  } finally {
    if (!saved) await fs.promises.unlink(item.storedPath);
  }
}

async function notify(item: Submission) {
  const { RESEND_API_KEY, CRM_EMAIL_FROM, CRM_NOTIFY_WEBHOOK_URL } = process.env;
  const { id, reference, email, dealership, contactName, phone, locale, originalFilename, fileSize, storedPath } = item;
  const copy = excelMigrationCopy[locale];
  async function send(to: string, subject: string, lines: string[]) {
    if (!RESEND_API_KEY || !CRM_EMAIL_FROM) return;
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(5000),
      headers: { Authorization: 'Bearer ' + RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: CRM_EMAIL_FROM, to: [to], subject, text: lines.join('\n') }),
    });
    if (!response.ok) throw new Error('Notification failed');
  }
  const team = process.env.CRM_PILOT_NOTIFY_EMAIL || process.env.CRM_OWNER_EMAIL ||
    process.env.CRM_SUPPORT_EMAIL || 'hello@mechanichead.com';
  const results = await Promise.allSettled([
    send(email, `MCar Lead · ${copy.received} · ${reference}`, [
      copy.received, `${copy.reference}: ${reference}`, `${copy.filename}: ${originalFilename}`, '', ...copy.next,
    ]),
    send(team, `MCar Lead · Excel migration · ${reference}`, [
      `Dealership: ${dealership}`, `Contact: ${contactName}`, `Email: ${email}`, `Phone / LINE ID: ${phone || '-'}`,
      `File: ${originalFilename} (${fileSize} bytes)`, `Stored path: ${storedPath}`, `Language: ${locale}`,
      'Import active leads and activate the workspace within 24 hours, then schedule a 15-minute demo.',
    ]),
    CRM_NOTIFY_WEBHOOK_URL && sendNotifyWebhook({ CRM_NOTIFY_WEBHOOK_URL }, {
      type: 'web_inquiry', requestId: id, dealership, contactName, email, phone, locale,
      goal: `Excel migration ${reference} · Import within 24 hours`,
      utmSource: 'excel-migration', utmMedium: 'website', utmCampaign: 'A1',
    }),
  ]);
  results.forEach((result, index) => {
    if (result.status === 'rejected' || result.value === false) {
      console.warn('Excel migration notification failed', reference, ['receipt', 'team', 'webhook'][index]);
    }
  });
}

export async function handleExcelMigrationUpload(request: Request, afterResponse?: (job: () => Promise<void>) => void) {
  const origin = request.headers.get('origin');
  const expectedOrigin = new URL(process.env.CRM_PUBLIC_ORIGIN || request.url).origin;
  if (origin && origin !== expectedOrigin) {
    return error('ORIGIN_REJECTED', 403);
  }
  const form = await readForm(request).catch(() => error('MIGRATION_INPUT'));
  if (form instanceof Response) return form;
  const fields = Object.fromEntries(form);
  if (Object.keys(fields).length !== Array.from(form.keys()).length) return error('MIGRATION_INPUT');
  const parsed = application.safeParse(fields);
  if (!parsed.success) return error('MIGRATION_INPUT');
  const file = form.get('file');
  if (!file || typeof file === 'string' || !file.size || !text(255).safeParse(file.name).success ||
      /[\\/\u202a-\u202e\u2066-\u2069]/.test(file.name)) return error('MIGRATION_FILE');
  if (file.size > migrationFileLimit) return error('MIGRATION_SIZE', 413);
  const ext = path.extname(file.name).toLowerCase();
  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!matchesFormat(ext, bytes)) return error('MIGRATION_FILE');
    const db = getDatabase();
    if (!db) return error('MIGRATION_UNAVAILABLE', 503);
    const dbFile = process.env.CRM_DATABASE_URL?.startsWith('file:')
      ? process.env.CRM_DATABASE_URL.slice('file:'.length)
      : process.env.CRM_DB_PATH;
    const dir = process.env.CRM_EXCEL_UPLOAD_DIR || (dbFile
      ? path.join(path.dirname(dbFile), 'uploads', 'excel-migration')
      : path.join(process.cwd(), '.data', 'uploads', 'excel-migration'));
    const id = randomUUID();
    const reference = id.slice(0, 8).toUpperCase();
    const item = {
      ...parsed.data, id, reference, originalFilename: file.name, fileSize: file.size,
      storedPath: path.resolve(dir, id + ext),
    };
    // The ECS reverse proxy overwrites X-Real-IP. Ignore client-supplied Vercel headers there.
    const ip = process.env.VERCEL === '1' ? clientIp(request) : request.headers.get('x-real-ip') || clientIp(request);
    const ipHash = createHash('sha256').update('excel-migration:' + (process.env.CRM_MAIL_SETTINGS_KEY || '') + ':' + ip).digest('hex');
    if (!await save(db, item, bytes, ipHash)) return error('MIGRATION_LIMIT', 429);
    if (afterResponse) afterResponse(() => notify(item));
    else await notify(item);
    return reply({ ok: true, id, reference, received: true, fileName: file.name, fileSize: file.size, expectedHours: 24 });
  } catch {
    return error('MIGRATION_UNAVAILABLE', 503);
  }
}
