import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileFunction } from 'node:vm';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const modules = new Map();

function loadTsModule(file) {
  const filename = path.resolve(root, file);
  if (modules.has(filename)) return modules.get(filename).exports;
  const loaded = { exports: {} };
  modules.set(filename, loaded);
  const requirePackage = createRequire(filename);
  function requireSource(specifier) {
    if (specifier.startsWith('.') || specifier.startsWith('@/')) {
      const base = specifier.startsWith('@/') ? path.resolve(root, specifier.slice(2))
        : path.resolve(path.dirname(filename), specifier);
      const source = ['.ts', '.tsx', '.mts'].map((ext) => base + ext).find((candidate) => fs.existsSync(candidate));
      if (source) return loadTsModule(source);
    }
    return requirePackage(specifier);
  }
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    fileName: filename,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
    },
  });
  compileFunction(outputText, ['require', 'module', 'exports'], { filename })(requireSource, loaded, loaded.exports);
  return loaded.exports;
}

const { SITE_ORIGIN } = loadTsModule('lib/seo.ts');
const { buildSitemapUrls } = loadTsModule('lib/sitemap-registry.ts');
const origin = new URL(SITE_ORIGIN);
const urlList = buildSitemapUrls();

if (process.argv.includes('--dry-run')) {
  console.log(JSON.stringify({ host: origin.hostname, urlList }, null, 2));
} else {
  const key = process.env.INDEXNOW_KEY;
  if (!key || !/^[a-zA-Z0-9-]{8,128}$/.test(key)) {
    console.error('Set INDEXNOW_KEY to your IndexNow verification key (8–128 letters, digits or hyphens).');
    process.exitCode = 1;
  } else {
    try {
      const response = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ host: origin.hostname, key, urlList }),
        signal: AbortSignal.timeout(10000),
      });
      if (response.status === 202) console.log(`Submitted ${urlList.length} URLs. IndexNow key verification is pending.`);
      else if (response.status === 200) console.log(`Submitted ${urlList.length} URLs to IndexNow.`);
      else throw new Error(`IndexNow returned HTTP ${response.status}.`);
    } catch (error) {
      console.error(error instanceof Error ? error.message : 'IndexNow request failed.');
      process.exitCode = 1;
    }
  }
}
