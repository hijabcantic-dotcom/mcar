import type { Metadata } from 'next';
import { sanitizeQueryLabel } from '../../../lib/loan-prefill';
import { resolveLang, type LocalizedPageProps } from '../../../lib/seo';
import { getThaiCarModel } from '../../../lib/thai-car-models';
import LoanCalculatorScreen from '../../loan-calculator/loan-calculator-screen';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Thai Car Loan & 7% VAT Calculator Widget · MCar Lead',
  robots: { index: false, follow: false },
};

export default async function Page({ searchParams }: LocalizedPageProps) {
  const sp = await searchParams;
  const lang = resolveLang(sp.lang);
  const dealer = sanitizeQueryLabel(sp.dealer ?? sp.shop);
  const rawModel = sanitizeQueryLabel(sp.model);
  const matchedModel = rawModel ? getThaiCarModel(rawModel.toLowerCase()) : undefined;
  const customModel = matchedModel ? undefined : rawModel;

  return (
    <LoanCalculatorScreen
      initialLang={lang}
      model={matchedModel}
      initialDealer={dealer}
      initialModel={customModel}
      embed
    />
  );
}
