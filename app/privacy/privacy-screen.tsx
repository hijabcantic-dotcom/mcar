'use client';
import {SiteHeader,useSiteLanguage} from '../site-shared';
import {privacyCopy} from '../../lib/privacy-copy';
import type {Locale} from '../../lib/types';
import '../public.css';
export default function PrivacyScreen({initialLang}:{initialLang:Locale}){
 const {lang,change}=useSiteLanguage(initialLang, { syncMetadata: true }),p=privacyCopy[lang];
 return <div className="mcar-site"><SiteHeader lang={lang} onChange={change} compact/><main className="site-privacy"><h1>{p.title}</h1><p>{p.updated}</p><p>{p.intro}</p>{p.sections.map(([title,body])=><section key={title}><h2>{title}</h2><p>{body}</p></section>)}<p><a href="mailto:hijabcantic@gmail.com">{p.contact}</a></p></main></div>;
}
