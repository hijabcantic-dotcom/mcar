#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import ts from 'typescript';

const origin = 'https://mechanichead.com';
const columns = ['dealer_name', 'city', 'brand_focus', 'locale', 'contact_email', 'website', 'custom_note'];

function parseCsv(source) {
  const input = source.replace(/^\uFEFF/, '');
  const field = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r\n|\n|\r|$)/y;
  const rows = [];
  let row = [];
  while (field.lastIndex < input.length) {
    const match = field.exec(input);
    if (!match) throw new Error(`Invalid CSV on record ${rows.length + 1}.`);
    const [, quoted, plain, separator] = match;
    row.push((quoted === undefined ? plain : quoted.replace(/""/g, '"')).trim());
    if (separator !== ',') {
      if (row.some(Boolean)) rows.push(row);
      row = [];
    }
  }
  if (row.length) rows.push([...row, '']);
  const header = rows.shift();
  if (!header || header.length !== columns.length || !columns.every(column => header.includes(column))) {
    throw new Error('Expected CSV columns: ' + columns.join(','));
  }
  return rows.map((cells, index) => {
    if (cells.length !== header.length) throw new Error(`Wrong number of fields on record ${index + 2}.`);
    const dealer = Object.fromEntries(header.map((key, i) => [key, cells[i]]));
    const { dealer_name, city, locale, contact_email } = dealer;
    if (!dealer_name || !city || !Object.hasOwn(copy, locale)
      || !/^[^\s@<>]+@[^\s@<>.]+(?:\.[^\s@<>.]+)+$/.test(contact_email)
      || /[\p{Cc}\p{Cf}]/u.test(dealer_name + city)) {
      throw new Error(`Record ${index + 2} needs a dealer name, city, th/en/zh locale and valid email.`);
    }
    return dealer;
  });
}

const copy = {
  th: {
    general: 'รถของโชว์รูม',
    subject: (model) => `เครื่องมือฟรีทำรูปใบเสนอราคาค่างวด · ${model}`,
    hello: (name, city) => `สวัสดีทีม ${name} ที่ ${city} ครับ`,
    offer: (model) => `ผมติดต่อจาก MCar Lead ขอฝากเครื่องมือคำนวณค่างวดสำหรับ ${model} ปรับเงินดาวน์และระยะผ่อน แล้วดาวน์โหลดรูป PNG ภาษาไทย อังกฤษ หรือจีนได้ฟรีโดยไม่ต้องสมัคร`,
    demo: 'ถ้าอยากลองส่งต่องานจากผู้จัดการให้เซลส์ มีเดโมให้ลองด้วยข้อมูลตัวอย่าง',
    optOut: 'หากไม่สะดวกรับอีเมลอีก ตอบว่า “ไม่รับอีเมล” ได้เลยครับ แล้วเราจะหยุดติดต่อ',
  },
  en: {
    general: 'your showroom stock',
    subject: (model) => `Free finance quote images for ${model}`,
    hello: (name, city) => `Hello to the ${name} team in ${city},`,
    offer: (model) => `I’m with MCar Lead. Here’s a free quote calculator for ${model}. Change the deposit or term and download a Thai, English or Chinese PNG for a customer. It opens without an account.`,
    demo: 'If you’d like to try handing a lead from a manager to a salesperson, this sandbox comes with sample data.',
    optOut: 'If you’d prefer no further emails, reply “opt out” and we’ll stop contacting you.',
  },
  zh: {
    general: '贵店在售车型',
    subject: (model) => `${model}｜免费生成分期报价图`,
    hello: (name, city) => `${city}的 ${name} 团队，你们好！`,
    offer: (model) => `我是 MCar Lead 团队成员。分享一个适用于${model}的免费分期计算器，可调整首付和期数，直接下载泰文、英文或中文 PNG 报价图，无需注册。`,
    demo: '如果想看看店长派单、销售接单的流程，可以用演示里的样例数据试一次。',
    optOut: '如不希望再收到邮件，请回复“退订”，我们会停止联系。',
  },
};

function matchModel(focus, models) {
  const words = focus.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (!words) return undefined;
  const term = ' ' + words + ' ';
  return models.find(model => [model.name, model.slug].some(value => {
    const name = ' ' + value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
    return term.includes(name);
  })) ?? models.find(model => words === model.brand.toLowerCase());
}

function draft(dealer, models) {
  const { dealer_name: name, city, locale, brand_focus: focus, custom_note: note, contact_email: to } = dealer;
  const model = matchModel(focus, models);
  const c = copy[locale];
  const label = model?.name ?? c.general;
  const loanUrl = origin + '/loan-calculator' + (model ? '/' + model.slug : '') + '?lang=' + locale;
  const demoUrl = origin + '/pilot?lang=' + locale + '#preview';
  const body = [
    c.hello(name, city), note, c.offer(label) + '\n' + loanUrl, c.demo + '\n' + demoUrl, 'MCar Lead', c.optOut,
  ].filter(Boolean).join('\n\n');
  return { to, locale, subject: c.subject(label), body, loanUrl, demoUrl, placeholder: /\.invalid$/i.test(to) };
}

async function main() {
  const { values } = parseArgs({ options: {
    input: { type: 'string' }, output: { type: 'string' },
    format: { type: 'string', default: 'markdown' }, 'dry-run': { type: 'boolean' }, help: { type: 'boolean' },
  } });
  const usage = 'Usage: node scripts/generate-outreach-emails.mjs --input dealers.csv [--output drafts.md] [--format jsonl|markdown] [--dry-run]';
  if (values.help) {
    console.log(usage);
    return;
  }
  if (!values.input || !['jsonl', 'markdown'].includes(values.format)) throw new Error(usage);

  const csv = await readFile(values.input, 'utf8');
  const source = await readFile(new URL('../lib/thai-car-models.ts', import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const { thaiCarModels } = await import('data:text/javascript;base64,' + Buffer.from(outputText).toString('base64'));
  const drafts = parseCsv(csv).map(dealer => draft(dealer, thaiCarModels));
  const output = drafts.map(entry => values.format === 'jsonl'
    ? JSON.stringify(entry)
    : `## ${entry.subject}\n\nTo: ${entry.to}${entry.placeholder ? ' (placeholder)' : ''}\n\n${entry.body}`
  ).join(values.format === 'jsonl' ? '\n' : '\n\n---\n\n') + (drafts.length ? '\n' : '');

  if (values.output && !values['dry-run']) {
    await writeFile(values.output, output, { flag: 'wx', mode: 0o600 });
  } else {
    process.stdout.write(output);
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
