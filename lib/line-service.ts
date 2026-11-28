import type { Database } from './database';
import {fail} from './business';
import {decryptSetting,encryptSetting,fingerprint} from './mail-crypto';
import {emptyIntake} from './intake-shared';
import type {IntakeContext} from './intake-server';
import type {BusinessState} from './types';

type Connection={id:string;workspace_id:string;bot_id:string;name:string;basic_id:string;secret_cipher:string;token_cipher:string;enabled:number;sample_mode:number;verified_at:number|null;received_at:number|null;updated_at:number};
type LineEnv={CRM_MAIL_SETTINGS_KEY?:string;CRM_PUBLIC_ORIGIN?:string};
async function connection(db:Database,workspaceId:string){return db.prepare('SELECT * FROM crm_line_connections WHERE workspace_id=?').bind(workspaceId).first<Connection>();}
function encryption(env:LineEnv){if(!env.CRM_MAIL_SETTINGS_KEY)fail('LINE_STORAGE',503);return env.CRM_MAIL_SETTINGS_KEY!;}
export function lineView(row:Connection|null,env:LineEnv){return {configured:!!row,name:row?.name||'',basicId:row?.basic_id||'',enabled:!!row?.enabled,sampleMode:!!row?.sample_mode,verifiedAt:row?.verified_at||null,receivedAt:row?.received_at||null,webhookUrl:row?new URL('/api/line/webhook/'+row.id,env.CRM_PUBLIC_ORIGIN||'https://mechanichead.com').href:null};}
export async function lineSettings(db:Database,env:LineEnv,ctx:IntakeContext,p?:Record<string,unknown>,fetcher:typeof fetch=fetch){
 if(ctx.actor.role!=='manager')fail('FORBIDDEN',403);const old=await connection(db,ctx.workspaceId);if(!p)return lineView(old,env);
 if(typeof p.enabled!=='boolean'||p.secret!==undefined&&typeof p.secret!=='string'||p.token!==undefined&&typeof p.token!=='string')fail('BAD_INPUT');
 const key=encryption(env),secret=String(p.secret||'').trim()||(old?await decryptSetting(old.secret_cipher,key,'line:secret:'+ctx.workspaceId):''),token=String(p.token||'').trim()||(old?await decryptSetting(old.token_cipher,key,'line:token:'+ctx.workspaceId):'');
 if(!/^[a-fA-F0-9]{32}$/.test(secret)||!/^[\x21-\x7e]{20,2048}$/.test(token))fail('LINE_CREDENTIALS');
 // The token never enters a URL, a response or logs. Configuration does not
 // overwrite an existing LINE webhook or send any messages to customers.
 let bot:{userId?:string;displayName?:string;basicId?:string};
 try{const r=await fetcher('https://api.line.me/v2/bot/info',{headers:{Authorization:'Bearer '+token},redirect:'manual',signal:AbortSignal.timeout(10000)});if(!r.ok)fail('LINE_CREDENTIALS',400);bot=await r.json();}catch(e){if(e&&typeof e==='object'&&'code' in e)throw e;fail('LINE_UNAVAILABLE',503);}
 if(!/^U[a-f0-9]{32}$/.test(bot!.userId||''))fail('LINE_CREDENTIALS');
 if(old&&old.bot_id!==bot!.userId)fail('LINE_DIFFERENT_OA',409);
 const state=await db.prepare('SELECT data FROM crm_workspaces WHERE id=?').bind(ctx.workspaceId).first<{data:string}>();if(!state)fail('NOT_FOUND',404);const sample=(JSON.parse(state!.data) as BusinessState).sampleMode?1:0;
 const secretCipher=await encryptSetting(secret,key,'line:secret:'+ctx.workspaceId),tokenCipher=await encryptSetting(token,key,'line:token:'+ctx.workspaceId),changed=!old||!!p.secret;
 await db.prepare(`INSERT INTO crm_line_connections(id,workspace_id,bot_id,name,basic_id,secret_cipher,token_cipher,enabled,sample_mode,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)
 ON CONFLICT(workspace_id) DO UPDATE SET name=excluded.name,basic_id=excluded.basic_id,secret_cipher=excluded.secret_cipher,token_cipher=excluded.token_cipher,enabled=excluded.enabled,sample_mode=excluded.sample_mode,verified_at=CASE WHEN ? THEN NULL ELSE crm_line_connections.verified_at END,updated_at=excluded.updated_at`).bind(old?.id||crypto.randomUUID().replaceAll('-',''),ctx.workspaceId,bot!.userId!,bot!.displayName?.slice(0,100)||'LINE OA',bot!.basicId?.slice(0,80)||'',secretCipher,tokenCipher,p.enabled?1:0,sample,Date.now(),changed?1:0).run();
 return lineView(await connection(db,ctx.workspaceId),env);
}
export async function verifyLineSignature(raw:string,signature:string,secret:string){
 if(!/^[A-Za-z0-9+/]{43}=$/.test(signature))return false;
 try{const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);return await crypto.subtle.verify('HMAC',key,Uint8Array.from(atob(signature),c=>c.charCodeAt(0)),new TextEncoder().encode(raw));}catch{return false;}
}
type Event={webhookEventId?:string;type?:string;timestamp?:number;source?:{type?:string;userId?:string};message?:{id?:string;type?:string;text?:string};unsend?:{messageId?:string}};
export async function receiveLine(db:Database,env:LineEnv,r:Request,id:string){
 if(!/^[a-f0-9]{32}$/.test(id))fail('NOT_FOUND',404);const row=await db.prepare('SELECT * FROM crm_line_connections WHERE id=?').bind(id).first<Connection>();if(!row)fail('NOT_FOUND',404);
 if(Number(r.headers.get('content-length')||0)>524288)fail('BAD_INPUT',413);const raw=await r.text();if(raw.length>524288)fail('BAD_INPUT',413);
 const secret=await decryptSetting(row!.secret_cipher,encryption(env),'line:secret:'+row!.workspace_id);if(!await verifyLineSignature(raw,r.headers.get('x-line-signature')||'',secret))fail('LINE_SIGNATURE',401);
 let body:{destination?:string;events?:Event[]};try{body=JSON.parse(raw);}catch{fail('BAD_INPUT');}
 if(body!.destination!==row!.bot_id||!Array.isArray(body!.events)||body!.events.length>50)fail('BAD_INPUT');
 const now=Date.now();if(!body!.events!.length){await db.prepare('UPDATE crm_line_connections SET verified_at=? WHERE id=?').bind(now,id).run();return {ok:true};}
 if(!row!.enabled)fail('LINE_PAUSED',503);
 const workspace=await db.prepare('SELECT data FROM crm_workspaces WHERE id=?').bind(row!.workspace_id).first<{data:string}>();if(!workspace)fail('NOT_FOUND',404);if((JSON.parse(workspace!.data).sampleMode?1:0)!==row!.sample_mode)fail('LINE_MODE_CHANGED',503);
 for(const event of body!.events!){
  if(!event||event.source?.type!=='user'||!/^U[a-f0-9]{32}$/.test(event.source.userId||''))continue;
  if(!['message','unsend'].includes(event.type||''))continue;
  const eventId=event.webhookEventId,messageId=event.type==='message'?event.message?.id:event.unsend?.messageId;
  if(typeof eventId!=='string'||eventId.length<8||eventId.length>100||typeof messageId!=='string'||!/^[-\w]{1,100}$/.test(messageId)||!Number.isSafeInteger(event.timestamp)||event.timestamp!<0)fail('BAD_INPUT');
  const uid=event.source.userId!,receipt=id+':'+eventId,identity=await fingerprint(id+'|'+row!.sample_mode+'|'+uid),intakeId='LN-'+identity.slice(0,32),threadId=identity;
  const prior=await db.prepare('SELECT applied FROM crm_line_events WHERE id=?').bind(receipt).first<{applied:number}>();if(prior?.applied)continue;
  const sentAt=event.timestamp!,kind=event.message?.type||'unknown';if(event.type==='message'&&(typeof event.message?.text!=='undefined'&&typeof event.message.text!=='string'||(event.message?.text?.length||0)>10000))fail('BAD_INPUT');
  const text=kind==='text'?event.message?.text||'':'';
  const f=emptyIntake();f.campaign=row!.name;
  const proof=db.prepare('INSERT INTO crm_line_events(id,connection_id,created_at) VALUES(?,?,?) ON CONFLICT(id) DO NOTHING').bind(receipt,id,now);
  if(event.type==='unsend'){
   await db.batch([proof,
    db.prepare(`INSERT INTO crm_line_messages(id,connection_id,sample_mode,user_id,message_id,event_id,type,body,withdrawn,sent_at,received_at) SELECT ?,?,?,?,?,?,'unsend','',1,?,? WHERE EXISTS(SELECT 1 FROM crm_line_events WHERE id=? AND applied=0)
     ON CONFLICT(connection_id,sample_mode,message_id) DO UPDATE SET body='',withdrawn=1 WHERE crm_line_messages.user_id=excluded.user_id`).bind(receipt,id,row!.sample_mode,uid,messageId,receipt,sentAt,now,receipt),
    db.prepare('UPDATE crm_intake_items SET version=version+1,updated_at=max(updated_at,?) WHERE id=? AND EXISTS(SELECT 1 FROM crm_line_events WHERE id=? AND applied=0)').bind(now,intakeId,receipt),
    db.prepare('UPDATE crm_line_events SET applied=1 WHERE id=?').bind(receipt)]);continue;
  }
  const tombstone=await db.prepare('SELECT withdrawn FROM crm_line_messages WHERE connection_id=? AND sample_mode=? AND message_id=?').bind(id,row!.sample_mode,messageId).first<{withdrawn:number}>();if(tombstone?.withdrawn){await db.batch([proof,db.prepare('UPDATE crm_line_events SET applied=1 WHERE id=?').bind(receipt)]);continue;}
  await db.batch([proof,
   db.prepare(`INSERT INTO crm_intake_items(id,workspace_id,sample_mode,channel,kind,payload,raw_text,status,created_by,request_id,fingerprint,created_at,updated_at)
    SELECT ?,?,?,'line','line',?,'','pending',?,?,?, ?,? WHERE EXISTS(SELECT 1 FROM crm_line_events WHERE id=? AND applied=0) ON CONFLICT(id) DO NOTHING`).bind(intakeId,row!.workspace_id,row!.sample_mode,JSON.stringify(f),'line:'+id,identity,identity,sentAt,now,receipt),
   db.prepare(`INSERT INTO crm_line_threads(id,connection_id,sample_mode,user_id,intake_id,created_at) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM crm_line_events WHERE id=? AND applied=0) ON CONFLICT(id) DO NOTHING`).bind(threadId,id,row!.sample_mode,uid,intakeId,now,receipt),
   db.prepare(`INSERT INTO crm_line_messages(id,connection_id,sample_mode,intake_id,user_id,message_id,event_id,type,body,sent_at,received_at) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM crm_line_events WHERE id=? AND applied=0) ON CONFLICT(connection_id,sample_mode,message_id) DO NOTHING`).bind(receipt,id,row!.sample_mode,intakeId,uid,messageId,receipt,kind.slice(0,30),text,sentAt,now,receipt),
   db.prepare(`UPDATE crm_intake_items SET version=version+1,updated_at=max(updated_at,?),status=CASE WHEN status='dismissed' THEN 'pending' ELSE status END WHERE id=? AND EXISTS(SELECT 1 FROM crm_line_events WHERE id=? AND applied=0) AND EXISTS(SELECT 1 FROM crm_line_messages WHERE event_id=?)`).bind(now,intakeId,receipt,receipt),
   db.prepare('UPDATE crm_line_connections SET received_at=?,verified_at=coalesce(verified_at,?) WHERE id=?').bind(now,now,id),
   db.prepare('UPDATE crm_line_events SET applied=1 WHERE id=?').bind(receipt)
  ]);
 }
 return {ok:true};
}
export async function lineMessages(db:Database,ctx:IntakeContext,r:Request,intakeId:string){
 const row=await db.prepare('SELECT i.lead_id,i.created_by,w.data FROM crm_intake_items i JOIN crm_workspaces w ON w.id=i.workspace_id WHERE i.id=? AND i.workspace_id=?').bind(intakeId,ctx.workspaceId).first<{lead_id:string|null;created_by:string;data:string}>();if(!row)fail('NOT_FOUND',404);
 if(ctx.actor.role!=='manager'&&(!row!.lead_id||!(JSON.parse(row!.data) as BusinessState).leads.some(l=>l.id===row!.lead_id&&l.owner===ctx.actor.employeeId)))fail('NOT_FOUND',404);
 const before=new URL(r.url).searchParams.get('before')||'~';if(before.length>150)fail('BAD_INPUT');
 const result=(await db.prepare('SELECT id,type,body,withdrawn,sent_at FROM crm_line_messages WHERE intake_id=? AND id<? ORDER BY id DESC LIMIT 51').bind(intakeId,before).all()).results;const more=result.length>50,items=result.slice(0,50);return {messages:items,next:more?items.at(-1)?.id:null};
}
