import JsonLd from '../../components/json-ld';
import { buildPageMetadata, loanCalculatorJsonLd, resolveLang, type LocalizedPageProps } from '../../lib/seo';
import LoanCalculatorScreen from './loan-calculator-screen';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: LocalizedPageProps) {
  return buildPageMetadata('loanCalculator', resolveLang((await searchParams).lang));
}

export default async function Page({ searchParams }: LocalizedPageProps) {
  const lang = resolveLang((await searchParams).lang);
  return (
    <>
      <JsonLd data={loanCalculatorJsonLd(lang)} />
      <LoanCalculatorScreen initialLang={lang} />
    </>
  );
}
