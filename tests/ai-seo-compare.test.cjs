const assertPromise = import('node:assert/strict');
const testPromise = import('node:test');

async function main() {
  const [{ default: assert }, { test }, fs, path, os, { default: ts }] = await Promise.all([
    assertPromise, testPromise, import('node:fs'), import('node:path'), import('node:os'), import('typescript'),
  ]);
  const root = path.resolve(__dirname, '..');

  test('AI SEO machine-readable files and product marketing context exist and stay clean', () => {
    const llms = fs.readFileSync(path.join(root, 'public/llms.txt'), 'utf8');
    const pricing = fs.readFileSync(path.join(root, 'public/pricing.md'), 'utf8');

    assert.match(llms, /MCar Lead/);
    assert.match(llms, /https:\/\/mechanichead\.com\/loan-calculator/);
    assert.match(llms, /https:\/\/mechanichead\.com\/pricing\.md/);
    assert.match(llms, /https:\/\/mechanichead\.com\/compare\/excel-line-vs-mcar-lead/);
    assert.doesNotMatch(llms, /mechanichead\.com\/demo/);

    assert.match(pricing, /30-Day Showroom Pilot/i);
    assert.match(pricing, /https:\/\/mechanichead\.com\/pilot/);
    const contextPath = path.join(root, '.agents/product-marketing.md');
    if (fs.existsSync(contextPath)) {
      const contextDoc = fs.readFileSync(contextPath, 'utf8');
      assert.match(contextDoc, /Document version/);
      assert.match(contextDoc, /Verified Learnings Log/);
    }
  });

  test('trilingual competitor comparison dataset covers all 4 alternatives and sitemap/robots entries', async (t) => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'mcar-compare-'));
    t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
    const source = fs.readFileSync(path.join(root, 'lib/compare-data.ts'), 'utf8');
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    fs.writeFileSync(path.join(folder, 'compare-data.mjs'), outputText);
    const { compareEntries, getCompareEntry } = await import(path.join(folder, 'compare-data.mjs'));

    assert.equal(compareEntries.length, 4);
    const sitemapPaths = new Set(JSON.parse(fs.readFileSync(path.join(root, 'lib/sitemap-pages.json'), 'utf8')).map(p => p.path));
    assert.ok(sitemapPaths.has('/compare'));

    for (const entry of compareEntries) {
      assert.equal(getCompareEntry(entry.slug).slug, entry.slug);
      assert.ok(sitemapPaths.has(`/compare/${entry.slug}`), `missing sitemap path for ${entry.slug}`);
      assert.ok(entry.rows.length >= 4);
      for (const locale of ['th', 'en', 'zh']) {
        assert.ok(entry.tldr[locale].length > 40);
        assert.ok(entry.chooseMcar[locale].length >= 2);
        assert.ok(entry.chooseAlternative[locale].length >= 1);
      }
    }

    const robots = fs.readFileSync(path.join(root, 'app/robots.ts'), 'utf8');
    assert.match(robots, /\/llms\.txt/);
    assert.match(robots, /\/pricing\.md/);
    assert.match(robots, /\/compare/);
    assert.match(robots, /\/embed\//);
  });
}

void main();
