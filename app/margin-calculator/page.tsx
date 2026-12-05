import JsonLd from '../../components/json-ld';
import { buildPageMetadata, marginCalculatorJsonLd, resolveLang, type LocalizedPageProps } from '../../lib/seo';
import MarginCalculatorScreen from './margin-calculator-screen';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: LocalizedPageProps) {
  return buildPageMetadata('marginCalculator', resolveLang((await searchParams).lang));
}

export default async function Page({ searchParams }: LocalizedPageProps) {
  const lang = resolveLang((await searchParams).lang);
  return (
    <>
      <JsonLd data={marginCalculatorJsonLd(lang)} />
      <MarginCalculatorScreen initialLang={lang} />
    </>
  );
}
