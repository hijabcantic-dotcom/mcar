const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { compileFunction } = require('node:vm');
const { createElement } = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { AppRouterContext } = require('next/dist/shared/lib/app-router-context.shared-runtime');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const modules = new Map();

// Render the real TSX screens without starting Next's dev server.
function loadSource(file) {
  const filename = path.resolve(root, file);
  if (modules.has(filename)) return modules.get(filename).exports;
  const module = { exports: {} };
  modules.set(filename, module);
  const requirePackage = createRequire(filename);
  function requireSource(specifier) {
    if (specifier.endsWith('.css')) return {};
    if (specifier.startsWith('.') || specifier.startsWith('@/')) {
      const base = specifier.startsWith('@/') ? path.resolve(root, specifier.slice(2))
        : path.resolve(path.dirname(filename), specifier);
      const source = ['.ts', '.tsx', '.mts'].map((ext) => base + ext).find((file) => fs.existsSync(file));
      if (source) return loadSource(source);
    }
    return requirePackage(specifier);
  }
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    fileName: filename,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  });
  compileFunction(outputText, ['require', 'module', 'exports'], { filename })(requireSource, module, module.exports);
  return module.exports;
}

function renderScreen(Screen, props) {
  return renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: {} }, createElement(Screen, props)));
}

module.exports = { loadSource, renderScreen };
