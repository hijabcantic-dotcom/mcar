import { clientIp } from './client-network';
import type { Database } from './database';
import {fail} from './business';
import {fingerprint} from './mail-crypto';
import {isPilotFunnelEvent,isPilotUtmSource,pilotFunnelEvents,type PilotFunnel,type PilotFunnelEvent} from './pilot-funnel';
import type {Locale} from './types';

export const pilotTermsVersion='2026-11-11';
const choices={kind:['used','new','both'],teamSize:['1','2-3','4-10','11+'],enquiries:['under30','30-100','101-200','over200','unknown']};
const clean=(v:unknown,max:number,required=true)=>{
 if(typeof v!=='string'||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v))fail('APPLICATION_INPUT',400);
 const s=(v as string).trim();if(required&&!s)fail('APPLICATION_INPUT',400);return s;
};
const attribution=(value:unknown)=>typeof value==='string'
 ? value.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,100)
 : '';
export function applicationInput(p:Record<string,unknown>){
 if(typeof p.requestId!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(p.requestId))fail('APPLICATION_INPUT',400);
 if(p.website!==undefined&&p.website!=='')fail('APPLICATION_INPUT',400);
 if(p.feedback!==true||p.privacy!==true)fail('APPLICATION_CONSENT',400);
 const enquiriesRaw = p.enquiries === undefined || p.enquiries === '' ? 'unknown' : clean(p.enquiries, 15);
 const values={dealership:clean(p.dealership,120),contactName:clean(p.contactName,80),email:clean(p.email,254).toLowerCase(),phone:clean(p.phone??'',40,false),city:clean(p.city,80),kind:clean(p.kind,10),teamSize:clean(p.teamSize,10),enquiries:enquiriesRaw,tools:clean(p.tools??'',300,false),goal:clean(p.goal??'',700,false)};
 if(typeof p.phone==='string'&&/[^+\d ()@._a-zA-Z-]/.test(p.phone))fail('APPLICATION_INPUT',400);
 if(!/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(values.email)||(values.phone&&values.phone.length<3)||!choices.kind.includes(values.kind)||!choices.teamSize.includes(values.teamSize)||!choices.enquiries.includes(values.enquiries))fail('APPLICATION_INPUT',400);
 const locale:Locale=p.locale==='zh'||p.locale==='en'?p.locale:'th';
 return {requestId:p.requestId as string,...values,locale,
  utmSource:attribution(p.utmSource),utmMedium:attribution(p.utmMedium),utmCampaign:attribution(p.utmCampaign)};
}
export type PilotApplication=ReturnType<typeof applicationInput>;

export function inquiryApplicationInput(p: Record<string, unknown>) {
 const dealership = clean(p.dealership === undefined ? '' : p.dealership, 120, false);
 const phone = clean(p.phone === undefined ? '' : p.phone, 40, false);
 const pagePath = clean(p.pagePath === undefined ? '' : p.pagePath, 100, false);
 if (!['th', 'en', 'zh'].some(locale => locale === p.locale)
   || (pagePath && !/^\/(?!\/)[a-zA-Z0-9/_-]*$/.test(pagePath))) fail('APPLICATION_INPUT', 400);
 return {
  requestId: p.requestId, contactName: p.name, email: p.email, phone, locale: p.locale,
  website: p.website, privacy: p.privacy, dealership: dealership || 'Quick Web Inquiry',
  city: 'Web Inquiry', kind: 'both', teamSize: '2-3', enquiries: 'unknown', tools: 'web_widget',
  goal: clean(p.message, 700), feedback: true, utmSource: attribution(p.utmSource) || 'web_widget',
  utmMedium: 'quick_inquiry', utmCampaign: pagePath || 'sitewide',
 };
}

export async function submitApplication(db:Database,r:Request,p:Record<string,unknown>,secret:string){
 const application=applicationInput(p),now=Date.now();
 const {requestId,locale,utmSource,utmMedium,utmCampaign,...v}=application;
 // Attribution belongs to the first submission. Preserve the digest used by existing receipts.
 const digest=await fingerprint(JSON.stringify({...v,termsVersion:pilotTermsVersion}));
 const receipt=()=>({id:requestId,received:true as const,created:false as const});
 const prior=await db.prepare('SELECT payload_hash FROM crm_pilot_applications WHERE id=?').bind(requestId).first<{payload_hash:string}>();
 if(prior){if(prior.payload_hash!==digest)fail('APPLICATION_CHANGED',409);return receipt();}
 if(!secret)fail('APPLICATION_UNAVAILABLE',503);
 const ipHash=await fingerprint('pilot-ip:'+secret+':'+clientIp(r));
 const saved=await db.prepare(`INSERT INTO crm_pilot_applications(id,payload_hash,dealership,contact_name,email,phone,city,kind,team_size,enquiries,tools,goal,locale,terms_version,ip_hash,status,version,created_at,updated_at,utm_source,utm_medium,utm_campaign)
 SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'new',1,?,?,?,?,? WHERE
 (SELECT count(*) FROM crm_pilot_applications WHERE ip_hash=? AND created_at>?)<5 AND
 (SELECT count(*) FROM crm_pilot_applications WHERE email=? AND created_at>?)<3 AND
 (SELECT count(*) FROM crm_pilot_applications WHERE created_at>?)<200
 ON CONFLICT(id) DO NOTHING`).bind(requestId,digest,v.dealership,v.contactName,v.email,v.phone,v.city,v.kind,v.teamSize,v.enquiries,v.tools,v.goal,locale,pilotTermsVersion,ipHash,now,now,utmSource,utmMedium,utmCampaign,ipHash,now-3600000,v.email,now-86400000,now-86400000).run();
 if(saved.meta.changes===1)return {id:requestId,received:true as const,created:true as const,application};
 const race=await db.prepare('SELECT payload_hash FROM crm_pilot_applications WHERE id=?').bind(requestId).first<{payload_hash:string}>();
 if(!race)fail('APPLICATION_LIMIT',429);
 if(race.payload_hash!==digest)fail('APPLICATION_CHANGED',409);
 return receipt();
}
const funnelDays = 30;
const thailandDate = new Intl.DateTimeFormat('sv-SE', {
 timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit',
});

export async function recordFunnelEvent(db:Database,p:Record<string,unknown>){
 const {event} = p;
 if(!isPilotFunnelEvent(event))return fail('BAD_INPUT',400);
 const lang = p.lang==='zh'||p.lang==='en' ? p.lang : 'th';
 const utmSource = isPilotUtmSource(p.utmSource) ? p.utmSource : 'direct';
 const now = Date.now();
 const day = thailandDate.format(now);
 await db.prepare(`INSERT INTO crm_pilot_funnel_daily (id,day,event,lang,utm_source,count,updated_at)
  VALUES (?,?,?,?,?,1,?) ON CONFLICT(id) DO UPDATE SET count=count+1,updated_at=excluded.updated_at`)
  .bind(`${day}|${event}|${lang}|${utmSource}`,day,event,lang,utmSource,now).run();
 return {ok:true};
}

async function funnelSummary(db:Database):Promise<PilotFunnel>{
 const now = Date.now();
 // Bangkok uses UTC+07:00 year-round. Include today and the preceding 29 local dates.
 const start = thailandDate.format(now-(funnelDays-1)*86400000);
 const end = thailandDate.format(now);
 const [events,sources] = await Promise.all([
  db.prepare(`SELECT event,SUM(count) AS total FROM crm_pilot_funnel_daily
   WHERE day BETWEEN ? AND ? GROUP BY event`).bind(start,end).all<{event:PilotFunnelEvent;total:number}>(),
  db.prepare(`SELECT COALESCE(NULLIF(utm_source,''),'direct') AS source,
   SUM(CASE WHEN event='pilot_view' THEN count ELSE 0 END) AS views,
   SUM(CASE WHEN event='pilot_form_start' THEN count ELSE 0 END) AS starts,
   SUM(CASE WHEN event='pilot_submit_success' THEN count ELSE 0 END) AS submits,
   SUM(CASE WHEN event='pilot_line_click' THEN count ELSE 0 END) AS lineClicks
   FROM crm_pilot_funnel_daily WHERE day BETWEEN ? AND ?
   AND event IN ('pilot_view','pilot_video_play','pilot_cta_click','pilot_line_click','pilot_form_start','pilot_submit_success')
   GROUP BY COALESCE(NULLIF(utm_source,''),'direct') ORDER BY views DESC,source LIMIT 8`)
   .bind(start,end).all<PilotFunnel['bySource'][number]>(),
 ]);
 const totals = Object.fromEntries(pilotFunnelEvents.map(event=>[event,0])) as PilotFunnel['totals'];
 for(const {event,total} of events.results){if(isPilotFunnelEvent(event))totals[event]=total;}
 return {days:funnelDays,totals,bySource:sources.results};
}

export async function applicationList(db:Database){
 const result=await db.prepare('SELECT id,dealership,contact_name,email,phone,city,kind,team_size,enquiries,tools,goal,locale,status,version,created_at,utm_source,utm_medium,utm_campaign FROM crm_pilot_applications ORDER BY created_at DESC,id DESC LIMIT 50').all();
 const count=await db.prepare('SELECT count(*) total FROM crm_pilot_applications').first<{total:number}>();
 return {applications:result.results,total:count?.total||0,funnel:await funnelSummary(db)};
}
export async function updateApplication(db:Database,id:string,p:Record<string,unknown>){
 if(!/^[a-f0-9-]{36}$/i.test(id)||!['new','contacted','selected','closed'].includes(String(p.status))||typeof p.status!=='string'||typeof p.version!=='number'||!Number.isSafeInteger(p.version))fail('APPLICATION_INPUT',400);
 const old=await db.prepare('SELECT status,version FROM crm_pilot_applications WHERE id=?').bind(id).first<{status:string;version:number}>();
 if(!old)fail('NOT_FOUND',404);if(old!.status===p.status)return {ok:true};
 const saved=await db.prepare('UPDATE crm_pilot_applications SET status=?,version=version+1,updated_at=? WHERE id=? AND version=?').bind(p.status,Date.now(),id,p.version).run();
 if(!saved.meta.changes)fail('CONFLICT',409);return {ok:true};
}
