'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowRight,Check,Loader2} from 'lucide-react';
import {SiteHeader} from './site-shared';
import {request,ApiError} from '../lib/mutation-client';
import {emptyIntake,type IntakeFields} from '../lib/intake-shared';
import {mobileCopy} from '../lib/mobile-copy';
import {readFormDraft,writeFormDraft,clearFormDraft,tabStorage} from '../lib/form-draft';
import {intakeCopy} from '../lib/intake-copy';
import type {Locale} from '../lib/types';
import './public.css';
import './intake.css';

type CaptureDraft={fields:IntakeFields;preferred:'phone'|'line'|'email';requestId:string;proof:Record<string,unknown>|null};
type PublicEntry={name:string;model:string;locale:Locale;sampleMode:boolean};
export default function Capture({slug}:{slug:string}){
 const [lang,setLang]=useState<Locale>('th'),[entry,setEntry]=useState<PublicEntry|null>(null),[loading,setLoading]=useState(true),[loadError,setLoadError]=useState(''),[f,setF]=useState(emptyIntake),[busy,setBusy]=useState(false),[sent,setSent]=useState(false),[error,setError]=useState(''),[preferred,setPreferred]=useState<'phone'|'line'|'email'>('phone'),[restored,setRestored]=useState(false);
 const id=useRef(''),serial=useRef(0),gate=useRef(false),proof=useRef<Record<string,unknown>|null>(null);const c=intakeCopy[lang],m=mobileCopy[lang],draftKey='mcar-capture-v1:'+slug;
 async function load(){const current=++serial.current;setLoading(true);setLoadError('');try{const value=await request<PublicEntry>('/api/intake/public/'+encodeURIComponent(slug));if(current!==serial.current)return;setEntry(value);const saved=readFormDraft<CaptureDraft>(tabStorage(),draftKey);if(saved&&saved.value.fields&&/^[a-f0-9-]{36}$/.test(saved.value.requestId)){const d=saved.value;id.current=d.requestId;proof.current=d.proof||null;setF({...emptyIntake(),...d.fields});setPreferred(['phone','line','email'].includes(d.preferred)?d.preferred:'phone');setRestored(true);}else{proof.current=null;setF({...emptyIntake(),model:value.model});}const q=new URLSearchParams(location.search).get('lang');setLang(['zh','en','th'].includes(q||'')?q as Locale:value.locale);}catch(e){if(current===serial.current)setLoadError(e instanceof ApiError?e.code:'NETWORK');}finally{if(current===serial.current)setLoading(false);}}
 useEffect(()=>{setSent(false);setRestored(false);id.current=crypto.randomUUID();void load();return()=>{serial.current++;};},[slug]);
 useEffect(()=>{document.documentElement.lang=lang==='zh'?'zh-CN':lang;},[lang]);
 const change=(value:Locale)=>{setLang(value);const url=new URL(location.href);url.searchParams.set('lang',value);history.replaceState(null,'',url.pathname+url.search);};
 const message=(key:string)=>(c.errors as Record<string,string>)[key]||c.errors.SERVER_ERROR;
 function persist(fields:IntakeFields,method=preferred){return writeFormDraft(tabStorage(),draftKey,{fields,preferred:method,requestId:id.current,proof:proof.current},!!proof.current);}
 function update(k:keyof IntakeFields,value:string|boolean){const next={...f,[k]:value};setF(next);persist(next);}
 function selectContact(method:'phone'|'line'|'email'){setPreferred(method);persist(f,method);}
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();if(gate.current)return;if(!f.phone&&!f.line&&!f.email){setError('CONTACT_REQUIRED');return;}gate.current=true;setBusy(true);setError('');const form=new FormData(e.currentTarget);
  // Keep exactly the original submission on an uncertain response. An explicit
  // retry can only acknowledge it, never create a second inquiry.
  proof.current??={requestId:id.current,fields:{...f,evidence:'public-form'},website:String(form.get('website')||'')};
  if(!persist(f)){setError('LOCAL_STORAGE');gate.current=false;setBusy(false);return;}
  try{await request('/api/intake/public/'+encodeURIComponent(slug),{method:'POST',body:JSON.stringify(proof.current)});clearFormDraft(tabStorage(),draftKey);setSent(true);}catch(e){const code=e instanceof ApiError?e.code:'NETWORK';setError(code);if(e instanceof ApiError&&!e.uncertain){proof.current=null;id.current=crypto.randomUUID();persist(f);}}finally{gate.current=false;setBusy(false);}
 }
 const locked=busy||!!proof.current;
 return <div className="mcar-site capture-page"><SiteHeader lang={lang} onChange={change} compact/><main className="capture-main">{loading?<div className="capture-state" role="status"><Loader2 className="spin"/></div>:loadError?<section className="capture-state"><h1>{c.unavailable}</h1><p>{loadError==='NOT_FOUND'?c.unavailableBody:message(loadError)}</p>{loadError!=='NOT_FOUND'&&<button className="site-button" onClick={()=>void load()}>{c.retry}</button>}</section>:sent?<section className="capture-state" role="status"><span className="capture-check"><Check size={30}/></span><h1>{c.success}</h1><p>{c.successBody}</p></section>:<><div className="capture-heading">{entry?.sampleMode&&<span className="pill orange">{c.sample}</span>}{entry?.name&&<p className="capture-dealer">{entry.name}</p>}<h1>{c.publicTitle}</h1><p>{c.publicIntro}</p></div><form className="capture-card" onSubmit={submit}>{(restored||proof.current)&&<p className="draft-status" role="status">{proof.current?m.pendingResume:m.draftRestored}</p>}
 <label>{c.name}<input enterKeyHint="next" autoComplete="name" name="name" required maxLength={80} value={f.name} disabled={locked} onChange={e=>update('name',e.target.value)}/></label>
 <label>{c.model}<input name="model" maxLength={80} value={f.model} placeholder={c.optional} disabled={locked} onChange={e=>update('model',e.target.value)}/></label>
 <fieldset className="capture-method"><legend>{m.contactMethod}</legend><div className="contact-choices">{(['phone','line','email'] as const).map(kind=><label key={kind}><input type="radio" name="preferred" checked={preferred===kind} disabled={locked} onChange={()=>selectContact(kind)}/><span>{c[kind]}</span></label>)}</div></fieldset>
 <label>{c[preferred]}<input key={preferred} type={preferred==='phone'?'tel':preferred==='email'?'email':'text'} inputMode={preferred==='phone'?'tel':preferred==='email'?'email':'text'} autoComplete={preferred==='phone'?'tel-national':preferred==='email'?'email':'off'} autoCapitalize="none" autoCorrect="off" maxLength={preferred==='phone'?40:preferred==='line'?31:200} value={f[preferred]} disabled={locked} onChange={e=>update(preferred,e.target.value)} placeholder={preferred==='phone'?'081 234 5678':undefined}/></label>
 <details className="capture-other"><summary>{m.otherContacts}</summary>{(['phone','line','email'] as const).filter(k=>k!==preferred).map(kind=><label key={kind}>{c[kind]}<input type={kind==='phone'?'tel':kind==='email'?'email':'text'} autoComplete={kind==='phone'?'tel':kind==='email'?'email':'off'} autoCapitalize="none" maxLength={kind==='phone'?40:kind==='line'?31:200} value={f[kind]} disabled={locked} onChange={e=>update(kind,e.target.value)}/></label>)}</details>
 <label>{c.note}<textarea rows={3} maxLength={2000} value={f.note} disabled={locked} onChange={e=>update('note',e.target.value)} placeholder={c.optional}/></label>
 <label className="capture-honey" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off"/></label>
 <label className="capture-consent"><input type="checkbox" required checked={f.consent} disabled={locked} onChange={e=>update('consent',e.target.checked)}/><span>{c.consentText}</span></label>
 {error&&<p className="intake-alert" role="alert">{error==='LOCAL_STORAGE'?m.storageError:error==='CONTACT_REQUIRED'?c.contactRequired:message(error)}</p>}
 <button className="site-button capture-submit" disabled={busy}>{busy?<><Loader2 className="spin" size={18}/>{c.sending}</>:<>{proof.current?c.retry:c.submit}<ArrowRight size={18}/></>}</button>
 </form></>}<a className="capture-privacy" href={'/privacy?lang='+lang}>{c.privacy}</a></main></div>;
}
