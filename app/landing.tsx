'use client';
import { seoToolLinks } from './seo-tool-links';
import SalesTour from './sales-tour';
import SiteFooter from './site-footer';
import QuickInquiryWidget from './quick-inquiry-widget';
import {useEffect,useState} from 'react';
import {ArrowRight,ContactRound,FileSpreadsheet,LayoutDashboard,ShieldCheck,ChevronRight} from 'lucide-react';
import {SiteHeader,useSiteLanguage} from './site-shared';
import {excelMigrationCopy} from '../lib/excel-migration-copy';
import {recruitmentCopy} from '../lib/recruitment-copy';
import { publicGrowthCopy } from '../lib/site-copy';
import {captureAttribution} from '../lib/analytics';
import type {Locale} from '../lib/types';
import './public.css';

import {ProductPhone,ProductScreen} from './product-preview';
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

export default function Landing({initialLang='th',lineUrl,supportEmail}:{initialLang?:Locale;lineUrl:string;supportEmail:string}){
 const {lang,change,c}=useSiteLanguage(initialLang, { syncMetadata: true }),[step,setStep]=useState(0);const recruit=recruitmentCopy[lang];
 useEffect(captureAttribution,[]);
 return <div className="mcar-site" lang={lang}><a className="site-skip" href="#main">{c.navProduct}</a><SiteHeader lang={lang} onChange={change}/><main id="main"><section className="site-hero" id="product"><h1>{c.heroA}<br/><span>{c.heroB}</span></h1><p className="site-hero-intro">{c.intro}</p>
   <div className="site-cta-row">
    <a className="site-button" href={'/pilot?lang='+lang}>{recruit.apply}<ArrowRight size={18}/></a>
    <a className="site-text-link" href={`/demo?lang=${lang}`}>{publicGrowthCopy[lang].demoCta}<ChevronRight size={18} aria-hidden="true"/></a>
   </div>
   <div className="site-hero-visual"><ProductScreen c={c} lang={lang} hero/><ProductPhone c={c} lang={lang}/></div><p className="site-preview-label">{c.preview}</p></section>
  <SalesTour lang={lang}/>
  <section className="site-flow site-section" id="workflow"><div className="site-section-heading"><h2>{c.flowTitle}<br/><span>{c.flowTitle2}</span></h2><p>{c.flowBody}</p></div><div className="site-tour"><div className="site-tour-tabs" role="tablist" aria-label={c.navFlow}>{c.steps.map((t,i)=><button type="button" role="tab" id={'flow-tab-'+i} aria-controls="flow-panel" aria-selected={step===i} key={t} onClick={()=>setStep(i)}><span>0{i+1}</span>{t}</button>)}</div><div className="site-tour-panel" role="tabpanel" id="flow-panel" aria-labelledby={'flow-tab-'+step}>
   <div className="site-tour-copy">
    <h3>{c.steps[step]}</h3><p>{c.stepBodies[step]}</p>
    <a className="site-text-link" href={`/demo?lang=${lang}`}>{publicGrowthCopy[lang].workflowDemo}<ChevronRight size={18} aria-hidden="true"/></a>
   </div>
   <ProductScreen c={c} lang={lang} step={step}/></div></div></section>
  <section className="site-team" id="team"><div className="site-section"><ShieldCheck className="site-team-symbol"/><h2>{c.accessTitle}</h2><p className="site-team-intro">{c.accessBody}</p><div className="site-roles"><article><LayoutDashboard/><h3>{c.manager}</h3><p>{c.managerBody}</p></article><article><ContactRound/><h3>{c.sales}</h3><p>{c.salesBody}</p></article></div><div className="site-language-feature"><span>中</span><span>En</span><span>ท</span><div><h3>{c.languages}</h3><p>{c.languagesBody}</p></div></div></div></section><FreeTools lang={lang}/><section className="site-faq site-section"><h2>{c.faqTitle}</h2><div>{c.faqQ.map((q,i)=><details key={q}><summary>{q}<span>+</span></summary><p>{c.faqA[i]}</p></details>)}</div></section><section className="site-end"><h2>{c.endTitle}<br/><span>{c.endTitle2}</span></h2><p>{c.endBody}</p><a className="site-button" href={'/pilot?lang='+lang}>{recruit.apply}<ArrowRight size={18}/></a><QuickInquiryWidget lang={lang}/></section></main><SiteFooter lang={lang} currentPath="/" supportEmail={supportEmail} lineUrl={lineUrl}/></div>;
}
