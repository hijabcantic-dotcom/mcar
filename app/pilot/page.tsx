import type { Viewport } from 'next';
import JsonLd from '../../components/json-ld';
import { buildPageMetadata, pilotJsonLd, resolveLang, resolvePilotDealer, type LocalizedPageProps } from '../../lib/seo';
import { getPublicPageContacts } from '../../lib/site-config';
import { resolveReferralCode } from '../../lib/referral';
import PilotRecruitment from './recruitment';
import '../recruitment.css';

export const dynamic = 'force-dynamic';
export const viewport: Viewport = { viewportFit: 'cover' };

export async function generateMetadata({ searchParams }: LocalizedPageProps) {
  return buildPageMetadata('pilot', resolveLang((await searchParams).lang));
}

export default async function Page({ searchParams }: LocalizedPageProps) {
  const params = await searchParams;
  const lang = resolveLang(params.lang);
  const referralCode = resolveReferralCode(params.ref);
  const invitedDealer = resolvePilotDealer(params.dealer);
  const { lineUrl, supportEmail } = getPublicPageContacts();
  return (
    <>
      <JsonLd data={pilotJsonLd(lang)} />
      <PilotRecruitment initialLang={lang} lineUrl={lineUrl} supportEmail={supportEmail} invitedDealer={invitedDealer} referralCode={referralCode} />
    </>
  );
}
