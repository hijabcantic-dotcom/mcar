'use client';
import { seoToolLinks } from './seo-tool-links';
import SalesTour from './sales-tour';
import SiteFooter from './site-footer';
import QuickInquiryWidget from './quick-inquiry-widget';
import {useEffect,useState} from 'react';
import {
  ArrowRight, Check, ChevronRight, ContactRound, Database, FileSpreadsheet,
  LayoutDashboard, LockKeyhole, ShieldCheck, UserCheck,
} from 'lucide-react';
import {SiteHeader,useSiteLanguage} from './site-shared';
import {excelMigrationCopy} from '../lib/excel-migration-copy';
import {recruitmentCopy} from '../lib/recruitment-copy';
import { homepageTrustCopy, publicGrowthCopy } from '../lib/site-copy';
import { PUBLIC_SOCIAL_DEFAULTS } from '../lib/site-config';
import { captureAttribution, trackEvent } from '../lib/analytics';
import { LineIcon } from './social-icons';
import { useSocialUrls } from './social-links';
import {ProductPhone,ProductScreen} from './product-preview';
import type {Locale} from '../lib/types';
import './public.css';

const trustIcons = [Database, LockKeyhole, UserCheck];

function FreeTools({ lang }: { lang: Locale }) {
  const copy = publicGrowthCopy[lang];
  const migration = excelMigrationCopy[lang];
  const query = lang === 'th' ? '' : `?lang=${lang}`;
  return (
    <section className="site-section site-tools" aria-labelledby="site-tools-title">
      <div className="site-migration-banner">
        <div className="site-migration-badge" aria-hidden="true">
          <FileSpreadsheet size={26} />
        </div>
        <div className="site-migration-copy">
          <h3>{migration.hero}</h3>
          <p>{migration.intro}</p>
        </div>
        <a className="site-button" href={'/excel-migration' + query}>
          {migration.cta}
          <ArrowRight size={17} aria-hidden="true" />
        </a>
      </div>
      <h2 id="site-tools-title">{copy.tools}</h2>
      <div className="site-tools-grid">
        {seoToolLinks(lang).map(({ path, title, description, Icon }) => (
          <a key={path} className="site-tool-card" href={path + query}>
            <Icon size={24} aria-hidden="true" />
            <h3>{title}<ArrowRight size={17} aria-hidden="true" /></h3>
            <p>{description}</p>
          </a>
        ))}
      </div>
      <div className="site-tools-resources">
        <a className="site-text-link" href={'/guides' + query}>
          {copy.guidesLink}<ArrowRight size={15} aria-hidden="true" />
        </a>
        <a className="site-text-link" href={'/compare' + query}>
          {copy.compareLink}<ArrowRight size={15} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}

export default function Landing({
 initialLang = 'th', lineUrl: lineUrlOverride, supportEmail,
}: { initialLang?: Locale; lineUrl: string; supportEmail: string }) {
 const { lang, change, c } = useSiteLanguage(initialLang, { syncMetadata: true });
 const [step, setStep] = useState(0);
 const recruit = recruitmentCopy[lang];
 const { heroTrust, momentsLabel, moments, roleAlts, trustPillars, endTrust, advisor } = homepageTrustCopy[lang];
 const query = lang === 'th' ? '' : `?lang=${lang}`;
 const { lineUrl } = useSocialUrls({ lineUrl: lineUrlOverride });
 const resolvedLineUrl = lineUrl || PUBLIC_SOCIAL_DEFAULTS.lineUrl;
 useEffect(captureAttribution,[]);
 return <div className="mcar-site" lang={lang}><a className="site-skip" href="#main">{c.navProduct}</a><SiteHeader lang={lang} onChange={change}/><main id="main"><section className="site-hero" id="product"><h1>{c.heroA}<br/><span>{c.heroB}</span></h1><p className="site-hero-intro">{c.intro}</p>
   <div className="site-cta-row">
    <a className="site-button" href={'/pilot?lang='+lang}>{recruit.apply}<ArrowRight size={18}/></a>
    <a className="site-text-link" href={`/demo?lang=${lang}`}>{publicGrowthCopy[lang].demoCta}<ChevronRight size={18} aria-hidden="true"/></a>
   </div>
   <ul className="site-hero-trust" role="list">
    {heroTrust.map(item => <li key={item}><Check size={14} aria-hidden="true" />{item}</li>)}
   </ul>
   <div className="site-hero-visual"><ProductScreen c={c} lang={lang} hero/><ProductPhone c={c} lang={lang}/></div><p className="site-preview-label">{c.preview}</p></section>
  <SalesTour lang={lang}/>
  <section className="site-flow site-section" id="workflow"><div className="site-section-heading"><h2>{c.flowTitle}<br/><span>{c.flowTitle2}</span></h2><p>{c.flowBody}</p></div><div className="site-tour"><div className="site-tour-tabs" role="tablist" aria-label={c.navFlow}>{c.steps.map((t,i)=><button type="button" role="tab" id={'flow-tab-'+i} aria-controls="flow-panel" aria-selected={step===i} key={t} onClick={()=>setStep(i)}><span>0{i+1}</span>{t}</button>)}</div><div className="site-tour-panel" role="tabpanel" id="flow-panel" aria-labelledby={'flow-tab-'+step}>
   <div className="site-tour-copy">
    <h3>{c.steps[step]}</h3><p>{c.stepBodies[step]}</p>
    <a className="site-text-link" href={`/demo?lang=${lang}`}>{publicGrowthCopy[lang].workflowDemo}<ChevronRight size={18} aria-hidden="true"/></a>
   </div>
   <ProductScreen c={c} lang={lang} step={step}/></div></div></section>
  <section className="site-moments" aria-label={momentsLabel}>
   <div className="site-moments-grid">
    {moments.map(({ src, alt, caption }) => (
     <figure className="site-moment-card" key={src}>
      <div className="site-moment-media">
       <img src={src} alt={alt} width={960} height={540} loading="lazy" decoding="async" />
      </div>
      <figcaption>{caption}</figcaption>
     </figure>
    ))}
   </div>
  </section>
  <section className="site-team" id="team">
   <div className="site-section">
    <ShieldCheck className="site-team-symbol"/>
    <h2>{c.accessTitle}</h2>
    <p className="site-team-intro">{c.accessBody}</p>
    <div className="site-roles">
     <article className="site-role-card">
      <div className="site-role-media">
       <img src="/images/home/role-manager.jpg" alt={roleAlts.manager} width={1120} height={630} loading="lazy" decoding="async" />
      </div>
      <div className="site-role-body">
       <h3><LayoutDashboard aria-hidden="true" />{c.manager}</h3>
       <p>{c.managerBody}</p>
      </div>
     </article>
     <article className="site-role-card">
      <div className="site-role-media">
       <img src="/images/home/role-sales.jpg" alt={roleAlts.sales} width={1120} height={630} loading="lazy" decoding="async" />
      </div>
      <div className="site-role-body">
       <h3><ContactRound aria-hidden="true" />{c.sales}</h3>
       <p>{c.salesBody}</p>
      </div>
     </article>
    </div>
    <div className="site-language-feature">
     <span>中</span><span>En</span><span>ท</span>
     <div><h3>{c.languages}</h3><p>{c.languagesBody}</p></div>
    </div>
    <div className="site-trust-strip">
     {trustPillars.map(([title, body], index) => {
      const Icon = trustIcons[index];
      return (
       <div key={title}>
        <h3><Icon size={19} strokeWidth={1.6} aria-hidden="true" />{title}</h3>
        <p>{body}</p>
       </div>
      );
     })}
    </div>
   </div>
  </section>
  <FreeTools lang={lang}/>
  <section className="site-faq site-section">
   <h2>{c.faqTitle}</h2>
   <div>{c.faqQ.map((q,i)=><details key={q}><summary>{q}<span>+</span></summary><p>{c.faqA[i]}</p></details>)}</div>
  </section>
  <section className="site-end">
   <h2>{c.endTitle}<br/><span>{c.endTitle2}</span></h2>
   <p>{c.endBody}</p>
   <a className="site-button" href={'/pilot?lang='+lang}>{recruit.apply}<ArrowRight size={18}/></a>
   <div className="site-end-trust">
    <a href={`/pricing${query}`}>{endTrust.pricing}<ChevronRight size={14} aria-hidden="true" /></a>
    <a href={`/excel-migration${query}`}>{endTrust.migration}<ChevronRight size={14} aria-hidden="true" /></a>
    <a className="is-line" href={resolvedLineUrl} target="_blank" rel="noopener noreferrer"
     onClick={() => trackEvent('social_click', { channel: 'line', placement: 'home_end', lang })}>
     <LineIcon size={15} />{endTrust.lineDemo}<ChevronRight size={14} aria-hidden="true" />
    </a>
   </div>
   <div className="site-end-advisor">
    <img src="/images/home/advisor-onboarding.jpg" alt={advisor.alt} width={60} height={60} loading="lazy" decoding="async" />
    <div>
     <strong>{advisor.title}</strong>
     <p>{advisor.body}</p>
    </div>
   </div>
   <QuickInquiryWidget lang={lang}/>
  </section>
 </main>
 <SiteFooter lang={lang} currentPath="/" supportEmail={supportEmail} lineUrl={lineUrlOverride}/>
 </div>;
}
