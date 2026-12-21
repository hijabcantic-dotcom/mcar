import JsonLd from '../../components/json-ld';
import { getPricingConfig, type PublicPlan } from '../../lib/pricing-config';
import { buildPageMetadata, pricingJsonLd, resolveLang, type LocalizedPageProps } from '../../lib/seo';
import { getPublicPageContacts } from '../../lib/site-config';
import PricingScreen from './pricing-screen';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: LocalizedPageProps) {
  return buildPageMetadata('pricing', resolveLang((await searchParams).lang));
}

function publicPlan<StaffLimit extends number | null>({
  monthlyPrice, annualPrice, annualMonthlyEquivalent, annualSavings, maxSalesStaff,
}: PublicPlan<StaffLimit>): PublicPlan<StaffLimit> {
  return { monthlyPrice, annualPrice, annualMonthlyEquivalent, annualSavings, maxSalesStaff };
}

export default async function Page({ searchParams }: LocalizedPageProps) {
  const lang = resolveLang((await searchParams).lang);
  const { supportEmail, lineUrl } = getPublicPageContacts();
  const { plans } = getPricingConfig();

  return (
    <>
      <JsonLd data={pricingJsonLd(lang)} />
      <PricingScreen
        initialLang={lang}
        supportEmail={supportEmail}
        lineUrl={lineUrl}
        plans={{ starter: publicPlan(plans.starter), pro: publicPlan(plans.pro) }}
      />
    </>
  );
}
