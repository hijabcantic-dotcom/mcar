import JsonLd from '../../components/json-ld';
import { buildPageMetadata, transferFeeCalculatorJsonLd, resolveLang, type LocalizedPageProps } from '../../lib/seo';
import TransferFeeScreen from './transfer-fee-screen';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: LocalizedPageProps) {
  return buildPageMetadata('transferFeeCalculator', resolveLang((await searchParams).lang));
}

export default async function Page({ searchParams }: LocalizedPageProps) {
  const lang = resolveLang((await searchParams).lang);
  return (
    <>
      <JsonLd data={transferFeeCalculatorJsonLd(lang)} />
      <TransferFeeScreen initialLang={lang} />
    </>
  );
}
