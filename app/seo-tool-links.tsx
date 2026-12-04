import { calculatorCopy } from '../lib/calculator-copy';
import { loanCalculatorCopy } from '../lib/loan-calculator-copy';
import { pdpaCopy } from '../lib/pdpa-template-copy';
import type { Locale } from '../lib/types';

export default function SeoToolLinks({ lang, omitLeadLoss = false }: { lang: Locale; omitLeadLoss?: boolean }) {
  const query = lang === 'th' ? '' : `?lang=${lang}`;
  return (
    <>
      {!omitLeadLoss && <a href={`/calculator${query}`}>{calculatorCopy[lang].navLabel}</a>}
      <a href={`/loan-calculator${query}`}>{loanCalculatorCopy[lang].navLabel}</a>
      <a href={`/pdpa-template${query}`}>{pdpaCopy[lang].navLabel}</a>
    </>
  );
}
