import JsonLd from '../../components/json-ld';
import { buildPageMetadata, calculatorJsonLd, resolveLang, type LocalizedPageProps } from '../../lib/seo';
import CalculatorScreen from './calculator-screen';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: LocalizedPageProps) {
  return buildPageMetadata('calculator', resolveLang((await searchParams).lang));
}

export default async function Page({ searchParams }: LocalizedPageProps) {
  const lang = resolveLang((await searchParams).lang);
  return (
    <>
      <JsonLd data={calculatorJsonLd(lang)} />
      <CalculatorScreen initialLang={lang} />
    </>
  );
}
