import type { Database } from './database';
import {fail} from './business';
import {encryptSetting,decryptSetting,fingerprint,verifyMailWebhook} from './mail-crypto';
import {renderInvitation,type MailPayload} from './mail-template';
import type {Locale} from './types';
export interface MailEnv {RESEND_API_KEY?:string;CRM_EMAIL_FROM?:string;RESEND_WEBHOOK_SECRET?:string;CRM_MAIL_SETTINGS_KEY?:string;CRM_PUBLIC_ORIGIN?:string;}
export interface MailInvite {id:string;workspace_id:string;email:string;name:string;locale:Locale;expires_at:number;revoked:number;used_by:string|null;}
interface Settings {workspace_id:string;from_address:string;key_cipher:string|null;webhook_cipher:string|null;}
export interface MailJob {id:string;workspace_id:string;invitation_id:string|null;status:string;payload:string|null;config_hash:string|null;provider_id:string|null;attempts:number;lease_until:number;next_attempt_at:number;first_attempt_at:number|null;last_code:string|null;event_at:number;created_at:number;updated_at:number;}
interface Config {key:string;from:string;webhook:string;ready:boolean;hash:string;source:'stored'|'environment';origin:string;}
export const mailSummary=(job:MailJob|null)=>job?{id:job.id,status:job.status,code:job.last_code,nextAttemptAt:job.next_attempt_at,updatedAt:job.updated_at}: {id:null,status:'not_sent',code:null,nextAttemptAt:0,updatedAt:0};
function validFrom(from:string){
 if(from.length>254||/[\r\n]/.test(from))return false;
 const m=from.match(/^(?:[^<>]{1,80} <([^<>\s]+)>|([^<>\s]+))$/);const address=m?.[1]||m?.[2]||'';
 return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address);
}
function publicOrigin(env:MailEnv){try{const u=new URL(env.CRM_PUBLIC_ORIGIN||'');if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash)fail('MAIL_ORIGIN_MISSING');return u.origin;}catch{return fail('MAIL_ORIGIN_MISSING');}}
async function config(db:Database,env:MailEnv,workspaceId:string):Promise<Config>{
 const stored=await db.prepare('SELECT * FROM crm_mail_settings WHERE workspace_id=?').bind(workspaceId).first<Settings>();
 let key=env.RESEND_API_KEY||'',webhook=env.RESEND_WEBHOOK_SECRET||'';
 if(stored?.key_cipher){if(!env.CRM_MAIL_SETTINGS_KEY)fail('MAIL_STORAGE_UNAVAILABLE',503);try{key=await decryptSetting(stored.key_cipher,env.CRM_MAIL_SETTINGS_KEY,workspaceId+':api-key');}catch{fail('MAIL_STORAGE_UNAVAILABLE',503);}}
 if(stored?.webhook_cipher){if(!env.CRM_MAIL_SETTINGS_KEY)fail('MAIL_STORAGE_UNAVAILABLE',503);try{webhook=await decryptSetting(stored.webhook_cipher,env.CRM_MAIL_SETTINGS_KEY,workspaceId+':webhook');}catch{fail('MAIL_STORAGE_UNAVAILABLE',503);}}
 const from=stored?.from_address||env.CRM_EMAIL_FROM||'';
 return {key,from,webhook,ready:!!key&&validFrom(from),hash:await fingerprint(key+'\n'+from),source:stored?'stored':'environment',origin:publicOrigin(env)};
}
export async function mailSettingsView(db:Database,env:MailEnv,workspaceId:string){const c=await config(db,env,workspaceId);return {provider:'resend',ready:c.ready,from:c.from,keyConfigured:!!c.key,webhookConfigured:!!c.webhook,source:c.source,webhookUrl:c.origin+'/api/mail/webhook'};}
export async function saveMailSettings(db:Database,env:MailEnv,workspaceId:string,p:Record<string,unknown>){
 const from=typeof p.from==='string'?p.from.trim():'';
 const key=typeof p.apiKey==='string'?p.apiKey.trim():'';const webhook=typeof p.webhookSecret==='string'?p.webhookSecret.trim():'';
 if(!validFrom(from)||key&&!/^re_[\w-]{10,200}$/.test(key)||webhook&&!/^whsec_[A-Za-z0-9+/=_-]{10,250}$/.test(webhook))fail('BAD_MAIL_CONFIG');
 if(!env.CRM_MAIL_SETTINGS_KEY)fail('MAIL_STORAGE_UNAVAILABLE',503);
 const existing=await db.prepare('SELECT * FROM crm_mail_settings WHERE workspace_id=?').bind(workspaceId).first<Settings>();
 if(!key&&!existing?.key_cipher&&!env.RESEND_API_KEY)fail('BAD_MAIL_CONFIG');
 const keyCipher=key?await encryptSetting(key,env.CRM_MAIL_SETTINGS_KEY,workspaceId+':api-key'):existing?.key_cipher||null;
 const hookCipher=webhook?await encryptSetting(webhook,env.CRM_MAIL_SETTINGS_KEY,workspaceId+':webhook'):existing?.webhook_cipher||null;
 await db.prepare('INSERT INTO crm_mail_settings(workspace_id,from_address,key_cipher,webhook_cipher,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(workspace_id) DO UPDATE SET from_address=excluded.from_address,key_cipher=excluded.key_cipher,webhook_cipher=excluded.webhook_cipher,updated_at=excluded.updated_at').bind(workspaceId,from,keyCipher,hookCipher,Date.now()).run();
 return mailSettingsView(db,env,workspaceId);
}
export async function sendAccountMail(db:Database,env:MailEnv,p:{email:string;code:string;url:string;locale:Locale;id:string},fetcher:typeof fetch=fetch){
 const c=await config(db,env,'primary');if(!c.ready)fail('MAIL_NOT_CONFIGURED',503);
 const copy={zh:['登录 MCar Lead','你的登录验证码','或确认通过此链接登录','10 分钟内有效。若不是你发起的操作，请忽略。'],en:['Sign in to MCar Lead','Your sign-in code','Or confirm sign-in with this link','Valid for 10 minutes. If you did not request this, ignore this email.'],th:['เข้าสู่ MCar Lead','รหัสเข้าสู่ระบบของคุณ','หรือยืนยันการเข้าสู่ระบบผ่านลิงก์นี้','ใช้ได้ภายใน 10 นาที หากคุณไม่ได้ร้องขอ โปรดละเว้นอีเมลนี้']}[p.locale];
 const esc=(v:string)=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
 const payload={from:c.from,to:[p.email],subject:'MCar Lead · '+copy[0],text:`${copy[1]}: ${p.code}\n\n${p.url}\n\n${copy[3]}`,html:`<!doctype html><html lang="${p.locale}"><body style="margin:0;background:#f5f5f7;font-family:Arial,sans-serif;color:#1d1d1f"><table role="presentation" width="100%"><tr><td align="center" style="padding:40px 20px"><table role="presentation" style="max-width:500px;width:100%;background:#fff;border-radius:24px"><tr><td style="padding:36px"><img src="${esc(c.origin)}/brand/mcar-email-logo.png" width="195" height="45" alt="MCar Lead"><h1 style="font-size:24px;margin-top:32px">${copy[1]}</h1><p style="font-size:36px;font-weight:700;letter-spacing:8px">${p.code}</p><p><a href="${esc(p.url)}" style="display:inline-block;padding:14px 20px;border-radius:24px;background:#0071e3;color:#fff;text-decoration:none">${copy[2]}</a></p><p style="line-height:1.7;color:#626267">${copy[3]}</p></td></tr></table></td></tr></table></body></html>`};
 let response:Response;try{response=await fetcher('https://api.resend.com/emails',{method:'POST',redirect:'manual',headers:{Authorization:'Bearer '+c.key,'Content-Type':'application/json','Idempotency-Key':'mcar-auth/'+p.id},body:JSON.stringify(payload),signal:AbortSignal.timeout(10000)});}catch{fail('AUTH_MAIL_FAILED',503);}
 if(!response!.ok)fail(response!.status===429?'AUTH_RATE_LIMIT':'AUTH_MAIL_FAILED',response!.status===429?429:503);
 const result=await response!.json().catch(()=>null) as {id?:string}|null;if(!result?.id)fail('AUTH_MAIL_FAILED',503);
}
export function insertInvitationMail(db:Database,invitationId:string,workspaceId:string,mutation:string,now:number){return db.prepare("INSERT INTO crm_mail_jobs(id,workspace_id,invitation_id,status,created_at,updated_at) SELECT id,workspace_id,id,'pending',?,? FROM crm_invites WHERE id=? AND workspace_id=? AND EXISTS(SELECT 1 FROM crm_workspaces WHERE id=? AND last_mutation=?)").bind(now,now,invitationId,workspaceId,workspaceId,mutation);}
export function cancelInvitationMail(db:Database,workspaceId:string,email:string,mutation:string){return db.prepare("UPDATE crm_mail_jobs SET status='cancelled',updated_at=? WHERE invitation_id IN(SELECT id FROM crm_invites WHERE workspace_id=? AND lower(email)=? AND used_by IS NULL) AND status IN('pending','unconfigured','sending','failed','retry','unknown','review') AND EXISTS(SELECT 1 FROM crm_workspaces WHERE id=? AND last_mutation=?)").bind(Date.now(),workspaceId,email,workspaceId,mutation);}
async function jobById(db:Database,id:string){return db.prepare('SELECT * FROM crm_mail_jobs WHERE id=?').bind(id).first<MailJob>();}
export async function latestInvitationMail(db:Database,invitationId:string){return db.prepare('SELECT * FROM crm_mail_jobs WHERE invitation_id=? ORDER BY created_at DESC,id DESC LIMIT 1').bind(invitationId).first<MailJob>();}
export async function prepareInvitationMail(db:Database,workspaceId:string,invitationId:string,forceId?:string){
 const inv=await db.prepare('SELECT * FROM crm_invites WHERE id=? AND workspace_id=?').bind(invitationId,workspaceId).first<MailInvite>();
 if(!inv)fail('NOT_FOUND',404);if(inv.revoked||inv.used_by||inv.expires_at<=Date.now())fail('INVITE_INVALID');
 if(forceId){
  if(!/^[-\w]{8,80}$/.test(forceId))fail('BAD_INPUT');const id='resend-'+forceId;
  const previous=await jobById(db,id);if(previous){if(previous.invitation_id!==invitationId||previous.workspace_id!==workspaceId)fail('BAD_INPUT');return previous;}
  const latest=await latestInvitationMail(db,invitationId);
  if(latest&&Date.now()-latest.updated_at<60000)fail('MAIL_COOLDOWN',429);
  // An in-flight request cannot be replaced until its lease has expired.
  if(latest?.status==='sending'&&latest.lease_until>Date.now())fail('MAIL_BUSY',409);
  await db.prepare("INSERT INTO crm_mail_jobs(id,workspace_id,invitation_id,status,created_at,updated_at) VALUES(?,?,?,'pending',?,?) ON CONFLICT(id) DO NOTHING").bind(id,workspaceId,invitationId,Date.now(),Date.now()).run();
  return (await jobById(db,id))!;
 }
 await db.prepare("INSERT INTO crm_mail_jobs(id,workspace_id,invitation_id,status,created_at,updated_at) VALUES(?,?,?,'pending',?,?) ON CONFLICT(id) DO NOTHING").bind(invitationId,workspaceId,invitationId,Date.now(),Date.now()).run();
 return (await latestInvitationMail(db,invitationId))!;
}
export async function prepareTestMail(db:Database,env:MailEnv,workspaceId:string,email:string,name:string,locale:Locale,requestId:unknown){
 if(typeof requestId!=='string'||!/^[-\w]{8,80}$/.test(requestId))fail('BAD_INPUT');const id='test-'+requestId;
 const old=await jobById(db,id);if(old){if(old.workspace_id!==workspaceId||old.invitation_id)fail('BAD_INPUT');return old;}
 const c=await config(db,env,workspaceId);if(!c.ready)fail('MAIL_NOT_CONFIGURED');
 const payload=renderInvitation({from:c.from,email,name,locale,expires:Date.now()+7*86400000,origin:c.origin,jobId:id,test:true});
 await db.prepare("INSERT INTO crm_mail_jobs(id,workspace_id,invitation_id,status,payload,config_hash,created_at,updated_at) VALUES(?,?,NULL,'pending',?,?,?,?) ON CONFLICT(id) DO NOTHING").bind(id,workspaceId,JSON.stringify(payload),c.hash,Date.now(),Date.now()).run();return (await jobById(db,id))!;
}
const terminal=['submitted','delivered','bounced','complained','delivery_failed','cancelled'];
export async function dispatchMail(db:Database,env:MailEnv,id:string,fetcher:typeof fetch=fetch,now=Date.now()):Promise<MailJob>{
 let job=await jobById(db,id);if(!job)fail('NOT_FOUND',404);
 if(terminal.includes(job.status))return job;
 if(job.status==='sending'&&job.lease_until>now)return job;
 if(job.next_attempt_at>now)return job;
 let inv:MailInvite|null=null;
 if(job.invitation_id){inv=await db.prepare('SELECT * FROM crm_invites WHERE id=?').bind(job.invitation_id).first<MailInvite>();if(!inv||inv.revoked||inv.used_by||inv.expires_at<=now){await db.prepare("UPDATE crm_mail_jobs SET status='cancelled',updated_at=? WHERE id=?").bind(now,id).run();return (await jobById(db,id))!;}}
 const c=await config(db,env,job.workspace_id);
 if(!c.ready){await db.prepare("UPDATE crm_mail_jobs SET status='unconfigured',last_code='MAIL_NOT_CONFIGURED',updated_at=? WHERE id=?").bind(now,id).run();return (await jobById(db,id))!;}
 const uncertain=job.status==='unknown'||job.status==='sending'||job.status==='review';
 if(job.status==='review'||uncertain&&job.first_attempt_at!==null&&(now-job.first_attempt_at>23*3600000||job.config_hash!==c.hash)){
  await db.prepare("UPDATE crm_mail_jobs SET status='review',last_code='MAIL_REVIEW_REQUIRED',updated_at=? WHERE id=?").bind(now,id).run();return (await jobById(db,id))!;
 }
 const recent=await db.prepare('SELECT count(*) as n FROM crm_mail_jobs WHERE workspace_id=? AND first_attempt_at>?').bind(job.workspace_id,now-3600000).first<{n:number}>();
 if(job.attempts===0&&(recent?.n||0)>=30){await db.prepare("UPDATE crm_mail_jobs SET status='retry',last_code='MAIL_RATE_LIMIT',next_attempt_at=?,updated_at=? WHERE id=?").bind(now+60000,now,id).run();return (await jobById(db,id))!;}
 const lease=now+20000;
 const claim=await db.prepare("UPDATE crm_mail_jobs SET status='sending',lease_until=?,attempts=attempts+1,first_attempt_at=COALESCE(first_attempt_at,?),updated_at=? WHERE id=? AND (status<>'sending' OR lease_until<=?) AND status NOT IN('submitted','delivered','bounced','complained','delivery_failed','cancelled')").bind(lease,now,now,id,now).run();
 if(claim.meta.changes!==1)return (await jobById(db,id))!;
 job=(await jobById(db,id))!;
 let payload:MailPayload;
 if(job.payload&&(job.config_hash===c.hash||uncertain))payload=JSON.parse(job.payload);
 else {if(!inv)fail('BAD_MAIL_CONFIG');payload=renderInvitation({from:c.from,email:inv.email,name:inv.name,locale:inv.locale||'en',expires:inv.expires_at,origin:c.origin,jobId:id});await db.prepare('UPDATE crm_mail_jobs SET payload=?,config_hash=? WHERE id=? AND lease_until=?').bind(JSON.stringify(payload),c.hash,id,lease).run();}
 let status='unknown',code='MAIL_NETWORK',next=now+30000,providerId:string|null=null;
 try{
  // Workers supports manual/follow, not error. Never follow redirects with the key.
  const response=await fetcher('https://api.resend.com/emails',{method:'POST',redirect:'manual',headers:{Authorization:'Bearer '+c.key,'Content-Type':'application/json','Idempotency-Key':'siam-invite/'+id},body:JSON.stringify(payload),signal:AbortSignal.timeout(10000)});
  let value:Record<string,unknown>={};try{value=await response.json() as Record<string,unknown>;}catch{}
  if(response.ok&&typeof value.id==='string'&&/^[\w-]{8,120}$/.test(value.id)){providerId=value.id;status='submitted';code='';next=0;}
  else if(response.status===429||response.status===409&&value.name==='concurrent_idempotent_requests'){status='retry';code='MAIL_RATE_LIMIT';const delay=Number(response.headers.get('retry-after')||30);next=now+Math.max(1000,Math.min(3600000,Number.isFinite(delay)?delay*1000:30000));}
  else if(response.status>=300&&response.status<400){status='failed';code='MAIL_PROVIDER_CONFIG';next=0;}
  else if(response.status>=500||response.ok){status='unknown';code='MAIL_PROVIDER_UNKNOWN';}
  else if(response.status===409){status='review';code='MAIL_REVIEW_REQUIRED';next=0;}
  else {status='failed';code=[401,403].includes(response.status)?'MAIL_PROVIDER_CONFIG':'MAIL_REJECTED';next=0;}
 }catch(error){
  // Keep transport failures diagnosable without logging credentials or email bodies.
  console.error('crm_mail_transport_error',{job:id,name:error instanceof Error?error.name:'UnknownError',message:error instanceof Error?error.message.replaceAll(c.key,'[redacted]').slice(0,300):'Request failed'});
  status='unknown';code='MAIL_NETWORK';
 }
 if(providerId){await db.prepare("UPDATE crm_mail_jobs SET provider_id=?,status=CASE WHEN status='cancelled' THEN status ELSE COALESCE((SELECT status FROM crm_mail_events WHERE provider_id=? ORDER BY at DESC,CASE status WHEN 'complained' THEN 4 WHEN 'bounced' THEN 3 WHEN 'delivered' THEN 2 WHEN 'delivery_failed' THEN 1 ELSE 0 END DESC LIMIT 1),'submitted') END,event_at=COALESCE((SELECT max(at) FROM crm_mail_events WHERE provider_id=?),0),lease_until=0,next_attempt_at=0,last_code=NULL,updated_at=? WHERE id=? AND lease_until=?").bind(providerId,providerId,providerId,now,id,lease).run();}
 else await db.prepare("UPDATE crm_mail_jobs SET status=CASE WHEN status='cancelled' THEN status ELSE ? END,last_code=?,next_attempt_at=?,lease_until=0,updated_at=? WHERE id=? AND lease_until=?").bind(status,code,next,now,id,lease).run();
 return (await jobById(db,id))!;
}
export async function receiveMailWebhook(db:Database,env:MailEnv,r:Request,now=Date.now()){
 if(!r.headers.get('svix-id')||!r.headers.get('svix-timestamp')||!r.headers.get('svix-signature'))fail('MAIL_WEBHOOK_INVALID',401);
 const c=await config(db,env,'primary');if(!c.webhook)fail('MAIL_WEBHOOK_UNAVAILABLE',503);
 if(Number(r.headers.get('content-length')||0)>65536)fail('BAD_INPUT',413);const raw=await r.text();if(raw.length>65536)fail('BAD_INPUT',413);
 if(!await verifyMailWebhook(raw,r.headers,c.webhook,now))fail('MAIL_WEBHOOK_INVALID',401);
 let event:{type?:string;created_at?:string;data?:{email_id?:string}};try{const value=JSON.parse(raw);if(!value||typeof value!=='object'||Array.isArray(value))fail('BAD_INPUT');event=value;}catch{return fail('BAD_INPUT');}
 const states:Record<string,string>={'email.sent':'submitted','email.delivered':'delivered','email.bounced':'bounced','email.complained':'complained','email.failed':'delivery_failed'};
 const status=event.type==='email.suppressed'?'delivery_failed':states[event.type||''];if(!status)return {ok:true};
 const id=r.headers.get('svix-id')!,providerId=event.data?.email_id,at=Date.parse(event.created_at||'');
 if(id.length>160||!providerId||!/^[-\w]{8,120}$/.test(providerId)||!Number.isFinite(at)||at>now+300000)fail('BAD_INPUT');
 await db.batch([
  db.prepare('INSERT INTO crm_mail_events(id,provider_id,status,at) VALUES(?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(id,providerId,status,at),
  db.prepare("UPDATE crm_mail_jobs SET status=?,event_at=?,updated_at=?,last_code=CASE WHEN ? IN('bounced','complained','delivery_failed') THEN 'MAIL_DELIVERY_FAILED' ELSE NULL END WHERE provider_id=? AND status NOT IN('cancelled','complained','bounced') AND NOT(status='delivered' AND ? IN('submitted','delivery_failed')) AND (event_at<? OR event_at=? AND ? > CASE status WHEN 'delivered' THEN 2 WHEN 'delivery_failed' THEN 1 ELSE 0 END) AND EXISTS(SELECT 1 FROM crm_mail_events WHERE id=? AND provider_id=? AND status=? AND at=?)").bind(status,at,now,status,providerId,status,at,at,status==='complained'?4:status==='bounced'?3:status==='delivered'?2:status==='delivery_failed'?1:0,id,providerId,status,at),
 ]);return {ok:true};
}
