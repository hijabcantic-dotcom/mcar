'use client';
import {ChatImport,ReviewEditor,append,revise} from './sales-desk';
import type {DeskReview} from '../lib/intake-shared';
import {useEffect,useState} from 'react';
import {leadMatchesFilter} from '../lib/dealer-workflow';
import {dealerCopy} from '../lib/dealer-copy';
import {workspaceCopy} from '../lib/workspace-copy';
import {mobileCopy} from '../lib/mobile-copy';
import {translate} from '../lib/i18n';
import {readFormDraft,writeFormDraft,tabStorage} from '../lib/form-draft';
import type {Lead,Locale,SessionState} from '../lib/types';

export const followDraftKey=(scope:string,id:string)=>'mcar-follow-draft-v1:'+scope+':'+id;
type FollowDraft={review?:DeskReview;schema?:2|3;method:string;result:string;note:string;next:string;nextAt:string};
export function FollowFields({lead,lang,scope,initialNote,enabled=false}:{enabled?:boolean;lead:Lead;lang:Locale;scope:string;initialNote?:string}){
 const [f,setF]=useState<FollowDraft>({schema:3,method:'',result:'',note:initialNote??'',next:lead.nextTask,nextAt:lead.nextFollowUpAt?new Date(lead.nextFollowUpAt+7*3600000).toISOString().slice(0,16):''}),[restored,setRestored]=useState(false),[storageError,setStorageError]=useState(false);
 const key=followDraftKey(scope,lead.id),m=mobileCopy[lang],t=(k:string)=>translate(lang,k);
 useEffect(()=>{const d=readFormDraft<FollowDraft>(tabStorage(),key);if(d&&typeof d.value.note==='string'){const old=d.value;setF({...old,schema:3,note:initialNote??old.note,method:old.schema!==3&&old.method==='phone'?'':old.method,result:old.schema?old.result:''});setRestored(true);}},[key,initialNote]);
 function save(next:FollowDraft){setF(next);setStorageError(!writeFormDraft(tabStorage(),key,next));}
 function update(k:Exclude<keyof FollowDraft,'review'|'schema'>,value:string){save({...f,[k]:value});}
 return <>{restored&&<p className="draft-status" role="status">{m.followDraft}</p>}{storageError&&<p role="alert">{m.storageError}</p>}
 {lead.stage!=='delivered'&&<ChatImport key={JSON.stringify([scope,lead.id,lang])} lead={lead} lang={lang} enabled={enabled} onApply={r=>{
   const review={...r.review,next:'',at:''};
   save({...f,review,note:append(f.note,r.note,600),next:f.next||r.review.next,nextAt:f.nextAt||r.review.at});
 }}/>}
 {f.review&&<><ReviewEditor lang={lang} value={f.review} follow onChange={review=>save(revise(f,review,lang,600))}/>
 <input type="hidden" name="review" value={JSON.stringify(f.review)}/></>}
 <div className="form-row"><label className="field field-wrap"><span>{t('method')}</span><select name="method" required value={f.method} onChange={e=>update('method',e.target.value)}><option value="" disabled>{dealerCopy[lang].selectMethod}</option><option value="phone">{t('phone')}</option><option value="line">LINE</option><option value="visit">{t('visit')}</option><option value="email">{workspaceCopy[lang].email}</option></select></label><label className="field field-wrap"><span>{t('result')}</span><select name="result" required value={f.result} onChange={e=>update('result',e.target.value)}><option value="" disabled>{workspaceCopy[lang].selectResult}</option><option value="connected">{t('connected')}</option><option value="unreachable">{t('unreachable')}</option><option value="verify">{t('verifyContact')}</option></select></label></div><label className="field field-wrap"><span>{t('note')}</span><textarea name="note" required rows={4} maxLength={600} value={f.note} onChange={e=>update('note',e.target.value)}/></label><label className="field field-wrap"><span>{t('next')}</span><input name="next" maxLength={200} value={f.next} onChange={e=>update('next',e.target.value)}/></label><label className="field field-wrap"><span>{m.nextDate}</span><input type="datetime-local" name="nextAt" value={f.nextAt} onInput={e=>update('nextAt',e.currentTarget.value)} onChange={e=>update('nextAt',e.target.value)}/></label></>;
}
export function AssignmentFields({session,current,lang}:{session:SessionState;current:string|null;lang:Locale}){
 const m=mobileCopy[lang],employees=session.data.employees.filter(e=>e.active);
 return <fieldset className="assignment-options"><legend>{m.chooseSales}</legend>{!employees.length?<p role="status">{m.noSales}</p>:employees.map(e=>{const assigned=session.data.leads.filter(l=>l.owner===e.id),now=Date.now();
  const active=assigned.filter(l=>leadMatchesFilter(l,'active',now)).length,awaiting=assigned.filter(l=>leadMatchesFilter(l,'awaiting',now)).length;return <label key={e.id}><input type="radio" name="employee" value={e.id} required defaultChecked={current===e.id}/><span><strong>{lang==='th'&&e.thai?e.thai:e.name}</strong><span>{m.workload} {active} · {m.awaiting} {awaiting}</span></span></label>;})}</fieldset>;
}
