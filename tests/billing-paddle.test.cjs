const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const {createHash,createHmac}=require('node:crypto');
const ts=require('typescript');
const {test}=require('node:test');

async function fixture(t){
 fs.mkdirSync('work',{recursive:true});const out=fs.mkdtempSync(path.resolve('work/mcar-billing-')),sql=new DatabaseSync(':memory:'),originalFetch=globalThis.fetch;
 const keys=['CRM_DATABASE_URL','CRM_DATABASE_AUTH_TOKEN','TURSO_AUTH_TOKEN','VERCEL','CRM_MAIL_SETTINGS_KEY','CRM_PUBLIC_ORIGIN','CRM_OWNER_EMAIL','RESEND_API_KEY','CRM_EMAIL_FROM','NODE_ENV','PADDLE_ENV','PADDLE_CLIENT_TOKEN','PADDLE_WEBHOOK_SECRET','PADDLE_PRICE_STARTER_MONTHLY','PADDLE_PRICE_STARTER_ANNUAL','PADDLE_PRICE_PRO_MONTHLY','PADDLE_PRICE_PRO_ANNUAL','MCAR_AI_API_KEY','MCAR_AI_PROVIDER','MCAR_AI_BASE_URL'];
 const previous=Object.fromEntries(keys.map(k=>[k,process.env[k]]));t.after(()=>{for(const k of keys){if(previous[k]===undefined)delete process.env[k];else process.env[k]=previous[k];}globalThis.fetch=originalFetch;delete globalThis.__mcarBillingTest;sql.close();fs.rmSync(out,{recursive:true,force:true});});
 for(const k of keys)delete process.env[k];process.env.CRM_MAIL_SETTINGS_KEY='test-only-key';process.env.CRM_PUBLIC_ORIGIN='https://mechanichead.com';process.env.PADDLE_WEBHOOK_SECRET='billing-test-secret';process.env.PADDLE_CLIENT_TOKEN='test_client';process.env.PADDLE_PRICE_STARTER_MONTHLY='pri_starter_month';process.env.PADDLE_PRICE_STARTER_ANNUAL='pri_starter_year';process.env.PADDLE_PRICE_PRO_MONTHLY='pri_pro_month';process.env.PADDLE_PRICE_PRO_ANNUAL='pri_pro_year';
 for(const file of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sql.exec(fs.readFileSync(path.join('drizzle',file),'utf8'));
 const db={prepare(query){let args=[];const q={bind(...v){args=v;return q},async first(){return sql.prepare(query).get(...args)||null},async all(){return {results:sql.prepare(query).all(...args)}},async run(){return {meta:{changes:Number(sql.prepare(query).run(...args).changes)}}}};return q},async batch(stmts){sql.exec('BEGIN');try{const r=[];for(const s of stmts)r.push(await s.run());sql.exec('COMMIT');return r;}catch(e){sql.exec('ROLLBACK');throw e;}}};
 const modules=['server','ai-client','sales-desk','ai-service','ai-redact','ai-brief','ai-copy','i18n','client-network','account-auth','recruitment-server','inquiry-notify','pilot-funnel','analytics','referral','business','dealer-workflow','gamification','form-draft','customer-edit','intake-shared','intake-server','line-service','mail-service','mail-crypto','mail-template','pilot-backups','site-config','pricing-config','billing/provider','billing/paddle','billing/service'];
 for(const f of modules){const src=fs.readFileSync(path.join('lib',f+'.ts'),'utf8'),dest=path.join(out,f+'.js');fs.mkdirSync(path.dirname(dest),{recursive:true});const js=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText.replace(/from '(\.\/?[^']+)'/g,"from '$1.js'").replace("from '../database.js'","from '../fixtures.js'").replace("from './database.js'","from './fixtures.js'");fs.writeFileSync(dest,js);}
 fs.writeFileSync(path.join(out,'fixtures.js'),'export const getDatabase=()=>globalThis.__mcarBillingTest.DB;');globalThis.__mcarBillingTest={DB:db};
 const [{handle},{applyPaddleEvent,subscriptionForWorkspace,handlePaddleWebhook},{verifyPaddleSignature}]=await Promise.all([import(path.join(out,'server.js')),import(path.join(out,'billing/service.js')),import(path.join(out,'billing/paddle.js'))]);
 globalThis.fetch=async()=>Response.json({id:'fixture-mail'});
 const now=Date.now();
 const empty={sampleMode:false,pricing:{subscription:0,leadPrice:0,confirmed:true},features:{cplBilling:false},employees:[],leads:[],appointments:[],invoices:[],audit:[]};
 sql.prepare('INSERT INTO crm_workspaces(id,name,owner_user_id,revision,data,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').run('primary','Primary','owner',0,JSON.stringify(empty),now,now);
 const user='manager-1',email='manager@example.test',raw=createHash('sha256').update('billing-cookie').digest('hex');
 sql.prepare('INSERT INTO crm_members(user_id,workspace_id,role,employee_id,name,email,locale,active,created_at) VALUES(?,?,?,?,?,?,?,?,?)').run(user,'primary','manager',null,'Manager',email,'en',1,now);
 sql.prepare('INSERT INTO crm_auth_accounts(id,email,name,member_user_id,created_at) VALUES(?,?,?,?,?)').run(user,email,'Manager',user,now);
 sql.prepare('INSERT INTO crm_auth_sessions(token_hash,account_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(raw).digest('hex'),user,now+86400000,now);
 const cookie='__Host-mcar_session='+raw,origin='https://mechanichead.com';
 async function call(route,method='GET',body,auth=cookie,headers={}){const response=await handle(new Request(origin+'/api/'+route,{method,headers:{Origin:origin,'Content-Type':'application/json',...(auth?{cookie:auth}:{}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)})}),route);let data;try{data=await response.json()}catch{data=null}return {response,status:response.status,data};}
 return {sql,db,handle,applyPaddleEvent:(...args)=>applyPaddleEvent(db,args.at(-1)),subscriptionForWorkspace:(first,second,third)=>subscriptionForWorkspace(db,typeof first==='string'?first:second,third),handlePaddleWebhook:(...args)=>handlePaddleWebhook(db,args.length>2?args[1]:args[0],args.length>2?args[2]:args[1]),verifyPaddleSignature,call,cookie,origin,empty};
}
const signing=(body,secret='billing-test-secret',at=Math.floor(Date.now()/1000))=>`ts=${at};h1=${createHmac('sha256',secret).update(`${at}:${body}`).digest('hex')}`;
const evt=(eventId,type,data,occurredAt=new Date().toISOString())=>({event_id:eventId,event_type:type,occurred_at:occurredAt,data});

test('Paddle HMAC accepts valid and rotated h1 signatures, rejects tampering and expired timestamps',async t=>{
 const f=await fixture(t),body=JSON.stringify(evt('sig-1','subscription.activated',{id:'sub_1',status:'active'})),sig=signing(body);
 assert.equal(f.verifyPaddleSignature(body,sig),true);assert.equal(f.verifyPaddleSignature(body,signing(body).replace(/h1=[^;]+/,`h1=${'0'.repeat(64)}`)+';'+sig.split(';')[1]),true);
 assert.equal(f.verifyPaddleSignature(body+' ',sig),false);assert.equal(f.verifyPaddleSignature(body,signing(body,'billing-test-secret',Math.floor(Date.now()/1000)-301)),false);
 const accepted=await f.handlePaddleWebhook(f.db,body,sig);assert.equal(accepted.duplicate,false);
});

test('webhook delivery is idempotent and stale events cannot overwrite newer subscription status',async t=>{
 const f=await fixture(t),base=Date.now();
 const first={provider:'paddle',eventId:'evt-active',type:'subscription.activated',occurredAt:base,subscriptionId:'sub_existing',customerEmail:'manager@example.test',customData:{},plan:'starter',interval:'monthly',status:'active',nextBilledAt:null,raw:{}};
 const applied=await f.applyPaddleEvent(first);assert.equal(applied.workspaceId,'primary');assert.equal((await f.applyPaddleEvent(first)).duplicate,true);
 await f.applyPaddleEvent({...first,eventId:'evt-old',type:'subscription.canceled',occurredAt:base-5000,status:'canceled'});
 assert.equal((await f.subscriptionForWorkspace(f.db,'primary')).status,'active');
});

test('new paid showroom is provisioned isolated with a 14-day manager invite; existing manager is upgraded in place',async t=>{
 const f=await fixture(t),now=Date.now();
 const event={provider:'paddle',eventId:'evt-new',type:'subscription.activated',occurredAt:now,subscriptionId:'sub_new',customerEmail:'billing@example.test',customData:{showroomName:'Bangkok EV Center',managerName:'Mali',managerEmail:'new-manager@example.test',locale:'zh'},plan:'pro',interval:'annual',status:'active',nextBilledAt:'2027-12-15T00:00:00Z',raw:{}};
 const result=await f.applyPaddleEvent(event),ws=f.sql.prepare('SELECT * FROM crm_workspaces WHERE id=?').get(result.workspaceId),invite=f.sql.prepare('SELECT * FROM crm_invites WHERE workspace_id=?').get(result.workspaceId);
 assert.notEqual(result.workspaceId,'primary');assert.equal(ws.name,'Bangkok EV Center');assert.equal(JSON.parse(ws.data).sampleMode,false);assert.equal(invite.role,'manager');assert.equal(invite.email,'new-manager@example.test');assert.equal(invite.locale,'zh');assert.ok(Math.abs(invite.expires_at-now-14*86400000)<=5000);assert.ok(f.sql.prepare('SELECT id FROM crm_mail_jobs WHERE invitation_id=?').get(invite.id));
 await f.applyPaddleEvent({...event,eventId:'evt-follow',type:'transaction.completed',subscriptionId:null,occurredAt:now+500});
 assert.equal(f.sql.prepare('SELECT COUNT(*) AS n FROM crm_workspaces').get().n,2);
 await f.applyPaddleEvent({...event,eventId:'evt-upgrade',subscriptionId:'sub_existing',customerEmail:'manager@example.test',customData:{workspaceId:'primary'},plan:'pro'});
 assert.equal(f.sql.prepare('SELECT COUNT(*) AS n FROM crm_workspaces').get().n,2);assert.equal((await f.subscriptionForWorkspace(f.db,'primary')).plan,'pro');
});

test('past_due starts a seven-day grace period, preserves it, and active clears it',async t=>{
 const f=await fixture(t),now=Date.now(),base={provider:'paddle',eventId:'pd-1',type:'subscription.past_due',occurredAt:now,subscriptionId:'sub_pd',customerEmail:'manager@example.test',customData:{},plan:'starter',interval:'monthly',status:'past_due',nextBilledAt:null,raw:{}};
 await f.applyPaddleEvent(base);let row=await f.subscriptionForWorkspace(f.db,'primary',now);assert.ok(Math.abs(row.graceUntil-(now+7*86400000))<=5000);assert.equal(row.readOnly,false);const grace=row.graceUntil;
 await f.applyPaddleEvent({...base,eventId:'pd-2',occurredAt:now+1000});assert.equal((await f.subscriptionForWorkspace(f.db,'primary')).graceUntil,grace);
 const txBody=JSON.stringify(evt('tx-recover','transaction.completed',{subscription_id:'sub_pd',status:'completed',items:[{price:{id:'pri_starter_month'}}],custom_data:{workspaceId:'primary'}},new Date(now+2000).toISOString()));
 await f.handlePaddleWebhook(f.db,txBody,signing(txBody));
 const recovered=await f.subscriptionForWorkspace(f.db,'primary');assert.equal(recovered.status,'active');assert.equal(recovered.graceUntil,null);
});

test('canceled subscriptions block writes while backup downloads and checkout secrets stay isolated from SSR',async t=>{
 const f=await fixture(t);await f.applyPaddleEvent({provider:'paddle',eventId:'cancel-1',type:'subscription.canceled',occurredAt:Date.now(),subscriptionId:'sub_cancel',customerEmail:'manager@example.test',customData:{},plan:'pro',interval:'monthly',status:'canceled',nextBilledAt:null,raw:{}});
 assert.equal((await f.call('mutate','POST',{revision:0,requestId:'request-00001',action:'employee.create',payload:{name:'A'}})).data.error,'SUBSCRIPTION_READ_ONLY');
 assert.equal((await f.call('pilot/backups')).status,200);f.sql.prepare('INSERT INTO crm_business_backups(id,workspace_id,revision,data,reason,actor_user_id,created_at) VALUES(?,?,?,?,?,?,?)').run('backup-safe','primary',0,JSON.stringify(f.empty),'manual','manager-1',Date.now());assert.equal((await f.call('pilot/backups/backup-safe')).status,200);
 const config=await f.call('billing/checkout-config','GET',undefined,null);assert.equal(config.status,200);assert.equal(config.data.enabled,true);assert.equal(config.data.token,'test_client');assert.ok(!JSON.stringify(config.data).includes('PADDLE_WEBHOOK_SECRET'));
 const {loadSource,renderScreen}=require('./render-screen.cjs'),page=loadSource('app/pricing/page.tsx');const element=await page.default({searchParams:Promise.resolve({lang:'en'})}),html=renderScreen(()=>element);assert.doesNotMatch(html,/pri_starter|test_client|paddlePriceId/i);
});

test('Starter seat cap applies to employee creation, reactivation, and a new invite; Pro is unlimited',async t=>{
 const f=await fixture(t),now=Date.now();await f.applyPaddleEvent({provider:'paddle',eventId:'starter-seat',type:'subscription.activated',occurredAt:now,subscriptionId:'sub_seat',customerEmail:'manager@example.test',customData:{},plan:'starter',interval:'monthly',status:'active',nextBilledAt:null,raw:{}});
 const state=JSON.parse(f.sql.prepare('SELECT data FROM crm_workspaces WHERE id=?').get('primary').data);state.employees=Array.from({length:6},(_,i)=>({id:'e'+i,name:'Sales '+i,thai:'',active:true}));state.employees[0].active=false;f.sql.prepare('UPDATE crm_workspaces SET data=?,revision=0 WHERE id=?').run(JSON.stringify(state),'primary');
 const reenable=await f.call('mutate','POST',{revision:0,requestId:'seat-reactivate-1',action:'employee.archive',payload:{employeeId:'e0',active:true}});assert.deepEqual(reenable.data,{error:'PLAN_SEAT_LIMIT'});
 const add=await f.call('mutate','POST',{revision:0,requestId:'seat-create-0001',action:'employee.create',payload:{name:'Sales 6'}});assert.deepEqual(add.data,{error:'PLAN_SEAT_LIMIT'});
 const invite=await f.call('invites','POST',{requestId:'seat-invite-0001',email:'sixth@example.test',name:'Sixth'});assert.deepEqual(invite.data,{error:'PLAN_SEAT_LIMIT'});
 await f.applyPaddleEvent({provider:'paddle',eventId:'pro-seat',type:'subscription.updated',occurredAt:now+1000,subscriptionId:'sub_seat',customerEmail:'manager@example.test',customData:{},plan:'pro',interval:'monthly',status:'active',nextBilledAt:null,raw:{}});
 assert.equal((await f.call('mutate','POST',{revision:1,requestId:'seat-pro-0001',action:'employee.create',payload:{name:'Sales 6'}})).status,200);
});

test('AI daily quota enforces Starter 30 and Pro or unsubscribed pilot 120',async t=>{
 const f=await fixture(t);process.env.MCAR_AI_PROVIDER='openai_compat';process.env.MCAR_AI_BASE_URL='https://ai.example.test/v1';process.env.MCAR_AI_API_KEY='test-ai-key';
 globalThis.fetch=async()=>Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({headline:'Daily review',items:[]})}}]});
 const state=JSON.parse(f.sql.prepare('SELECT data FROM crm_workspaces WHERE id=?').get('primary').data);const now=Date.now();
 state.leads=[{id:'lead-unassigned',name:'Buyer',thai:'',model:'Car',source:'line',stage:'new',owner:null,createdAt:now,assignedAt:null,acceptedAt:null,firstAttemptAt:null,contactedAt:null,quality:'valid',billing:'included',consent:true,duplicateOf:null,price:0,budget:'',purchaseWindow:'',contact:'',nextTask:'',disputeReason:'',frozenInvoice:null,period:'2026-12',activities:[]}];
 f.sql.prepare('UPDATE crm_workspaces SET data=? WHERE id=?').run(JSON.stringify(state),'primary');
 const setLimit=async limit=>{await f.sql.exec('CREATE TABLE IF NOT EXISTS crm_ai_usage(workspace_id TEXT NOT NULL,day TEXT NOT NULL,count INTEGER NOT NULL,updated_at INTEGER NOT NULL,PRIMARY KEY(workspace_id,day))');const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);f.sql.prepare('INSERT INTO crm_ai_usage(workspace_id,day,count,updated_at) VALUES(?,?,?,?) ON CONFLICT(workspace_id,day) DO UPDATE SET count=excluded.count').run('primary',day,limit-1,now);};
 await f.applyPaddleEvent({provider:'paddle',eventId:'ai-starter',type:'subscription.activated',occurredAt:now,subscriptionId:'sub_ai',customerEmail:'manager@example.test',customData:{},plan:'starter',interval:'monthly',status:'active',nextBilledAt:null,raw:{}});
 await setLimit(30);let response=await f.call('ai/daily-brief','POST',{refresh:true});assert.equal(response.status,200,JSON.stringify(response.data));assert.equal(response.data.remainingToday,0);
 response=await f.call('ai/daily-brief','POST',{refresh:true});assert.deepEqual(response.data,{error:'AI_QUOTA_EXCEEDED'});
 await f.applyPaddleEvent({provider:'paddle',eventId:'ai-pro',type:'subscription.updated',occurredAt:now+1000,subscriptionId:'sub_ai',customerEmail:'manager@example.test',customData:{},plan:'pro',interval:'monthly',status:'active',nextBilledAt:null,raw:{}});
 await setLimit(120);response=await f.call('ai/daily-brief','POST',{refresh:true});assert.equal(response.status,200);assert.equal(response.data.remainingToday,0);
 response=await f.call('ai/daily-brief','POST',{refresh:true});assert.deepEqual(response.data,{error:'AI_QUOTA_EXCEEDED'});
 f.sql.prepare('DELETE FROM crm_billing_subscriptions WHERE workspace_id=?').run('primary');await setLimit(120);response=await f.call('ai/daily-brief','POST',{refresh:true});assert.equal(response.status,200);assert.equal(response.data.remainingToday,0);
 response=await f.call('ai/daily-brief','POST',{refresh:true});assert.deepEqual(response.data,{error:'AI_QUOTA_EXCEEDED'});
});
