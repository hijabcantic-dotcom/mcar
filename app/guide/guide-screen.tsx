'use client';
import ReferralCard from '../referral-card';
import SeoToolLinks from '../seo-tool-links';
import {SiteHeader,useSiteLanguage} from '../site-shared';
import {guideCopy} from '../../lib/guide-copy';
import type {Locale} from '../../lib/types';
import '../public.css';
import './guide.css';
export default function GuideScreen({initialLang}:{initialLang:Locale}){
 const {lang,change}=useSiteLanguage(initialLang, { syncMetadata: true }),c=guideCopy[lang];
 return <div className="mcar-site"><SiteHeader lang={lang} onChange={change} compact/><main className="guide-main"><header className="guide-intro"><p className="site-eyebrow">MCar Lead</p><h1>{c.title}</h1><p>{c.intro}</p><a className="site-button" href={'/login?lang='+lang}>{c.open}</a></header><nav className="guide-nav" aria-label={c.title}>{c.sections.map(s=><a key={s.id} href={'#'+s.id}>{s.title}</a>)}</nav>{c.sections.map(s=><section className="guide-section" id={s.id} key={s.id} aria-labelledby={'heading-'+s.id}><h2 id={'heading-'+s.id}>{s.title}</h2><ol>{s.steps.map(([title,body])=><li key={title}><h3>{title}</h3><p>{body}</p></li>)}</ol></section>)}<ReferralCard lang={lang} /><footer className="guide-footer"><SeoToolLinks lang={lang} /><a href={'/privacy?lang='+lang}>{c.privacy}</a><a href={'/terms?lang='+lang}>{lang==='zh'?'服务条款':lang==='th'?'ข้อกำหนดการให้บริการ':'Terms'}</a><button type="button" onClick={()=>window.print()}>{c.print}</button></footer></main></div>;
}
