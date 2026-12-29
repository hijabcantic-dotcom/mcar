const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { loadSource, renderScreen } = require('./render-screen.cjs');

const { formatThb, getPricingConfig, PILOT_DAYS, REFUND_WINDOW_DAYS, ANNUAL_MONTHS_CHARGED,
  ANNUAL_MONTHS_FREE, PRICING_CURRENCY, PRICING_CURRENCY_SYMBOL } = loadSource('lib/pricing-config.ts');
const { pricingCopy } = loadSource('lib/pricing-copy.ts');
const { REFUND_EFFECTIVE_DATE, refundCopy } = loadSource('lib/refund-copy.ts');
const { termsCopy } = loadSource('lib/terms-copy.ts');
const { SITE_ORIGIN } = loadSource('lib/seo.ts');
const pricingPage = loadSource('app/pricing/page.tsx');
const refundPage = loadSource('app/refund/page.tsx');
const termsPage = loadSource('app/terms/page.tsx');
const sitemap = loadSource('lib/sitemap-registry.ts').buildSitemapEntries;
const defaults = getPricingConfig({});

function schemas(html) {
  const json = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)?.[1];
  assert.ok(json, 'SSR includes JSON-LD');
  return JSON.parse(json)['@graph'];
}

test('pricing defaults, annual math, valid overrides, and invalid environment values', () => {
  assert.deepEqual([PILOT_DAYS, REFUND_WINDOW_DAYS, ANNUAL_MONTHS_CHARGED, ANNUAL_MONTHS_FREE], [30, 14, 10, 2]);
  assert.deepEqual([PRICING_CURRENCY, PRICING_CURRENCY_SYMBOL], ['THB', '฿']);
  assert.deepEqual(defaults, {
    currency: 'THB', pilotDays: 30, refundWindowDays: 14, plans: {
      starter: {
        monthlyPrice: 1490, annualPrice: 14900, annualMonthlyEquivalent: 1242, annualSavings: 2980,
        maxSalesStaff: 5, paddlePriceIdMonthly: '', paddlePriceIdAnnual: '',
      },
      pro: {
        monthlyPrice: 2990, annualPrice: 29900, annualMonthlyEquivalent: 2492, annualSavings: 5980,
        maxSalesStaff: null, paddlePriceIdMonthly: '', paddlePriceIdAnnual: '',
      },
    },
  });
  assert.equal(formatThb(14900), '฿14,900');

  const { plans } = getPricingConfig({
    CRM_PLAN_STARTER_MONTHLY_THB: ' 1800 ', CRM_PLAN_PRO_MONTHLY_THB: '3601',
    PADDLE_PRICE_STARTER_MONTHLY: ' starter-month ', PADDLE_PRICE_STARTER_ANNUAL: ' starter-year ',
    PADDLE_PRICE_PRO_MONTHLY: ' pro-month ', PADDLE_PRICE_PRO_ANNUAL: ' pro-year ',
  });
  assert.deepEqual(plans.starter, {
    monthlyPrice: 1800, annualPrice: 18000, annualMonthlyEquivalent: 1500, annualSavings: 3600,
    maxSalesStaff: 5, paddlePriceIdMonthly: 'starter-month', paddlePriceIdAnnual: 'starter-year',
  });
  assert.deepEqual(plans.pro, {
    monthlyPrice: 3601, annualPrice: 36010, annualMonthlyEquivalent: 3001, annualSavings: 7202,
    maxSalesStaff: null, paddlePriceIdMonthly: 'pro-month', paddlePriceIdAnnual: 'pro-year',
  });
  for (const value of ['0', '-3', '1490.5', '2e3', '0xA', '1,800', '1490 extra', 'Infinity', ' ', '9007199254740992']) {
    assert.deepEqual(getPricingConfig({
      CRM_PLAN_STARTER_MONTHLY_THB: value,
      CRM_PLAN_PRO_MONTHLY_THB: value,
    }), defaults, value);
  }
});

test('pricing FAQ ends with a localized LINE link even without a configured URL', () => {
  const Screen = loadSource('app/pricing/pricing-screen.tsx').default;
  for (const [initialLang, prompt] of [
    ['th', 'มีคำถามเรื่องจำนวนพนักงานหรือแพ็กเกจรายปี? แชตถามเราทาง LINE ได้เลย'],
    ['en', 'Questions about team seats, annual billing, or invoices? Chat with us on LINE'],
    ['zh', '对团队人数、年付或开票有疑问？直接加 LINE 问我们'],
  ]) {
    const html = renderScreen(Screen, { initialLang, plans: defaults.plans, lineUrl: '', supportEmail: '' });
    const faq = html.match(/<section class="pricing-faq".*?<\/section>/s)[0];
    const tail = faq.slice(faq.lastIndexOf('</details>'));
    assert.ok(tail.includes('href="https://line.me/ti/p/SaLf-kzz_r" target="_blank" rel="noopener noreferrer"'));
    assert.ok(tail.includes(prompt), initialLang);
  }
});

test('trilingual pricing and refund SSR and updated terms agree with metadata, footer, and schema', async (t) => {
  const environment = {
    CRM_PLAN_STARTER_MONTHLY_THB: '1501',
    CRM_PLAN_PRO_MONTHLY_THB: '3001',
    CRM_SUPPORT_EMAIL: 'payments@example.com',
    CRM_SUPPORT_LINE_URL: 'https://lin.ee/pricing-test',
    PADDLE_PRICE_STARTER_MONTHLY: 'private-test-price',
    PADDLE_PRICE_PRO_ANNUAL: 'private-test-price',
  };
  const previous = Object.fromEntries(Object.keys(environment).map((key) => [key, process.env[key]]));
  Object.assign(process.env, environment);
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  assert.equal(pricingPage.dynamic, 'force-dynamic');
  assert.equal(refundPage.dynamic, 'force-dynamic');

  for (const lang of ['th', 'en', 'zh']) {
    const props = { searchParams: Promise.resolve(lang === 'th' ? {} : { lang }) };
    const query = lang === 'th' ? '' : `?lang=${lang}`;
    for (const [route, page, heading] of [
      ['/pricing', pricingPage, pricingCopy[lang].heroTitle],
      ['/refund', refundPage, refundCopy[lang].title],
      ['/terms', termsPage, termsCopy[lang].title],
    ]) {
      const element = await page.default(props);
      const html = renderScreen(() => element);
      assert.ok(html.includes(`lang="${lang}"`), route);
      assert.ok(html.includes(`<h1>${heading}</h1>`), route);
      assert.match(html, /Paddle/);
      assert.match(html, /payments@example\.com/);
      assert.doesNotMatch(html, /promptpay|private-test-price|paddlePriceId/i);

      const footer = html.match(/<footer class="site-footer">.*?<\/footer>/s)[0];
      for (const link of ['/pricing', '/refund', '/privacy', '/terms']) {
        assert.ok(footer.includes(`href="${link}${query}"`), link);
      }
      assert.ok(footer.includes(`href="${route}${query}" aria-current="page"`), route);
      assert.match(footer, /https:\/\/lin\.ee\/pricing-test/);

      const metadata = await page.generateMetadata(props);
      assert.equal(metadata.alternates.canonical, route + query);
      assert.deepEqual(metadata.alternates.languages, {
        th: route, en: `${route}?lang=en`, 'zh-Hans': `${route}?lang=zh`, 'x-default': route,
      });
      const graph = schemas(html);
      assert.equal(graph.find((node) => node['@type'] === 'WebPage').url, SITE_ORIGIN + route + query);
      assert.equal(graph.find((node) => node['@type'] === 'BreadcrumbList').itemListElement[1].item,
        SITE_ORIGIN + route + query);

      if (route === '/pricing') {
        assert.equal(metadata.title, pricingCopy[lang].title, lang);
        assert.ok(html.includes(pricingCopy[lang].selectionGuide), lang);
        assert.ok(html.includes('class="pricing-line-prompt" href="https://lin.ee/pricing-test"'));
        assert.doesNotMatch(html, /แคช|cached|缓存/i);
        const { plans } = element.props.children[1].props;
        assert.deepEqual(plans.starter, {
          monthlyPrice: 1501, annualPrice: 15010, annualMonthlyEquivalent: 1251, annualSavings: 3002, maxSalesStaff: 5,
        });
        for (const plan of Object.values(plans)) {
          assert.ok(html.includes(formatThb(plan.monthlyPrice)));
          assert.ok(html.includes(pricingCopy[lang].annualHint(formatThb(plan.annualPrice))), lang);
          assert.ok(!Object.keys(plan).some((key) => key.startsWith('paddle')));
        }
        for (const plan of ['starter', 'pro']) {
          assert.ok(html.includes(`/pilot?lang=${lang}&amp;plan=${plan}&amp;billing=monthly`));
        }
        assert.equal((html.match(/aria-pressed="true"/g) ?? []).length, 1);
        const details = [...html.matchAll(/<details([^>]*)><summary>([^<]+).*?<p>([^<]+)<\/p><\/details>/gs)];
        assert.equal(details.length, 6);
        for (const [, attributes] of details) assert.doesNotMatch(attributes, /\bopen\b/);
        const faq = graph.find((node) => node['@type'] === 'FAQPage');
        assert.deepEqual(faq.mainEntity.map(({ name, acceptedAnswer }) => [name, acceptedAnswer.text]),
          details.map(([, , question, answer]) => [question, answer]));
        assert.deepEqual(graph.find((node) => node['@type'] === 'SoftwareApplication').offers, {
          '@type': 'AggregateOffer', lowPrice: '1501', highPrice: '3001', priceCurrency: 'THB',
          offerCount: 2, url: SITE_ORIGIN + route + query, description: metadata.description,
        });
      } else {
        const legal = html.match(/<main\b.*?<\/main>/s)[0];
        const policy = route === '/refund' ? refundCopy[lang] : termsCopy[lang];
        assert.ok(legal.includes(route === '/refund' ? policy.effective : policy.updated));
        for (const [heading] of policy.sections) assert.ok(legal.includes(`<h2>${heading}</h2>`));
        for (const link of ['/pricing', '/privacy', route === '/refund' ? '/terms' : '/refund']) {
          assert.ok(legal.includes(`href="${link}${query}"`), link);
        }
        if (route === '/refund') {
          assert.match(legal, /<time datetime="2026-12-12">/i);
          assert.match(legal, /href="mailto:payments@example\.com"/);
          assert.equal(graph.find((node) => node['@type'] === 'Organization').name, 'MCar Lead');
        }
      }
    }
  }
});

test('sitemap includes localized commercial routes and public reference files describe the default plans', () => {
  const routes = sitemap();

  for (const [route, expectedLastModified] of [['/pricing', undefined], ['/refund', REFUND_EFFECTIVE_DATE]]) {
    const base = SITE_ORIGIN + route;
    for (const url of [base, `${base}?lang=en`, `${base}?lang=zh`]) {
      const entry = routes.find((page) => page.url === url);
      assert.ok(entry, url);
      assert.equal(Object.hasOwn(entry, 'changeFrequency'), false, url);
      assert.equal(Object.hasOwn(entry, 'priority'), false, url);
      if (expectedLastModified) {
        assert.equal(entry.lastModified, expectedLastModified, url);
      } else {
        assert.equal(Object.hasOwn(entry, 'lastModified'), false, url);
      }
    }
  }

  for (const filename of ['pricing.md', 'llms.txt']) {
    const body = fs.readFileSync(path.join(__dirname, '..', 'public', filename), 'utf8');
    const { starter, pro } = defaults.plans;
    for (const [name, plan] of [['Starter', starter], ['Pro', pro]]) {
      const line = body.split('\n').find((line) => line.includes(name) && line.includes(`${formatThb(plan.monthlyPrice)}/mo`));
      assert.ok(line?.includes(`${formatThb(plan.annualPrice)}/yr`), `${filename}: ${name}`);
    }
    assert.match(body, /https:\/\/mechanichead\.com\/pricing(?=[\s)]|$)/m);
    assert.match(body, /https:\/\/mechanichead\.com\/refund(?=[\s)]|$)/m);
    assert.match(body, /30-day/i);
    assert.match(body, /Paddle.*Merchant of Record.*electronic invoices and receipts/i);
    assert.match(body, /full refund.*14 calendar days/i);
    assert.doesNotMatch(body, /promptpay|custom (?:quote|subscription)|placeholder pricing/i);
  }
});
