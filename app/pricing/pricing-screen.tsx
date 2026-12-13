'use client';

import { ArrowRight, CalendarDays, Check, ChevronDown, CreditCard, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { formatThb, type PublicPlan } from '../../lib/pricing-config';
import { pricingCopy } from '../../lib/pricing-copy';
import type { Locale } from '../../lib/types';
import QuickInquiryWidget from '../quick-inquiry-widget';
import SiteFooter from '../site-footer';
import { SiteHeader, useSiteLanguage } from '../site-shared';
import '../public.css';
import '../editorial.css';
import '../pricing.css';

const billingPeriods = ['monthly', 'annual'] as const;
const planNames = { starter: 'Starter', pro: 'Pro' };
const assuranceIcons = { pilot: CalendarDays, payment: CreditCard, refund: ShieldCheck };

export default function PricingScreen({
  initialLang, supportEmail, lineUrl, plans,
}: {
  initialLang: Locale;
  supportEmail: string;
  lineUrl: string;
  plans: { starter: PublicPlan<number>; pro: PublicPlan<null> };
}) {
  const { lang, change } = useSiteLanguage(initialLang, { syncMetadata: true });
  const [billing, setBilling] = useState<(typeof billingPeriods)[number]>('monthly');
  const copy = pricingCopy[lang];
  const query = lang === 'th' ? '' : `?lang=${lang}`;
  const features = { starter: copy.features.starter(plans.starter.maxSalesStaff), pro: copy.features.pro };
  const annual = billing === 'annual';

  return (
    <div className="mcar-site editorial-page pricing-page" lang={lang}>
      <SiteHeader lang={lang} onChange={change} contentNav="pricing" />
      <main>
        <div className="editorial-hero editorial-hero-centered">
          <h1>{copy.title}</h1>
          <p className="editorial-intro">{copy.intro}</p>
          <div className="pricing-billing" role="group" aria-label={copy.billingLabel}>
            {billingPeriods.map((period) => (
              <button key={period} type="button" aria-pressed={billing === period} onClick={() => setBilling(period)}>
                {copy.billing[period]}
              </button>
            ))}
          </div>
        </div>

        <div className="editorial-body">
          <div className="editorial-grid pricing-plans">
            {(['starter', 'pro'] as const).map((id) => {
              const plan = plans[id];
              const featured = id === 'pro';
              return (
                <section className={featured ? 'pricing-panel pricing-wash' : 'pricing-panel'} key={id}>
                  <div className={featured ? 'pricing-plan pricing-glass' : 'pricing-plan'}>
                    <div className="pricing-plan-heading">
                      <h2>{planNames[id]}</h2>
                      {featured && <span className="pricing-badge">{copy.recommended}</span>}
                    </div>
                    <div className="pricing-plan-cost" aria-live="polite" aria-atomic="true">
                      <p className="pricing-price">
                        <span>{formatThb(annual ? plan.annualPrice : plan.monthlyPrice)}</span>
                        {' '}{copy.perShowroom[billing]}
                      </p>
                      {annual && (
                        <p className="pricing-savings">
                          {copy.monthlyEquivalent(formatThb(plan.annualMonthlyEquivalent))}
                          {' · '}
                          {copy.annualSavings(formatThb(plan.annualSavings))}
                        </p>
                      )}
                    </div>
                    <ul className="pricing-features" role="list">
                      {features[id].map((feature) => (
                        <li key={feature}><Check size={17} aria-hidden="true" />{feature}</li>
                      ))}
                    </ul>
                    <div className="pricing-plan-action">
                      <a className={featured ? 'site-button' : 'site-button site-button-secondary'} href={`/pilot?lang=${lang}&plan=${id}&billing=${billing}`}>
                        {copy.pilotCta}<ArrowRight size={16} aria-hidden="true" />
                      </a>
                      <p>{copy.pilotNote}</p>
                    </div>
                  </div>
                </section>
              );
            })}
          </div>

          <div className="pricing-panel pricing-wash pricing-trust">
            <div className="pricing-glass pricing-assurances">
              {copy.assurances.map(({ id, title, body }) => {
                const Icon = assuranceIcons[id];
                return (
                  <section key={id}>
                    <Icon size={23} aria-hidden="true" />
                    <h2>{title}</h2>
                    <p>{body}</p>
                    {id === 'refund' && (
                      <div className="pricing-links">
                        <a href={`/refund${query}`}>{copy.refundLink}</a>
                        <a href={`/terms${query}`}>{copy.termsLink}</a>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          </div>

          <section className="pricing-tools pricing-panel">
            <div>
              <h2>{copy.tools.title}</h2>
              <p>{copy.tools.body}</p>
            </div>
            <div className="pricing-links">
              <a href={`/loan-calculator${query}`}>{copy.tools.calculator} <ArrowRight size={15} aria-hidden="true" /></a>
              <a href={`/guides${query}`}>{copy.tools.guides} <ArrowRight size={15} aria-hidden="true" /></a>
            </div>
          </section>

          <section className="pricing-faq" aria-labelledby="pricing-faq-title">
            <h2 id="pricing-faq-title">{copy.faqTitle}</h2>
            <div className="editorial-faq">
              {copy.faq.map(({ question, answer }) => (
                <details key={question}>
                  <summary>{question}<ChevronDown size={18} aria-hidden="true" /></summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} currentPath="/pricing" supportEmail={supportEmail} lineUrl={lineUrl} />
      <QuickInquiryWidget lang={lang} />
    </div>
  );
}
