const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { loadSource, renderScreen } = require('./render-screen.cjs');

const copyMod = loadSource('lib/excel-migration-copy.ts');
const pageMod = loadSource('app/excel-migration/page.tsx');
const Screen = loadSource('app/excel-migration/excel-migration-screen.tsx').default;
const serverMod = loadSource('lib/excel-migration-server.ts');

test('blank Excel template exists and contains all 6 required Thai headers', () => {
  const filePath = path.resolve('public/downloads/a1-excel-template-blank.xlsx');
  assert.ok(fs.existsSync(filePath), 'template xlsx missing');
  const buf = fs.readFileSync(filePath);
  assert.deepEqual(buf.subarray(0, 4), Buffer.from([0x50, 0x4b, 0x03, 0x04]), 'not a valid xlsx ZIP');
  const xml = execFileSync('unzip', ['-p', filePath, 'xl/worksheets/sheet1.xml'], { encoding: 'utf8' })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)));
  for (const col of ['ชื่อ', 'เบอร์โทร', 'LINE', 'รุ่นรถที่สนใจ', 'วันที่ทักมา', 'นัดทดลองขับ']) {
    assert.ok(xml.includes(col), `missing column header: ${col}`);
  }
});

test('Thai landing page includes all verbatim Issue #10 strings and privacy commitment', () => {
  const html = renderScreen(Screen, { initialLang: 'th', supportEmail: 'hello@mechanichead.com' });
  const required = [
    'ย้ายข้อมูลลูกค้าจาก Excel มา MCar Lead ใน 24 ชั่วโมง — ฟรี',
    'เลิกจดลูกค้าใน Excel แล้วลืมตาม ลูกค้าทักมาแล้วหายไป เราช่วยย้ายให้ ไม่ต้องพิมพ์ใหม่',
    'วิธีทำมี 3 ขั้นตอน:',
    'ส่งไฟล์ Excel มาทางฟอร์มบนเว็บไซต์ได้เลย',
    'เราย้ายข้อมูลเข้า MCar Lead ให้ภายใน 24 ชั่วโมง — ชื่อ เบอร์โทร LINE รุ่นรถที่สนใจ วันที่ทักมา นัดทดลองขับ',
    'นัดดูเดโม 15 นาที แล้วลองใช้ฟรี 30 วัน — ไม่ต้องใช้บัตร',
    'เราสัญญา: ข้อมูลของเต็นท์เป็นความลับ ไม่เอาไปใช้ที่อื่น / ไม่เสียค่าใช้จ่าย / ยกเลิกเมื่อไหร่ก็ได้',
    'ส่งไฟล์ Excel มาเลย',
    '/downloads/a1-excel-template-blank.xlsx',
  ];
  for (const text of required) {
    assert.ok(html.includes(text), `missing verbatim Thai text: ${text}`);
  }
});

test('migration form offers LINE directly below submit in each language before upload', () => {
  for (const [initialLang, prompt] of [
    ['th', 'ไม่สะดวกอัปโหลดบนเว็บ? ส่งไฟล์ Excel ให้เราทาง LINE ได้เลย'],
    ['en', 'Prefer not to upload here? Send your Excel file to us on LINE'],
    ['zh', '不方便网页上传？也可以直接通过 LINE 发文件给我们'],
  ]) {
    for (const lineUrl of ['', 'https://lin.ee/migration-test']) {
      const html = renderScreen(Screen, { initialLang, lineUrl });
      const link = html.match(/<button type="submit"[^>]*>.*?<\/button>(<a .*?<\/a>)<\/fieldset>/s)[1];
      assert.ok(link.includes(`href="${lineUrl || 'https://line.me/ti/p/SaLf-kzz_r'}" target="_blank" rel="noopener noreferrer"`));
      assert.ok(link.includes(prompt), initialLang);
    }
  }
});

test('metadata emits self-referencing canonical and reciprocal hreflang for th/en/zh', async () => {
  for (const [lang, expected] of [
    ['th', '/excel-migration'],
    ['en', '/excel-migration?lang=en'],
    ['zh', '/excel-migration?lang=zh'],
  ]) {
    const meta = await pageMod.generateMetadata({ searchParams: Promise.resolve({ lang }) });
    assert.deepEqual(meta.alternates, {
      canonical: expected,
      languages: {
        th: '/excel-migration',
        en: '/excel-migration?lang=en',
        'zh-Hans': '/excel-migration?lang=zh',
        'x-default': '/excel-migration',
      },
    });
  }
});

test('handleExcelMigrationUpload validates files, stores outside public, writes SQLite, and enforces limits', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mcar-excel-mig-'));
  const uploadDir = path.join(tmp, 'uploads');
  const dbPath = path.join(tmp, 'test.sqlite');
  const prevEnv = {
    CRM_DATABASE_URL: process.env.CRM_DATABASE_URL,
    CRM_EXCEL_UPLOAD_DIR: process.env.CRM_EXCEL_UPLOAD_DIR,
    CRM_PUBLIC_ORIGIN: process.env.CRM_PUBLIC_ORIGIN,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    CRM_EMAIL_FROM: process.env.CRM_EMAIL_FROM,
  };
  const sentEmails = [];
  const origFetch = global.fetch;

  try {
    process.env.CRM_DATABASE_URL = 'file:' + dbPath;
    process.env.CRM_EXCEL_UPLOAD_DIR = uploadDir;
    process.env.CRM_PUBLIC_ORIGIN = 'https://mechanichead.com/';
    process.env.RESEND_API_KEY = 're_test_synthetic_key_12345';
    process.env.CRM_EMAIL_FROM = 'MCar Lead <hello@mechanichead.com>';
    global.fetch = async (url, init) => {
      if (String(url).includes('api.resend.com')) {
        sentEmails.push(JSON.parse(init.body));
        return new Response(JSON.stringify({ id: 'email_123' }), { status: 200 });
      }
      return origFetch(url, init);
    };

    const makeRequest = ({ fileName, bytes, email = 'dealer@example.com', privacy = 'true', website = '', origin = 'https://mechanichead.com' }) => {
      const form = new FormData();
      form.set('dealership', 'Bangkok Auto Used Cars');
      form.set('contactName', 'Somchai');
      form.set('email', email);
      form.set('phone', '@bangkokauto');
      form.set('locale', 'th');
      if (privacy !== null) form.set('privacy', privacy);
      if (website) form.set('website', website);
      if (bytes !== null) form.set('file', new File([bytes], fileName));
      return new Request('https://mechanichead.com/api/excel-migration', {
        method: 'POST',
        headers: { origin, 'x-real-ip': '203.0.113.10' },
        body: form,
      });
    };

    // 1. Rejects wrong extension
    const badExt = await serverMod.handleExcelMigrationUpload(makeRequest({ fileName: 'evil.exe', bytes: Buffer.from('MZ') }));
    assert.equal(badExt.status, 400);

    // 2. Rejects fake xlsx with invalid magic bytes
    const fakeXlsx = await serverMod.handleExcelMigrationUpload(makeRequest({ fileName: 'fake.xlsx', bytes: Buffer.from('not-a-zip') }));
    assert.equal(fakeXlsx.status, 400);

    // 3. Rejects honeypot
    const bot = await serverMod.handleExcelMigrationUpload(makeRequest({ fileName: 'leads.csv', bytes: Buffer.from('a,b\n1,2'), website: 'spam.com' }));
    assert.equal(bot.status, 400);

    // 4. Rejects missing privacy consent
    const noConsent = await serverMod.handleExcelMigrationUpload(makeRequest({ fileName: 'leads.csv', bytes: Buffer.from('a,b\n1,2'), privacy: null }));
    assert.equal(noConsent.status, 400);

    // 5. Accepts real xlsx template upload (with trailing-slash CRM_PUBLIC_ORIGIN!)
    const realXlsxBytes = fs.readFileSync(path.resolve('public/downloads/a1-excel-template-blank.xlsx'));
    const okRes = await serverMod.handleExcelMigrationUpload(makeRequest({ fileName: 'my-leads.xlsx', bytes: realXlsxBytes }));
    assert.equal(okRes.status, 200);
    const body = await okRes.json();
    assert.equal(body.ok, true);
    assert.equal(body.received, true);
    assert.equal(body.expectedHours, 24);
    assert.equal(body.fileName, 'my-leads.xlsx');
    assert.ok(fs.existsSync(path.join(uploadDir, `${body.id}.xlsx`)), 'uploaded file not persisted to isolated dir');
    assert.equal(sentEmails.length, 2, 'should send dealer confirmation + team alert emails');
    assert.ok(sentEmails[0].text.includes('24 ชั่วโมง'), 'dealer receipt email missing 24h promise');
    assert.ok(sentEmails[1].text.includes('Bangkok Auto Used Cars'), 'team email missing dealership');

    // 6. Enforces per-email rate limit (max 3 per 24h)
    const ok2 = await serverMod.handleExcelMigrationUpload(makeRequest({ fileName: 'leads2.csv', bytes: Buffer.from('name,phone\nA,081') }));
    const ok3 = await serverMod.handleExcelMigrationUpload(makeRequest({ fileName: 'leads3.csv', bytes: Buffer.from('name,phone\nB,082') }));
    const limited = await serverMod.handleExcelMigrationUpload(makeRequest({ fileName: 'leads4.csv', bytes: Buffer.from('name,phone\nC,083') }));
    assert.equal(ok2.status, 200);
    assert.equal(ok3.status, 200);
    assert.equal(limited.status, 429);
  } finally {
    global.fetch = origFetch;
    for (const [k, v] of Object.entries(prevEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
