'use client';

import { useState } from 'react';
import { ArrowRight, ChevronDown, Download, FileSpreadsheet, LockKeyhole, Smartphone, UsersRound } from 'lucide-react';
import Brand from '../brand';
import QuickInquiryWidget from '../quick-inquiry-widget';
import { publicGrowthCopy } from '../../lib/site-copy';
import SeoToolLinks from '../seo-tool-links';
import { Language, useSiteLanguage } from '../site-shared';
import { calculatorCopy } from '../../lib/calculator-copy';
import { buildLeadTrackerCsv, calculateLeadLoss, CALCULATOR_LIMITS, DEFAULT_CALCULATOR_INPUT, type CalculatorInput } from '../../lib/calculator-math';
import type { Locale } from '../../lib/types';
import '../public.css';
import '../calculator.css';

const fields = [
  { field: 'monthlyLeads', label: 'leadsLabel', step: 1 },
  { field: 'missedPct', label: 'missedLabel', step: 0.1 },
  { field: 'closePct', label: 'closeLabel', step: 0.1 },
  { field: 'profitPerCarThb', label: 'profitLabel', step: 500 },
] as const;

const numberLocales = { th: 'th-TH', en: 'en-TH', zh: 'zh-CN' };
const upgradeIcons = [UsersRound, LockKeyhole, Smartphone];

function EstimateControl({ field, label, step, value, onChange }: {
  field: keyof CalculatorInput;
  label: string;
  step: number;
  value: number;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const { min, max } = CALCULATOR_LIMITS[field];
  const labelId = `calculator-${field}-label`;

  return (
    <div className="calculator-field">
      <label id={labelId} htmlFor={field}>{label}</label>
      <input
        id={field}
        className="calculator-number"
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step="any"
        value={draft ?? value}
        onChange={(event) => {
          setDraft(event.currentTarget.value);
          onChange(event.currentTarget.valueAsNumber);
        }}
        onBlur={() => setDraft(null)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
        }}
      />
      <input
        className="calculator-range"
        type="range"
        aria-labelledby={labelId}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
      />
    </div>
  );
}

export default function CalculatorScreen({ initialLang }: { initialLang: Locale }) {
  const { lang, change } = useSiteLanguage(initialLang, { syncMetadata: true });
  const copy = calculatorCopy[lang];
  const [input, setInput] = useState(DEFAULT_CALCULATOR_INPUT);
  const [downloadedLang, setDownloadedLang] = useState<Locale | null>(null);
  const results = calculateLeadLoss(input);
  const numbers = new Intl.NumberFormat(numberLocales[lang], { maximumFractionDigits: 1 });
  const currency = new Intl.NumberFormat(numberLocales[lang], {
    style: 'currency',
    currency: 'THB',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  const localeQuery = lang === 'th' ? '' : `?lang=${lang}`;
  const pilotUrl = '/pilot?utm_source=seo_calculator&utm_medium=tool&utm_campaign=organic_seo'
    + (lang === 'th' ? '' : `&lang=${lang}`);

  function downloadTracker() {
    const blob = new Blob([buildLeadTrackerCsv(lang)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mcar-lead-tracker-${lang}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDownloadedLang(lang);
  }

  return (
    <div className="mcar-site calculator">
      <a className="site-skip" href="#calculator-main">{copy.navLabel}</a>
      <header className="site-nav">
        <div className="site-nav-inner calculator-header">
          <a href={`/${localeQuery}`} aria-label="MCar Lead"><Brand /></a>
          <nav className="site-nav-actions calculator-nav" aria-label={copy.navLabel}>
            <a href={`/${localeQuery}`}>{copy.home}</a>
            <Language lang={lang} onChange={(value) => {
              setDownloadedLang(null);
              change(value);
            }} />
            <a className="site-nav-login" href={pilotUrl}>{copy.pilot}</a>
          </nav>
        </div>
      </header>
      <main id="calculator-main" className="calculator-shell">
        <header className="calculator-intro">
          <p className="site-eyebrow">{copy.eyebrow}</p>
          <h1>{copy.title}</h1>
          <p>{copy.intro}</p>
        </header>

        <div className="calculator-workspace">
          <section className="calculator-inputs" aria-labelledby="calculator-inputs-title">
            <h2 id="calculator-inputs-title">{copy.inputsTitle}</h2>
            <div className="calculator-fields">
              {fields.map(({ field, label, step }) => (
                <EstimateControl
                  key={field}
                  field={field}
                  label={copy[label]}
                  step={step}
                  value={results.input[field]}
                  onChange={(value) => setInput((previous) => ({ ...previous, [field]: value }))}
                />
              ))}
            </div>
          </section>
          <section className="calculator-results" aria-labelledby="calculator-results-title">
            <h2 id="calculator-results-title">{copy.resultsTitle}</h2>
            <dl className="calculator-metrics" aria-live="polite">
              <div className="calculator-annual">
                <dt>{copy.annualLossLabel}</dt>
                <dd>{currency.format(results.annualProfitLossThb)}</dd>
              </div>
              <div className="calculator-monthly">
                <dt>{copy.monthlyLossLabel}</dt>
                <dd>{currency.format(results.monthlyProfitLossThb)}</dd>
              </div>
              <div className="calculator-count">
                <dt>{copy.missedLeadsLabel}</dt>
                <dd>{numbers.format(results.missedLeadsPerMonth)} <span>{copy.missedLeadsUnit}</span></dd>
              </div>
              <div className="calculator-count">
                <dt>{copy.lostDealsLabel}</dt>
                <dd>{numbers.format(results.lostDealsPerMonth)} <span>{copy.lostDealsUnit}</span></dd>
              </div>
            </dl>
          </section>
        </div>
        <div className="calculator-trial">
          <div className="site-cta-row">
            <a className="site-button" href={pilotUrl}>{copy.ctaPrimary}<ArrowRight size={18} aria-hidden="true" /></a>
            <a className="site-button site-button-secondary" href={`/demo${localeQuery}`}>{publicGrowthCopy[lang].demoCta}</a>
          </div>
          <p>{copy.ctaNote}</p>
        </div>

        <section className="calculator-template" aria-labelledby="calculator-template-title">
          <span className="calculator-template-icon"><FileSpreadsheet size={24} aria-hidden="true" /></span>
          <div className="calculator-template-copy">
            <p className="site-eyebrow">{copy.templateEyebrow}</p>
            <h2 id="calculator-template-title">{copy.templateTitle}</h2>
            <p>{copy.templateIntro}</p>
            <button className="site-button" type="button" onClick={downloadTracker}>
              <Download size={18} aria-hidden="true" />{copy.downloadBtn}
            </button>
            <p className="calculator-download-status" role="status">{downloadedLang === lang && copy.downloadedMsg}</p>
          </div>
        </section>

        <section className="calculator-upgrade" aria-labelledby="calculator-upgrade-title">
          <h2 id="calculator-upgrade-title">{copy.whyUpgradeTitle}</h2>
          <div className="calculator-upgrade-grid">
            {copy.whyUpgrade.map(({ title, body }, index) => {
              const Icon = upgradeIcons[index];
              return (
                <article key={title}>
                  <Icon size={24} aria-hidden="true" />
                  <h3>{title}</h3>
                  <p>{body}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="calculator-faq" aria-labelledby="calculator-faq-title">
          <h2 id="calculator-faq-title">{copy.faqTitle}</h2>
          <div>
            {copy.faqQ.map((question, index) => (
              <details key={question} name="calculator-faq">
                <summary>{question}<ChevronDown size={18} aria-hidden="true" /></summary>
                <p>{copy.faqA[index]}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer className="calculator-footer">
        <div>
          <a href={`/${localeQuery}`} aria-label="MCar Lead"><Brand /></a>
          <nav aria-label={copy.navLabel}>
            <a href={`/${localeQuery}`}>{copy.home}</a>
            <a href={`/guide${localeQuery}`}>{copy.guide}</a>
            <SeoToolLinks lang={lang} currentPath="/calculator" />
            <a href={pilotUrl}>{copy.pilot}</a>
            <a href={`/privacy${localeQuery}`}>{copy.privacy}</a>
            <a href={`/terms${localeQuery}`}>{copy.terms}</a>
          </nav>
        </div>
      </footer>
      <QuickInquiryWidget lang={lang} />
    </div>
  );
}
