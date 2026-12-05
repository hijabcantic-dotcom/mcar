'use client';

import { useState } from 'react';
import { captureAttribution, trackEvent } from '../../lib/analytics';
import { Download } from 'lucide-react';
import { buildLoanQuoteCardData, buildLoanQuoteCardFilename, renderLoanQuoteCardPng } from '../../lib/loan-quote-card';
import { loanCalculatorCopy } from '../../lib/loan-calculator-copy';
import { buildLoanQuoteText, calculateThaiCarLoan, DEFAULT_LOAN_INPUT, LOAN_LIMITS } from '../../lib/loan-calculator-math';
import { getLoanModelCopy, loanInputForModel, loanModelDirectoryCopy } from '../../lib/loan-model-copy';
import { relatedThaiCarModels, thaiCarModels, type ThaiCarModel } from '../../lib/thai-car-models';
import type { Locale } from '../../lib/types';
import { SeoToolCopyAction, SeoToolScreen } from '../seo-tool-screen';
import { useSiteLanguage } from '../site-shared';
import '../loan-calculator.css';

const fields = [
  { field: 'carPriceThb', label: 'priceLabel', step: 1000 },
  { field: 'downPaymentPct', label: 'downLabel', step: 0.1 },
  { field: 'termMonths', label: 'termLabel', step: 1 },
  { field: 'annualFlatRatePct', label: 'rateLabel', step: 0.01 },
] as const;

const termPresets = [48, 60, 72, 84];

function LoanControl({ field, label, step, value, onChange }: {
  field: keyof typeof LOAN_LIMITS;
  label: string;
  step: number;
  value: number;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const id = `loan-${field}`;
  const labelId = `${id}-label`;
  const { min, max } = LOAN_LIMITS[field];

  return (
    <div className="calculator-field">
      <label id={labelId} htmlFor={id}>{label}</label>
      <input
        id={id}
        className="calculator-number"
        type="number"
        inputMode={field === 'termMonths' ? 'numeric' : 'decimal'}
        min={min}
        max={max}
        step={field === 'termMonths' ? 1 : 'any'}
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
        onChange={(event) => {
          setDraft(null);
          onChange(event.currentTarget.valueAsNumber);
        }}
      />
      {field === 'termMonths' && (
        <div className="loan-presets" role="group" aria-labelledby={labelId}>
          {termPresets.map((term) => (
            <button key={term} type="button" aria-pressed={value === term} onClick={() => {
              setDraft(null);
              onChange(term);
            }}>{term}</button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function LoanCalculatorScreen({ initialLang, model }: { initialLang: Locale; model?: ThaiCarModel }) {
  const { lang, change } = useSiteLanguage(initialLang, { syncMetadata: true });
  const baseCopy = loanCalculatorCopy[lang];
  const copy = model ? { ...baseCopy, ...getLoanModelCopy(model, lang) } : baseCopy;
  const [input, setInput] = useState(() => model ? loanInputForModel(model) : DEFAULT_LOAN_INPUT);
  const [meta, setMeta] = useState({ dealerName: '', modelName: model?.name ?? '' });
  const [download, setDownload] = useState<{ quote: string; ok: boolean } | null>(null);
  const result = calculateThaiCarLoan(input);
  const quote = buildLoanQuoteText(lang, result, meta);

  function downloadCard() {
    try {
      const canvas = document.createElement('canvas');
      const link = document.createElement('a');
      link.href = renderLoanQuoteCardPng(canvas, buildLoanQuoteCardData(lang, result, meta));
      link.download = buildLoanQuoteCardFilename(meta.modelName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setDownload({ quote, ok: true });
      captureAttribution();
      trackEvent('quote_png_download', { lang });
    } catch {
      setDownload({ quote, ok: false });
    }
  }
  const numbers = new Intl.NumberFormat(lang);
  const currency = new Intl.NumberFormat(lang, {
    style: 'currency',
    currency: 'THB',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  return (
    <SeoToolScreen
      id="loan-calculator"
      lang={lang}
      onLanguageChange={change}
      copy={copy}
      utmSource="seo_loan_calc"
      currentPath={model ? `/loan-calculator/${model.slug}` : '/loan-calculator'}
      afterWorkspace={<LoanModelDirectory lang={lang} model={model} />}
    >
      <section className="calculator-inputs" aria-labelledby="loan-inputs-title">
        <h2 id="loan-inputs-title">{copy.inputsTitle}</h2>
        {model && <p className="loan-model-note">{model.note[lang]}</p>}
        <div className="calculator-fields">
          {fields.map(({ field, label, step }) => (
            <LoanControl
              key={field}
              field={field}
              label={copy[label]}
              step={step}
              value={result.input[field]}
              onChange={(value) => setInput((previous) => ({ ...previous, [field]: value }))}
            />
          ))}
        </div>
        <div className="loan-quote-inputs">
          {(['dealerName', 'modelName'] as const).map((field) => (
            <label key={field}>{copy[field]}
              <input value={meta[field]} maxLength={80} onChange={(event) => {
                const value = event.currentTarget.value;
                setMeta((previous) => ({ ...previous, [field]: value }));
              }} />
            </label>
          ))}
        </div>
        <label className="loan-vat">
          <input
            type="checkbox"
            checked={input.includeVat7}
            onChange={(event) => {
              const includeVat7 = event.currentTarget.checked;
              setInput((previous) => ({ ...previous, includeVat7 }));
            }}
          />
          {copy.vatLabel}
        </label>
      </section>
      <section className="calculator-results" aria-labelledby="loan-results-title">
        <h2 id="loan-results-title">{copy.resultsTitle}</h2>
        <dl className="calculator-metrics" aria-live="polite">
          <div className="calculator-annual">
            <dt>{copy.monthlyLabel}</dt>
            <dd>{numbers.format(result.monthlyInstallmentThb)} <span>{copy.monthlyUnit}</span></dd>
          </div>
          <div>
            <dt>{copy.downAmountLabel}</dt>
            <dd>{currency.format(result.downPaymentThb)}</dd>
          </div>
          <div>
            <dt>{copy.principalLabel}</dt>
            <dd>{currency.format(result.principalThb)}</dd>
          </div>
          <div>
            <dt>{copy.interestLabel}</dt>
            <dd>{currency.format(result.totalInterestThb)}</dd>
          </div>
          <div>
            <dt>{copy.vatPerMonthLabel}</dt>
            <dd>{currency.format(result.monthlyVatThb)}</dd>
          </div>
        </dl>
        <SeoToolCopyAction text={quote} label={copy.copyBtn} success={copy.copiedMsg}>
          <button className="site-button site-button-secondary loan-download" type="button" onClick={downloadCard}>
            <Download size={17} aria-hidden="true" />{copy.downloadPng}
          </button>
        </SeoToolCopyAction>
        <p className="seo-tool-copy-status loan-download-status" role="status">
          {download?.quote === quote && (download.ok ? copy.downloaded : copy.downloadError)}
        </p>
      </section>
    </SeoToolScreen>
  );
}

function LoanModelDirectory({ lang, model }: { lang: Locale; model?: ThaiCarModel }) {
  const copy = loanModelDirectoryCopy[lang];
  const models = model ? relatedThaiCarModels(model.slug) : thaiCarModels;
  const query = lang === 'th' ? '' : `?lang=${lang}`;
  const money = new Intl.NumberFormat(lang, {
    style: 'currency', currency: 'THB', maximumFractionDigits: 0,
  });

  return (
    <section className="loan-model-directory" aria-labelledby="loan-model-directory-title">
      <h2 id="loan-model-directory-title">{model ? copy.related : copy.popular}</h2>
      <ul className="site-tools-grid">
        {models.map(({ slug, name, priceThb }) => (
          <li key={slug}>
            <a className="loan-model-link" href={`/loan-calculator/${slug}${query}`}>
              <span>{name}</span>
              <span>{money.format(priceThb)}</span>
            </a>
          </li>
        ))}
      </ul>
      {model && <a className="site-text-link" href={`/loan-calculator${query}`}>{copy.back}</a>}
    </section>
  );
}
