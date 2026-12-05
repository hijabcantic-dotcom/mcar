import { notFound } from 'next/navigation';
import JsonLd from '../../../components/json-ld';
import { buildLoanModelMetadata, loanModelJsonLd, resolveLang, type LocalizedPageProps } from '../../../lib/seo';
import { getThaiCarModel, thaiCarModels } from '../../../lib/thai-car-models';
import LoanCalculatorScreen from '../loan-calculator-screen';

type PageProps = LocalizedPageProps & { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return thaiCarModels.map(({ slug }) => ({ slug }));
}

async function resolveModel(params: PageProps['params']) {
  const model = getThaiCarModel((await params).slug);
  if (!model) notFound();
  return model;
}

export async function generateMetadata({ params, searchParams }: PageProps) {
  const model = await resolveModel(params);
  return buildLoanModelMetadata(model, resolveLang((await searchParams).lang));
}

export default async function Page({ params, searchParams }: PageProps) {
  const model = await resolveModel(params);
  const lang = resolveLang((await searchParams).lang);
  return (
    <>
      <JsonLd data={loanModelJsonLd(model, lang)} />
      <LoanCalculatorScreen key={model.slug} initialLang={lang} model={model} />
    </>
  );
}
