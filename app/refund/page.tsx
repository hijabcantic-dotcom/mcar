import JsonLd from '../../components/json-ld';
import { buildPageMetadata, refundJsonLd, resolveLang, type LocalizedPageProps } from '../../lib/seo';
import { getPublicSiteConfig } from '../../lib/site-config';
import RefundScreen from './refund-screen';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: LocalizedPageProps) {
  return buildPageMetadata('refund', resolveLang((await searchParams).lang));
}

export default async function Page({ searchParams }: LocalizedPageProps) {
  const lang = resolveLang((await searchParams).lang);
  const { supportEmail, lineUrl } = getPublicSiteConfig();

  return (
    <>
      <JsonLd data={refundJsonLd(lang)} />
      <RefundScreen initialLang={lang} supportEmail={supportEmail} lineUrl={lineUrl} />
    </>
  );
}
