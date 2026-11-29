import JsonLd from '../../components/json-ld';
import { buildPageMetadata, guideJsonLd, resolveLang, type LocalizedPageProps } from '../../lib/seo';
import GuideScreen from './guide-screen';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: LocalizedPageProps) {
  return buildPageMetadata('guide', resolveLang((await searchParams).lang));
}

export default async function Page({ searchParams }: LocalizedPageProps) {
  const lang = resolveLang((await searchParams).lang);
  return (
    <>
      <JsonLd data={guideJsonLd(lang)} />
      <GuideScreen initialLang={lang} />
    </>
  );
}
