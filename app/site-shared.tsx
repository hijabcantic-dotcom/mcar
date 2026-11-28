'use client';
import {useEffect,useState} from 'react';
import Brand from './brand';
import type {Locale} from '../lib/types';
import {siteCopy} from '../lib/site-copy';
import {recruitmentCopy} from '../lib/recruitment-copy';

export function useSiteLanguage(initialLang:Locale='zh'){
 const [lang,setLang]=useState<Locale>(initialLang);
 useEffect(()=>{const query=new URLSearchParams(location.search).get('lang');let stored='';try{stored=localStorage.getItem('siam-language')||'';}catch{}const value=query||stored||(navigator.language.startsWith('th')?'th':navigator.language.startsWith('zh')?'zh':'en');if(value==='zh'||value==='en'||value==='th')setLang(value);},[]);
 useEffect(()=>{document.documentElement.lang=lang==='zh'?'zh-CN':lang;},[lang]);
 const change=(value:Locale)=>{setLang(value);try{localStorage.setItem('siam-language',value);}catch{}const url=new URL(location.href);url.searchParams.set('lang',value);history.replaceState(null,'',url.pathname+url.search+url.hash);};
 return {lang,change,c:siteCopy[lang]};
}
export function Language({lang,onChange}:{lang:Locale;onChange:(v:Locale)=>void}){return <select className="site-language" aria-label="Language / 语言 / ภาษา" value={lang} onChange={e=>onChange(e.target.value as Locale)}><option value="zh">中文</option><option value="en">English</option><option value="th">ไทย</option></select>;}
export function SiteHeader({lang,onChange,compact=false}:{lang:Locale;onChange:(v:Locale)=>void;compact?:boolean}){const c=siteCopy[lang];return <header className="site-nav"><div className="site-nav-inner"><a href={'/?lang='+lang} aria-label="MCar Lead"><Brand/></a>{!compact&&<nav className="site-nav-links" aria-label={c.navProduct}><a href="#product">{c.navProduct}</a><a href="#workflow">{c.navFlow}</a><a href="#team">{c.navAccess}</a><a href={'/pilot?lang='+lang}>{recruitmentCopy[lang].nav}</a></nav>}<div className="site-nav-actions"><Language lang={lang} onChange={onChange}/>{!compact&&<><a className="site-nav-login" href={'/login?lang='+lang}>{c.login}</a></>}</div></div></header>;}
export {authRequest} from '../lib/account-client';
