import JsonLd from '../../components/json-ld';
import { buildPageMetadata, privacyJsonLd, resolveLang, type LocalizedPageProps } from '../../lib/seo';
import { getPublicPageContacts } from '../../lib/site-config';
import PrivacyScreen from './privacy-screen';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: LocalizedPageProps) {
  return buildPageMetadata('privacy', resolveLang((await searchParams).lang));
}

export default async function Page({ searchParams }: LocalizedPageProps) {
  const lang = resolveLang((await searchParams).lang);
  const { supportEmail, lineUrl } = getPublicPageContacts();
  return (
    <>
      <JsonLd data={privacyJsonLd(lang)} />
      <PrivacyScreen initialLang={lang} supportEmail={supportEmail} lineUrl={lineUrl} />
    </>
  );
}
