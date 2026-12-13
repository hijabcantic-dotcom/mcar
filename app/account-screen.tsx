'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {ArrowRight,ArrowLeft,Loader2,Mail,ShieldCheck} from 'lucide-react';
import {SiteHeader,useSiteLanguage,authRequest} from './site-shared';
import {workspaceCopy} from '../lib/workspace-copy';
import {verifyAccount} from '../lib/account-client';
import {googleCopy} from '../lib/google-copy';
import './public.css';

function GoogleIcon(){return <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.5h3.23c1.89-1.74 2.99-4.31 2.99-7.35Z"/><path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.61-2.42l-3.23-2.5c-.9.6-2.04.96-3.38.96-2.61 0-4.82-1.76-5.61-4.12H3.05v2.58A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.39 13.92A6 6 0 0 1 6.08 12c0-.67.11-1.32.31-1.92V7.5H3.05A10 10 0 0 0 2 12c0 1.61.38 3.14 1.05 4.5l3.34-2.58Z"/><path fill="#EA4335" d="M12 5.96c1.47 0 2.79.5 3.82 1.49l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.95 5.5l3.34 2.58C7.18 7.72 9.39 5.96 12 5.96Z"/></svg>;}
const accountLinks = [
  { path: '/pricing', label: { zh: '定价', en: 'Pricing', th: 'ราคา' } },
  { path: '/refund', label: { zh: '退款政策', en: 'Refund Policy', th: 'นโยบายการคืนเงิน' } },
  { path: '/privacy', label: { zh: '隐私政策', en: 'Privacy', th: 'ความเป็นส่วนตัว' } },
  { path: '/terms', label: { zh: '服务条款', en: 'Terms', th: 'ข้อกำหนดการให้บริการ' } },
];

export default function AccountScreen({mode,initialLang='th'}:{mode:'login'|'register'|'verify';initialLang?:'th'|'en'|'zh'}){
 const [email,setEmail]=useState(''),[name,setName]=useState(''),[code,setCode]=useState(''),[challenge,setChallenge]=useState(''),[google,setGoogle]=useState<'loading'|'enabled'|'disabled'|'error'>('loading'),[busy,setBusy]=useState(false),[error,setError]=useState(''),[reference,setReference]=useState(''),[cooldown,setCooldown]=useState(0),[magic,setMagic]=useState<{challenge:string;token:string}|null>(null);
 const magicRead=useRef(false);
 useEffect(()=>{
  if(mode!=='verify'||magicRead.current)return;
  magicRead.current=true;
  const query=new URLSearchParams(location.search);
  const fragment=new URLSearchParams(location.hash.slice(1));
  const challenge=query.get('challenge')||'',token=fragment.get('token')||'';
  setMagic({challenge,token});
  if(!challenge||!token)setError('AUTH_CODE_INVALID');
  // Clear the token before language synchronization can update the URL.
  history.replaceState(null,'',location.pathname+location.search);
 },[mode]);
 const {lang,change,c}=useSiteLanguage(initialLang,{syncMetadata:true});
 const u=workspaceCopy[lang],googleSerial=useRef(0);
 const linkQuery=lang==='th'?'':'?lang='+lang;
 const loadGoogle=useCallback(async()=>{const id=++googleSerial.current;setGoogle('loading');try{const config=await authRequest<{googleEnabled:boolean}>('config');if(id===googleSerial.current)setGoogle(config.googleEnabled?'enabled':'disabled');}catch{if(id===googleSerial.current)setGoogle('error');}},[]);
 useEffect(()=>{void loadGoogle();return()=>{googleSerial.current++;};},[loadGoogle]);
 useEffect(()=>{
  if(mode==='verify')return;
  const q=new URLSearchParams(location.search),e=q.get('error'),ref=q.get('reference');if(e)setError(e);if(ref&&/^[a-f0-9]{24}$/.test(ref))setReference(ref);try{const saved=JSON.parse(sessionStorage.getItem('mcar-login-challenge')||'null');if(saved&&saved.mode===mode&&saved.expiresAt>Date.now()&&typeof saved.id==='string'&&typeof saved.email==='string'){setChallenge(saved.id);setEmail(saved.email);setCooldown(Math.max(0,Math.ceil((saved.resendAt-Date.now())/1000)));}}catch{}
 },[mode]);
 useEffect(()=>{if(cooldown<=0)return;const timer=setTimeout(()=>setCooldown(v=>Math.max(0,v-1)),1000);return()=>clearTimeout(timer);},[cooldown]);
 const message=(key:string)=>mode==='verify'&&key==='AUTH_CODE_INVALID'?c.magicInvalid:(googleCopy[lang].errors as Record<string,string>)[key]||(c.errors as Record<string,string>)[key]||c.errors.SERVER_ERROR;
 async function send(e?:React.FormEvent){e?.preventDefault();if(busy)return;setBusy(true);setError('');setReference('');try{const result=await authRequest<{challenge:string;resendAfter:number}>('email',{email,name,locale:lang,mode:mode==='register'?'register':'login'});setChallenge(result.challenge);setCode('');setCooldown(result.resendAfter);try{sessionStorage.setItem('mcar-login-challenge',JSON.stringify({id:result.challenge,email,mode,expiresAt:Date.now()+600000,resendAt:Date.now()+result.resendAfter*1000}));}catch{}}catch(e){setError(e instanceof Error?e.message:'SERVER_ERROR');}finally{setBusy(false);}}
 async function verify(e:React.FormEvent){e.preventDefault();if(busy)return;setBusy(true);setError('');try{await verifyAccount(mode==='verify'?magic:{challenge,code});try{sessionStorage.removeItem('mcar-login-challenge');}catch{}location.assign('/app?join=1&lang='+lang);}catch(e){setError(e instanceof Error?e.message:'SERVER_ERROR');setBusy(false);}}
 const googleLabel=google==='loading'?c.googleLoading:google==='error'?c.googleRetry:c.googlePending;
 return <div className="mcar-site account-page" lang={lang}><SiteHeader lang={lang} onChange={change} compact/><main className="account-layout"><div className="account-intro"><p className="site-eyebrow">MCar Lead</p><h1>{mode==='register'?u.invitedSetup:mode==='verify'?c.magicTitle:c.authTitle}</h1><p>{mode==='register'?u.registerHelp:mode==='verify'?c.magicBody:c.authSub}</p><div className="account-visual"><div className="account-visual-line"/><div className="account-lead-card"><span className="product-contact-avatar">N</span><div><strong>Narin</strong><span>BYD ATTO 3</span></div><span className="account-card-dot"/></div><div className="account-drive-card"><span>10:30</span><div><strong>{c.drives}</strong><span>Mali · BYD ATTO 3</span></div><ShieldCheck/></div></div></div><section className="account-card" aria-label={mode==='register'?u.invitedSetup:c.login}>
 {mode==='verify'?<form onSubmit={verify}><Mail className="account-mail-icon"/><h2>{c.magicTitle}</h2><p className="account-subtitle">{c.magicBody}</p><button className="site-button account-submit" disabled={busy||!magic?.challenge||!magic.token}>{busy?<Loader2 className="spin"/>:c.magicButton}{!busy&&<ArrowRight size={18}/>}</button></form>:<>{!challenge?<><h2>{mode==='register'?u.invitedSetup:c.login}</h2>{google==='enabled'?<a className="account-google" href={'/api/auth/google/start?lang='+lang}><GoogleIcon/>{c.google}</a>:<button className="account-google" disabled={busy||google!=='error'} aria-busy={google==='loading'} title={googleLabel} onClick={()=>void loadGoogle()}>{google==='loading'?<Loader2 className="spin" size={20}/>:<GoogleIcon/>}{googleLabel}</button>}<div className="account-divider"><span>{c.or}</span></div><form onSubmit={send}>{mode==='register'&&<label>{c.name}<input name="name" autoComplete="name" value={name} maxLength={80} onChange={e=>setName(e.target.value)} placeholder={c.namePlaceholder}/></label>}<label>{c.email}<input type="email" name="email" autoComplete="email" value={email} required maxLength={254} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><button className="site-button account-submit" disabled={busy}>{busy?<><Loader2 className="spin" size={18}/>{c.sending}</>:<>{c.send}<ArrowRight size={18}/></>}</button></form><p className="account-invite-note"><ShieldCheck size={15}/>{u.registerHelp}</p><p className="account-mode-link">{mode==='register'?c.hasAccount:c.noAccount} <a href={'/'+(mode==='register'?'login':'register')+'?lang='+lang}>{mode==='register'?c.login:u.invitedSetup}</a></p></>:<><Mail className="account-mail-icon"/><h2>{c.code}</h2><p className="account-sent">{c.sent}<br/><strong>{email}</strong></p><form onSubmit={verify}><label className="account-code-label">{c.code}<input className="account-code" inputMode="numeric" autoComplete="one-time-code" name="code" pattern="[0-9]{6}" required maxLength={6} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))} placeholder="000000" autoFocus/></label><button className="site-button account-submit" disabled={busy||code.length!==6}>{busy?<><Loader2 className="spin" size={18}/>{c.verifying}</>:c.verify}</button></form><div className="account-resend"><button disabled={busy||cooldown>0} onClick={()=>send()}>{c.resend}{cooldown>0?' · '+cooldown+'s':''}</button><button disabled={busy} onClick={()=>{setChallenge('');setError('');try{sessionStorage.removeItem('mcar-login-challenge');}catch{}}}>{c.change}</button></div></>}</>}
 {error&&<div className="account-error" role="alert"><p>{message(error)}</p>{reference&&<p className="google-reference">{googleCopy[lang].reference}: <code>{reference}</code></p>}</div>}
 <a className="account-home-link" href={mode==='verify'?'/login?lang='+lang:'/?lang='+lang}><ArrowLeft size={15}/>{mode==='verify'?c.login:c.home}</a>

 </section></main><footer className="account-footer"><span>© {new Date().getUTCFullYear()} MCar Lead</span>{accountLinks.map(({path,label})=><a key={path} href={path+linkQuery}>{label[lang]}</a>)}</footer></div>;
}
