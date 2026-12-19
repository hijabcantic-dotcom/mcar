'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowRight, ChevronDown, Loader2, Sparkles} from 'lucide-react';
import {ApiError,request} from '../lib/mutation-client';
import {aiCopy} from '../lib/ai-copy';
import {advice,bangkokInput,callbackTime,leadCues,readChat,semanticTrace,suggestedTime,type Advice,type DeskPlan,type Task} from '../lib/sales-desk';
import {deskCopy,sampleChat} from '../lib/sales-desk-copy';
import {reviewFields,type DeskCue,type DeskReview,type IntakeFields} from '../lib/intake-shared';
import type {Lead,Locale} from '../lib/types';
import './sales-desk.css';

type Props={lang:Locale;enabled:boolean};
type Result=ReturnType<typeof readChat>&{hint:Advice;note:string};
type Copy=typeof deskCopy.en;
// The parent keys each view by account and record. Invalidate outstanding completions
// on unmount and when the daily candidate set or language changes.
function useTicket(scope:string,stop:(value:boolean)=>void){
 const sequence=useRef({id:0});
 useEffect(()=>{const counter=sequence.current;stop(false);return ()=>{counter.id++;};},[scope,stop]);
 return ()=>{
  const ticket=++sequence.current.id;
  return ()=>sequence.current.id===ticket;
 };
}
async function analyze(signals:DeskCue[][],trace:string[]=[]){
 return request<DeskPlan>('/api/ai/sales-plan',{method:'POST',body:JSON.stringify({signals,trace})},20000);
}
function problem(e:unknown,lang:Locale){
 return e instanceof ApiError&&e.code==='AI_QUOTA_EXCEEDED'?aiCopy[lang].quotaExceeded:aiCopy[lang].unavailable;
}
export function summary(c:Copy,r:DeskReview){
 return [r.budget&&c.budget+' '+Number(r.budget).toLocaleString('en-US'),r.monthly&&c.monthly+' '+Number(r.monthly).toLocaleString('en-US'),r.days&&c.days+' '+r.days,
  ...r.cues.filter(k=>!['monthly','budget','soon'].includes(k)).map(k=>c.cues[k])].filter(Boolean).join(' · ');
}
// Keep corrections in sync with the generated part of a note. Never overwrite hand edits.
export function revise<T extends {note:string;review?:DeskReview}>(value:T,review:DeskReview|undefined,lang:Locale,max=2000){
 const old=value.review&&summary(deskCopy[lang],value.review);
 const note=old&&value.note.endsWith(old)?append(value.note.slice(0,-old.length).trimEnd(),review?summary(deskCopy[lang],review):'',max):value.note;
 return {...value,review,note};
}
export function mergeChat(f:IntakeFields,result:Result){
 const {identity,review,note}=result;
 const values={...f};
 for(const k of ['name','phone','email','line','model'] as const)if(!f[k].trim())values[k]=identity[k];
 values.note=append(f.note,note,2000);
 values.review=review;
 return values;
}
export function append(previous:string,note:string,max:number){
 return !note||previous.includes(note)||previous.length+note.length+1>max?previous:[previous,note].filter(Boolean).join('\n');
}

export function ChatImport({lang,enabled,disabled,onApply,lead,raw}:Props&{
 disabled?:boolean;onApply:(r:Result)=>void;lead?:Lead;raw?:string;
}){
 const c=deskCopy[lang];
 const [text,setText]=useState(''),[expanded,setExpanded]=useState(false),[busy,setBusy]=useState(false);
 const [result,setResult]=useState<Result>(),[source,setSource]=useState(''),[error,setError]=useState('');
 const input=raw??text;
 const ticket=useTicket(JSON.stringify([lang,lead?.id,raw]),setBusy);
 async function extract(){
  if(busy||disabled)return;
  const current=ticket();
  const {identity,review}=readChat(input);
  let hint=advice(review.cues);
  setError('');setSource(c.local);setBusy(true);setResult(undefined);
  if(enabled&&review.cues.length){
   try{
    const plan=await analyze([review.cues],semanticTrace(input));
    if(!current())return;
    hint=plan.items[0];setSource(plan.demoPreview?aiCopy[lang].demoPreview:c.model);
   }catch(e){if(!current())return;setError(problem(e,lang));}
  }
  const callback=hint.intent==='hold'?'':callbackTime(input,Date.now());
  const note=summary(c,review)||(callback?c.tasks.today+' · '+callback.replace('T',' '):'');
  if(!note&&(lead||![identity.name,identity.model,identity.phone,identity.email,identity.line].some(Boolean))){
   setError(c.none);setBusy(false);return;
  }
  if(hint.focus&&hint.intent!=='hold'){
   review.next=c.action[hint.focus];
   if(!review.cues.includes('later'))review.at=suggestedTime(Date.now());
  }
  if(callback){review.at=callback;review.next=review.next||c.tasks.today;}
  setResult({identity,review,note,hint});setBusy(false);
 }
 const shown=raw!==undefined||expanded;
 return <div className="desk-import">
  {raw===undefined&&<button className="desk-toggle" type="button" aria-expanded={shown} disabled={disabled||busy} onClick={()=>setExpanded(!shown)}>
   <Sparkles size={16}/>{enabled?'AI · ':''}{c.paste}<ChevronDown size={16}/></button>}
  {shown&&<div className="desk-compose">
   {raw===undefined&&<label className="field"><span>{c.hint}</span><textarea rows={4} maxLength={6000} value={text} disabled={disabled||busy}
    placeholder={sampleChat[lang]} onChange={e=>{setText(e.target.value);setResult(undefined);setError('');}}/></label>}
   <button className="btn soft" type="button" disabled={!input.trim()||busy||disabled} onClick={extract}>
    {busy?<Loader2 className="spin" size={16}/>:<Sparkles size={15}/>}{result?c.again:c.run}</button>
   {error&&<span role="status">{error}</span>}
   {result&&<div className="desk-preview" aria-live="polite">
    <div className="desk-title"><b>{source}</b><Tag hint={result.hint} c={c}/></div>
    {!lead&&<strong>{[result.identity.name,result.identity.model,result.identity.phone,result.identity.line,result.identity.email].filter(Boolean).join(' · ')}</strong>}
    <span>{result.note}</span>
    {result.review.next&&<b>{result.review.next}</b>}
    {result.review.at&&<span>{c.when} · {result.review.at.replace('T',' ')}</span>}
    {!!lead?.budget&&result.review.budget&&<span>{c.prior} ฿ {lead.budget} → ฿ {result.review.budget}</span>}
    <span>{c.keep}</span>
    <button type="button" className="btn primary" disabled={disabled} onClick={()=>{
     onApply(result);setResult(undefined);setText('');setExpanded(false);setError('');
    }}>{c.apply}<ArrowRight size={16}/></button>
   </div>}
  </div>}
 </div>;
}
export function ReviewEditor({lang,value,onChange,disabled,follow=false}:{
 lang:Locale;value:DeskReview;onChange:(value:DeskReview|undefined)=>void;disabled?:boolean;follow?:boolean;
}){
 const c=deskCopy[lang],auto=['budget','monthly','soon','tested'];
 return <fieldset disabled={disabled} className="desk-editor"><legend>{c.review}</legend>
  <div className="desk-values">{(['budget','monthly','days'] as const).map(k=><label key={k} className="field">
   <span>{c[k]}</span><input type="text" inputMode="numeric" maxLength={k==='days'?4:9} value={value[k]} onChange={e=>{
    const v=e.target.value.replace(/[^0-9]/g,'').replace(/^0+/,'');
    if(k==='days'&&Number(v)>3650)return;
    const next={...value,[k]:v};
    if(k==='days')next.cues=next.cues.filter(x=>x!=='later');
    onChange(reviewFields(next));
   }}/></label>)}</div>
  <div className="desk-picks">{value.cues.filter(k=>!auto.includes(k)&&!(value.days&&k==='later')).map(k=>
   <button key={k} type="button" onClick={()=>onChange({...value,cues:value.cues.filter(x=>x!==k)})}>{c.cues[k]} ×</button>)}</div>
  {!follow&&<>
   <label className="field"><span>{c.task}</span><input value={value.next} maxLength={200} onChange={e=>onChange({...value,next:e.target.value})}/></label>
   <label className="field"><span>{c.when}</span><input type="datetime-local" value={value.at} onChange={e=>onChange({...value,at:e.target.value})}/></label>
  </>}
  <button type="button" className="desk-undo" onClick={()=>onChange(undefined)}>{c.discard}</button>
 </fieldset>;
}
function Tag({hint,c}:{hint:Advice;c:Copy}){
 return <span className={'desk-tag is-'+hint.intent}>{c[hint.intent]}</span>;
}
export function IntentPanel({lead,lang,now,enabled}:Props&{lead:Lead;now:number}){
 const c=deskCopy[lang],signals=leadCues(lead,now);
 return <IntentResult key={JSON.stringify([lead.id,lang,enabled,signals])} {...{lead,lang,enabled,signals,c}}/>;
}
function IntentResult({lead,lang,enabled,signals,c}:Props&{lead:Lead;signals:DeskCue[];c:Copy}){
 const [smart,setSmart]=useState<Advice>(),[busy,setBusy]=useState(false),[status,setStatus]=useState('');
 const ticket=useTicket(JSON.stringify([lead.id,lang,signals]),setBusy);
 const hint=signals.includes('pause')||signals.includes('later')?advice(signals):smart??advice(signals);
 if(['delivered','lost','ordered'].includes(lead.stage)||!signals.length)return null;
 async function run(){
  const current=ticket();
  setBusy(true);
  try{const plan=await analyze([signals]);if(!current())return;setSmart(plan.items[0]);setStatus(plan.demoPreview?aiCopy[lang].demoPreview:c.model);}
  catch(e){if(current())setStatus(problem(e,lang));}finally{if(current())setBusy(false);}
 }
 return <section className="desk-insight">
  <div className="desk-title"><b>{c.intent}</b><Tag hint={hint} c={c}/></div>
  <span>{signals.map(x=>c.cues[x]+(x==='monthly'&&lead.buyingSignals?.monthly?' ฿'+Number(lead.buyingSignals.monthly).toLocaleString('en-US'):'')).join(' · ')}</span>
  {hint.focus&&<strong>{c.action[hint.focus]}</strong>}
  {enabled&&!smart&&hint.intent!=='hold'&&<button type="button" className="desk-smart" disabled={busy} onClick={run}>
   {busy?<Loader2 size={15} className="spin"/>:<Sparkles size={15}/>}{c.smart}</button>}
  {status&&<span role="status">{status}</span>}
 </section>;
}

type DailyProps=Props&{
 tasks:Task[];manager?:boolean;onSelect:(id:string)=>void;owner:(id:string|null)=>string;
};
export function DailyDesk(props:DailyProps){
 const {lang,tasks,enabled}=props;
 const candidates=tasks.filter(t=>t.advice.intent!=='hold'&&t.cues.length).slice(0,10);
 // Invalidate completed results as soon as the analysis inputs change, even within one revision.
 const scope=JSON.stringify([lang,enabled,candidates.map(t=>[t.lead.id,t.cues])]);
 return <DailyResults key={scope} {...props} candidates={candidates}/>;
}
function DailyResults({lang,tasks,enabled,manager=false,onSelect,owner,candidates}:DailyProps&{candidates:Task[]}){
 const [expanded,setExpanded]=useState(false),[filter,setFilter]=useState(false);
 const [busy,setBusy]=useState(false),[status,setStatus]=useState(''),[smart,setSmart]=useState<Record<string,Advice>>({});
 const c=deskCopy[lang];
 const ticket=useTicket(lang,setBusy);
 async function prioritize(){
  const current=ticket();
  setBusy(true);setStatus('');
  try{
   const plan=await analyze(candidates.map(t=>t.cues));
   if(!current())return;
   setSmart(Object.fromEntries(candidates.map((t,i)=>[t.lead.id,plan.items[i]])));
   setStatus((plan.demoPreview?aiCopy[lang].demoPreview:c.model)+' · '+plan.items.length);
  }catch(e){if(current())setStatus(problem(e,lang));}finally{if(current())setBusy(false);}
 }
 const rows=tasks.map(t=>({...t,hint:t.advice.intent==='hold'||t.cues.includes('later')?t.advice:smart[t.lead.id]??t.advice})).sort((a,b)=>
  a.rank-b.rank||([0,1,4].includes(a.rank)?a.at-b.at:0)||Number(b.hint.priority==='first')-Number(a.hint.priority==='first')||Number(b.hint.intent==='high')-Number(a.hint.intent==='high')||a.at-b.at);
 const high=rows.filter(t=>t.hint.intent==='high');
 const visible=filter?high:rows;
 if(!rows.length)return null;
 return <section className={'desk-day'+(manager?' card':'')}>
  <div className="desk-title"><h2>{manager?c.store:c.plan} · {tasks.length}</h2>
   {enabled&&!!candidates.length&&!Object.keys(smart).length&&<button className="desk-smart" type="button" onClick={prioritize} disabled={busy}>
    {busy?<Loader2 className="spin" size={15}/>:<Sparkles size={15}/>}{c.smart}</button>}
  </div>
  <div className="desk-picks">
   <button type="button" aria-pressed={!filter} onClick={()=>setFilter(false)}>{c.all} {rows.length}</button>
   <button type="button" aria-pressed={filter} onClick={()=>setFilter(true)}>{c.high} {high.length}</button>
   {status&&<span role="status">{status}</span>}
  </div>
  {visible.slice(0,manager&&!expanded?4:undefined).map(({lead:l,hint,cues,kind,at})=>{
   const hold=hint.intent==='hold',hasTime=['today','due','appointment','arrived'].includes(kind);
   const action=hold?c.manual:hasTime&&['today','due'].includes(kind)&&l.nextTask?l.nextTask:c.tasks[kind];
   const time=bangkokInput(at);
   return <button key={l.id} type="button" className="desk-row" data-testid={'mobile-'+l.id} onClick={()=>onSelect(l.id)}>
    <span className="desk-clock">{hasTime?time.slice(11):hold?'—':c.now}
     {hasTime&&<small>{kind==='due'?c.due:time.slice(8,10)+'/'+time.slice(5,7)}</small>}</span>
    <span className="desk-body">
     <span className="desk-person"><b>{lang==='th'&&l.thai||l.name}</b><Tag c={c} hint={hint}/></span>
     <span>{l.model}{manager&&l.owner?' · '+owner(l.owner):''}</span>
     <strong>{action}</strong>
     {!!cues.length&&!hold&&<span>{smart[l.id]&&(!status.includes(aiCopy[lang].demoPreview)?'AI · ':'')}{hint.focus?c.cues[hint.focus]:cues.map(k=>c.cues[k]).slice(0,2).join(' · ')}
      {hint.focus&&!['appointment','arrived'].includes(kind)&&(!hasTime||!l.nextTask)&&' · '+c.action[hint.focus]}</span>}
    </span>
    <ArrowRight size={16} aria-hidden="true"/>
   </button>;
  })}
  {!visible.length&&<p>{c.clear}</p>}
  {manager&&visible.length>4&&<button type="button" className="desk-smart" onClick={()=>setExpanded(!expanded)}>{expanded?c.less:c.more}</button>}
 </section>;
}
