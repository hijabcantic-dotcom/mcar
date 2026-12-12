const assertPromise = import('node:assert/strict');
const testPromise = import('node:test');
const { loadSource, renderScreen } = require('./render-screen.cjs');

async function main() {
  const [{ default: assert }, { test }, fs, path, os, { default: ts }] = await Promise.all([
    assertPromise, testPromise, import('node:fs'), import('node:path'), import('node:os'), import('typescript'),
  ]);
  const root = path.resolve(__dirname, '..');

  test('loan prefill URLs and embed snippets sanitize inputs and preserve languages', async (t) => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'mcar-prefill-'));
    t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
    const source = fs.readFileSync(path.join(root, 'lib/loan-prefill.ts'), 'utf8');
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    fs.writeFileSync(path.join(folder, 'loan-prefill.mjs'), outputText);
    const { sanitizeQueryLabel, buildBrandedLoanUrl, buildLoanEmbedSnippet } = await import(
      path.join(folder, 'loan-prefill.mjs')
    );

    assert.equal(sanitizeQueryLabel('  BB\tSmartcar\n  '), 'BB Smartcar');
    assert.equal(sanitizeQueryLabel(['เพชรยนต์', 'ignored']), 'เพชรยนต์');
    assert.equal(sanitizeQueryLabel('a'.repeat(120)).length, 80);
    assert.equal(sanitizeQueryLabel(undefined), '');

    assert.equal(
      buildBrandedLoanUrl('https://mechanichead.com/', '/loan-calculator/byd-atto-3', {
        lang: 'th',
        dealer: 'BYD Metromobile',
      }),
      'https://mechanichead.com/loan-calculator/byd-atto-3?dealer=BYD+Metromobile',
    );
    assert.equal(
      buildBrandedLoanUrl('https://mechanichead.com', '/loan-calculator', {
        lang: 'zh',
        dealer: '曼谷华人车行',
        model: 'BYD ATTO 3',
      }),
      'https://mechanichead.com/loan-calculator?dealer=%E6%9B%BC%E8%B0%B7%E5%8D%8E%E4%BA%BA%E8%BD%A6%E8%A1%8C&model=BYD+ATTO+3&lang=zh',
    );

    const snippet = buildLoanEmbedSnippet('https://mechanichead.com', {
      lang: 'en',
      dealer: 'Target "Car" <Center>',
      modelSlug: 'toyota-camry',
    });
    assert.match(snippet, /<iframe src="https:\/\/mechanichead\.com\/embed\/loan-calculator\?dealer=Target\+%22Car%22\+%3CCenter%3E&amp;model=toyota-camry&amp;lang=en"/);
    assert.match(snippet, /href="https:\/\/mechanichead\.com\/loan-calculator\/toyota-camry\?lang=en"/);
    assert.doesNotMatch(snippet, /<Center>/);
  });

  test('server-rendered model directory includes six featured and 24 collapsed links', () => {
    const { default: LoanCalculatorScreen } = loadSource('app/loan-calculator/loan-calculator-screen.tsx');
    const { thaiCarModels, relatedThaiCarModels } = loadSource('lib/thai-car-models.ts');
    const featured = [
      'byd-atto-3', 'byd-dolphin', 'deepal-s07', 'toyota-yaris', 'honda-civic', 'toyota-hilux-revo',
    ];
    const getDirectory = (html) => {
      const directory = html.match(/<section class="loan-model-directory"[^>]*>(.*?)<\/section>/s)?.[1];
      assert.ok(directory);
      return directory;
    };
    const modelSlugs = (html) => [...html.matchAll(/href="\/loan-calculator\/([^?"]+)\?lang=en"/g)]
      .map(([, slug]) => slug);

    const directory = getDirectory(renderScreen(LoanCalculatorScreen, { initialLang: 'en' }));
    const parts = directory.match(/^(.*?)<details class="loan-model-more">(.*?)<\/details>$/s);
    assert.ok(parts);
    assert.match(parts[2], /<summary>Show all 24 more models/);
    assert.deepEqual(modelSlugs(parts[1]), featured);
    assert.equal(modelSlugs(parts[2]).length, 24);
    assert.deepEqual(modelSlugs(directory).sort(), thaiCarModels.map(({ slug }) => slug).sort());

    const [model] = thaiCarModels;
    const related = getDirectory(renderScreen(LoanCalculatorScreen, { initialLang: 'en', model }));
    assert.doesNotMatch(related, /<details\b/);
    assert.deepEqual(modelSlugs(related), relatedThaiCarModels(model.slug).map(({ slug }) => slug));
  });

  test('next.config.ts isolates frame-ancestors to /embed routes while keeping SAMEORIGIN elsewhere', () => {
    const cfg = fs.readFileSync(path.join(root, 'next.config.ts'), 'utf8');
    assert.match(cfg, /source:\s*"\/\(\(\?!embed\/\)\.\*\)"/);
    assert.match(cfg, /source:\s*"\/embed\/:path\*"/);
    assert.match(cfg, /frame-ancestors \*/);
    assert.match(cfg, /SAMEORIGIN/);
  });
}

void main();
