'use client';

import { useState } from 'react';
import { marginCalculatorCopy } from '../../lib/margin-calculator-copy';
import {
  buildMarginQuoteText, calculateDealershipMargin, DEFAULT_MARGIN_INPUT,
  formatMarginMetric, MARGIN_LIMITS, marginMetrics, type MarginInput,
} from '../../lib/margin-calculator-math';
import type { Locale } from '../../lib/types';
import SeoToolNumber from '../seo-tool-number';
import { SeoToolCopyAction, SeoToolScreen } from '../seo-tool-screen';
import { marginGuideStrip } from '../../lib/tool-guide-copy';
import { useSiteLanguage } from '../site-shared';

const fields = Object.keys(DEFAULT_MARGIN_INPUT) as (keyof MarginInput)[];

export default function MarginCalculatorScreen({ initialLang }: { initialLang: Locale }) {
  const { lang, change } = useSiteLanguage(initialLang, { syncMetadata: true });
  const copy = marginCalculatorCopy[lang];
  const [input, setInput] = useState(DEFAULT_MARGIN_INPUT);
  const result = calculateDealershipMargin(input);

  return (
    <SeoToolScreen id="margin-calculator" lang={lang} onLanguageChange={change} copy={copy} utmSource="seo_margin_calc"
      guideStrip={marginGuideStrip[lang]}>
      <section className="calculator-inputs" aria-labelledby="margin-inputs-title">
        <h2 id="margin-inputs-title">{copy.inputsTitle}</h2>
        <div className="calculator-fields">
          {fields.map((field) => (
            <SeoToolNumber
              key={field}
              id={`margin-${field}`}
              label={copy[field]}
              value={result.input[field]}
              max={MARGIN_LIMITS[field]}
              step={field === 'holdingDays' ? 1 : 'any'}
              onChange={(value) => setInput((previous) => ({ ...previous, [field]: value }))}
            />
          ))}
        </div>
      </section>
      <section className="calculator-results" aria-labelledby="margin-results-title">
        <h2 id="margin-results-title">{copy.resultsTitle}</h2>
        <dl className="calculator-metrics" aria-live="polite">
          {marginMetrics.map((field, index) => (
            <div key={field} className={index === 0 ? 'calculator-annual' : undefined}>
              <dt>{copy[field]}</dt>
              <dd>{formatMarginMetric(lang, field, result[field])}</dd>
            </div>
          ))}
        </dl>
        <SeoToolCopyAction text={buildMarginQuoteText(lang, result)} label={copy.copyBtn} success={copy.copiedMsg} />
      </section>
    </SeoToolScreen>
  );
}
