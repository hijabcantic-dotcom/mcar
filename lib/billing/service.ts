import type { Database } from '../database';
import { insertInvitationMail, prepareInvitationMail, dispatchMail, type MailEnv } from '../mail-service';
import { normalizePaddleEvent, verifyPaddleSignature } from './paddle';
import { PRO_AI_DAILY_LIMIT, STARTER_AI_DAILY_LIMIT } from '../pricing-config';
import type { NormalizedBillingEvent, SubscriptionStatus, WorkspaceSubscriptionSummary } from './provider';

const schemas = new WeakMap<object, Promise<void>>();
export async function ensureBillingSchema(db: Database) {
  const key = db as object; let pending = schemas.get(key); if (pending) return pending;
  pending = (async () => {
    await db.batch([
      db.prepare(`CREATE TABLE IF NOT EXISTS crm_billing_subscriptions (
        workspace_id TEXT PRIMARY KEY, provider TEXT NOT NULL, provider_subscription_id TEXT UNIQUE,
        manager_email TEXT, plan TEXT NOT NULL, interval TEXT NOT NULL, status TEXT NOT NULL,
        next_billed_at TEXT, grace_until INTEGER, last_event_at INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`),
      db.prepare(`CREATE TABLE IF NOT EXISTS crm_billing_events (
        provider TEXT NOT NULL, event_id TEXT NOT NULL, event_type TEXT NOT NULL, occurred_at INTEGER NOT NULL,
        processed_at INTEGER NOT NULL, PRIMARY KEY(provider,event_id))`),
    ]);
  })(); schemas.set(key, pending); try { await pending; } catch (error) { schemas.delete(key); throw error; }
  return pending;
}

type SubRow = { workspace_id:string; provider:string; provider_subscription_id:string|null; manager_email:string|null; plan:'starter'|'pro'; interval:'monthly'|'annual'; status:SubscriptionStatus; next_billed_at:string|null; grace_until:number|null; last_event_at:number };
const pick = (o:Record<string,unknown>,...keys:string[]) => { for (const k of keys) if (typeof o[k] === 'string' && (o[k] as string).trim()) return (o[k] as string).trim(); return ''; };
const hash = async (value:string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))].map(n=>n.toString(16).padStart(2,'0')).join('');
const randomToken=()=>crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','');
async function ensureInviteSchema(db:Database) {
  const cols=await db.prepare('PRAGMA table_info(crm_invites)').all<{name:string}>();
  if (!cols.results.some(c=>c.name==='role')) { try { await db.prepare("ALTER TABLE crm_invites ADD COLUMN role TEXT NOT NULL DEFAULT 'sales'").run(); } catch (e) { const latest=await db.prepare('PRAGMA table_info(crm_invites)').all<{name:string}>(); if(!latest.results.some(c=>c.name==='role')) throw e; } }
}
function subscriptionStatus(event:NormalizedBillingEvent, previous?:SubRow):SubscriptionStatus {
  if(event.status) return event.status;
  if(event.type==='subscription.canceled') return 'canceled';
  if(event.type==='subscription.past_due') return 'past_due';
  return previous?.status ?? 'active';
}
async function resolveWorkspace(db:Database,event:NormalizedBillingEvent) {
  const bySub=event.subscriptionId ? await db.prepare('SELECT workspace_id FROM crm_billing_subscriptions WHERE provider_subscription_id=?').bind(event.subscriptionId).first<{workspace_id:string}>():null;
  if(bySub) return bySub.workspace_id;
  const custom=pick(event.customData,'workspaceId','workspace_id');
  if(custom && await db.prepare('SELECT id FROM crm_workspaces WHERE id=?').bind(custom).first()) return custom;
  const email=(pick(event.customData,'managerEmail','manager_email') || event.customerEmail || '').trim().toLowerCase();
  if(email){
    const member=await db.prepare("SELECT workspace_id FROM crm_members WHERE lower(email)=? AND role='manager' AND active=1 LIMIT 1").bind(email).first<{workspace_id:string}>();
    if(member)return member.workspace_id;
    const byEmailSub=await db.prepare('SELECT workspace_id FROM crm_billing_subscriptions WHERE lower(manager_email)=? ORDER BY updated_at DESC LIMIT 1').bind(email).first<{workspace_id:string}>();
    if(byEmailSub)return byEmailSub.workspace_id;
    await ensureInviteSchema(db);
    const pendingInvite=await db.prepare("SELECT workspace_id FROM crm_invites WHERE lower(email)=? AND role='manager' AND used_by IS NULL AND revoked=0 ORDER BY created_at DESC LIMIT 1").bind(email).first<{workspace_id:string}>();
    if(pendingInvite)return pendingInvite.workspace_id;
  }
  return null;
}
async function provision(db:Database,event:NormalizedBillingEvent,email:string) {
  await ensureInviteSchema(db);
  const name=pick(event.customData,'showroomName','showroom_name','workspaceName') || 'MCar Showroom';
  const managerName=pick(event.customData,'managerName','manager_name') || email.split('@')[0].slice(0,80);
  const rawLocale=pick(event.customData,'locale');
  const locale=(['th','en','zh'].includes(rawLocale)?rawLocale:'th') as 'th'|'en'|'zh';
  const now=Date.now(),workspaceId='ws-'+crypto.randomUUID().slice(0,8),inviteId=crypto.randomUUID(),tokenHash=await hash(randomToken()),requestId='paddle-'+crypto.randomUUID(),mutation=crypto.randomUUID();
  const state={sampleMode:false,pricing:{subscription:0,leadPrice:0,confirmed:true},features:{cplBilling:false},employees:[],leads:[],appointments:[],invoices:[],audit:[{id:crypto.randomUUID(),at:now,actor:'Paddle',key:'workspaceCreated'}]};
  await db.batch([
    db.prepare('INSERT INTO crm_workspaces(id,name,owner_user_id,revision,data,last_mutation,created_at,updated_at) VALUES(?,?,?,0,?,?,?,?)').bind(workspaceId,name,'pending:'+inviteId,JSON.stringify(state),mutation,now,now),
    db.prepare("INSERT INTO crm_invites(id,workspace_id,token_hash,email,name,employee_id,role,expires_at,used_by,revoked,created_at,request_id,locale) VALUES(?,?,?,?,?,'','manager',?,NULL,0,?,?,?)").bind(inviteId,workspaceId,tokenHash,email,managerName,now+14*86400000,now,requestId,locale),
    insertInvitationMail(db,inviteId,workspaceId,mutation,now),
  ]);
  try { const job=await prepareInvitationMail(db,workspaceId,inviteId); await dispatchMail(db,process.env as MailEnv,job.id); } catch { /* Mail delivery is best effort; the invitation remains available. */ }
  return workspaceId;
}

export async function applyPaddleEvent(db:Database,event:NormalizedBillingEvent) {
  await ensureBillingSchema(db);
  const inserted=await db.prepare('INSERT OR IGNORE INTO crm_billing_events(provider,event_id,event_type,occurred_at,processed_at) VALUES(?,?,?,?,?)').bind(event.provider,event.eventId,event.type,event.occurredAt,Date.now()).run();
  if(!inserted.meta.changes) return {duplicate:true,workspaceId:null as string|null};
  try {
  let workspaceId=await resolveWorkspace(db,event);
  const email=(pick(event.customData,'managerEmail','manager_email') || event.customerEmail || '').trim().toLowerCase();
  if(!workspaceId && event.plan && email && (event.status==='active'||event.status==='trialing'||event.type==='subscription.activated'||event.type==='transaction.completed')) workspaceId=await provision(db,event,email);
  if(!workspaceId) return {duplicate:false,workspaceId:null};
  const previous=await db.prepare('SELECT * FROM crm_billing_subscriptions WHERE workspace_id=?').bind(workspaceId).first<SubRow>();
  if(previous && event.occurredAt < previous.last_event_at) return {duplicate:false,stale:true,workspaceId};
  if(!event.plan&&!previous)return {duplicate:false,unmappedPrice:true,workspaceId};
  const plan=event.plan ?? previous!.plan, interval=event.interval ?? previous!.interval;
  const status=subscriptionStatus(event,previous??undefined),grace=status==='past_due'?(previous?.grace_until ?? Date.now()+7*86400000):(['active','trialing'].includes(status)?null:previous?.grace_until??null);
  await db.prepare(`INSERT INTO crm_billing_subscriptions(workspace_id,provider,provider_subscription_id,manager_email,plan,interval,status,next_billed_at,grace_until,last_event_at,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(workspace_id) DO UPDATE SET provider=excluded.provider,
    provider_subscription_id=COALESCE(excluded.provider_subscription_id,crm_billing_subscriptions.provider_subscription_id),
    manager_email=COALESCE(excluded.manager_email,crm_billing_subscriptions.manager_email),plan=excluded.plan,interval=excluded.interval,status=excluded.status,
    next_billed_at=COALESCE(excluded.next_billed_at,crm_billing_subscriptions.next_billed_at),grace_until=excluded.grace_until,last_event_at=excluded.last_event_at,updated_at=excluded.updated_at
    WHERE crm_billing_subscriptions.last_event_at<=excluded.last_event_at`)
    .bind(workspaceId,'paddle',event.subscriptionId,email||null,plan,interval,status,event.nextBilledAt,grace,event.occurredAt,Date.now(),Date.now()).run();
  const workspace=await db.prepare('SELECT data,revision FROM crm_workspaces WHERE id=?').bind(workspaceId).first<{data:string;revision:number}>();
  if(workspace){try{const data=JSON.parse(workspace.data);if(Array.isArray(data.audit)){data.audit.unshift({id:crypto.randomUUID(),at:Date.now(),actor:'Paddle',key:'subscriptionUpdated',values:{plan,interval,status}});await db.prepare('UPDATE crm_workspaces SET data=?,revision=revision+1,last_mutation=?,updated_at=? WHERE id=? AND revision=?').bind(JSON.stringify(data),crypto.randomUUID(),Date.now(),workspaceId,workspace.revision).run();}}catch{/* Billing state is authoritative even if a legacy workspace has malformed audit data. */}}
  return {duplicate:false,workspaceId};
  } catch(error) {
    await db.prepare('DELETE FROM crm_billing_events WHERE provider=? AND event_id=?').bind(event.provider,event.eventId).run();
    throw error;
  }
}
export async function handlePaddleWebhook(db:Database,rawBody:string,signature:string|null) {
  if(!verifyPaddleSignature(rawBody,signature)) throw Object.assign(new Error('PADDLE_SIGNATURE_INVALID'),{status:401,code:'PADDLE_SIGNATURE_INVALID'});
  const payload=JSON.parse(rawBody); const event=normalizePaddleEvent(payload);
  if(!event.eventId) throw Object.assign(new Error('PADDLE_EVENT_INVALID'),{status:400,code:'PADDLE_EVENT_INVALID'});
  return applyPaddleEvent(db,event);
}
export async function subscriptionForWorkspace(db:Database,workspaceId:string,now=Date.now()):Promise<WorkspaceSubscriptionSummary|null> {
  await ensureBillingSchema(db);const row=await db.prepare('SELECT plan,interval,status,next_billed_at,grace_until FROM crm_billing_subscriptions WHERE workspace_id=?').bind(workspaceId).first<Pick<SubRow,'plan'|'interval'|'status'|'next_billed_at'|'grace_until'>>();
  if(!row)return null;
  return {plan:row.plan,interval:row.interval,status:row.status,nextBilledAt:row.next_billed_at,graceUntil:row.grace_until,
    readOnly:row.status==='canceled'||row.status==='past_due'&&row.grace_until!=null&&now>row.grace_until,
    aiDailyLimit:row.plan==='starter'?STARTER_AI_DAILY_LIMIT:PRO_AI_DAILY_LIMIT,maxSalesStaff:row.plan==='starter'?5:null};
}
