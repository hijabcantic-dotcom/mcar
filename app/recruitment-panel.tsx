'use client';
import {useRef,useState} from 'react';
import {ApiError,request} from '../lib/mutation-client';
import {applicationError,recruitmentCopy} from '../lib/recruitment-copy';
import type {PilotFunnel} from '../lib/pilot-funnel';
import type {Locale} from '../lib/types';
import './recruitment.css';

const endpoint='/api/recruit/applications';
type Status='new'|'contacted'|'selected'|'closed';
type Application={id:string;dealership:string;contact_name:string;email:string;phone:string;city:string;kind:'used'|'new'|'both';team_size:string;enquiries:keyof typeof recruitmentCopy.en.volumes;tools:string;goal:string;locale:Locale;status:Status;version:number;created_at:number;utm_source:string;utm_medium:string;utm_campaign:string};
type List={applications:Application[];total:number;funnel:PilotFunnel};
const funnelMetrics=['pilot_view','pilot_video_play','pilot_line_click','pilot_form_start','pilot_submit_success','demo_view','quote_png_download','inquiry_submit_success'] as const;
export default function RecruitmentPanel({locale,onProvision}:{locale:Locale;onProvision?:(application:{dealership:string;contact_name:string;email:string;locale:Locale})=>void}){
 const c=recruitmentCopy[locale],lock=useRef(false),[list,setList]=useState<List|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function update(id?:string,status?:Status,version?:number){
  if(lock.current)return;lock.current=true;setBusy(true);setError('');
  try{if(id)await request(endpoint+'/'+encodeURIComponent(id),{method:'PATCH',body:JSON.stringify({status,version})});setList(await request<List>(endpoint));}
  catch(e){setError(e instanceof ApiError?e.code:'SERVER_ERROR');}
  finally{lock.current=false;setBusy(false);}
 }
 const formatter=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Bangkok'});
 const number=new Intl.NumberFormat(locale);
 const funnel=list?.funnel;
 const funnelTitle=funnel?c.funnelTitle.replace('{days}',number.format(funnel.days)):'';
 return <details className="pilot-admin" lang={locale} onToggle={e=>{if(e.currentTarget.open&&!list&&!lock.current)void update();}}>
  <summary>{c.admin}{list?' · '+list.total:''}</summary>
  <div className="pilot-admin-tools"><button className="btn" type="button" disabled={busy} onClick={()=>void update()}>{c.refresh}</button><a href={'/pilot?lang='+locale}>{c.nav}</a></div>
  {error&&<p className="notice" role="alert">{applicationError(locale,error==='NETWORK'?'SERVER_ERROR':error)}</p>}
  {busy&&!list&&<p role="status">{c.loading}</p>}
  {funnel&&<section className="pilot-funnel" aria-label={funnelTitle}>
   <h3>{funnelTitle}</h3>
   <dl className="pilot-funnel-metrics">{funnelMetrics.map(event=><div key={event}>
    <dt>{c.funnelMetrics[event]}</dt><dd>{number.format(funnel.totals[event] ?? 0)}</dd>
   </div>)}</dl>
   {funnel.bySource.length>0&&<div className="pilot-funnel-sources">
    <span>{c.funnelSources}</span>
    <ul aria-label={c.funnelSources}>{funnel.bySource.map(({source,views})=><li key={source}>
     <bdi>{source==='direct'?c.funnelDirect:source}</bdi> · {number.format(views)}
    </li>)}</ul>
   </div>}
  </section>}
  {list&&list.total>50&&<p>{c.recent}</p>}
  {list&&!list.total&&<p>{c.empty}</p>}
  <div className="pilot-admin-list" aria-busy={busy}>{list?.applications.map(a=><article key={a.id}>
   <h3>{a.dealership}</h3><p>{a.city} · {c.kinds[a.kind]} · {formatter.format(a.created_at)}{locale==='en'?' ICT':''}</p>
   {onProvision&&<button className="btn" type="button" onClick={()=>onProvision({dealership:a.dealership,contact_name:a.contact_name,email:a.email,locale:a.locale})}>{locale==='zh'?'开通门店':locale==='th'?'เปิดโชว์รูม':'Provision workspace'}</button>}
   <dl>{[[c.contactName,a.contact_name],[c.email,a.email],[c.phoneContact,a.phone],[c.teamSize,a.team_size],[c.enquiries,c.volumes[a.enquiries]],[c.tools,a.tools],[c.goal,a.goal],[c.attribution,[a.utm_source,a.utm_medium,a.utm_campaign].filter(Boolean).join(' / ')]].filter(([,value])=>value).map(([label,value])=><div key={label} style={{display:'contents'}}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
   <form className="pilot-admin-actions" onSubmit={e=>{e.preventDefault();const v=new FormData(e.currentTarget).get('status') as Status;if(v!==a.status)void update(a.id,v,a.version);}}>
    <select key={a.version} className="pilot-admin-status" name="status" aria-label={c.save+' · '+a.dealership} defaultValue={a.status} disabled={busy}>{Object.entries(c.statuses).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
    <button type="submit" className="btn" disabled={busy}>{c.save}</button>
   </form>
  </article>)}</div>
 </details>;
}
