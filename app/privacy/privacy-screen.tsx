'use client';
import SiteFooter from '../site-footer';
import {SiteHeader,useSiteLanguage} from '../site-shared';
import {privacyCopy} from '../../lib/privacy-copy';
import type {Locale} from '../../lib/types';
import '../public.css';
export default function PrivacyScreen({initialLang,supportEmail,lineUrl}:{initialLang:Locale;supportEmail:string;lineUrl:string}){
 const {lang,change}=useSiteLanguage(initialLang, { syncMetadata: true }),p=privacyCopy[lang];
 const withEmail=(text:string)=>text.replaceAll('{supportEmail}',()=>supportEmail);
 const mailto='mailto:'+encodeURIComponent(supportEmail).replace('%40','@');
 return <div className="mcar-site" lang={lang}><SiteHeader lang={lang} onChange={change} compact/><main className="site-privacy"><h1>{p.title}</h1><p>{p.updated}</p><p>{withEmail(p.intro)}</p>{p.sections.map(([title,body])=><section key={title}><h2>{title}</h2><p>{withEmail(body)}</p></section>)}<p><a href={mailto}>{p.contact}</a>{lineUrl&&<> · <a href={lineUrl} target="_blank" rel="noopener noreferrer">LINE</a></>} · <a href={'/terms?lang='+lang}>{lang==='zh'?'服务条款':lang==='th'?'ข้อกำหนดการให้บริการ':'Terms of Service'}</a></p></main><SiteFooter lang={lang} currentPath="/privacy" /></div>;
}
