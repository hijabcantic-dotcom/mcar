'use client';

import { ArrowRight, CalendarDays, Check, ChevronDown, CreditCard, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { trackEvent } from '../../lib/analytics';
import { formatThb, type PublicPlan } from '../../lib/pricing-config';
import { pricingCopy } from '../../lib/pricing-copy';
import { PUBLIC_SOCIAL_DEFAULTS } from '../../lib/site-config';
import type { Locale } from '../../lib/types';
import QuickInquiryWidget from '../quick-inquiry-widget';
import SiteFooter from '../site-footer';
import { SiteHeader, useSiteLanguage } from '../site-shared';
import { LineIcon } from '../social-icons';
import '../public.css';
import '../editorial.css';
import '../pricing.css';

const billingPeriods = ['monthly', 'annual'] as const;
const planNames = { starter: 'Starter', pro: 'Pro' };
const assuranceIcons = { pilot: CalendarDays, payment: CreditCard, refund: ShieldCheck };
let paddleInitialized = false;
type CheckoutConfig = { enabled:boolean; env:'sandbox'|'live'; token?:string; prices?:Record<string,{monthly?:string;annual?:string}>; viewer?:{workspaceId:string;workspaceName:string;email:string;isManager:boolean} };
declare global { interface Window { Paddle?: { Environment:{set:(env:'sandbox')=>void}; Initialize:(options:{token:string})=>void; Checkout:{open:(options:Record<string,unknown>)=>void} } } }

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
  const [checkoutConfig,setCheckoutConfig]=useState<CheckoutConfig|null>(null);
  const [checkoutPlan,setCheckoutPlan]=useState<'starter'|'pro'|null>(null);
  const [showroomName,setShowroomName]=useState('');const [managerEmail,setManagerEmail]=useState('');const [checkoutError,setCheckoutError]=useState('');const [opening,setOpening]=useState(false);
  useEffect(()=>{let live=true;fetch('/api/billing/checkout-config',{cache:'no-store'}).then(r=>r.ok?r.json() as Promise<CheckoutConfig>:null).then(value=>{if(live&&value?.enabled)setCheckoutConfig(value);}).catch(()=>{});return()=>{live=false;};},[]);
  useEffect(()=>{if(!checkoutPlan)return;const close=(e:KeyboardEvent)=>{if(e.key==='Escape'){setCheckoutPlan(null);setCheckoutError('');}};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close);},[checkoutPlan]);
  const copy = pricingCopy[lang];
  const query = lang === 'th' ? '' : `?lang=${lang}`;
  const features = { starter: copy.features.starter(plans.starter.maxSalesStaff), pro: copy.features.pro };
  const annual = billing === 'annual';
  async function startCheckout(){
    if(!checkoutConfig?.enabled||!checkoutConfig.token||!checkoutPlan)return;
    const priceId=checkoutConfig.prices?.[checkoutPlan]?.[billing];if(!priceId)return;
    const viewer=checkoutConfig.viewer?.isManager?checkoutConfig.viewer:undefined;
    if(!viewer&&(!showroomName.trim()||!/^\S+@\S+\.\S+$/.test(managerEmail.trim()))){setCheckoutError(copy.checkoutError);return;}
    setOpening(true);setCheckoutError('');
    try{
      if(!window.Paddle){await new Promise<void>((resolve,reject)=>{const existing=document.querySelector<HTMLScriptElement>('script[data-paddle-js]');if(existing){existing.addEventListener('load',()=>resolve(),{once:true});existing.addEventListener('error',()=>reject(),{once:true});return;}const script=document.createElement('script');script.src='https://cdn.paddle.com/paddle/v2/paddle.js';script.async=true;script.dataset.paddleJs='true';script.onload=()=>resolve();script.onerror=()=>reject(new Error('script'));document.head.appendChild(script);});}
      if(!window.Paddle)throw new Error('PADDLE_UNAVAILABLE');
      if(!paddleInitialized){if(checkoutConfig.env==='sandbox')window.Paddle.Environment.set('sandbox');window.Paddle.Initialize({token:checkoutConfig.token});paddleInitialized=true;}
      window.Paddle.Checkout.open({items:[{priceId,quantity:1}],customer:{email:viewer?.email??managerEmail.trim()},customData:viewer?{workspaceId:viewer.workspaceId,showroomName:viewer.workspaceName,managerEmail:viewer.email,locale:lang}:{showroomName:showroomName.trim(),managerEmail:managerEmail.trim(),locale:lang}});
      setCheckoutPlan(null);
    }catch{setCheckoutError(copy.checkoutError);}finally{setOpening(false);}
  }

  return (
    <div className="mcar-site editorial-page pricing-page" lang={lang}>
      <SiteHeader lang={lang} onChange={change} contentNav="pricing" />
      <main>
        <div className="editorial-hero editorial-hero-centered">
          <h1>{copy.heroTitle}</h1>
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
          <p className="pricing-guide">{copy.selectionGuide}</p>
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
                      <p className="pricing-tax-note">{copy.taxNote}</p>
                      {annual ? (
                        <p className="pricing-savings">
                          {copy.monthlyEquivalent(formatThb(plan.annualMonthlyEquivalent))}
                          {' · '}
                          {copy.annualSavings(formatThb(plan.annualSavings))}
                        </p>
                      ) : (
                        <p className="pricing-annual-hint">
                          {copy.annualHint(formatThb(plan.annualPrice))}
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
                      {checkoutConfig?.enabled&&checkoutConfig.prices?.[id]?.[billing]&&<button className="pricing-subscribe-button" type="button" onClick={()=>{setCheckoutPlan(id);setCheckoutError('');}}>{copy.subscribeCta}</button>}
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
            <a className="pricing-line-prompt" href={lineUrl || PUBLIC_SOCIAL_DEFAULTS.lineUrl}
              target="_blank" rel="noopener noreferrer"
              onClick={() => trackEvent('social_click', { channel: 'line', placement: 'pricing', lang })}>
              <LineIcon size={16} /><span>{copy.linePrompt}</span><ArrowRight size={15} aria-hidden="true" />
            </a>
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} currentPath="/pricing" supportEmail={supportEmail} lineUrl={lineUrl} />
      <QuickInquiryWidget lang={lang} lineUrl={lineUrl} />
      {checkoutPlan&&<div className="pricing-checkout-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget){setCheckoutPlan(null);setCheckoutError('');}}}><section className="pricing-checkout-modal" role="dialog" aria-modal="true" aria-labelledby="checkout-title"><div className="pricing-checkout-head"><h2 id="checkout-title">{copy.checkoutTitle}</h2><button className="pricing-checkout-close" type="button" onClick={()=>{setCheckoutPlan(null);setCheckoutError('');}}>{copy.close}</button></div><p className="pricing-checkout-summary"><strong>{planNames[checkoutPlan]}</strong> · {copy.billing[billing]} · {formatThb(annual?plans[checkoutPlan].annualPrice:plans[checkoutPlan].monthlyPrice)}</p><p>{copy.checkoutIntro}</p><form onSubmit={e=>{e.preventDefault();void startCheckout();}}>{checkoutConfig?.viewer?.isManager?<p className="pricing-checkout-signed">{copy.checkoutSignedIn}<strong>{checkoutConfig.viewer.workspaceName}</strong> ({checkoutConfig.viewer.email})</p>:<><label>{copy.showroomNameLabel}<input autoFocus required maxLength={80} value={showroomName} placeholder={copy.showroomNamePlaceholder} onChange={e=>setShowroomName(e.target.value)} /></label><label>{copy.managerEmailLabel}<input type="email" required value={managerEmail} onChange={e=>setManagerEmail(e.target.value)} /></label></>}{checkoutError&&<p className="pricing-checkout-error" role="alert">{checkoutError}</p>}<button className="site-button" type="submit" disabled={opening}>{opening?copy.checkoutLoading:copy.continueCheckout}</button></form></section></div>}
    </div>
  );
}
