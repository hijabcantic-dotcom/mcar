import { redirect } from 'next/navigation';
import JsonLd from '../components/json-ld';
import { buildPageMetadata, homeJsonLd, resolveLang, type LocalizedPageProps } from '../lib/seo';
import { getPublicPageContacts } from '../lib/site-config';
import Landing from './landing';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: LocalizedPageProps) {
  return buildPageMetadata('home', resolveLang((await searchParams).lang));
}

export default async function Page({ searchParams }: LocalizedPageProps) {
  const query = await searchParams;
  if (query.join || query.invite) {
    const params = new URLSearchParams();
    for (const key of ['join', 'invite', 'lang']) {
      if (typeof query[key] === 'string') params.set(key, query[key]);
    }
    redirect('/app?' + params.toString());
  }

  const lang = resolveLang(query.lang);
  const { lineUrl, supportEmail } = getPublicPageContacts();
  return (
    <>
      <JsonLd data={homeJsonLd(lang)} />
      <Landing initialLang={lang} lineUrl={lineUrl} supportEmail={supportEmail} />
    </>
  );
}
