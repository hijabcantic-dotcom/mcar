import JsonLd from '../../components/json-ld';
import { demoMonth } from '../../lib/demo-state';
import { buildPageMetadata, demoJsonLd, resolveLang, type LocalizedPageProps } from '../../lib/seo';
import DemoScreen from './demo-screen';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: LocalizedPageProps) {
  return buildPageMetadata('demo', resolveLang((await searchParams).lang));
}

export default async function Page({ searchParams }: LocalizedPageProps) {
  const lang = resolveLang((await searchParams).lang);
  return (
    <>
      <JsonLd data={demoJsonLd(lang)} />
      <DemoScreen initialLang={lang} period={demoMonth(new Date())} />
    </>
  );
}
