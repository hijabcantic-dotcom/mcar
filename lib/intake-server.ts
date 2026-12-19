import { reviewFields } from './intake-shared';
import { clientIp } from './client-network';
import type { Database } from './database';
import {applyDeskReview,fail,mutate} from './business';
import {intakeChannels,csvMaxRows,emptyIntake,contactsOf,contactKey,validContact,type IntakeFields,type IntakeChannel,type IntakeItem} from './intake-shared';
import type {Actor,BusinessState,Lead} from './types';

type IntakeRow=Omit<IntakeItem,'payload'|'duplicates'>&{workspace_id:string;sample_mode:number;payload:string;created_by:string;fingerprint:string};
type Work={id:string;revision:number;data:string;last_mutation:string|null};
export type IntakeContext={actor:Actor;workspaceId:string;userId:string};
const hash=async(v:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))),b=>b.toString(16).padStart(2,'0')).join('');
const text=(p:Record<string,unknown>,k:string,max:number)=>{const v=p[k]??'';if(typeof v!=='string'||v.length>max)fail('INTAKE_FIELDS');return String(v).trim();};
const channel=(v:unknown)=>{if(!intakeChannels.includes(v as IntakeChannel))fail('INTAKE_FIELDS');return v as IntakeChannel;};
const operation=(v:unknown)=>{if(typeof v!=='string'||!/^[-\w]{8,80}$/.test(v))fail('BAD_INPUT');return v as string;};
function fields(v:unknown,allowMissingEvidence=false):IntakeFields{if(!v||typeof v!=='object'||Array.isArray(v))fail('INTAKE_FIELDS');const p=v as Record<string,unknown>,f=emptyIntake();for(const k of Object.keys(f) as (keyof IntakeFields)[]){if(k!=='consent'&&k!=='review')f[k]=text(p,k,k==='note'?2000:k==='evidence'?500:k==='name'||k==='model'?80:200);}if(typeof p.consent!=='boolean')fail('INTAKE_FIELDS');f.consent=p.consent===true;if(f.consent&&!f.evidence&&!allowMissingEvidence)fail('CONSENT_EVIDENCE');if(f.phone.length>40||f.line.length>31||f.email.length>200)fail('CONTACT_INVALID');for(const c of contactsOf(f))if(!validContact(c.kind,c.value))fail('CONTACT_INVALID');return f;}
const keys=(f:IntakeFields)=>contactsOf(f).map(c=>contactKey(c.kind,c.value));
function leadKeys(l:Lead){return [...(l.contacts||[]).map(c=>contactKey(c.kind,c.value)),...(l.contactKind?[contactKey(l.contactKind,l.contact)]:[])];}
function duplicateList(f:IntakeFields,leads:Lead[],others:IntakeRow[],self?:string){const k=new Set(keys(f));if(!k.size)return [];return [...leads.filter(l=>leadKeys(l).some(x=>k.has(x))).map(l=>({id:l.id,name:l.name,type:'lead' as const})),...others.filter(r=>r.id!==self&&r.status==='pending'&&keys(JSON.parse(r.payload)).some(x=>k.has(x))).map(r=>({id:r.id,name:JSON.parse(r.payload).name,type:'inquiry' as const}))].slice(0,8);}
const view=(r:IntakeRow,leads:Lead[],others:IntakeRow[])=>({id:r.id,channel:r.channel,kind:r.kind,entry_id:r.entry_id,payload:JSON.parse(r.payload),raw_text:r.raw_text,line_preview:r.line_preview,line_message_type:r.line_message_type,status:r.status,lead_id:r.lead_id,version:r.version,created_at:r.created_at,updated_at:r.updated_at,duplicates:duplicateList(JSON.parse(r.payload),leads,others,r.id)});
async function work(db:Database,id:string){const w=await db.prepare('SELECT id,revision,data,last_mutation FROM crm_workspaces WHERE id=?').bind(id).first<Work>();if(!w)fail('NOT_FOUND',404);return w!;}
const mode=(s:BusinessState)=>s.sampleMode?1:0;
async function rows(db:Database,ws:string,sample:number){return (await db.prepare("SELECT * FROM crm_intake_items WHERE workspace_id=? AND sample_mode=? AND status='pending' ORDER BY created_at DESC LIMIT 1200").bind(ws,sample).all<IntakeRow>()).results;}
function access(ctx:IntakeContext,row:IntakeRow,s:BusinessState){if(ctx.actor.role==='manager')return;if(row.lead_id?s.leads.find(l=>l.id===row.lead_id)?.owner!==ctx.actor.employeeId:row.created_by!==ctx.userId)fail('NOT_FOUND',404);}
const owner=(ctx:IntakeContext)=>{if(ctx.actor.role!=='manager')fail('FORBIDDEN',403);};

export async function publicIntake(db:Database,r:Request,slug:string,p?:Record<string,unknown>){
 if(!/^[a-f0-9]{32}$/.test(slug))fail('NOT_FOUND',404);
 const entry=await db.prepare('SELECT e.*,w.data FROM crm_intake_entries e JOIN crm_workspaces w ON w.id=e.workspace_id WHERE e.slug=? AND e.active=1').bind(slug).first<{id:string;workspace_id:string;name:string;channel:IntakeChannel;model:string;locale:string;sample_mode:number;data:string}>();
 if(!entry)fail('NOT_FOUND',404);const s=JSON.parse(entry!.data) as BusinessState;if(mode(s)!==entry!.sample_mode)fail('NOT_FOUND',404);
 if(r.method==='GET')return {name:entry!.name,channel:entry!.channel,model:entry!.model,locale:entry!.locale,sampleMode:!!entry!.sample_mode};
 if(r.method!=='POST'||!p)fail('NOT_FOUND',404);
 if(text(p!,'website',100))return {ok:true};
 const requestId=operation(p!.requestId),f=fields({...p!.fields as Record<string,unknown>,evidence:'public-form-v1 / '+entry!.id});
 if(!f.name||!contactsOf(f).length||!f.consent)fail('INTAKE_FIELDS');
 // Attribution and consent wording are assigned by this server, never by
 // untrusted form parameters. The public endpoint cannot create billed leads.
 f.campaign=entry!.name;f.adId='';f.formId='';f.evidence='public-form-v1 / '+entry!.id;const raw=f.note;
 const fp=await hash(JSON.stringify(f)),createdBy='public:'+entry!.id;
 const prior=await db.prepare('SELECT fingerprint FROM crm_intake_items WHERE workspace_id=? AND created_by=? AND request_id=?').bind(entry!.workspace_id,createdBy,requestId).first<{fingerprint:string}>();
 if(prior){if(prior.fingerprint!==fp)fail('INTAKE_REQUEST_CONFLICT',409);return {ok:true};}
 const now=Date.now(),ip=await hash(entry!.workspace_id+'|'+new Date(now).toISOString().slice(0,10)+'|'+clientIp(r));
 const result=await db.prepare(`INSERT INTO crm_intake_items(id,workspace_id,entry_id,sample_mode,channel,kind,payload,raw_text,status,created_by,request_id,fingerprint,ip_hash,created_at,updated_at)
 SELECT ?,?,?,?,?, 'form',?,?,'pending',?,?,?,?,?,? WHERE
 (SELECT count(*) FROM crm_intake_items WHERE workspace_id=? AND ip_hash=? AND created_at>?)<5 AND
 (SELECT count(*) FROM crm_intake_items WHERE workspace_id=? AND kind='form' AND created_at>?)<500 AND
 EXISTS(SELECT 1 FROM crm_intake_entries e JOIN crm_workspaces w ON w.id=e.workspace_id WHERE e.id=? AND e.active=1 AND e.sample_mode=CASE WHEN json_extract(w.data,'$.sampleMode')=1 THEN 1 ELSE 0 END)
 ON CONFLICT(workspace_id,created_by,request_id) DO NOTHING`).bind(crypto.randomUUID(),entry!.workspace_id,entry!.id,entry!.sample_mode,entry!.channel,JSON.stringify(f),raw,createdBy,requestId,fp,ip,now,now,entry!.workspace_id,ip,now-600000,entry!.workspace_id,now-86400000,entry!.id).run();
 if(result.meta.changes!==1){const repeated=await db.prepare('SELECT fingerprint FROM crm_intake_items WHERE workspace_id=? AND created_by=? AND request_id=?').bind(entry!.workspace_id,createdBy,requestId).first<{fingerprint:string}>();if(repeated?.fingerprint===fp)return {ok:true};fail('INTAKE_RATE_LIMIT',429);}
 return {ok:true};
}

export async function handleIntake(
 db:Database,ctx:IntakeContext,r:Request,path:string,p:Record<string,unknown>={},
 onAssigned?:(lead:Lead,requestId:string)=>Promise<void>,
){
 const w=await work(db,ctx.workspaceId),s=JSON.parse(w.data) as BusinessState,sample=mode(s),now=Date.now();
 if(path==='intake/entries'){
  owner(ctx);
  if(r.method==='GET')return {entries:(await db.prepare('SELECT id,slug,name,channel,model,locale,active,sample_mode FROM crm_intake_entries WHERE workspace_id=? AND sample_mode=? ORDER BY created_at DESC').bind(w.id,sample).all()).results};
  if(r.method==='POST'){
   const name=text(p,'name',80),ch=channel(p.channel),model=text(p,'model',80),locale=text(p,'locale',2),requestId=operation(p.requestId);if(!name||!['zh','en','th'].includes(locale))fail('INTAKE_FIELDS');
   const prior=await db.prepare('SELECT * FROM crm_intake_entries WHERE workspace_id=? AND request_id=?').bind(w.id,requestId).first<{name:string;channel:string;model:string;locale:string;sample_mode:number}>();
   if(prior){if(prior.name!==name||prior.channel!==ch||prior.model!==model||prior.locale!==locale||prior.sample_mode!==sample)fail('INTAKE_REQUEST_CONFLICT',409);return {entry:prior};}
   const total=await db.prepare('SELECT count(*) n FROM crm_intake_entries WHERE workspace_id=?').bind(w.id).first<{n:number}>();if((total?.n||0)>=100)fail('DATA_LIMIT',413);
   const id=crypto.randomUUID(),slug=crypto.randomUUID().replaceAll('-','');await db.prepare('INSERT INTO crm_intake_entries(id,workspace_id,slug,name,channel,model,locale,sample_mode,created_by,request_id,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(workspace_id,request_id) DO NOTHING').bind(id,w.id,slug,name,ch,model,locale,sample,ctx.userId,requestId,now).run();return {entry:await db.prepare('SELECT * FROM crm_intake_entries WHERE workspace_id=? AND request_id=?').bind(w.id,requestId).first()};
  }
 }
 if(path.startsWith('intake/entries/')&&r.method==='PATCH'){owner(ctx);if(typeof p.active!=='boolean')fail('BAD_INPUT');const result=await db.prepare('UPDATE crm_intake_entries SET active=? WHERE id=? AND workspace_id=? AND sample_mode=?').bind(p.active?1:0,path.slice(15),w.id,sample).run();if(!result.meta.changes)fail('NOT_FOUND',404);return {ok:true};}
 if(path==='intake/items'&&r.method==='GET'){
  const q=new URL(r.url).searchParams,status=q.get('status')||'pending';if(!['pending','converted','dismissed'].includes(status))fail('BAD_INPUT');
  const before=q.get('before')||'',parts=before.split('|'),at=before?Number(parts[0]):Number.MAX_SAFE_INTEGER,id=parts[1]||'~';if(!Number.isSafeInteger(at))fail('BAD_INPUT');
  const own=ctx.actor.role==='manager'?'1=1':"((lead_id IS NULL AND created_by=?) OR lead_id IN(SELECT json_extract(value,'$.id') FROM json_each(?,'$.leads') WHERE json_extract(value,'$.owner')=?))";
  const binds:(string|number|null)[]=[w.id,sample,status];if(ctx.actor.role!=='manager')binds.push(ctx.userId,w.data,ctx.actor.employeeId);binds.push(at,at,id);
  const rs=(await db.prepare(`SELECT *, (SELECT CASE WHEN m.withdrawn=1 THEN '' ELSE m.body END FROM crm_line_messages m WHERE m.intake_id=crm_intake_items.id ORDER BY m.sent_at DESC,m.id DESC LIMIT 1) line_preview,(SELECT CASE WHEN m.withdrawn=1 THEN 'withdrawn' ELSE m.type END FROM crm_line_messages m WHERE m.intake_id=crm_intake_items.id ORDER BY m.sent_at DESC,m.id DESC LIMIT 1) line_message_type FROM crm_intake_items WHERE workspace_id=? AND sample_mode=? AND status=? AND ${own} AND (updated_at<? OR (updated_at=? AND id<?)) ORDER BY updated_at DESC,id DESC LIMIT 51`).bind(...binds).all<IntakeRow>()).results;
  // Duplicate names/IDs are computed only within the viewer's allowed data.
  const all=await rows(db,w.id,sample),visible=ctx.actor.role==='manager'?all:all.filter(x=>x.created_by===ctx.userId),leads=ctx.actor.role==='manager'?s.leads:s.leads.filter(l=>l.owner===ctx.actor.employeeId),more=rs.length>50,list=rs.slice(0,50),last=list.at(-1);
  return {items:list.map(row=>view(row,leads,visible)),next:more&&last?last.updated_at+'|'+last.id:null};
 }
 if(['intake/paste','intake/manual'].includes(path)&&r.method==='POST'){
  const manual=path==='intake/manual';
  const requestId=operation(p.requestId),f=fields(p.fields,!manual||p.captureMode==='review'),ch=channel(p.channel),raw=text(p,'raw',8000);if(!raw&&!f.name&&!contactsOf(f).length)fail('INTAKE_FIELDS');
 if((p.fields as IntakeFields).review!==undefined)f.review=reviewFields((p.fields as IntakeFields).review)||fail('INTAKE_FIELDS');
 const fp=await hash(JSON.stringify({f,ch,raw,sample,...(manual?{kind:'manual'}:{})}));
  const previous=await db.prepare('SELECT * FROM crm_intake_items WHERE workspace_id=? AND created_by=? AND request_id=?').bind(w.id,ctx.userId,requestId).first<IntakeRow>();if(previous){if(previous.fingerprint!==fp)fail('INTAKE_REQUEST_CONFLICT',409);return {id:previous.id};}
  const pending=await db.prepare("SELECT count(*) n FROM crm_intake_items WHERE workspace_id=? AND sample_mode=? AND status='pending'").bind(w.id,sample).first<{n:number}>();if((pending?.n||0)>=1200)fail('DATA_LIMIT',413);
  const id=crypto.randomUUID();await db.prepare("INSERT INTO crm_intake_items(id,workspace_id,sample_mode,channel,kind,payload,raw_text,created_by,request_id,fingerprint,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(workspace_id,created_by,request_id) DO NOTHING").bind(id,w.id,sample,ch,manual?'manual':'paste',JSON.stringify(f),raw,ctx.userId,requestId,fp,now,now).run();return {id:(await db.prepare('SELECT id FROM crm_intake_items WHERE workspace_id=? AND created_by=? AND request_id=?').bind(w.id,ctx.userId,requestId).first<{id:string}>())!.id};
 }
 if((path==='intake/preview'||path==='intake/import')&&r.method==='POST'){
  owner(ctx);if(!Array.isArray(p.rows)||!p.rows.length||p.rows.length>csvMaxRows)fail('CSV_ROWS');const ch=channel(p.channel),all=await rows(db,w.id,sample);
  const prepared=(p.rows as Record<string,unknown>[]).map((row,i)=>({id:crypto.randomUUID(),fields:fields(row.fields),raw:text(row,'raw',8000),i}));
  const seen=new Map<string,number>();const preview=prepared.map(row=>{const d=duplicateList(row.fields,s.leads,all),same=keys(row.fields).map(k=>seen.get(k)).find(v=>v!==undefined);for(const k of keys(row.fields))seen.set(k,row.i);const missing=!row.fields.name||!row.fields.model||!contactsOf(row.fields).length||!row.fields.consent;return {row:row.i+1,fields:row.fields,duplicate:d.length>0||same!==undefined,missing,duplicates:d};});
  if(path==='intake/preview')return {rows:preview};
  const requestId=operation(p.requestId),batch=ctx.userId+':'+requestId,fp=await hash(JSON.stringify({ch,sample,rows:p.rows,skipDuplicates:p.skipDuplicates!==false}));
  const old=await db.prepare('SELECT * FROM crm_intake_batches WHERE id=? AND workspace_id=? AND created_by=?').bind(batch,w.id,ctx.userId).first<{fingerprint:string;summary:string}>();if(old){if(old.fingerprint!==fp)fail('INTAKE_REQUEST_CONFLICT',409);return JSON.parse(old.summary);}
  const chosen=prepared.filter((_,i)=>p.skipDuplicates===false||!preview[i].duplicate);if(all.length+chosen.length>1200)fail('DATA_LIMIT',413);
  const summary={imported:chosen.length,skipped:prepared.length-chosen.length,batchId:requestId};
  const pack=JSON.stringify(chosen.map(row=>({id:row.id,payload:JSON.stringify(row.fields),raw:row.raw,request:requestId+':'+row.i})));
  await db.batch([
   db.prepare('INSERT INTO crm_intake_batches(id,workspace_id,created_by,fingerprint,summary,created_at) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(batch,w.id,ctx.userId,fp,JSON.stringify(summary),now),
   db.prepare(`INSERT INTO crm_intake_items(id,workspace_id,sample_mode,channel,kind,payload,raw_text,created_by,request_id,fingerprint,batch_id,created_at,updated_at)
    SELECT json_extract(value,'$.id'),?,?,?,'csv',json_extract(value,'$.payload'),json_extract(value,'$.raw'),?,json_extract(value,'$.request'),?,?,?,? FROM json_each(?)
    WHERE EXISTS(SELECT 1 FROM crm_intake_batches WHERE id=? AND fingerprint=?) ON CONFLICT(workspace_id,created_by,request_id) DO NOTHING`).bind(w.id,sample,ch,ctx.userId,fp,batch,now,now,pack,batch,fp)
  ]);const saved=await db.prepare('SELECT fingerprint,summary FROM crm_intake_batches WHERE id=?').bind(batch).first<{fingerprint:string;summary:string}>();if(saved?.fingerprint!==fp)fail('INTAKE_REQUEST_CONFLICT',409);return JSON.parse(saved!.summary);
 }
 if(path.startsWith('intake/items/')){
  const parts=path.slice(13).split('/'),row=await db.prepare('SELECT * FROM crm_intake_items WHERE id=? AND workspace_id=? AND sample_mode=?').bind(parts[0],w.id,sample).first<IntakeRow>();if(!row)fail('NOT_FOUND',404);access(ctx,row!,s);
  if(r.method==='PATCH'&&!parts[1]){const f=fields(p.fields,true),status=p.status==='dismissed'?'dismissed':'pending';if(['manual','paste'].includes(row!.kind)&&(p.fields as IntakeFields).review!==undefined)f.review=reviewFields((p.fields as IntakeFields).review)||fail('INTAKE_FIELDS');if(p.version===row!.version-1&&JSON.stringify(f)===row!.payload&&status===row!.status)return {ok:true,version:row!.version};if(row!.status!=='pending')fail('INTAKE_CLOSED',409);if(p.version!==row!.version)fail('CONFLICT',409);const out=await db.prepare("UPDATE crm_intake_items SET payload=?,status=?,version=version+1,updated_at=? WHERE id=? AND workspace_id=? AND version=? AND status='pending'").bind(JSON.stringify(f),status,now,row!.id,w.id,row!.version).run();if(out.meta.changes!==1)fail('CONFLICT',409);return {ok:true,version:row!.version+1};}
  if(r.method==='POST'&&parts[1]==='convert'){
   if(row!.status==='converted')return {leadId:row!.lead_id};if(row!.status!=='pending')fail('INTAKE_CLOSED',409);if(row!.version!==p.version)fail('CONFLICT',409);
   const f=JSON.parse(row!.payload) as IntakeFields;const lineThread=await db.prepare('SELECT user_id FROM crm_line_threads WHERE intake_id=?').bind(row!.id).first<{user_id:string}>();if(!f.name||!f.model||(!contactsOf(f).length&&!lineThread)||!f.consent||!f.evidence)fail('INTAKE_INCOMPLETE');
   const first=contactsOf(f)[0]||{kind:'lineUser' as const,value:lineThread!.user_id},activeDuplicate=s.leads.some(l=>!['lost','delivered'].includes(l.stage)&&leadKeys(l).some(k=>keys(f).includes(k)));if(activeDuplicate)fail('CONTACT_DUPLICATE',409);
   let employeeId:unknown=ctx.actor.role==='sales'?ctx.actor.employeeId:p.employeeId||null;if(employeeId&&!s.employees.some(e=>e.id===employeeId&&e.active))fail('BAD_EMPLOYEE');
   const next=mutate(s,{...ctx.actor,role:'manager'},'new',{name:f.name,model:f.model,source:row!.channel==='line'?'line':['facebook','instagram'].includes(row!.channel)?'facebook':'website',consent:true,contact:first.kind==='line'?first.value.replace(/^@/,''):first.value,contactKind:first.kind,consentEvidence:f.evidence},now,lineThread?{userId:lineThread.user_id}:undefined);
   const lead=next.leads[0];lead.contact=lineThread?.user_id||first.value;lead.contactKind=lineThread?'lineUser':first.kind;lead.contacts=[...contactsOf(f),...(lineThread?[{kind:'lineUser' as const,value:lineThread.user_id}]:[])];lead.consentEvidence=f.evidence;lead.consentAt=now;lead.consentBy=ctx.userId;lead.acquisition='store';lead.intake={id:row!.id,kind:row!.kind,channel:row!.channel,campaign:f.campaign,adId:f.adId,formId:f.formId,raw:row!.raw_text,note:f.note,receivedAt:row!.created_at};
   if(['manual','paste'].includes(row!.kind)&&f.review){
    const review=reviewFields(f.review)||fail('INTAKE_FIELDS');
    applyDeskReview(lead,review,now);
    lead.nextTask=review.next;
    lead.nextFollowUpAt=review.at?Date.parse(review.at+':00+07:00'):null;
   }
   if(employeeId)mutate(next,{...ctx.actor,role:'manager'},'assign',{id:lead.id,employeeId},now);
   const body=JSON.stringify(next);if(body.length>1400000)fail('DATA_LIMIT',413);const mutation=crypto.randomUUID();
   const results=await db.batch([
    db.prepare("UPDATE crm_workspaces SET data=?,revision=revision+1,last_mutation=?,updated_at=? WHERE id=? AND revision=? AND EXISTS(SELECT 1 FROM crm_intake_items WHERE id=? AND workspace_id=? AND status='pending' AND version=?)").bind(body,mutation,now,w.id,w.revision,row!.id,w.id,row!.version),
    db.prepare("UPDATE crm_intake_items SET status='converted',lead_id=?,version=version+1,updated_at=? WHERE id=? AND workspace_id=? AND status='pending' AND EXISTS(SELECT 1 FROM crm_workspaces WHERE id=? AND last_mutation=?)").bind(lead.id,now,row!.id,w.id,w.id,mutation)
   ]);
   if(results[0].meta.changes!==1){const prior=await db.prepare('SELECT status,lead_id FROM crm_intake_items WHERE id=? AND workspace_id=?').bind(row!.id,w.id).first<{status:string;lead_id:string}>();if(prior?.status==='converted')return {leadId:prior.lead_id};fail('CONFLICT',409);}
   if(!sample&&employeeId&&results[1].meta.changes===1){
    try{await onAssigned?.(lead,'intake-convert-'+row!.id);}catch{
     // Conversion has already committed. Delivery is best-effort.
    }
   }
   return {leadId:lead.id};
  }
 }
 return fail('NOT_FOUND',404);
}
