'use client';
import {useEffect,useRef,useState} from 'react';
import {X,Loader2} from 'lucide-react';
import {ChatImport,mergeChat,ReviewEditor,revise} from './sales-desk';
import {CustomerIdentityFields} from './customer-fields';
import {dealerCopy} from '../lib/dealer-copy';
import {workspaceCopy} from '../lib/workspace-copy';
import {intakeCopy} from '../lib/intake-copy';
import {mobileCopy} from '../lib/mobile-copy';
import {ApiError,needsSession,request} from '../lib/mutation-client';
import {clearFormDraft,readFormDraft,tabStorage,writeFormDraft} from '../lib/form-draft';
import {contactsOf,emptyIntake,intakeChannels,validContact,type IntakeChannel,type IntakeFields} from '../lib/intake-shared';
import type {Locale,SessionState} from '../lib/types';
type Draft={fields:IntakeFields;channel:IntakeChannel;id:string;body:string|null;mode?:'review'|'lead';employee?:string};
export default function CustomerCapture({session,lang,onClose,onComplete,onError}:{session:SessionState;lang:Locale;onClose:()=>void;onComplete:(leadId?:string)=>Promise<void>;onError:(e:unknown)=>void}){
 const c=workspaceCopy[lang],i=intakeCopy[lang],m=mobileCopy[lang],d=dealerCopy[lang],manager=session.viewer.role==='manager';
 const scope=JSON.stringify([session.workspace.id,session.viewer.userId,session.viewer.role,session.viewer.employeeId,session.data.sampleMode]),key='mcar-intake-draft-v1:'+scope+':manual';
 const [f,setF]=useState(emptyIntake),[channel,setChannel]=useState<IntakeChannel>('other'),[employee,setEmployee]=useState(''),[ready,setReady]=useState(false),[restored,setRestored]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[retained,setRetained]=useState(false);
 const id=useRef(''),body=useRef<string|null>(null),mode=useRef<'review'|'lead'>('review'),gate=useRef(false),root=useRef<HTMLElement>(null),closeRef=useRef(onClose);closeRef.current=onClose;
 useEffect(()=>{const old=readFormDraft<Draft>(tabStorage(),key);if(old?.value.fields&&old.value.id){setF({...emptyIntake(),...old.value.fields});setChannel(old.value.channel);setEmployee(old.value.employee||'');id.current=old.value.id;body.current=old.value.body;mode.current=old.value.mode||'review';setRestored(true);}else id.current=crypto.randomUUID();setReady(true);},[key]);
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null;const frame=requestAnimationFrame(()=>root.current?.querySelector<HTMLInputElement>('input')?.focus());const handler=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!gate.current)closeRef.current();if(e.key==='Tab'){const nodes=Array.from(root.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary')||[]).filter(e=>e.getClientRects().length);if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes.at(-1)?.focus();}else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0]?.focus();}}};document.addEventListener('keydown',handler);return()=>{cancelAnimationFrame(frame);document.removeEventListener('keydown',handler);previous?.focus();};},[]);
 function remember(fields=f,ch=channel,owner=employee){return writeFormDraft(tabStorage(),key,{fields,channel:ch,employee:owner,id:id.current,body:body.current,mode:mode.current},!!body.current);}
 const contacts=contactsOf(f);
 const invalid=contacts.filter(v=>!validContact(v.kind,v.value));
 const missing=[
  ...(!f.name.trim()?[c.name]:[]),
  ...(!f.model.trim()?[c.model]:[]),
  ...(!contacts.some(v=>validContact(v.kind,v.value))?[d.validContact]:[]),
  ...(!f.consent?[c.contactPermission]:[]),
  ...(!f.evidence.trim()?[c.evidence]:[])
 ];
 async function save(target:'review'|'lead'){
  if(gate.current||retained||session.viewer.isTest)return;
  if(!body.current&&(invalid.length||target==='lead'&&missing.length)){setError('INTAKE_INCOMPLETE');requestAnimationFrame(()=>root.current?.querySelector<HTMLElement>('#capture-missing')?.focus());return;}
  if(!body.current){mode.current=target;body.current=JSON.stringify({requestId:id.current,fields:f,channel,employeeId:employee||undefined,captureMode:target});}
  if(!remember()){setError('LOCAL_STORAGE');return;}
  gate.current=true;setBusy(true);setError('');
  let saved=false;const pendingBody=body.current;
  try{const out=await request<{id:string}>('/api/intake/manual',{method:'POST',body:pendingBody});saved=true;
   clearFormDraft(tabStorage(),key);body.current=null;
   let leadId:string|undefined;if(mode.current==='lead'){const retainedBody=JSON.parse(pendingBody);leadId=(await request<{leadId:string}>('/api/intake/items/'+out.id+'/convert',{method:'POST',body:JSON.stringify({version:1,employeeId:retainedBody.employeeId})})).leadId;}
   await onComplete(leadId);
  }catch(e){setError(e instanceof ApiError?e.code:'NETWORK');
   if(saved)setRetained(true);
   else if(e instanceof ApiError&&!e.uncertain&&!needsSession(e.code)){body.current=null;id.current=crypto.randomUUID();remember();}
   onError(e);
  }finally{gate.current=false;setBusy(false);}
 }
 const locked=busy||retained||!!body.current;
 return <div className="overlay-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)onClose();}}><section className="dialog" ref={root} role="dialog" aria-modal="true" aria-labelledby="customer-capture-title"><div className="dialog-head"><h2 id="customer-capture-title">{c.newCustomer}</h2><button className="btn text" aria-label={c.close} disabled={busy} onClick={onClose}><X size={19}/></button></div><div className="dialog-body">{ready&&<form noValidate onSubmit={e=>{e.preventDefault();void save('lead');}}>{!retained&&(restored||body.current)&&<p role="status" className="draft-status">{body.current?m.pendingResume:m.draftRestored}</p>}<ChatImport key={key+lang} lang={lang} disabled={locked} enabled={session.aiEnabled&&!session.viewer.isTest} onApply={r=>{
 const next=mergeChat(f,r);setF(next);remember(next);
 }}/>
 {f.review&&<ReviewEditor lang={lang} value={f.review} disabled={locked} onChange={review=>{const next=revise(f,review,lang);setF(next);remember(next);}}/>}
 <CustomerIdentityFields key={f.review?'imported':'manual'} value={f} onChange={value=>{const next={...f,...value};setF(next);remember(next);}} lang={lang} disabled={locked}/><label className="field"><span>{i.channel}</span><select value={channel} disabled={locked} onChange={e=>{const ch=e.target.value as IntakeChannel;setChannel(ch);remember(f,ch);}}>{intakeChannels.map(k=><option key={k} value={k}>{i.channels[k]}</option>)}</select></label><label className="field"><span>{c.customerNote}</span><textarea rows={2} maxLength={2000} disabled={locked} value={f.note} onChange={e=>{const next={...f,note:e.target.value};setF(next);remember(next);}}/></label><label className="check-label"><input type="checkbox" checked={f.consent} disabled={locked} onChange={e=>{const next={...f,consent:e.target.checked};setF(next);remember(next);}}/>{c.contactPermission}</label><label className="field"><span>{c.evidence}</span><input maxLength={500} aria-describedby="capture-consent-example" value={f.evidence} disabled={locked} onChange={e=>{const next={...f,evidence:e.target.value};setF(next);remember(next);}}/><small id="capture-consent-example">{i.evidenceExample}</small></label>{manager&&<label className="field"><span>{c.assignTo}</span><select value={employee} disabled={locked} onChange={e=>{setEmployee(e.target.value);remember(f,channel,e.target.value);}}><option value="">{c.unassigned}</option>{session.data.employees.filter(e=>e.active).map(e=><option key={e.id} value={e.id}>{lang==='th'&&e.thai?e.thai:e.name}</option>)}</select></label>}{error==='INTAKE_INCOMPLETE'&&(missing.length>0||invalid.length>0)&&<div id="capture-missing" className="notice orange" role="alert" tabIndex={-1}><strong>{d.missing}</strong><ul>{missing.map(field=><li key={field}>{field}</li>)}{invalid.map(v=><li key={v.kind}>{c[v.kind as 'phone'|'email'|'line']} · {i.errors.CONTACT_INVALID}</li>)}</ul></div>}{error&&error!=='INTAKE_INCOMPLETE'&&<p className="notice orange" role="alert">{error==='LOCAL_STORAGE'?m.storageError:(i.errors as Record<string,string>)[error]||i.errors.SERVER_ERROR}</p>}{retained?<><p role="status">{c.captureSaved}</p><button className="btn primary" type="button" onClick={()=>void onComplete()}>{c.openReview}</button></>:<>{!locked&&missing.length>0&&<p className="capture-destination">{!f.consent||!f.evidence.trim()?i.consentPending:d.savedToReview}</p>}<div className="dialog-footer"><button className="btn" type="button" disabled={busy||!!body.current&&mode.current!=='review'||(!body.current&&!f.name&&!contactsOf(f).length)} onClick={()=>void save('review')}>{c.saveReview}</button><button className="btn primary" disabled={busy||!!body.current&&mode.current!=='lead'}>{busy?<Loader2 className="spin" size={17}/>:null}{body.current?i.retry:manager&&employee?c.saveAssign:c.saveLead}</button></div></>}</form>}</div></section></div>;
}
