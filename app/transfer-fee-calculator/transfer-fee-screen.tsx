'use client';

import { useState } from 'react';
import { transferFeeCopy, transferSources } from '../../lib/transfer-fee-copy';
import {
  buildTransferFeeQuoteText, calculateTransferFee, DEFAULT_TRANSFER_FEE_INPUT, TRANSFER_FEE_LIMITS, transferFeeMetrics,
} from '../../lib/transfer-fee-math';
import type { Locale } from '../../lib/types';
import SeoToolNumber from '../seo-tool-number';
import { SeoToolCopyAction, SeoToolScreen } from '../seo-tool-screen';
import { transferGuideStrip } from '../../lib/tool-guide-copy';
import { useSiteLanguage } from '../site-shared';

const fields = ['appraisedValueThb', 'serviceFeeThb'] as const;
const options = ['includeInspection', 'includePlateChange'] as const;

export default function TransferFeeScreen({ initialLang }: { initialLang: Locale }) {
  const { lang, change } = useSiteLanguage(initialLang, { syncMetadata: true });
  const copy = transferFeeCopy[lang];
  const [input, setInput] = useState(DEFAULT_TRANSFER_FEE_INPUT);
  const result = calculateTransferFee(input);
  const money = new Intl.NumberFormat(lang, { style: 'currency', currency: 'THB', minimumFractionDigits: 0 });

  return (
    <SeoToolScreen
      id="transfer-fee-calculator" lang={lang} onLanguageChange={change} copy={copy} utmSource="seo_transfer_fee"
      guideStrip={transferGuideStrip[lang]}
      afterWorkspace={(
        <section className="calculator-inputs seo-tool-documents" aria-labelledby="transfer-documents-title">
          <h2 id="transfer-documents-title">{copy.documentsTitle}</h2>
          <ul>{copy.documents.map((document) => <li key={document}>{document}</li>)}</ul>
          <div>
            <a className="site-text-link" href={transferSources.dltGuide}>{copy.dltGuide}</a>
            <a className="site-text-link" href={transferSources.dutySchedule}>{copy.dutySchedule}</a>
          </div>
        </section>
      )}
    >
      <section className="calculator-inputs" aria-labelledby="transfer-inputs-title">
        <h2 id="transfer-inputs-title">{copy.inputsTitle}</h2>
        <div className="calculator-fields">
          {fields.map((field) => (
            <SeoToolNumber
              key={field}
              id={`transfer-${field}`}
              label={copy[field]}
              value={result.input[field]}
              {...TRANSFER_FEE_LIMITS[field]}
              onChange={(value) => setInput((previous) => ({ ...previous, [field]: value }))}
            />
          ))}
          {options.map((field) => (
            <label className="seo-tool-checkbox" key={field}>
              <input type="checkbox" checked={input[field]} onChange={({ currentTarget: { checked } }) => {
                setInput((previous) => ({ ...previous, [field]: checked }));
              }} />
              {copy[field]}
            </label>
          ))}
        </div>
      </section>
      <section className="calculator-results" aria-labelledby="transfer-results-title">
        <h2 id="transfer-results-title">{copy.resultsTitle}</h2>
        <dl className="calculator-metrics" aria-live="polite">
          {transferFeeMetrics.map((field, index) => (
            <div key={field} className={index === 0 ? 'calculator-annual' : undefined}>
              <dt>{copy[field]}</dt>
              <dd>{money.format(result[field])}</dd>
            </div>
          ))}
        </dl>
        <SeoToolCopyAction text={buildTransferFeeQuoteText(lang, result)} label={copy.copyBtn} success={copy.copiedMsg} />
      </section>
    </SeoToolScreen>
  );
}
