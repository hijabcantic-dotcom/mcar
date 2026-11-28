'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {ArrowRight,CheckCircle2,CalendarDays,MessageSquare,UsersRound} from 'lucide-react';
import {SiteHeader,useSiteLanguage} from '../site-shared';
import {applicationError,recruitmentCopy} from '../../lib/recruitment-copy';
import {ApiError,request} from '../../lib/mutation-client';
import {tabStorage,readFormDraft,writeFormDraft,clearFormDraft} from '../../lib/form-draft';
import type {Locale} from '../../lib/types';
import '../public.css';

const empty={dealership:'',city:'',contactName:'',email:'',phone:'',kind:'',teamSize:'',enquiries:'',tools:'',goal:'',feedback:false,privacy:false};
type Fields=typeof empty;
type Submission=Fields&{requestId:string;locale:Locale;website:string};
type Draft={fields:Fields;submission?:Submission};
const draftKey='mcar-dealer-pilot-v1';
const endpoint='/api/recruit/applications';
export default function PilotRecruitment({initialLang}:{initialLang:Locale}){
 const {lang,change}=useSiteLanguage(initialLang),c=recruitmentCopy[lang];
 const [fields,setFields]=useState<Fields>(empty),[pending,setPending]=useState<Submission|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[received,setReceived]=useState('');
 const lock=useRef(false),feedbackRef=useRef<HTMLDivElement>(null);
 useEffect(()=>{const stored=readFormDraft<Draft>(tabStorage(),draftKey);if(stored?.value.fields)setFields({...empty,...stored.value.fields});if(stored?.pending&&stored.value.submission){setPending(stored.value.submission);setError('NETWORK');}},[]);
 useEffect(()=>{if(received)feedbackRef.current?.focus();},[received]);
 function edit(next:Partial<Fields>){const value={...fields,...next};setFields(value);writeFormDraft(tabStorage(),draftKey,{fields:value});}
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(lock.current)return;const submission=pending||{...fields,requestId:crypto.randomUUID(),locale:lang,website:String(new FormData(event.currentTarget).get('website')||'')};
  if(!writeFormDraft(tabStorage(),draftKey,{fields,submission},true)){setError('LOCAL_STORAGE');return;}
  lock.current=true;setBusy(true);setPending(submission);setError('');
  try{
   const result=await request<{id:string;received:boolean}>(endpoint,{method:'POST',body:JSON.stringify(submission)});
   if(result.id!==submission.requestId||result.received!==true)throw new ApiError('NETWORK',true);
   clearFormDraft(tabStorage(),draftKey);setPending(null);setReceived(result.id);
  }catch(e){const problem=e instanceof ApiError?e:new ApiError('NETWORK',true);setError(problem.uncertain?'NETWORK':problem.code);if(!problem.uncertain){setPending(null);writeFormDraft(tabStorage(),draftKey,{fields});}}
  finally{setBusy(false);lock.current=false;}
 }
 const input=(key:'dealership'|'city'|'contactName'|'email'|'phone'|'tools',maxLength:number,autoComplete?:string,type='text',required=true)=><label>{c[key]}<input name={key} value={fields[key]} onChange={e=>edit({[key]:e.target.value})} type={type} autoComplete={autoComplete} maxLength={maxLength} required={required}/></label>;
 const select=(key:'kind'|'teamSize'|'enquiries',options:Record<string,string>)=><label>{c[key]}<select name={key} value={fields[key]} required onChange={e=>edit({[key]:e.target.value})}><option value="">{c.choose}</option>{Object.entries(options).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>;
 const features=[{Icon:UsersRound,title:c.who,body:c.whoBody},{Icon:MessageSquare,title:c.feedbackTitle,body:c.feedbackBody},{Icon:CalendarDays,title:c.nextTitle,body:c.nextBody}];
 return <div className="mcar-site recruit-page"><a className="site-skip" href="#application">{c.apply}</a><SiteHeader lang={lang} onChange={change} compact/>
  <main><section className="recruit-hero"><div><p className="site-eyebrow">{c.program}</p><h1>{c.title}</h1><p className="recruit-intro">{c.intro}</p><a href="#application" className="site-button">{c.apply}<ArrowRight size={18}/></a></div><div className="recruit-offer"><div className="recruit-days"><strong>45</strong><span>{c.days}</span></div><p>{c.trial}</p></div></section>
   <div className="recruit-content"><aside className="recruit-summary" aria-label={c.program}>{features.map(({Icon,title,body})=><section key={title}><Icon size={23} aria-hidden="true"/><h2>{title}</h2><p>{body}</p></section>)}</aside>
    <section className="recruit-form-card" id="application" aria-labelledby="application-title">{received?<div className="recruit-success" ref={feedbackRef} tabIndex={-1} role="status"><CheckCircle2 size={38}/><h2 id="application-title">{c.success}</h2><p>{c.successBody}</p><p>{c.reference}: <code>{received.slice(0,8).toUpperCase()}</code></p><a className="site-text-link" href={'/?lang='+lang}>{c.home}<ArrowRight size={16}/></a></div>:<><h2 id="application-title">{c.formTitle}</h2><p className="recruit-form-intro">{c.formIntro}</p>
      <form onSubmit={submit} aria-busy={busy}><fieldset disabled={busy||!!pending}><div className="recruit-fields">
       {input('dealership',120,'organization')}{input('city',80,'address-level1')}{input('contactName',80,'name')}{input('email',254,'email','email')}{input('phone',40,'tel','tel',false)}{select('kind',c.kinds)}{select('teamSize',{'1':'1','2-3':'2–3','4-10':'4–10','11+':'11+'})}{select('enquiries',c.volumes)}
       <div className="recruit-wide">{input('tools',300)}</div><label className="recruit-wide">{c.goal}<textarea name="goal" rows={3} maxLength={700} value={fields.goal} onChange={e=>edit({goal:e.target.value})}/></label>
       <div className="recruit-trap" aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off"/></div>
      </div><label className="recruit-check"><input name="feedback" type="checkbox" checked={fields.feedback} onChange={e=>edit({feedback:e.target.checked})} required/><span>{c.feedback}</span></label><label className="recruit-check"><input name="privacy" type="checkbox" checked={fields.privacy} onChange={e=>edit({privacy:e.target.checked})} required/><span>{c.privacy}</span></label></fieldset>
      <a className="recruit-privacy" href={'/privacy?lang='+lang} target="_blank" rel="noopener">{c.privacyLink}</a>
      {error&&<p className="recruit-error" role="alert">{applicationError(lang,error)}</p>}
      <button className="site-button" type="submit" disabled={busy}>{busy?c.sending:pending?c.retry:c.send}<ArrowRight size={18}/></button>
      </form></>}
    </section>
   </div>
  </main><footer className="account-footer"><a href={'/?lang='+lang}>{c.home}</a><span>© {new Date().getUTCFullYear()} MCar Lead</span><a href={'/privacy?lang='+lang}>{c.privacyLink}</a></footer>
 </div>;
}
