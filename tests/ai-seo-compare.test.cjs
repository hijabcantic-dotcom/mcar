const assertPromise = import('node:assert/strict');
const testPromise = import('node:test');
const { loadSource, renderScreen } = require('./render-screen.cjs');
const { parse } = require('next/dist/compiled/node-html-parser');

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
    assert.match(llms, /## Best For[\s\S]+?\n## Product Scope & Boundaries\n[\s\S]+?\n## Core Product Pages/);
    assert.match(pricing, /^Last updated: 2026-12-12$/m);
    assert.match(pricing, /^## Product Scope Clarification$/m);
    for (const document of [llms, pricing]) {
      assert.match(document, /DMS.*bookkeeping/i);
      assert.match(document, /LINE Official Account \(LINE OA\) webhook/);
      assert.match(document, /never automatically reads personal LINE chats/i);
      assert.match(document, /dealership.*own(?:s|ership of).*customer records/i);
      assert.match(document, /managers can export records/i);
    }
    const contextPath = path.join(root, '.agents/product-marketing.md');
    if (fs.existsSync(contextPath)) {
      const contextDoc = fs.readFileSync(contextPath, 'utf8');
      assert.match(contextDoc, /Document version/);
      assert.match(contextDoc, /Verified Learnings Log/);
    }
  });

  test('commercial offers, organization identity and collapsed FAQs agree on homepage and pilot', async () => {
    const { SITE_ORIGIN, homeJsonLd, pilotJsonLd } = loadSource('lib/seo.ts');
    const { default: HomePage } = loadSource('app/page.tsx');
    const { getPricingConfig } = loadSource('lib/pricing-config.ts');
    const { currency, plans } = getPricingConfig();
    const { default: PilotPage } = loadSource('app/pilot/page.tsx');
    const { publicGrowthCopy, siteCopy } = loadSource('lib/site-copy.ts');
    const { recruitmentCopy } = loadSource('lib/recruitment-copy.ts');
    const logo = fs.readFileSync(path.join(root, 'public/apple-touch-icon.png'));
    assert.deepEqual([logo.readUInt32BE(16), logo.readUInt32BE(20)], [180, 180]);
    for (const lang of ['th', 'en', 'zh']) {
      const query = lang === 'th' ? '' : `?lang=${lang}`;
      for (const [jsonLd, Page, copy, expectedCount] of [
        [homeJsonLd, HomePage, siteCopy[lang], 7],
        [pilotJsonLd, PilotPage, recruitmentCopy[lang], 6],
      ]) {
        const graph = jsonLd(lang)['@graph'];
        const { offers } = graph.find((node) => node['@type'] === 'SoftwareApplication');
        assert.equal(offers['@type'], 'AggregateOffer');
        assert.equal(offers.lowPrice, String(plans.starter.monthlyPrice));
        assert.equal(offers.highPrice, String(plans.pro.monthlyPrice));
        assert.equal(offers.priceCurrency, currency);
        assert.equal(offers.offerCount, 2);
        assert.equal(offers.url, `${SITE_ORIGIN}/pricing${query}`);

        const organization = graph.find((node) => node['@type'] === 'Organization');
        assert.equal(organization['@id'], `${SITE_ORIGIN}/#organization`);
        assert.equal(organization.email, 'hello@mechanichead.com');
        assert.deepEqual(organization.logo, {
          '@type': 'ImageObject', url: `${SITE_ORIGIN}/apple-touch-icon.png`, width: 180, height: 180,
        });
        assert.deepEqual(organization.sameAs, [
          'https://github.com/hijabcantic-dotcom/thai-car-loan-vat-calculator',
          'https://www.saashub.com/mcar-lead',
          'https://alternativeto.net/software/mcar-lead/',
          'https://www.facebook.com/profile.php?id=100094296596299',
          'https://line.me/ti/p/SaLf-kzz_r',
        ]);

        const faq = graph.find((node) => node['@type'] === 'FAQPage');
        assert.equal(faq.mainEntity.length, expectedCount);
        assert.deepEqual(faq.mainEntity.map(({ name, acceptedAnswer }) => [name, acceptedAnswer.text]),
          copy.faqQ.map((question, i) => [question, copy.faqA[i]]));
        const page = await Page({ searchParams: Promise.resolve({ lang }) });
        const html = renderScreen(() => page);
        const rows = [...html.matchAll(/<details\b([^>]*)><summary>(.*?)<\/details>/gs)];
        for (const { name } of faq.mainEntity) {
          const row = rows.find(([, , content]) => content.startsWith(name));
          assert.ok(row, name);
          assert.doesNotMatch(row[1], /\bopen\b/);
        }
        if (Page === HomePage) {
          const primaryNav = html.match(/<nav class="site-nav-links".*?<\/nav>/s)[0];
          const pricing = primaryNav.indexOf(`href="/pricing?lang=${lang}"`);
          const demo = primaryNav.indexOf(`href="/demo?lang=${lang}"`);
          const loan = primaryNav.indexOf(`href="/loan-calculator?lang=${lang}"`);
          const guides = primaryNav.indexOf(`href="/guides?lang=${lang}"`);
          const compare = primaryNav.indexOf(`href="/compare?lang=${lang}"`);
          assert.ok(demo >= 0 && demo < loan && loan < guides && guides < compare && compare < pricing);
          const resources = html.match(/<div class="site-tools-resources">(.*?)<\/div>/s)[1];
          assert.ok(resources.includes(`href="/guides${query}">${publicGrowthCopy[lang].guidesLink}`));
          assert.ok(resources.includes(`href="/compare${query}">${publicGrowthCopy[lang].compareLink.replaceAll('&', '&amp;')}`));
          const segmenter = new Intl.Segmenter(lang, { granularity: 'word' });
          for (const answer of copy.faqA.slice(4)) {
            const count = [...segmenter.segment(answer)].filter(({ isWordLike }) => isWordLike).length;
            assert.ok(count >= 40 && count <= 60, `${lang} FAQ has ${count} words`);
          }
        }
      }
    }
  });

  for (const lang of ['th', 'en', 'zh']) {
    test(`homepage shows localized trust commitments and contact links (${lang})`, () => {
      const { default: Landing } = loadSource('app/landing.tsx');
      const { homepageTrustCopy } = loadSource('lib/site-copy.ts');
      const { heroTrust, momentsLabel, moments, roleAlts, trustPillars, endTrust, advisor } = homepageTrustCopy[lang];
      const query = lang === 'th' ? '' : `?lang=${lang}`;
      const page = parse(renderScreen(Landing, { initialLang: lang, lineUrl: '', supportEmail: '' }));

      const hero = page.querySelector('#product .site-cta-row + ul.site-hero-trust[role="list"]');
      assert.ok(hero);
      assert.ok(hero.nextElementSibling.classList.contains('site-hero-visual'));
      const items = hero.querySelectorAll('li');
      assert.equal(items.length, 4);
      assert.deepEqual(items.map(item => item.textContent), heroTrust);

      function checkPhoto(img, filename, alt) {
        assert.ok(img, filename);
        assert.equal(img.getAttribute('src'), `/images/home/${filename}`);
        assert.ok(fs.statSync(path.join(root, 'public/images/home', filename)).isFile(), filename);
        assert.ok(alt.trim());
        assert.equal(img.getAttribute('alt'), alt);
        assert.equal(img.getAttribute('loading'), 'lazy');
        assert.equal(img.getAttribute('decoding'), 'async');
      }

      const strip = page.querySelector('#workflow + section.site-moments');
      assert.equal(strip.getAttribute('aria-label'), momentsLabel);
      assert.equal(strip.nextElementSibling.getAttribute('id'), 'team');
      const figures = strip.querySelectorAll('.site-moments-grid > figure.site-moment-card');
      assert.equal(figures.length, 3);
      const filenames = ['moment-line-intake.jpg', 'moment-test-drive.jpg', 'moment-key-handover.jpg'];
      figures.forEach((figure, i) => {
        checkPhoto(figure.querySelector('.site-moment-media > img'), filenames[i], moments[i].alt);
        assert.equal(figure.querySelector('figcaption').textContent, moments[i].caption);
      });

      const rolePhotos = page.querySelectorAll('#team .site-role-card .site-role-media > img');
      assert.equal(rolePhotos.length, 2);
      checkPhoto(rolePhotos[0], 'role-manager.jpg', roleAlts.manager);
      checkPhoto(rolePhotos[1], 'role-sales.jpg', roleAlts.sales);

      const pillars = page.querySelectorAll('#team .site-language-feature + .site-trust-strip > div');
      assert.equal(pillars.length, 3);
      assert.deepEqual(pillars.map(column => [
        column.querySelector('h3').textContent, column.querySelector('p').textContent,
      ]), trustPillars);

      const row = page.querySelector('.site-end .site-button[href^="/pilot"] + .site-end-trust');
      assert.ok(row);
      const card = row.nextElementSibling;
      assert.ok(card.classList.contains('site-end-advisor'));
      checkPhoto(card.querySelector('img'), 'advisor-onboarding.jpg', advisor.alt);
      assert.equal(card.querySelector('strong').textContent, advisor.title);
      assert.equal(card.querySelector('p').textContent, advisor.body);
      assert.ok(card.nextElementSibling.classList.contains('inquiry-trigger'));
      const links = row.querySelectorAll('a');
      assert.deepEqual(links.map(link => [link.getAttribute('href'), link.textContent]), [
        [`/pricing${query}`, endTrust.pricing],
        [`/excel-migration${query}`, endTrust.migration],
        ['https://line.me/ti/p/SaLf-kzz_r', endTrust.lineDemo],
      ]);
      assert.equal(links[2].getAttribute('target'), '_blank');
      assert.equal(links[2].getAttribute('rel'), 'noopener noreferrer');
    });
  }

  test('homepage LINE demo uses the configured contact URL', () => {
    const { default: Landing } = loadSource('app/landing.tsx');
    const lineUrl = 'https://lin.ee/test';
    const page = parse(renderScreen(Landing, { initialLang: 'th', lineUrl, supportEmail: '' }));
    assert.equal(page.querySelector('.site-end-trust a[target="_blank"]').getAttribute('href'), lineUrl);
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
        assert.ok(entry.cardSummary[locale].length > 0 && entry.cardSummary[locale].length < entry.tldr[locale].length);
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

  test('comparison hub and detail render the shared four-column footer and collapsed FAQs', () => {
    const { CompareHubScreen, CompareDetailScreen } = loadSource('app/compare/compare-screen.tsx');
    const { compareEntries } = loadSource('lib/compare-data.ts');
    const [entry] = compareEntries;
    const hub = renderScreen(CompareHubScreen, { initialLang: 'en' });
    const detail = renderScreen(CompareDetailScreen, { initialLang: 'en', entry });
    for (const html of [hub, detail]) {
      const footer = html.match(/<footer class="site-footer">(.*?)<\/footer>/s)?.[1];
      assert.ok(footer);
      assert.match(footer, /class="site-footer-grid"/);
      assert.match(footer, /class="site-footer-brand"><span class="brand-identity"/);
      assert.match(footer, /href="mailto:hello@mechanichead\.com">hello@mechanichead\.com<\/a>/);
      assert.match(footer, /href="https:\/\/line\.me\/ti\/p\/SaLf-kzz_r"[^>]*aria-label="Contact MCar Lead on LINE"><svg[^>]*aria-hidden="true".*?<\/svg>LINE<\/a>/s);
      assert.match(footer, /href="https:\/\/www\.facebook\.com\/profile\.php\?id=100094296596299"[^>]*aria-label="Visit MCar Lead on Facebook"><svg[^>]*aria-hidden="true".*?<\/svg>Facebook<\/a>/s);
      assert.equal(footer.match(/>LINE<\/a>/g).length, 1);
      assert.equal([...footer.matchAll(/<nav class="site-footer-column"/g)].length, 3);
      assert.match(footer, /href="\/loan-calculator\?lang=(?:en|zh)"/);
      assert.match(footer, /href="\/pdpa-template\?lang=(?:en|zh)"/);
      assert.match(footer, /href="\/guides\?lang=en"/);
      assert.match(footer, /class="site-footer-legal"><span>© \d{4} MCar Lead<\/span>/);
      assert.match(html, /href="\/compare\?lang=en" aria-current="page">Compare<\/a>/);
    }
    const faqRows = [...detail.matchAll(/<details\b([^>]*)>/g)];
    assert.equal(faqRows.length, entry.faqs.length);
    assert.ok(faqRows.every(([, attributes]) => !/\bopen\b/.test(attributes)));
  });

  test('quick inquiry shows both chat options between the introduction and form', (t) => {
    const dialog = loadSource('components/ui/dialog.tsx');
    // Render the portal contents inline for static markup assertions.
    t.mock.method(dialog, 'DialogContent', ({ children }) => children);
    const Widget = loadSource('app/quick-inquiry-widget.tsx').default;
    for (const [lang, prompt] of [
      ['th', 'สะดวกคุยผ่านแชตมากกว่า?'], ['en', 'Prefer to chat directly?'], ['zh', '更习惯聊天沟通？'],
    ]) {
      const html = renderScreen(Widget, { lang });
      const strip = html.match(/data-slot="dialog-description".*?<\/p>(.*?)<form class="inquiry-form"/s)[1];
      assert.ok(strip.includes(prompt), lang);
      assert.ok(strip.includes('href="https://line.me/ti/p/SaLf-kzz_r" target="_blank" rel="noopener noreferrer"'));
      assert.ok(strip.includes('href="https://www.facebook.com/profile.php?id=100094296596299" target="_blank" rel="noopener noreferrer"'));
      assert.match(strip, /<\/svg>LINE<\/a>.*?<\/svg>Facebook<\/a>/s);
    }
    const custom = renderScreen(Widget, { lang: 'th', lineUrl: 'https://lin.ee/test', facebookUrl: 'https://fb.com/test' });
    assert.ok(custom.includes('href="https://lin.ee/test"'));
    assert.ok(custom.includes('href="https://fb.com/test"'));
  });

  test('every comparison publishes the showroom cover in Open Graph and WebPage JSON-LD', async () => {
    const { default: Page, generateMetadata } = loadSource('app/compare/[slug]/page.tsx');
    const { compareEntries } = loadSource('lib/compare-data.ts');
    const image = { url: 'https://mechanichead.com/images/visuals/showroom-glass.jpg', width: 1440, height: 810 };
    for (const entry of compareEntries) {
      const props = { params: Promise.resolve({ slug: entry.slug }), searchParams: Promise.resolve({ lang: 'en' }) };
      const metadata = await generateMetadata(props);
      assert.deepEqual(metadata.openGraph.images, [{ ...image, alt: entry.title.en }]);
      const page = await Page(props);
      const html = renderScreen(() => page);
      const schema = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
      const webPage = schema['@graph'].find((node) => node['@type'] === 'WebPage');
      assert.deepEqual(webPage.primaryImageOfPage, { '@type': 'ImageObject', ...image });
    }
  });
}

void main();
