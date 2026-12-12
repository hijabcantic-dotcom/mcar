'use client';

import { useState } from 'react';
import { captureAttribution, trackEvent } from '../../lib/analytics';
import { ChevronDown, Code2, Copy, Download, Link2 } from 'lucide-react';
import { buildLoanQuoteCardData, buildLoanQuoteCardFilename, renderLoanQuoteCardPng } from '../../lib/loan-quote-card';
import { loanCalculatorCopy } from '../../lib/loan-calculator-copy';
import { buildLoanQuoteText, calculateThaiCarLoan, DEFAULT_LOAN_INPUT, LOAN_LIMITS } from '../../lib/loan-calculator-math';
import { getLoanModelCopy, loanInputForModel, loanModelDirectoryCopy } from '../../lib/loan-model-copy';
import { buildBrandedLoanUrl, buildLoanEmbedSnippet } from '../../lib/loan-prefill';
import { SITE_ORIGIN } from '../../lib/seo';
import { getThaiCarModel, relatedThaiCarModels, thaiCarModels, type ThaiCarModel } from '../../lib/thai-car-models';
import type { Locale } from '../../lib/types';
import { SeoToolCopyAction, SeoToolScreen } from '../seo-tool-screen';
import { loanGuideStrip } from '../../lib/tool-guide-copy';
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

export default function LoanCalculatorScreen({
  initialLang,
  model,
  initialDealer = '',
  initialModel = '',
  embed = false,
}: {
  initialLang: Locale;
  model?: ThaiCarModel;
  initialDealer?: string;
  initialModel?: string;
  embed?: boolean;
}) {
  const { lang, change } = useSiteLanguage(initialLang, { syncMetadata: !embed });
  const baseCopy = loanCalculatorCopy[lang];
  const copy = model ? { ...baseCopy, ...getLoanModelCopy(model, lang) } : { ...baseCopy, title: baseCopy.heading };
  const [input, setInput] = useState(() => model ? loanInputForModel(model) : DEFAULT_LOAN_INPUT);
  const [meta, setMeta] = useState({ dealerName: initialDealer, modelName: model?.name ?? initialModel });
  const [download, setDownload] = useState<{ quote: string; ok: boolean } | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [embedCopied, setEmbedCopied] = useState(false);
  const result = calculateThaiCarLoan(input);
  const quote = buildLoanQuoteText(lang, result, meta);
  const currentPath = model ? `/loan-calculator/${model.slug}` : '/loan-calculator';
  const dealerTrimmed = meta.dealerName.trim();
  const showroomUrl = buildBrandedLoanUrl(SITE_ORIGIN, currentPath, {
    lang,
    dealer: dealerTrimmed,
    model: model ? undefined : meta.modelName.trim(),
  });
  const embedSnippet = buildLoanEmbedSnippet(SITE_ORIGIN, {
    lang,
    dealer: dealerTrimmed,
    modelSlug: model?.slug,
  });

  function copyPlainText(text: string, onSuccess: () => void) {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(onSuccess).catch(() => {});
    }
  }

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

  const calculatorBody = (
    <>
      <section className="calculator-inputs" aria-labelledby="loan-inputs-title">
        <div className="loan-inputs-heading">
          <h2 id="loan-inputs-title">{copy.inputsTitle}</h2>
          {dealerTrimmed && (
            <p className="loan-dealer-badge">
              <span>{copy.dealerBadge}</span>
              <strong>{dealerTrimmed}</strong>
            </p>
          )}
        </div>
        {embed && model && <p className="loan-model-note">{model.note[lang]}</p>}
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
                setShareCopied(false);
                setEmbedCopied(false);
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
        {!embed && dealerTrimmed && (
          <div className="loan-share-row">
            <button
              type="button"
              className="loan-share-btn"
              onClick={() => copyPlainText(showroomUrl, () => setShareCopied(true))}
            >
              <Link2 size={15} aria-hidden="true" />
              {copy.copyShowroomLink}
            </button>
            {shareCopied && <span className="loan-share-status" role="status">{copy.copiedShowroomLink}</span>}
          </div>
        )}
        {!embed && download?.ok && (
          <div className="loan-post-download-nudge">
            <p>{copy.postDownloadPrompt}</p>
            <a
              href={`/pilot?utm_source=loan_quote_nudge&utm_medium=tool&utm_campaign=post_png_cta${lang === 'th' ? '' : `&lang=${lang}`}${dealerTrimmed ? `&dealer=${encodeURIComponent(dealerTrimmed)}` : ''}#preview`}
            >
              {copy.postDownloadCta} →
            </a>
          </div>
        )}
      </section>
    </>
  );

  if (embed) {
    return (
      <div className="mcar-site loan-calculator loan-embed-shell">
        <div className="calculator-workspace loan-embed-workspace">{calculatorBody}</div>
        <div className="loan-embed-credit">
          <a href={showroomUrl} target="_blank" rel="noopener">{copy.embedPoweredBy}</a>
        </div>
      </div>
    );
  }

  return (
    <SeoToolScreen
      id="loan-calculator"
      lang={lang}
      onLanguageChange={change}
      copy={copy}
      utmSource="seo_loan_calc"
      currentPath={currentPath}
      guideStrip={loanGuideStrip[lang]}
      afterWorkspace={(
        <>
          {model && <p className="loan-model-note">{model.note[lang]}</p>}
          <LoanModelDirectory lang={lang} model={model} />
          <details className="loan-embed-box">
            <summary><Code2 size={16} aria-hidden="true" />{copy.embedSummary}</summary>
            <p>{copy.embedIntro}</p>
            <textarea readOnly rows={3} value={embedSnippet} aria-label={copy.embedSummary} />
            <div className="loan-embed-actions">
              <button
                type="button"
                className="loan-share-btn"
                onClick={() => copyPlainText(embedSnippet, () => setEmbedCopied(true))}
              >
                <Copy size={15} aria-hidden="true" />
                {copy.copyEmbedBtn}
              </button>
              {embedCopied && <span className="loan-share-status" role="status">{copy.copiedEmbedMsg}</span>}
            </div>
          </details>
        </>
      )}
    >
      {calculatorBody}
    </SeoToolScreen>
  );
}

const featuredModelSlugs = [
  'byd-atto-3', 'byd-dolphin', 'deepal-s07', 'toyota-yaris', 'honda-civic', 'toyota-hilux-revo',
];
const featuredModels = featuredModelSlugs.map(getThaiCarModel).filter((model) => model !== undefined);
const moreModels = thaiCarModels.filter(({ slug }) => !featuredModelSlugs.includes(slug));

function LoanModelLinks({ models, lang }: { models: readonly ThaiCarModel[]; lang: Locale }) {
  const query = lang === 'th' ? '' : `?lang=${lang}`;
  const money = new Intl.NumberFormat(lang, {
    style: 'currency', currency: 'THB', maximumFractionDigits: 0,
  });

  return (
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
  );
}

function LoanModelDirectory({ lang, model }: { lang: Locale; model?: ThaiCarModel }) {
  const copy = loanModelDirectoryCopy[lang];
  const query = lang === 'th' ? '' : `?lang=${lang}`;

  return (
    <section className="loan-model-directory" aria-labelledby="loan-model-directory-title">
      <h2 id="loan-model-directory-title">{model ? copy.related : copy.popular}</h2>
      <LoanModelLinks models={model ? relatedThaiCarModels(model.slug) : featuredModels} lang={lang} />
      {model ? (
        <a className="site-text-link" href={`/loan-calculator${query}`}>{copy.back}</a>
      ) : (
        <details className="loan-model-more">
          <summary>{copy.more(moreModels.length)}<ChevronDown size={16} aria-hidden="true" /></summary>
          <LoanModelLinks models={moreModels} lang={lang} />
        </details>
      )}
    </section>
  );
}
