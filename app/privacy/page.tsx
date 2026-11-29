import JsonLd from '../../components/json-ld';
import { buildPageMetadata, privacyJsonLd, resolveLang, type LocalizedPageProps } from '../../lib/seo';
import PrivacyScreen from './privacy-screen';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: LocalizedPageProps) {
  return buildPageMetadata('privacy', resolveLang((await searchParams).lang));
}

export default async function Page({ searchParams }: LocalizedPageProps) {
  const lang = resolveLang((await searchParams).lang);
  return (
    <>
      <JsonLd data={privacyJsonLd(lang)} />
      <PrivacyScreen initialLang={lang} />
    </>
  );
}
