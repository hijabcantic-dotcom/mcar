import type { Viewport } from 'next';
import JsonLd from '../../components/json-ld';
import { buildPageMetadata, pilotJsonLd, resolveLang, type LocalizedPageProps } from '../../lib/seo';
import { getPublicSiteConfig } from '../../lib/site-config';
import PilotRecruitment from './recruitment';
import '../recruitment.css';

export const dynamic = 'force-dynamic';
export const viewport: Viewport = { viewportFit: 'cover' };

export async function generateMetadata({ searchParams }: LocalizedPageProps) {
  return buildPageMetadata('pilot', resolveLang((await searchParams).lang));
}

export default async function Page({ searchParams }: LocalizedPageProps) {
  const lang = resolveLang((await searchParams).lang);
  const { lineUrl, supportEmail } = getPublicSiteConfig();
  return (
    <>
      <JsonLd data={pilotJsonLd(lang)} />
      <PilotRecruitment initialLang={lang} lineUrl={lineUrl} supportEmail={supportEmail} />
    </>
  );
}
