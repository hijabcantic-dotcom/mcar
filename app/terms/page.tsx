import JsonLd from '../../components/json-ld';
import { buildPageMetadata, resolveLang, termsJsonLd, type LocalizedPageProps } from '../../lib/seo';
import { getPublicPageContacts } from '../../lib/site-config';
import TermsScreen from './terms-screen';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: LocalizedPageProps) {
  return buildPageMetadata('terms', resolveLang((await searchParams).lang));
}

export default async function Page({ searchParams }: LocalizedPageProps) {
  const lang = resolveLang((await searchParams).lang);
  const { supportEmail, lineUrl } = getPublicPageContacts();
  return (
    <>
      <JsonLd data={termsJsonLd(lang)} />
      <TermsScreen initialLang={lang} supportEmail={supportEmail} lineUrl={lineUrl} />
    </>
  );
}
