import { getDatabase, type Statement } from './database';
import {currentAccount,accountStatus,requestEmailCode,verifyEmailCode,confirmEmailVerification,logoutAccount,authSettings,saveAuthSettings,startGoogle,finishGoogle,recordGoogleFailure,type AuthEnv} from './account-auth';
import {submitApplication,applicationList,updateApplication,recordFunnelEvent,inquiryApplicationInput} from './recruitment-server';
import {sendNotifyWebhook,type NotifyWebhookEnv} from './inquiry-notify';
import {receiveLine,lineSettings,lineMessages} from './line-service';
import {pauseOutreach,type IntakeItem} from './intake-shared';
import {handleIntake,publicIntake} from './intake-server';
import {backupStatements,listBackups,readBackup,downloadBackup,restoreBusiness} from './pilot-backups';
import { BusinessError, emptyState, fail, mutate, projectState, seedState } from './business';
import { buildShowroomRecognition } from './gamification';
import { aiKeyConfigured } from './ai-client';
import { createAiService } from './ai-service';
import { handlePaddleWebhook, subscriptionForWorkspace } from './billing/service';
import { getPricingConfig, STARTER_AI_DAILY_LIMIT } from './pricing-config';
import { isCueList, deskVocabulary } from './sales-desk';
import { openLead } from './dealer-workflow';
import {mailSettingsView,saveMailSettings,insertInvitationMail,cancelInvitationMail,prepareInvitationMail,prepareTestMail,dispatchMail,receiveMailWebhook,mailSummary,latestInvitationMail,sendPilotApplicationMails,sendLeadAssignedMail} from './mail-service';
import type { Actor,BusinessState,Lead,Locale,SessionState } from './types';

type Member={user_id:string;workspace_id:string;role:'manager'|'sales';employee_id:string|null;name:string;email:string;locale:Locale;active:number};
type Workspace={id:string;name:string;owner_user_id:string;revision:number;data:string;last_mutation:string|null};
type Identity={userId:string;displayName:string;email:string;fullName:string|null};
const bindings=process.env as {CRM_OWNER_EMAIL?:string}&AuthEnv&NotifyWebhookEnv;
const db=()=>getDatabase()||fail('DATABASE_UNAVAILABLE',503);
const json=(data:unknown,status=200,headers:Record<string,string>={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',...headers}});
const sha=async(v:string)=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)))].map(x=>x.toString(16).padStart(2,'0')).join('');
const token=()=>crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','');
const cookie=(r:Request)=>r.headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith('crm_trial_view='))?.slice(15)||'';
const cookieValue=(r:Request,value:string,maxAge:number)=>`crm_trial_view=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${new URL(r.url).protocol==='https:'?'; Secure':''}`;
function secureWrite(r:Request){if(!['POST','PATCH','DELETE'].includes(r.method))return;const origin=r.headers.get('origin');if(!origin||origin!==new URL(r.url).origin)fail('ORIGIN_REJECTED',403);if(!r.headers.get('content-type')?.startsWith('application/json'))fail('BAD_INPUT',415);}
async function input(r:Request,max=16000){if(Number(r.headers.get('content-length')||0)>max)fail('BAD_INPUT',413);const txt=await r.text();if(txt.length>max)fail('BAD_INPUT',413);try{const o=JSON.parse(txt);if(!o||typeof o!=='object'||Array.isArray(o))fail('BAD_INPUT');return o as Record<string,unknown>;}catch(e){if(e instanceof BusinessError)throw e;return fail('BAD_INPUT');}}
async function identity(r:Request){const account=await currentAccount(db(),r);if(!account)fail('UNAUTHENTICATED',401);return account;}
async function memberFor(u:Identity,r:Request,bootstrap=true){let m=await db().prepare('SELECT * FROM crm_members WHERE user_id=?').bind(u.userId).first<Member>();
 if(!m&&bootstrap){const host=new URL(r.url).hostname;const owner=(bindings.CRM_OWNER_EMAIL||(process.env.NODE_ENV==='development'&&['127.0.0.1','localhost'].includes(host)?'seedy@sites.test':'')).toLowerCase();if(owner&&u.email.toLowerCase()===owner){const now=Date.now();await db().batch([
 db().prepare('INSERT INTO crm_workspaces(id,name,owner_user_id,revision,data,created_at,updated_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind('primary','MCar Lead',u.userId,0,JSON.stringify(emptyState()),now,now),
 db().prepare("INSERT INTO crm_members(user_id,workspace_id,role,employee_id,name,email,locale,active,created_at) SELECT ?,'primary','manager',NULL,?,?,'th',1,? FROM crm_workspaces WHERE id='primary' AND owner_user_id=? ON CONFLICT(user_id) DO NOTHING").bind(u.userId,u.displayName,u.email,now,u.userId)]);m=await db().prepare('SELECT * FROM crm_members WHERE user_id=?').bind(u.userId).first<Member>();}}
 if(!m)fail('NOT_A_MEMBER',403);if(!m!.active)fail('MEMBER_DISABLED',403);return m!;}
async function context(r:Request){const u=await identity(r),m=await memberFor(u,r);let actor:Actor={userId:u.userId,name:m.name,role:m.role,employeeId:m.employee_id,realRole:m.role,isTest:false};if(m.role==='manager'&&cookie(r)){const v=await db().prepare('SELECT employee_id FROM crm_trial_views WHERE token_hash=? AND user_id=? AND expires_at>?').bind(await sha(cookie(r)),u.userId,Date.now()).first<{employee_id:string}>();if(v){const w=await workspace(m.workspace_id);const e=(JSON.parse(w.data) as BusinessState).employees.find(e=>e.id===v.employee_id&&e.active);if(e)actor={...actor,name:e.name,role:'sales',employeeId:e.id,isTest:true};}}
 return {u,m,actor,host:new URL(r.url).hostname};}
async function workspace(id:string){const w=await db().prepare('SELECT * FROM crm_workspaces WHERE id=?').bind(id).first<Workspace>();if(!w)fail('NOT_FOUND',404);return w!;}
async function snapshot(ctx:Awaited<ReturnType<typeof context>>):Promise<SessionState>{
 const w=await workspace(ctx.m.workspace_id);
 const fullData=JSON.parse(w.data) as BusinessState;
 const recognition=buildShowroomRecognition(fullData,ctx.actor,Date.now());
 const data=projectState(fullData,ctx.actor);
 const legacy=data.leads.filter(lead=>lead.intake&&!lead.intake.kind);
 if(legacy.length){
  const {results}=await db().prepare(
   'SELECT id,kind,lead_id FROM crm_intake_items WHERE workspace_id=? AND id IN (SELECT value FROM json_each(?))'
  ).bind(w.id,JSON.stringify(legacy.map(lead=>lead.intake!.id))).all<{id:string;kind:IntakeItem['kind'];lead_id:string|null}>();
  const byId=new Map(results.map(row=>[row.id,row]));
  for(const lead of legacy){
   const row=byId.get(lead.intake!.id);
   if(row?.lead_id===lead.id)lead.intake!.kind=row.kind;
  }
 }
 return {revision:w.revision,workspace:{id:w.id,name:w.name==='Siam Lead'?'MCar Lead':w.name},viewer:{...ctx.actor,locale:ctx.m.locale,email:ctx.u.email,isPlatformAdmin:await isPlatformAdmin(ctx)},data,recognition,aiEnabled:aiKeyConfigured()||fullData.sampleMode===true,subscription:await subscriptionForWorkspace(db(),w.id)};
}
function manager(ctx:Awaited<ReturnType<typeof context>>){if(ctx.actor.role!=='manager')fail('FORBIDDEN',403);}
async function isPlatformAdmin(ctx:Awaited<ReturnType<typeof context>>){
 if(ctx.m.role!=='manager'||ctx.actor.isTest)return false;
 const email=ctx.u.email.trim().toLowerCase(),ownerEmail=bindings.CRM_OWNER_EMAIL?.trim().toLowerCase();
 const hostDevelopment=process.env.NODE_ENV==='development'&&['localhost','127.0.0.1'].includes(ctx.host);
 if(ownerEmail&&email===ownerEmail||hostDevelopment&&email==='seedy@sites.test')return true;
 const primary=await db().prepare("SELECT owner_user_id FROM crm_workspaces WHERE id='primary'").first<{owner_user_id:string}>();
 return ctx.m.workspace_id==='primary'&&primary?.owner_user_id===ctx.u.userId;
}
async function platformAdmin(ctx:Awaited<ReturnType<typeof context>>){if(!await isPlatformAdmin(ctx))fail('FORBIDDEN',403);}
const aiLocale=(value:unknown):value is Locale=>value==='th'||value==='zh'||value==='en';
const aiRoutes=['ai/sales-plan','ai/follow-draft','ai/lead-summary','ai/daily-brief'];
async function aiInput(r:Request,max=1024){
 if(r.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')fail('BAD_INPUT',415);
 if(Number(r.headers.get('content-length')||0)>max)fail('BAD_INPUT',413);
 if(!r.body)fail('BAD_INPUT');
 const reader=r.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
 let size=0,body='';
 try{
  for(;;){
   const {done,value}=await reader.read();
   if(done)break;
   size+=value.byteLength;
   if(size>max){void reader.cancel().catch(()=>{});fail('BAD_INPUT',413);}
   body+=decoder.decode(value,{stream:true});
  }
  const payload:unknown=JSON.parse(body+decoder.decode());
  if(!payload||typeof payload!=='object'||Array.isArray(payload))fail('BAD_INPUT');
  return payload as Record<string,unknown>;
 }catch(error){
  if(error instanceof BusinessError)throw error;
  return fail('BAD_INPUT');
 }finally{reader.releaseLock();}
}

async function aiRoute(r:Request,path:string,ctx:Awaited<ReturnType<typeof context>>){
 const draft=path==='ai/follow-draft',daily=path==='ai/daily-brief',cacheOnly=r.method==='GET';
 if(path==='ai/sales-plan'){
  if(ctx.actor.isTest)fail('READ_ONLY_VIEW',403);
  const body=await aiInput(r,2048),signals=body.signals,trace=body.trace;
  if(Object.keys(body).some(k=>k!=='signals'&&k!=='trace')||!Array.isArray(signals)||signals.length<1||signals.length>10||
    !signals.every(isCueList)||!Array.isArray(trace)||trace.length>36||trace.some(x=>!deskVocabulary.includes(x))||
    (signals.length!==1&&trace.length>0))fail('BAD_INPUT');
  const w=await workspace(ctx.m.workspace_id);
  const sub=await subscriptionForWorkspace(db(),w.id);
  const service=createAiService({db:db(),workspaceId:w.id,data:JSON.parse(w.data),locale:ctx.m.locale,
   dailyLimitOverride:sub?.plan==='starter'?STARTER_AI_DAILY_LIMIT:undefined});
  return json(await service.salesPlan(signals,trace));
 }
 if(!draft)manager(ctx);
 const query=new URL(r.url).searchParams;
 if(cacheOnly&&([...query.keys()].some(key=>key!=='locale')||query.getAll('locale').length>1))fail('BAD_INPUT');
 const payload=cacheOnly?Object.fromEntries(query):await aiInput(r);
 const allowed=draft?['leadId','targetLang','politeParticle','refresh']:daily?['locale','refresh']:['leadId','locale','refresh'];
 const {leadId,targetLang,politeParticle,locale,refresh}=payload;
 if(Object.keys(payload).some(key=>!allowed.includes(key))||
  (!daily&&(typeof leadId!=='string'||!leadId.trim()||leadId.trim()!==leadId||leadId.length>128||/[\x00-\x1f\x7f]/.test(leadId)))||
  (targetLang!==undefined&&!aiLocale(targetLang))||(locale!==undefined&&!aiLocale(locale))||
  (politeParticle!==undefined&&politeParticle!=='khrap'&&politeParticle!=='kha')||
  (refresh!==undefined&&typeof refresh!=='boolean'))fail('BAD_INPUT');
 const w=await workspace(ctx.m.workspace_id),data=JSON.parse(w.data) as BusinessState;
 const uiLang=r.headers.get('accept-language');
 const aiSubscription=await subscriptionForWorkspace(db(),w.id),planLimit=aiSubscription&&!aiSubscription.readOnly&&aiSubscription.plan==='starter'?STARTER_AI_DAILY_LIMIT:undefined;
 const service=createAiService({db:db(),workspaceId:w.id,data,locale:draft&&aiLocale(uiLang)?uiLang:ctx.m.locale,
  actorNames:[ctx.actor.name,ctx.m.name,ctx.u.displayName,ctx.u.fullName??''],dailyLimitOverride:planLimit});
 if(daily)return json(await service.dailyBrief({locale,refresh},cacheOnly));
 const lead=data.leads.find(l=>l.id===leadId);
 if(!lead||ctx.actor.role==='sales'&&(!ctx.actor.employeeId||lead.owner!==ctx.actor.employeeId))fail('NOT_FOUND',404);
 if((draft&&!openLead(lead))||pauseOutreach(lead))fail('LEAD_CLOSED',409);
 return json(draft
  ?await service.followDraft(lead,{leadId:lead.id,targetLang,politeParticle,refresh})
  :await service.leadSummary(lead,{leadId:lead.id,locale,refresh}));
}
async function save(ctx:Awaited<ReturnType<typeof context>>,w:Workspace,data:BusinessState,requestId:string,extra:(mutation:string)=>Statement[]=()=>[]){
 const body=JSON.stringify(data);if(body.length>1400000)fail('DATA_LIMIT',413);const mutation=crypto.randomUUID();const req=ctx.u.userId+':'+requestId;
 const ex=typeof extra==='function'?extra(mutation):[];
 const result=await db().batch([
 db().prepare('UPDATE crm_workspaces SET data=?,revision=revision+1,last_mutation=?,updated_at=? WHERE id=? AND revision=? AND NOT EXISTS(SELECT 1 FROM crm_mutation_receipts WHERE id=?)').bind(body,mutation,Date.now(),w.id,w.revision,req),
 ...ex,
 db().prepare('INSERT INTO crm_mutation_receipts(id,user_id,revision,created_at) SELECT ?,?,revision,? FROM crm_workspaces WHERE id=? AND last_mutation=?').bind(req,ctx.u.userId,Date.now(),w.id,mutation)]);
 if(result[0].meta.changes!==1)fail('CONFLICT',409);
}
async function notifyLeadAssignment(ctx:Awaited<ReturnType<typeof context>>,lead:Lead,requestId:string){
 try{
  const database=db(),workspaceId=ctx.m.workspace_id;
  const member=await database.prepare('SELECT user_id, name, email, locale FROM crm_members WHERE workspace_id=? AND employee_id=? AND active=1')
   .bind(workspaceId,lead.owner).first<Pick<Member,'user_id'|'name'|'email'|'locale'>>();
  if(!member?.email||member.user_id===ctx.u.userId)return;
  await sendLeadAssignedMail(database,bindings,{
   workspaceId,toEmail:member.email,salesName:member.name,locale:member.locale,leadId:lead.id,
   customerName:lead.name,model:lead.model,source:lead.source,assignedBy:ctx.actor.name,requestId,
  });
 }catch{
  // Assignment has already committed. Delivery is best-effort.
 }
}
type Invitation={id:string;workspace_id:string;token_hash:string;email:string;name:string;employee_id:string;expires_at:number;used_by:string|null;revoked:number;locale:Locale;request_id:string|null};
type RoleInvitation=Invitation&{role?:'manager'|'sales'|null};
const inviteSchemaChecks=new WeakMap<object,Promise<void>>();
async function ensureInviteSchema(database:ReturnType<typeof db>){
 const key=database as object,existing=inviteSchemaChecks.get(key);if(existing)return existing;
 const check=(async()=>{
  const columns=await database.prepare('PRAGMA table_info(crm_invites)').all<{name:string}>();
  if(columns.results.some(column=>column.name==='role'))return;
  try{await database.prepare("ALTER TABLE crm_invites ADD COLUMN role TEXT NOT NULL DEFAULT 'sales'").run();}
  catch(error){const latest=await database.prepare('PRAGMA table_info(crm_invites)').all<{name:string}>();if(!latest.results.some(column=>column.name==='role'))throw error;}
 })();inviteSchemaChecks.set(key,check);
 try{await check;}catch(error){inviteSchemaChecks.delete(key);throw error;}
}
const activeEmployeeSql="EXISTS(SELECT 1 FROM crm_workspaces w,json_each(w.data,'$.employees') e WHERE w.id=crm_invites.workspace_id AND json_extract(e.value,'$.id')=crm_invites.employee_id AND json_extract(e.value,'$.active')=1)";
function invitationResult(inv:Invitation,r:Request){
 const url=new URL('/',r.url);url.searchParams.set('join','1');url.searchParams.set('lang',inv.locale||'en');
 return {id:inv.id,url:url.href,email:inv.email,employeeId:inv.employee_id,expiresAt:inv.expires_at,used:!!inv.used_by,revoked:!!inv.revoked};
}
async function createInvitation(ctx:Awaited<ReturnType<typeof context>>,r:Request,p:Record<string,unknown>){
 const email=typeof p.email==='string'?p.email.trim().toLowerCase():'';
 const requestedName=typeof p.name==='string'?p.name.trim():'';
 const locale=(p.locale||'th') as Locale;
 const requestId=p.requestId===undefined?crypto.randomUUID():p.requestId;
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||requestedName.length>80||!['en','zh','th'].includes(locale)||typeof requestId!=='string'||!/^[-\w]{8,80}$/.test(requestId))fail('BAD_INPUT');
 const prior=await db().prepare('SELECT * FROM crm_invites WHERE workspace_id=? AND request_id=?').bind(ctx.m.workspace_id,requestId).first<Invitation>();
 if(prior){if(prior.email!==email)fail('BAD_INPUT');return invitationResult(prior,r);}
 const account=await db().prepare('SELECT * FROM crm_members WHERE lower(email)=?').bind(email).first<Member>();
 if(account)fail(account.workspace_id===ctx.m.workspace_id&&!account.active?'TARGET_DISABLED':'ACCOUNT_EXISTS',409);
 const previous=await db().prepare('SELECT * FROM crm_invites WHERE workspace_id=? AND lower(email)=? AND used_by IS NULL ORDER BY revoked ASC,created_at DESC LIMIT 1').bind(ctx.m.workspace_id,email).first<Invitation>();
 if(previous&&!previous.revoked&&previous.expires_at>Date.now()&&!p.renew){
  if(p.employeeId&&p.employeeId!==previous.employee_id)fail('INVITE_PENDING',409);
  return invitationResult(previous,r);
 }
 const w=await workspace(ctx.m.workspace_id),s=JSON.parse(w.data) as BusinessState;
 const employeeId=p.employeeId||previous?.employee_id;
 let employee=s.employees.find(e=>e.id===employeeId&&e.active);
 if(employeeId&&!employee)fail('BAD_EMPLOYEE');
 const sub=await subscriptionForWorkspace(db(),w.id);
 if(!employee&&sub&&!sub.readOnly&&sub.maxSalesStaff!==null&&s.employees.filter(item=>item.active).length>=sub.maxSalesStaff)fail('PLAN_SEAT_LIMIT',403);
 const name=requestedName||employee?.name||previous?.name||email.split('@')[0].slice(0,80);
 if(!employee){employee={id:'sales-'+crypto.randomUUID().slice(0,8),name,thai:'',active:true};s.employees.push(employee);}
 const linked=await db().prepare('SELECT user_id FROM crm_members WHERE workspace_id=? AND employee_id=?').bind(w.id,employee.id).first();
 if(linked)fail('EMPLOYEE_LINKED',409);
 const pendingProfile=await db().prepare('SELECT email FROM crm_invites WHERE workspace_id=? AND employee_id=? AND lower(email)<>? AND used_by IS NULL AND revoked=0 AND expires_at>?').bind(w.id,employee.id,email,Date.now()).first();
 if(pendingProfile)fail('PROFILE_INVITED',409);
 const now=Date.now(),id=crypto.randomUUID(),hash=await sha(token()),expires=now+7*86400000;
 s.audit.unshift({id:crypto.randomUUID(),at:now,actor:ctx.actor.name,key:previous?'inviteRenewed':'inviteCreated',values:{email,actorUserId:ctx.u.userId}});
 await save(ctx,w,s,'invite-'+requestId,mutation=>[
  db().prepare('UPDATE crm_invites SET revoked=1 WHERE workspace_id=? AND lower(email)=? AND used_by IS NULL AND EXISTS(SELECT 1 FROM crm_workspaces WHERE id=? AND last_mutation=?)').bind(w.id,email,w.id,mutation),
  db().prepare('INSERT INTO crm_invites(id,workspace_id,token_hash,email,name,employee_id,expires_at,used_by,revoked,created_at,request_id,locale) SELECT ?,?,?,?,?,?,?,NULL,0,?,?,? FROM crm_workspaces WHERE id=? AND last_mutation=?').bind(id,w.id,hash,email,name,employee!.id,expires,now,requestId,locale,w.id,mutation),
  cancelInvitationMail(db(),w.id,email,mutation),insertInvitationMail(db(),id,w.id,mutation,now)
 ]);
 return invitationResult({id,workspace_id:w.id,token_hash:hash,email,name,employee_id:employee.id,expires_at:expires,used_by:null,revoked:0,locale,request_id:requestId},r);
}
async function joinInvitation(u:Identity,p:Record<string,unknown>){
 const existing=await db().prepare('SELECT * FROM crm_members WHERE user_id=?').bind(u.userId).first<Member>();
 if(existing){if(!existing.active)fail('MEMBER_DISABLED',403);return {ok:true};}
 const email=u.email.trim().toLowerCase();
 const duplicate=await db().prepare('SELECT user_id FROM crm_members WHERE lower(email)=?').bind(email).first();
 if(duplicate)fail('ACCOUNT_EXISTS',409);
 let invitation:RoleInvitation|null;
 if(p.token!==undefined&&p.token!==null){
  if(typeof p.token!=='string'||!/^([a-f0-9]{64})$/.test(p.token))fail('INVITE_INVALID');
  invitation=await db().prepare('SELECT * FROM crm_invites WHERE token_hash=?').bind(await sha(p.token)).first<RoleInvitation>();
  if(invitation&&invitation.email.toLowerCase()!==email)fail('INVITE_EMAIL',403);
 }else{
  invitation=await db().prepare('SELECT * FROM crm_invites WHERE lower(email)=? AND used_by IS NULL AND revoked=0 ORDER BY created_at DESC LIMIT 1').bind(email).first<RoleInvitation>();
 }
 if(!invitation||invitation.revoked||invitation.used_by)fail('INVITE_INVALID');
 if(invitation.expires_at<=Date.now())fail('INVITE_EXPIRED');
 const w=await workspace(invitation.workspace_id),state=JSON.parse(w.data) as BusinessState;
 const role=invitation.role==='manager'?'manager':'sales';
 if(role==='sales'&&!state.employees.some(e=>e.id===invitation.employee_id&&e.active))fail('MEMBER_DISABLED',403);
 const locale=(['en','zh','th'].includes(String(p.locale))?p.locale:invitation.locale||'en') as Locale;
 const now=Date.now(),mutation=crypto.randomUUID();
 state.audit.unshift({id:crypto.randomUUID(),at:now,actor:invitation.name,key:'memberJoined',values:{email,actorUserId:u.userId}});
 const body=JSON.stringify(state);if(body.length>1400000)fail('DATA_LIMIT',413);
 const employeeCheck=role==='sales'?' AND '+activeEmployeeSql:'';
 const duplicateCheck=role==='sales'?'(m.employee_id=crm_invites.employee_id OR lower(m.email)=?)':'lower(m.email)=?';
 await db().batch([
  db().prepare("UPDATE crm_workspaces SET data=?,revision=revision+1,last_mutation=?,updated_at=?,owner_user_id=CASE WHEN ?='manager' AND owner_user_id LIKE 'pending:%' THEN ? ELSE owner_user_id END WHERE id=? AND revision=? AND EXISTS(SELECT 1 FROM crm_invites WHERE id=? AND used_by IS NULL AND revoked=0 AND expires_at>? AND NOT EXISTS(SELECT 1 FROM crm_members m WHERE m.workspace_id=crm_invites.workspace_id AND "+duplicateCheck+")"+employeeCheck+")").bind(body,mutation,now,role,u.userId,w.id,w.revision,invitation.id,now,email),
  db().prepare('UPDATE crm_invites SET used_by=? WHERE id=? AND used_by IS NULL AND revoked=0 AND expires_at>? AND EXISTS(SELECT 1 FROM crm_workspaces WHERE id=? AND last_mutation=?)').bind(u.userId,invitation.id,now,w.id,mutation),
  db().prepare("INSERT INTO crm_members(user_id,workspace_id,role,employee_id,name,email,locale,active,created_at) SELECT ?,workspace_id,?,CASE WHEN ?='manager' THEN NULL ELSE employee_id END,name,?,?,1,? FROM crm_invites WHERE id=? AND used_by=? AND revoked=0 AND EXISTS(SELECT 1 FROM crm_workspaces WHERE id=? AND last_mutation=?) ON CONFLICT(user_id) DO NOTHING").bind(u.userId,role,role,email,locale,now,invitation.id,u.userId,w.id,mutation)
 ]);
 const member=await db().prepare('SELECT * FROM crm_members WHERE user_id=?').bind(u.userId).first<Member>();
 if(!member){const latest=await db().prepare('SELECT * FROM crm_invites WHERE id=?').bind(invitation.id).first<Invitation>();if(!latest||latest.revoked||latest.used_by)fail('INVITE_INVALID');if(latest.expires_at<=Date.now())fail('INVITE_EXPIRED');fail('CONFLICT',409);}
 if(member.workspace_id!==invitation.workspace_id||member.role!==role||role==='sales'&&member.employee_id!==invitation.employee_id)fail('INVITE_INVALID');
 if(!member.active)fail('MEMBER_DISABLED',403);
 return {ok:true};
}
async function withInvitationMail(result:ReturnType<typeof invitationResult>,workspaceId:string){
 try{
  if(result.revoked||result.used)return {...result,mail:mailSummary(await latestInvitationMail(db(),result.id))};
  const job=await prepareInvitationMail(db(),workspaceId,result.id);
  return {...result,mail:mailSummary(await dispatchMail(db(),bindings,job.id))};
 }catch(e){return {...result,mail:{status:'failed',code:e instanceof BusinessError?e.code:'MAIL_STATUS_UNAVAILABLE',id:null,nextAttemptAt:0,updatedAt:Date.now()}};}
}
function workspaceState(sampleMode:boolean,seedSampleLeads:boolean,cplBilling:boolean,now:number):BusinessState{
 if(sampleMode){const state=seedSampleLeads?seedState(now):emptyState();return {...state,features:{cplBilling}};}
 return {sampleMode:false,pricing:{subscription:0,leadPrice:0,confirmed:true},features:{cplBilling},employees:[],leads:[],appointments:[],invoices:[],audit:[{id:crypto.randomUUID(),at:now,actor:'Platform Admin',key:'workspaceCreated'}]};
}
async function createManagerInvitation(r:Request,workspaceId:string,name:string,email:string,locale:Locale,requestId:string){
 const database=db(),now=Date.now(),id=crypto.randomUUID(),hash=await sha(token()),expires=now+14*86400000,mutation=crypto.randomUUID();
 const batch=await database.batch([
  database.prepare("UPDATE crm_workspaces SET last_mutation=?,updated_at=? WHERE id=? AND NOT EXISTS(SELECT 1 FROM crm_members WHERE workspace_id=? AND role='manager' AND active=1)").bind(mutation,now,workspaceId,workspaceId),
  database.prepare("UPDATE crm_invites SET revoked=1 WHERE workspace_id=? AND role='manager' AND used_by IS NULL AND revoked=0 AND EXISTS(SELECT 1 FROM crm_workspaces WHERE id=? AND last_mutation=?)").bind(workspaceId,workspaceId,mutation),
  database.prepare("UPDATE crm_mail_jobs SET status='cancelled',updated_at=? WHERE invitation_id IN(SELECT id FROM crm_invites WHERE workspace_id=? AND role='manager' AND used_by IS NULL) AND status IN('pending','unconfigured','sending','failed','retry','unknown','review') AND EXISTS(SELECT 1 FROM crm_workspaces WHERE id=? AND last_mutation=?)").bind(now,workspaceId,workspaceId,mutation),
  database.prepare("INSERT INTO crm_invites(id,workspace_id,token_hash,email,name,employee_id,role,expires_at,used_by,revoked,created_at,request_id,locale) SELECT ?,?,?,?,?,'','manager',?,NULL,0,?,?,? WHERE EXISTS(SELECT 1 FROM crm_workspaces WHERE id=? AND last_mutation=?)").bind(id,workspaceId,hash,email,name,expires,now,requestId,locale,workspaceId,mutation),
  insertInvitationMail(database,id,workspaceId,mutation,now),
 ]);
 if(batch[0].meta.changes!==1)fail('MANAGER_EXISTS',409);
 const invite:Invitation={id,workspace_id:workspaceId,token_hash:hash,email,name,employee_id:'',expires_at:expires,used_by:null,revoked:0,locale,request_id:requestId};
 return withInvitationMail(invitationResult(invite,r),workspaceId);
}
export async function handle(r:Request,path:string,afterResponse:(task:()=>Promise<unknown>)=>void=(task)=>{void task();}){try{
 if(path.startsWith('line/webhook/')&&r.method==='POST')return json(await receiveLine(db(),bindings,r,path.slice(13)));
 if(path==='mail/webhook'&&r.method==='POST')return json(await receiveMailWebhook(db(),bindings,r));
 if(path==='paddle/webhook'&&r.method==='POST'){
  const raw=await r.text();if(raw.length>256000)return json({error:'PADDLE_EVENT_INVALID'},413);
  try{return json({ok:true,...await handlePaddleWebhook(db(),raw,r.headers.get('Paddle-Signature'))});}
  catch(error){const status=typeof error==='object'&&error&&'status' in error?Number(error.status):400;const code=typeof error==='object'&&error&&'code' in error?String(error.code):'PADDLE_EVENT_INVALID';return json({error:code},status);}
 }
 if(path==='health'&&r.method==='GET'){await db().prepare('SELECT id FROM crm_workspaces LIMIT 1').first();return json({ok:true,database:'libSQL'});}
 if(path==='billing/checkout-config'&&r.method==='GET'){
  const config=getPricingConfig(),tokenValue=process.env.PADDLE_CLIENT_TOKEN?.trim()||'',prices={starter:{monthly:config.plans.starter.paddlePriceIdMonthly,annual:config.plans.starter.paddlePriceIdAnnual},pro:{monthly:config.plans.pro.paddlePriceIdMonthly,annual:config.plans.pro.paddlePriceIdAnnual}};
  const enabled=!!tokenValue&&Object.values(prices).some(p=>!!(p.monthly||p.annual));let viewer:Record<string,unknown>|undefined;
  try{const account=await currentAccount(db(),r);if(account){const member=await db().prepare("SELECT workspace_id,name,role,active FROM crm_members WHERE user_id=?").bind(account.userId).first<{workspace_id:string;name:string;role:string;active:number}>();if(member?.active&&member.role==='manager'){const w=await workspace(member.workspace_id);viewer={workspaceId:w.id,workspaceName:w.name==='Siam Lead'?'MCar Lead':w.name,email:account.email,isManager:true};}}}catch{/* Public checkout config remains usable for visitors. */}
  return json({enabled,env:process.env.PADDLE_ENV==='live'?'live':'sandbox',...(enabled?{token:tokenValue,prices}:{}),...(viewer?{viewer}:{})});
 }
 secureWrite(r);
 if(path==='recruit/events'&&r.method==='POST')return json(await recordFunnelEvent(db(),await input(r,2048)));
 if((path==='recruit/applications'||path==='recruit/inquiry')&&r.method==='POST'){
  const database=db(), inquiry=path==='recruit/inquiry';
  const payload=await input(r,inquiry?8192:12000);
  const result=await submitApplication(database,r,inquiry?inquiryApplicationInput(payload):payload,bindings.CRM_MAIL_SETTINGS_KEY||'');
  if(result.created){
   const application=result.application;
   afterResponse(()=>sendNotifyWebhook(bindings,{...application,type:inquiry?'web_inquiry':'pilot_application'}));
   await sendPilotApplicationMails(database,bindings,application).catch(()=>{});
  }
  return json({id:result.id,received:true});
 }
 if(path.startsWith('intake/public/')){
  if(r.method==='POST'){const entry=await db().prepare('SELECT workspace_id FROM crm_intake_entries WHERE slug=? AND active=1').bind(path.slice(14)).first<{workspace_id:string}>();if(entry&&(await subscriptionForWorkspace(db(),entry.workspace_id))?.readOnly)fail('SUBSCRIPTION_READ_ONLY',403);}
  return json(await publicIntake(db(),r,path.slice(14),r.method==='POST'?await input(r):undefined));
 }
 if(path==='auth/config'&&r.method==='GET')return json(await authSettings(db(),bindings,true));
 if(path==='auth/me'&&r.method==='GET')return json(await accountStatus(db(),r));
 if(path==='auth/email'&&r.method==='POST')return json(await requestEmailCode(db(),bindings,r,await input(r)));
 if(path==='auth/verify'&&r.method==='POST'){const result=await verifyEmailCode(db(),bindings,r,await input(r));return json({ok:true,email:result.email},200,{'Set-Cookie':result.cookie});}
 if(path==='auth/verification-status'&&r.method==='POST')return json(await confirmEmailVerification(db(),bindings,r,await input(r)));
 if(path==='auth/logout'&&r.method==='POST')return json({ok:true,legacy:false},200,{'Set-Cookie':await logoutAccount(db(),r)});
 if(path==='auth/google/start'&&r.method==='GET')return await startGoogle(db(),bindings,r);
 if(path==='auth/google/callback'&&r.method==='GET'){
  try{return await finishGoogle(db(),bindings,r);}catch(e){
   const diagnostic=await recordGoogleFailure(db(),r,e);
   const error=e instanceof BusinessError&&['GOOGLE_EMAIL_VERIFY','GOOGLE_NOT_CONFIGURED','AUTH_RATE_LIMIT'].includes(e.code)?e.code:['STATE_USED','STATE_EXPIRED','TOKEN_INVALID_GRANT'].includes(diagnostic.reason)?'GOOGLE_RESTART':['BROWSER_STATE_MISSING','STATE_MISMATCH','ORIGIN_MISMATCH'].includes(diagnostic.reason)?'GOOGLE_BROWSER_STATE':diagnostic.reason==='ACCESS_DENIED'?'GOOGLE_CANCELLED':['TOKEN_NETWORK','ERR_JWKS_TIMEOUT'].includes(diagnostic.reason)?'GOOGLE_CONNECTION':'GOOGLE_AUTH_FAILED';
   const q=new URLSearchParams({error});if(diagnostic.reference)q.set('reference',diagnostic.reference);if(diagnostic.locale)q.set('lang',diagnostic.locale);
   return new Response(null,{status:303,headers:{Location:'/login?'+q,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
  }
 }
 if((path==='session'||path==='state')&&r.method==='GET'){const ctx=await context(r);return json(await snapshot(ctx));}
 if(path==='join'&&r.method==='POST'){await ensureInviteSchema(db());return json(await joinInvitation(await identity(r),await input(r)));}
 const ctx=await context(r);
 const subscription=await subscriptionForWorkspace(db(),ctx.m.workspace_id);
 if(subscription?.readOnly&&(['mutate','invites','workspace','intake','pilot/restore','pilot/backups'].some(prefix=>path===prefix||path.startsWith(prefix+'/'))||aiRoutes.includes(path))&&['POST','PATCH','DELETE'].includes(r.method))fail('SUBSCRIPTION_READ_ONLY',403);
 if((r.method==='POST'&&aiRoutes.includes(path))||(r.method==='GET'&&path==='ai/daily-brief'))return await aiRoute(r,path,ctx);
 if(ctx.actor.isTest&&['POST','PATCH','DELETE'].includes(r.method)&&!(path==='trial-view'&&r.method==='DELETE'))fail('READ_ONLY_VIEW',403);
 if(path==='recruit/applications'&&r.method==='GET'){await platformAdmin(ctx);return json(await applicationList(db()));}
 if(path.startsWith('recruit/applications/')&&r.method==='PATCH'){await platformAdmin(ctx);return json(await updateApplication(db(),path.slice('recruit/applications/'.length),await input(r)));}
 if(path==='admin/workspaces'&&['GET','POST'].includes(r.method)){
  await platformAdmin(ctx);await ensureInviteSchema(db());
  if(r.method==='GET'){
   const [rows,members,invites]=await Promise.all([
    db().prepare('SELECT * FROM crm_workspaces ORDER BY CASE WHEN id=\'primary\' THEN 0 ELSE 1 END,created_at DESC').all<Workspace&{created_at:number;updated_at:number}>(),
    db().prepare('SELECT user_id,workspace_id,name,email,role,active FROM crm_members ORDER BY created_at DESC').all<Member&{user_id:string}>(),
    db().prepare("SELECT i.*, (SELECT j.status FROM crm_mail_jobs j WHERE j.invitation_id=i.id ORDER BY j.created_at DESC,j.id DESC LIMIT 1) AS mail_status FROM crm_invites i WHERE i.role='manager' ORDER BY i.created_at DESC").all<RoleInvitation&{mail_status:string|null}>(),
   ]);
   const result=await Promise.all(rows.results.map(async w=>{const data=JSON.parse(w.data) as BusinessState,managerMember=members.results.find(m=>m.workspace_id===w.id&&m.role==='manager'&&m.active===1),latest=invites.results.find(i=>i.workspace_id===w.id);let managerInfo:Record<string,unknown>|null=null;
    if(managerMember)managerInfo={status:'active',name:managerMember.name,email:managerMember.email,userId:managerMember.user_id};
    else if(latest)managerInfo={status:latest.revoked?'revoked':latest.used_by?'joined':latest.expires_at<=Date.now()?'expired':'pending',inviteId:latest.id,email:latest.email,name:latest.name,mailStatus:latest.mail_status};
    return {id:w.id,name:w.name==='Siam Lead'?'MCar Lead':w.name,sampleMode:data.sampleMode,cplBilling:data.features?.cplBilling===true,createdAt:w.created_at,updatedAt:w.updated_at,leadCount:data.leads.length,activeEmployeeCount:data.employees.filter(e=>e.active).length,memberCount:members.results.filter(m=>m.workspace_id===w.id).length,manager:managerInfo,subscription:await subscriptionForWorkspace(db(),w.id)};
   }));return json({workspaces:result});
  }
  const p=await input(r),requestId=p.requestId,name=typeof p.name==='string'?p.name.trim():'',managerName=typeof p.managerName==='string'?p.managerName.trim():'',email=typeof p.managerEmail==='string'?p.managerEmail.trim().toLowerCase():'';
  const locale=(p.locale??'th') as Locale,sampleMode=p.sampleMode===undefined?true:p.sampleMode,seedSamples=p.seedSampleLeads===undefined?true:p.seedSampleLeads,cpl=p.cplBilling===true;
  if(typeof requestId!=='string'||!/^[-\w]{8,80}$/.test(requestId)||!name||name.length>80||!managerName||managerName.length>80||!/^\S+@\S+\.\S+$/.test(email)||email.length>254||!['th','en','zh'].includes(locale)||typeof sampleMode!=='boolean'||typeof seedSamples!=='boolean')fail('BAD_INPUT');
  const prior=await db().prepare("SELECT i.*,w.name AS workspace_name FROM crm_invites i JOIN crm_workspaces w ON w.id=i.workspace_id WHERE i.request_id=? AND i.role='manager' ORDER BY i.created_at DESC LIMIT 1").bind(requestId).first<RoleInvitation&{workspace_name:string}>();
  if(prior){if(prior.email!==email)fail('BAD_INPUT');const result=await withInvitationMail(invitationResult(prior,r),prior.workspace_id);return json({workspace:{id:prior.workspace_id,name:prior.workspace_name},invite:result});}
  if(await db().prepare('SELECT user_id FROM crm_members WHERE lower(email)=?').bind(email).first())fail('ACCOUNT_EXISTS',409);
  if(await db().prepare("SELECT id FROM crm_invites WHERE lower(email)=? AND used_by IS NULL AND revoked=0 AND expires_at>? LIMIT 1").bind(email,Date.now()).first())fail('INVITE_PENDING',409);
  const now=Date.now(),id='ws-'+crypto.randomUUID().slice(0,8),inviteId=crypto.randomUUID(),hash=await sha(token()),expires=now+14*86400000,mutation=crypto.randomUUID(),data=workspaceState(sampleMode,sampleMode&&seedSamples,cpl,now);
  await db().batch([
   db().prepare('INSERT INTO crm_workspaces(id,name,owner_user_id,revision,data,last_mutation,created_at,updated_at) VALUES(?,?,?,0,?,?,?,?)').bind(id,name,'pending:'+inviteId,JSON.stringify(data),mutation,now,now),
   db().prepare("INSERT INTO crm_invites(id,workspace_id,token_hash,email,name,employee_id,role,expires_at,used_by,revoked,created_at,request_id,locale) VALUES(?,?,?,?,?,'','manager',?,NULL,0,?,?,?)").bind(inviteId,id,hash,email,managerName,expires,now,requestId,locale),
   insertInvitationMail(db(),inviteId,id,mutation,now),
  ]);
  const invite=await withInvitationMail(invitationResult({id:inviteId,workspace_id:id,token_hash:hash,email,name:managerName,employee_id:'',expires_at:expires,used_by:null,revoked:0,locale,request_id:requestId},r),id);
  return json({workspace:{id,name},invite});
 }
 if(path.startsWith('admin/workspaces/')&&r.method==='PATCH'&&!path.endsWith('/manager-invite')){
  await platformAdmin(ctx);const id=decodeURIComponent(path.slice('admin/workspaces/'.length)),p=await input(r),w=await workspace(id),data=JSON.parse(w.data) as BusinessState;
  const name=p.name===undefined?undefined:typeof p.name==='string'?p.name.trim():null;
  if(name===null||name!==undefined&&(!name||name.length>80)||p.cplBilling!==undefined&&typeof p.cplBilling!=='boolean'||name===undefined&&p.cplBilling===undefined)fail('BAD_INPUT');
  if(p.cplBilling!==undefined){data.features={...data.features,cplBilling:p.cplBilling};data.audit.unshift({id:crypto.randomUUID(),at:Date.now(),actor:ctx.actor.name,key:'cplBillingUpdated',values:{enabled:p.cplBilling?1:0,actorUserId:ctx.u.userId}});const mutation=crypto.randomUUID(),body=JSON.stringify(data);const result=await db().prepare('UPDATE crm_workspaces SET name=?,data=?,revision=revision+1,last_mutation=?,updated_at=? WHERE id=? AND revision=?').bind(name??w.name,body,mutation,Date.now(),id,w.revision).run();if(result.meta.changes!==1)fail('CONFLICT',409);}
  else if(name!==undefined)await db().prepare('UPDATE crm_workspaces SET name=?,updated_at=? WHERE id=?').bind(name,Date.now(),id).run();
  return json({ok:true});
 }
 if(path.startsWith('admin/workspaces/')&&path.endsWith('/manager-invite')&&r.method==='POST'){
  await platformAdmin(ctx);await ensureInviteSchema(db());const id=decodeURIComponent(path.slice('admin/workspaces/'.length,-'/manager-invite'.length)),w=await workspace(id),p=await input(r),email=typeof p.email==='string'?p.email.trim().toLowerCase():'',name=typeof p.name==='string'?p.name.trim():'';
  const locale=(p.locale??'th') as Locale,requestId=typeof p.requestId==='string'&&/^[-\w]{8,80}$/.test(p.requestId)?p.requestId:crypto.randomUUID();
  if(!/^\S+@\S+\.\S+$/.test(email)||email.length>254||!name||name.length>80||!['th','en','zh'].includes(locale))fail('BAD_INPUT');
  if(await db().prepare("SELECT user_id FROM crm_members WHERE workspace_id=? AND role='manager' AND active=1 LIMIT 1").bind(id).first())fail('MANAGER_EXISTS',409);
  if(await db().prepare('SELECT user_id FROM crm_members WHERE lower(email)=?').bind(email).first())fail('ACCOUNT_EXISTS',409);
  if(await db().prepare("SELECT id FROM crm_invites WHERE lower(email)=? AND used_by IS NULL AND revoked=0 AND expires_at>? AND NOT(workspace_id=? AND role='manager') LIMIT 1").bind(email,Date.now(),id).first())fail('INVITE_PENDING',409);
  return json(await createManagerInvitation(r,id,name,email,locale,requestId));
 }
 if(path==='workspace'&&r.method==='PATCH'){
  manager(ctx);const p=await input(r),name=typeof p.name==='string'?p.name.trim():'';if(!name||name.length>80)fail('BAD_INPUT');
  await db().prepare('UPDATE crm_workspaces SET name=?,revision=revision+1,last_mutation=?,updated_at=? WHERE id=?').bind(name,crypto.randomUUID(),Date.now(),ctx.m.workspace_id).run();return json(await snapshot(ctx));
 }
 if(path==='line/settings'&&['GET','POST'].includes(r.method)){manager(ctx);return json(await lineSettings(db(),bindings,{actor:ctx.actor,workspaceId:ctx.m.workspace_id,userId:ctx.u.userId},r.method==='POST'?await input(r):undefined));}
 if(path.startsWith('line/messages/')&&r.method==='GET')return json(await lineMessages(db(),{actor:ctx.actor,workspaceId:ctx.m.workspace_id,userId:ctx.u.userId},r,path.slice(14)));
 if(path.startsWith('intake/'))return json(await handleIntake(
  db(),{actor:ctx.actor,workspaceId:ctx.m.workspace_id,userId:ctx.u.userId},r,path,
  ['POST','PATCH'].includes(r.method)?await input(r,600000):{},
  (lead,requestId)=>notifyLeadAssignment(ctx,lead,requestId),
 ));
 if(path==='auth/settings'&&r.method==='GET'){await platformAdmin(ctx);return json(await authSettings(db(),bindings));}
 if(path==='auth/settings'&&r.method==='POST'){await platformAdmin(ctx);return json(await saveAuthSettings(db(),bindings,await input(r)));}
 if(path==='pilot/backups'&&r.method==='GET'){manager(ctx);return json({backups:await listBackups(db(),ctx.m.workspace_id)});}
 if(path==='pilot/backups'&&r.method==='POST'){manager(ctx);const w=await workspace(ctx.m.workspace_id),backup=backupStatements(db(),w,ctx.u.userId,'manual');await db().batch(backup.statements);return json({id:backup.id,backups:await listBackups(db(),w.id)});}
 if(path.startsWith('pilot/backups/')&&r.method==='GET'){manager(ctx);const backup=await readBackup(db(),ctx.m.workspace_id,path.slice(14));return json(await downloadBackup(backup),200,{'Content-Disposition':'attachment; filename="mcar-lead-business-'+backup.id+'.json"'});}
 if(path==='pilot/restore'&&r.method==='POST'){manager(ctx);const p=await input(r);if(p.confirmation!=='RESTORE'||typeof p.backupId!=='string'||!Number.isSafeInteger(p.revision))fail('BAD_INPUT');const w=await workspace(ctx.m.workspace_id);if(w.revision!==p.revision)fail('CONFLICT',409);const backup=await readBackup(db(),w.id,p.backupId),next=restoreBusiness(JSON.parse(w.data),backup,{name:ctx.actor.name,userId:ctx.u.userId});await save(ctx,w,next,crypto.randomUUID(),mutation=>backupStatements(db(),w,ctx.u.userId,'beforeRestore',mutation).statements);return json(await snapshot(ctx));}
 if(path.startsWith('mutation-status/')&&r.method==='GET'){
  const id=path.slice('mutation-status/'.length);if(!/^[-\w]{8,80}$/.test(id))fail('BAD_INPUT');
  const receipt=await db().prepare('SELECT id FROM crm_mutation_receipts WHERE id=? AND user_id=?').bind(ctx.u.userId+':'+id,ctx.u.userId).first();
  return json({applied:!!receipt});
 }
 if(path==='mutate'&&r.method==='POST'){
  const p=await input(r);
  if(typeof p.requestId!=='string'||!/^[-\w]{8,80}$/.test(p.requestId)||!Number.isSafeInteger(p.revision)||typeof p.action!=='string'||!p.payload||typeof p.payload!=='object'||Array.isArray(p.payload))fail('BAD_INPUT');
  const requestId=p.requestId,payload=p.payload as Record<string,unknown>;
  const receipt=()=>db().prepare('SELECT id FROM crm_mutation_receipts WHERE id=? AND user_id=?').bind(ctx.u.userId+':'+requestId,ctx.u.userId).first();
  if(await receipt())return json(await snapshot(ctx));
  try{
   const w=await workspace(ctx.m.workspace_id);if(w.revision!==p.revision)fail('CONFLICT',409);
   const before=JSON.parse(w.data) as BusinessState;
   if(subscription&&!subscription.readOnly&&subscription.maxSalesStaff!==null&&(p.action==='employee.create'||p.action==='employee.archive'&&payload.active===true)){
    const current=typeof payload.employeeId==='string'?before.employees.find(item=>item.id===payload.employeeId):undefined;
    const activating=p.action==='employee.create'||p.action==='employee.archive'&&payload.active===true&&!current?.active;
    if(activating&&before.employees.filter(item=>item.active).length>=subscription.maxSalesStaff)fail('PLAN_SEAT_LIMIT',403);
   }
   const beforeOwner=p.action==='assign'?before.leads.find(lead=>lead.id===payload.id)?.owner:undefined;
   let next:BusinessState;
   if(p.action==='backup.restore'){
    manager(ctx);if(payload.confirmation!=='RESTORE'||typeof payload.backupId!=='string')fail('BAD_INPUT');
    const backup=await readBackup(db(),w.id,payload.backupId as string);
    next=restoreBusiness(before,backup,{name:ctx.actor.name,userId:ctx.u.userId});
   }else next=mutate(before,ctx.actor,p.action,payload,Date.now());
   const reason=p.action==='backup.restore'?'beforeRestore':['seed','invoice','pilot.start'].includes(p.action)?p.action:null;
   await save(ctx,w,next,requestId,mutation=>{
    const statements:Statement[]=reason?backupStatements(db(),w,ctx.u.userId,reason,mutation).statements:[];
    if(p.action==='employee.update'&&typeof payload.employeeId==='string'){
     const employee=next.employees.find(item=>item.id===payload.employeeId);if(employee)statements.push(db().prepare('UPDATE crm_members SET name=? WHERE workspace_id=? AND employee_id=? AND EXISTS(SELECT 1 FROM crm_workspaces WHERE id=? AND last_mutation=?)').bind(employee.name,w.id,employee.id,w.id,mutation));
    }
    if(p.action==='employee.archive'&&typeof payload.employeeId==='string'&&typeof payload.active==='boolean')statements.push(db().prepare('UPDATE crm_members SET active=? WHERE workspace_id=? AND employee_id=? AND EXISTS(SELECT 1 FROM crm_workspaces WHERE id=? AND last_mutation=?)').bind(payload.active?1:0,w.id,payload.employeeId,w.id,mutation));
    return statements;
   });
   if(p.action==='assign'&&!next.sampleMode){
    const afterLead=next.leads.find(lead=>lead.id===payload.id);
    if(afterLead?.owner&&afterLead.owner!==beforeOwner)await notifyLeadAssignment(ctx,afterLead,requestId);
   }
  }catch(e){
   // A concurrent retry may commit between our first receipt read and CAS.
   if(!(e instanceof BusinessError)||e.code!=='CONFLICT'||!await receipt())throw e;
  }
  return json(await snapshot(ctx));
 }
 if(path==='profile'&&r.method==='PATCH'){const p=await input(r);if(typeof p.locale!=='string'||!['en','zh','th'].includes(p.locale))fail('BAD_INPUT');await db().prepare('UPDATE crm_members SET locale=? WHERE user_id=?').bind(p.locale,ctx.u.userId).run();ctx.m.locale=p.locale as Locale;return json(await snapshot(ctx));}
 if(path==='trial-view'&&r.method==='POST'){manager(ctx);const p=await input(r),w=await workspace(ctx.m.workspace_id),s=JSON.parse(w.data) as BusinessState;const employee=s.employees.find(e=>e.id===p.employeeId&&e.active);if(!employee)fail('BAD_EMPLOYEE');const key=token();await db().prepare('INSERT INTO crm_trial_views(token_hash,user_id,employee_id,expires_at) VALUES(?,?,?,?)').bind(await sha(key),ctx.u.userId,employee!.id,Date.now()+3600000).run();return json({ok:true},200,{'Set-Cookie':cookieValue(r,key,3600)});}
 if(path==='trial-view'&&r.method==='DELETE'){if(ctx.actor.realRole!=='manager')fail('FORBIDDEN',403);await db().prepare('DELETE FROM crm_trial_views WHERE token_hash=? AND user_id=?').bind(await sha(cookie(r)),ctx.u.userId).run();return json({ok:true},200,{'Set-Cookie':cookieValue(r,'',0)});}
 if(path==='mail/settings'&&r.method==='GET'){await platformAdmin(ctx);return json(await mailSettingsView(db(),bindings,'primary'));}
 if(path==='mail/settings'&&r.method==='POST'){await platformAdmin(ctx);return json(await saveMailSettings(db(),bindings,'primary',await input(r)));}
 if(path==='mail/test'&&r.method==='POST'){await platformAdmin(ctx);const p=await input(r),job=await prepareTestMail(db(),bindings,'primary',ctx.m.email,ctx.m.name,ctx.m.locale,p.requestId);return json({mail:mailSummary(await dispatchMail(db(),bindings,job.id))});}
 if(path==='members'&&r.method==='GET'){manager(ctx);const [ms,is]=await Promise.all([db().prepare('SELECT user_id,name,email,role,employee_id,active FROM crm_members WHERE workspace_id=?').bind(ctx.m.workspace_id).all(),db().prepare('SELECT i.id,i.email,i.name,i.employee_id,i.expires_at,i.used_by,i.revoked,(SELECT j.status FROM crm_mail_jobs j WHERE j.invitation_id=i.id ORDER BY j.created_at DESC,j.id DESC LIMIT 1) as mail_status,(SELECT j.last_code FROM crm_mail_jobs j WHERE j.invitation_id=i.id ORDER BY j.created_at DESC,j.id DESC LIMIT 1) as mail_code FROM crm_invites i WHERE i.workspace_id=? ORDER BY i.created_at DESC').bind(ctx.m.workspace_id).all()]);return json({members:ms.results,invites:is.results});}
 if(path==='invites'&&r.method==='POST'){manager(ctx);await ensureInviteSchema(db());return json(await withInvitationMail(await createInvitation(ctx,r,await input(r)),ctx.m.workspace_id));}
 if(path.startsWith('invites/')&&path.endsWith('/mail')&&r.method==='POST'){
  manager(ctx);const p=await input(r),id=path.slice(8,-5);
  if(p.resend!==undefined&&typeof p.resend!=='boolean'||p.resend===true&&(typeof p.requestId!=='string'||!/^[-\w]{8,80}$/.test(p.requestId)))fail('BAD_INPUT');
  const job=await prepareInvitationMail(db(),ctx.m.workspace_id,id,p.resend===true?String(p.requestId||''):undefined);
  return json({mail:mailSummary(await dispatchMail(db(),bindings,job.id))});
 }
 if(path.startsWith('invites/')&&path.endsWith('/renew')&&r.method==='POST'){
  await ensureInviteSchema(db());
  manager(ctx);const id=path.slice(8,-6),p=await input(r);
  const previous=await db().prepare('SELECT * FROM crm_invites WHERE id=? AND workspace_id=?').bind(id,ctx.m.workspace_id).first<Invitation>();
  if(!previous)fail('NOT_FOUND',404);if(previous.used_by)fail('ACCOUNT_EXISTS',409);
  return json(await withInvitationMail(await createInvitation(ctx,r,{email:previous.email,name:previous.name,employeeId:previous.employee_id,locale:previous.locale,requestId:p.requestId,renew:true}),ctx.m.workspace_id));
 }
 if(path.startsWith('invites/')&&r.method==='DELETE'){
  await ensureInviteSchema(db());
  manager(ctx);const id=path.slice(8),w=await workspace(ctx.m.workspace_id);
  const previous=await db().prepare('SELECT * FROM crm_invites WHERE id=? AND workspace_id=?').bind(id,ctx.m.workspace_id).first<Invitation>();
  if(!previous)fail('NOT_FOUND',404);if(previous.used_by)fail('ACCOUNT_EXISTS',409);
  const s=JSON.parse(w.data) as BusinessState;
  s.audit.unshift({id:crypto.randomUUID(),at:Date.now(),actor:ctx.actor.name,key:'inviteRevoked',values:{email:previous.email,actorUserId:ctx.u.userId}});
  await save(ctx,w,s,crypto.randomUUID(),mutation=>[db().prepare('UPDATE crm_invites SET revoked=1 WHERE workspace_id=? AND lower(email)=? AND used_by IS NULL AND EXISTS(SELECT 1 FROM crm_workspaces WHERE id=? AND last_mutation=?)').bind(w.id,previous.email.toLowerCase(),w.id,mutation),cancelInvitationMail(db(),w.id,previous.email.toLowerCase(),mutation)]);
  return json({ok:true});
 }
 if(path.startsWith('members/')&&r.method==='PATCH'){
  manager(ctx);const target=decodeURIComponent(path.slice(8)),p=await input(r);if(typeof p.active!=='boolean'||p.reassignTo!==undefined&&p.reassignTo!==null&&typeof p.reassignTo!=='string')fail('BAD_INPUT');
  const m=await db().prepare('SELECT * FROM crm_members WHERE user_id=? AND workspace_id=?').bind(target,ctx.m.workspace_id).first<Member>();if(!m||m.role!=='sales')fail('FORBIDDEN',403);
  const w=await workspace(ctx.m.workspace_id),state=JSON.parse(w.data) as BusinessState;if(m.employee_id){const next=mutate(state,ctx.actor,'employee.archive',{employeeId:m.employee_id,active:p.active,...(Object.hasOwn(p,'reassignTo')?{reassignTo:p.reassignTo}:{})},Date.now());await save(ctx,w,next,crypto.randomUUID(),mu=>[db().prepare('UPDATE crm_members SET active=? WHERE user_id=? AND workspace_id=? AND EXISTS(SELECT 1 FROM crm_workspaces WHERE id=? AND last_mutation=?)').bind(p.active?1:0,target,w.id,w.id,mu)]);}
  else await db().prepare('UPDATE crm_members SET active=? WHERE user_id=? AND workspace_id=?').bind(p.active?1:0,target,w.id).run();
  return json({ok:true});
 }
 return json({error:'NOT_FOUND'},404);
 }catch(e){
  if(e instanceof BusinessError)return json({error:e.code},e.status);
  console.error('CRM request failed',e instanceof Error?e.message:'unknown');
  return json({error:'SERVER_ERROR'},500);
 }finally{
  if(r.body&&!r.bodyUsed){
   // Drain small requests so early responses can reach the client without
   // cancelling its upload. Larger bodies still respect the request limits.
   const length=Number(r.headers.get('content-length')??NaN);
   if(Number.isSafeInteger(length)&&length>=0&&length<=16000)await r.arrayBuffer().catch(()=>{});
   else await r.body.cancel().catch(()=>{});
  }
 }
}
