import { Calculator, CarFront, FileCheck, FileSpreadsheet, MessagesSquare, TrendingUp } from 'lucide-react';
import { calculatorCopy } from '../lib/calculator-copy';
import { loanCalculatorCopy } from '../lib/loan-calculator-copy';
import { marginCalculatorCopy } from '../lib/margin-calculator-copy';
import { pdpaCopy } from '../lib/pdpa-template-copy';
import { scriptTemplatesCopy } from '../lib/script-templates-copy';
import { publicGrowthCopy } from '../lib/site-copy';
import { transferFeeCopy } from '../lib/transfer-fee-copy';
import type { Locale } from '../lib/types';

export function seoToolLinks(lang: Locale) {
  const descriptions = publicGrowthCopy[lang].toolDescriptions;
  return [
    { path: '/loan-calculator', title: loanCalculatorCopy[lang].navLabel, description: descriptions[0], Icon: Calculator },
    { path: '/calculator', title: calculatorCopy[lang].navLabel, description: descriptions[1], Icon: FileSpreadsheet },
    { path: '/pdpa-template', title: pdpaCopy[lang].navLabel, description: descriptions[2], Icon: FileCheck },
    { path: '/margin-calculator', title: marginCalculatorCopy[lang].navLabel, description: marginCalculatorCopy[lang].intro, Icon: TrendingUp },
    { path: '/transfer-fee-calculator', title: transferFeeCopy[lang].navLabel, description: transferFeeCopy[lang].intro, Icon: CarFront },
    { path: '/script-templates', title: scriptTemplatesCopy[lang].navLabel, description: scriptTemplatesCopy[lang].intro, Icon: MessagesSquare },
  ];
}

const compareLabels: Record<Locale, string> = {
  th: 'เปรียบเทียบ CRM โชว์รูมรถ',
  en: 'Compare dealership CRMs',
  zh: '泰国车行 CRM 对比',
};

const guidesLabels: Record<Locale, string> = {
  th: 'คู่มือธุรกิจโชว์รูมรถ',
  en: 'Dealership guides',
  zh: '泰国车行实战指南',
};

export default function SeoToolLinks({ lang, currentPath }: { lang: Locale; currentPath?: string }) {
  const query = lang === 'th' ? '' : `?lang=${lang}`;
  return (
    <>
      {seoToolLinks(lang).map(({ path, title }) => path !== currentPath && (
        <a key={path} href={path + query}>{title}</a>
      ))}
      {currentPath !== '/compare' && <a href={`/compare${query}`}>{compareLabels[lang]}</a>}
      {currentPath !== '/guides' && <a href={`/guides${query}`}>{guidesLabels[lang]}</a>}
    </>
  );
}
