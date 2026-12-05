'use client';
import SeoToolLinks from './seo-tool-links';
import QuickInquiryWidget from './quick-inquiry-widget';
import {useEffect,useState} from 'react';
import {ArrowRight,ContactRound,LayoutDashboard,ShieldCheck,Calculator,FileSpreadsheet,FileCheck,ChevronRight} from 'lucide-react';
import Brand from './brand';
import {SiteHeader,useSiteLanguage} from './site-shared';
import {recruitmentCopy} from '../lib/recruitment-copy';
import { publicGrowthCopy } from '../lib/site-copy';
import { loanCalculatorCopy } from '../lib/loan-calculator-copy';
import { calculatorCopy } from '../lib/calculator-copy';
import { pdpaCopy } from '../lib/pdpa-template-copy';
import {captureAttribution} from '../lib/analytics';
import type {Locale} from '../lib/types';
import './public.css';

import {ProductPhone,ProductScreen} from './product-preview';
function FreeTools({ lang }: { lang: Locale }) {
  const copy = publicGrowthCopy[lang];
  const tools = [
    { path: '/loan-calculator', title: loanCalculatorCopy[lang].navLabel, Icon: Calculator },
    { path: '/calculator', title: calculatorCopy[lang].navLabel, Icon: FileSpreadsheet },
    { path: '/pdpa-template', title: pdpaCopy[lang].navLabel, Icon: FileCheck },
  ];
  return (
    <section className="site-section site-tools" aria-labelledby="site-tools-title">
      <h2 id="site-tools-title">{copy.tools}</h2>
      <div className="site-tools-grid">
        {tools.map(({ path, title, Icon }, index) => (
          <a key={path} className="site-tool-card" href={`${path}?lang=${lang}`}>
            <Icon size={24} aria-hidden="true" />
            <h3>{title}<ArrowRight size={17} aria-hidden="true" /></h3>
            <p>{copy.toolDescriptions[index]}</p>
          </a>
        ))}
      </div>
    </section>
  );
}

export default function Landing({initialLang='th',lineUrl,supportEmail}:{initialLang?:Locale;lineUrl:string;supportEmail:string}){
 const {lang,change,c}=useSiteLanguage(initialLang, { syncMetadata: true }),[step,setStep]=useState(0);const recruit=recruitmentCopy[lang];
 useEffect(captureAttribution,[]);
 return <div className="mcar-site"><a className="site-skip" href="#main">{c.navProduct}</a><SiteHeader lang={lang} onChange={change}/><main id="main"><section className="site-hero" id="product"><p className="site-eyebrow">{c.eyebrow}</p><h1>{c.heroA}<br/><span>{c.heroB}</span></h1><p className="site-hero-intro">{c.intro}</p><div className="site-cta-row"><a className="site-button" href={'/pilot?lang='+lang}>{recruit.apply}<ArrowRight size={18}/></a><a className="site-button site-button-secondary" href={'/demo?lang='+lang}>{publicGrowthCopy[lang].demoCta}<ArrowRight size={18} aria-hidden="true"/></a><a className="site-text-link" href="#workflow">{c.explore}<ChevronRight size={18} aria-hidden="true"/></a></div><div className="site-hero-visual"><div className="site-visual-glow"/><ProductScreen c={c} hero/><ProductPhone c={c}/></div><p className="site-preview-label">{c.preview}</p></section><section className="site-flow site-section" id="workflow"><div className="site-section-heading"><p className="site-eyebrow">{c.flowKicker}</p><h2>{c.flowTitle}<br/><span>{c.flowTitle2}</span></h2><p>{c.flowBody}</p></div><div className="site-tour"><div className="site-tour-tabs" role="tablist" aria-label={c.navFlow}>{c.steps.map((t,i)=><button type="button" role="tab" id={'flow-tab-'+i} aria-controls="flow-panel" aria-selected={step===i} key={t} onClick={()=>setStep(i)}><span>0{i+1}</span>{t}</button>)}</div><div className="site-tour-panel" role="tabpanel" id="flow-panel" aria-labelledby={'flow-tab-'+step}><div className="site-tour-copy"><div className="site-step-number">0{step+1}</div><h3>{c.steps[step]}</h3><p>{c.stepBodies[step]}</p></div><ProductScreen c={c} step={step}/></div></div></section><section className="site-team" id="team"><div className="site-section"><ShieldCheck className="site-team-symbol"/><h2>{c.accessTitle}</h2><p className="site-team-intro">{c.accessBody}</p><div className="site-roles"><article><LayoutDashboard/><h3>{c.manager}</h3><p>{c.managerBody}</p></article><article><ContactRound/><h3>{c.sales}</h3><p>{c.salesBody}</p></article></div><div className="site-language-feature"><span>中</span><span>En</span><span>ท</span><div><h3>{c.languages}</h3><p>{c.languagesBody}</p></div></div></div></section><FreeTools lang={lang}/><section className="site-faq site-section"><h2>{c.faqTitle}</h2><div>{c.faqQ.map((q,i)=><details key={q}><summary>{q}<span>+</span></summary><p>{c.faqA[i]}</p></details>)}</div></section><section className="site-end"><h2>{c.endTitle}<br/><span>{c.endTitle2}</span></h2><p>{c.endBody}</p><a className="site-button" href={'/pilot?lang='+lang}>{recruit.apply}<ArrowRight size={18}/></a></section></main><footer className="site-footer"><div><Brand/><p>{c.footer}</p>
   <div className="site-operator">
    <span>{c.operator}</span>
    <a href={'mailto:'+supportEmail}>{supportEmail}</a>
    {lineUrl&&<a href={lineUrl} target="_blank" rel="noopener noreferrer">LINE</a>}
   </div>
  </div><div><a href={'/app?lang='+lang}>{c.console}</a><a href={'/guide?lang='+lang}>{lang==='zh'?'使用指引':lang==='th'?'คู่มือใช้งาน':'Getting started'}</a><SeoToolLinks lang={lang} /><a href={'/privacy?lang='+lang}>{c.privacy}</a><a href={'/terms?lang='+lang}>{lang==='zh'?'服务条款':lang==='th'?'ข้อกำหนดการให้บริการ':'Terms'}</a><a href={`/pilot?lang=${lang}`}>{recruit.nav}</a><span>© {new Date().getUTCFullYear()} MCar Lead</span></div></footer><QuickInquiryWidget lang={lang}/></div>;
}
