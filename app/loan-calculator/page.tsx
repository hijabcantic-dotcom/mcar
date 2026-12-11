import JsonLd from '../../components/json-ld';
import { sanitizeQueryLabel } from '../../lib/loan-prefill';
import { buildPageMetadata, loanCalculatorJsonLd, resolveLang, type LocalizedPageProps } from '../../lib/seo';
import LoanCalculatorScreen from './loan-calculator-screen';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: LocalizedPageProps) {
  return buildPageMetadata('loanCalculator', resolveLang((await searchParams).lang));
}

export default async function Page({ searchParams }: LocalizedPageProps) {
  const sp = await searchParams;
  const lang = resolveLang(sp.lang);
  const dealer = sanitizeQueryLabel(sp.dealer ?? sp.shop);
  const customModel = sanitizeQueryLabel(sp.model);
  return (
    <>
      <JsonLd data={loanCalculatorJsonLd(lang)} />
      <LoanCalculatorScreen initialLang={lang} initialDealer={dealer} initialModel={customModel} />
    </>
  );
}
