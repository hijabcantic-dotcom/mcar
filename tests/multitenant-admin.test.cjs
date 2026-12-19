const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const {createHash}=require('node:crypto');
const ts=require('typescript');
const {test}=require('node:test');

async function fixture(t){
 fs.mkdirSync('work',{recursive:true});const out=fs.mkdtempSync(path.resolve('work/mcar-multitenant-'));
 const sql=new DatabaseSync(':memory:');
 const originalFetch=globalThis.fetch;
 const envKeys=['CRM_DATABASE_URL','CRM_DATABASE_AUTH_TOKEN','TURSO_AUTH_TOKEN','VERCEL','CRM_MAIL_SETTINGS_KEY','CRM_PUBLIC_ORIGIN','CRM_OWNER_EMAIL','RESEND_API_KEY','CRM_EMAIL_FROM','NODE_ENV'];
 const previous=Object.fromEntries(envKeys.map(key=>[key,process.env[key]]));
 t.after(()=>{for(const key of envKeys){if(previous[key]===undefined)delete process.env[key];else process.env[key]=previous[key];}globalThis.fetch=originalFetch;delete globalThis.__mcarMultitenantTest;sql.close();fs.rmSync(out,{recursive:true,force:true});});
 for(const key of envKeys)delete process.env[key];
 process.env.CRM_MAIL_SETTINGS_KEY='test-only-key';process.env.CRM_PUBLIC_ORIGIN='https://mechanichead.com';
 fs.writeFileSync(path.join(out,'package.json'),'{"type":"module"}');
 for(const file of fs.readdirSync('drizzle').filter(file=>file.endsWith('.sql')).sort())sql.exec(fs.readFileSync('drizzle/'+file,'utf8'));
 const db={prepare(query){let args=[];const q={bind(...values){args=values;return q},async first(){return sql.prepare(query).get(...args)||null},async all(){return {results:sql.prepare(query).all(...args)}},async run(){return {meta:{changes:Number(sql.prepare(query).run(...args).changes)}}}};return q},async batch(statements){sql.exec('BEGIN');try{const results=[];for(const statement of statements)results.push(await statement.run());sql.exec('COMMIT');return results;}catch(error){sql.exec('ROLLBACK');throw error;}}};
 const modules=['server','ai-client','sales-desk','ai-service','ai-redact','ai-brief','ai-copy','i18n','client-network','account-auth','recruitment-server','inquiry-notify','pilot-funnel','analytics','referral','business','dealer-workflow','gamification','form-draft','customer-edit','intake-shared','intake-server','line-service','mail-service','mail-crypto','mail-template','pilot-backups','site-config','billing/provider','billing/paddle','billing/service','pricing-config'];
 for(const file of modules){const source=fs.readFileSync('lib/'+file+'.ts','utf8');const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText.replace(/from '(\.\/[^']+)'/g,"from '$1.js'").replace(/from '(\.\.\/[^']+)'/g,"from '$1.js'").replace("from '../database.js'","from '../fixtures.js'").replace("from './database.js'","from './fixtures.js'");const emitted=path.join(out,file+'.js');fs.mkdirSync(path.dirname(emitted),{recursive:true});fs.writeFileSync(emitted,js.replace(/from '\.\.\/([^']+)\.js'/g,"from '../$1.js'").replace("from '../database.js'","from '../fixtures.js'"));}
 fs.writeFileSync(path.join(out,'fixtures.js'),'export const getDatabase=()=>globalThis.__mcarMultitenantTest.DB;');
 globalThis.__mcarMultitenantTest={DB:db};
 const {handle}=await import(path.join(out,'server.js'));
 globalThis.fetch=async()=>Response.json({id:'fixture-mail-id'});
 const now=Date.now();
 sql.prepare('INSERT INTO crm_workspaces(id,name,owner_user_id,revision,data,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').run('primary','MCar Lead','owner',0,JSON.stringify({sampleMode:true,employees:[],leads:[],appointments:[],invoices:[],audit:[]}),now,now);
 const makeSession=(userId,email,workspaceId='primary',role='manager',employeeId=null)=>{
  sql.prepare('INSERT INTO crm_members(user_id,workspace_id,role,employee_id,name,email,locale,active,created_at) VALUES(?,?,?,?,?,?,?,?,?)').run(userId,workspaceId,role,employeeId,userId,email,'en',1,now);
  const raw=createHash('sha256').update('cookie-'+userId).digest('hex');
  sql.prepare('INSERT INTO crm_auth_accounts(id,email,name,member_user_id,created_at) VALUES(?,?,?,?,?)').run(userId,email,userId,userId,now);
  sql.prepare('INSERT INTO crm_auth_sessions(token_hash,account_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(raw).digest('hex'),userId,now+86400000,now);
  return '__Host-mcar_session='+raw;
 };
 const admin=makeSession('owner','owner@example.invalid');
 const origin='https://mechanichead.com';
 async function call(route,method='GET',body,cookie=admin){const response=await handle(new Request(origin+'/api/'+route,{method,headers:{Origin:origin,'Content-Type':'application/json',cookie},...(body===undefined?{}:{body:JSON.stringify(body)})}),route);let data;try{data=await response.json();}catch{data=null;}return {status:response.status,data,response};}
 async function mutate(cookie,action,payload){const session=await call('session','GET',undefined,cookie);return call('mutate','POST',{revision:session.data.revision,requestId:crypto.randomUUID(),action,payload},cookie);}
 return {call,mutate,sql,admin,makeSession,out};
}

test('platform admin provisions isolated workspaces and external managers join by email',async t=>{
 const {call,admin,sql}=await fixture(t);
 assert.equal((await call('admin/workspaces')).status,200);
 assert.equal((await call('recruit/applications')).status,200);
 assert.equal((await call('auth/settings')).status,200);
 assert.equal((await call('mail/settings')).status,200);
 assert.equal((await call('auth/settings','POST',{clientId:'',secret:'',enabled:false})).status,200);
 process.env.RESEND_API_KEY='re_test_key';
 assert.equal((await call('mail/settings','POST',{from:'MCar Lead <mail@example.invalid>',apiKey:''})).status,200);
 const created=await call('admin/workspaces','POST',{requestId:'workspace-req-0001',name:'Bangkok Auto',managerName:'Mali',managerEmail:' Manager@Example.invalid ',locale:'th'});
 assert.equal(created.status,200,JSON.stringify(created.data));
 assert.match(created.data.workspace.id,/^ws-/);assert.equal(created.data.invite.email,'manager@example.invalid');
 assert.equal(sql.prepare('SELECT role FROM crm_invites WHERE id=?').get(created.data.invite.id).role,'manager');
 const replacement=await call(`admin/workspaces/${created.data.workspace.id}/manager-invite`,'POST',{requestId:'manager-replacement-01',name:'Manager Two',email:'manager2@example.invalid',locale:'en'});
 assert.equal(replacement.status,200,JSON.stringify(replacement.data));assert.equal(sql.prepare('SELECT revoked FROM crm_invites WHERE id=?').get(created.data.invite.id).revoked,1);
 const accountId='external-manager';
 sql.prepare('INSERT INTO crm_auth_accounts(id,email,name,member_user_id,created_at) VALUES(?,?,?,?,?)').run(accountId,'manager2@example.invalid','Manager Two',null,Date.now());
 const raw=createHash('sha256').update('external-cookie').digest('hex');
 sql.prepare('INSERT INTO crm_auth_sessions(token_hash,account_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(raw).digest('hex'),accountId,Date.now()+86400000,Date.now());
 const external='__Host-mcar_session='+raw;
 assert.equal((await call('join','POST',{locale:'en'},external)).status,200);
 const session=await call('session','GET',undefined,external);
 assert.equal(session.data.viewer.role,'manager');assert.equal(session.data.viewer.isPlatformAdmin,false);assert.equal(session.data.workspace.id,created.data.workspace.id);
 assert.equal(sql.prepare('SELECT owner_user_id FROM crm_workspaces WHERE id=?').get(created.data.workspace.id).owner_user_id,accountId);
 for(const route of ['admin/workspaces','recruit/applications','auth/settings','mail/settings'])assert.deepEqual((await call(route,'GET',undefined,external)).data,{error:'FORBIDDEN'});
 assert.deepEqual((await call('mail/test','POST',{requestId:'mail-test-req-01'},external)).data,{error:'FORBIDDEN'});
 assert.deepEqual((await call('auth/settings','POST',{},external)).data,{error:'FORBIDDEN'});
 assert.deepEqual((await call('recruit/applications/application-1','PATCH',{status:'closed',version:1},external)).data,{error:'FORBIDDEN'});
 assert.equal((await call('admin/workspaces','GET',undefined,external)).status,403);
 assert.equal(session.data.data.leads.length,12);
 const primary=await call('session');assert.equal(primary.data.workspace.id,'primary');assert.ok(!JSON.stringify(session.data).includes('owner@example.invalid'));
 const rename=await call('workspace','PATCH',{name:'Bangkok Auto Renamed'},external);assert.equal(rename.status,200);assert.equal(rename.data.workspace.name,'Bangkok Auto Renamed');
 const salesInvite=await call('invites','POST',{name:'Primary Sales',email:'primary-sales@example.invalid',requestId:'sales-invite-0001'},admin);
 assert.equal(salesInvite.status,200);assert.equal(sql.prepare('SELECT role FROM crm_invites WHERE id=?').get(salesInvite.data.id).role,'sales');
 const salesRaw=createHash('sha256').update('primary-sales-cookie').digest('hex');
 sql.prepare('INSERT INTO crm_auth_accounts(id,email,name,member_user_id,created_at) VALUES(?,?,?,?,?)').run('primary-sales-account','primary-sales@example.invalid','Primary Sales',null,Date.now());
 sql.prepare('INSERT INTO crm_auth_sessions(token_hash,account_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(salesRaw).digest('hex'),'primary-sales-account',Date.now()+86400000,Date.now());
 const sales=await call('join','POST',{locale:'en'},'__Host-mcar_session='+salesRaw);assert.equal(sales.status,200);
 assert.equal((await call('session','GET',undefined,'__Host-mcar_session='+salesRaw)).data.viewer.role,'sales');
 assert.equal((await call('admin/workspaces','POST',{requestId:'workspace-req-0001',name:'Changed',managerName:'Mali',managerEmail:'manager@example.invalid'},admin)).data.workspace.name,'Bangkok Auto Renamed');
});

test('CPL flag controls mutations and employee management synchronizes members and lead ownership',async t=>{
 const {call,mutate,admin,sql}=await fixture(t);
 const provision=await call('admin/workspaces','POST',{requestId:'workspace-req-0002',name:'Team Store',managerName:'Manager',managerEmail:'team@example.invalid'});
 const ws=provision.data.workspace.id;
 sql.prepare('UPDATE crm_workspaces SET data=? WHERE id=?').run(JSON.stringify({...JSON.parse(sql.prepare('SELECT data FROM crm_workspaces WHERE id=?').get(ws).data),features:{cplBilling:false}}),ws);
 const managerId='team-manager',manager= (function(){const cookie=createHash('sha256').update('cookie-'+managerId).digest('hex');sql.prepare('INSERT INTO crm_members(user_id,workspace_id,role,employee_id,name,email,locale,active,created_at) VALUES(?,?,?,?,?,?,?,?,?)').run(managerId,ws,'manager',null,'Manager','team@example.invalid','en',1,Date.now());sql.prepare('UPDATE crm_auth_accounts SET member_user_id=? WHERE email=?').run(managerId,'team@example.invalid');return '__Host-mcar_session='+cookie;})();
 // Use an authenticated account session for the provisioned manager identity.
 const token=createHash('sha256').update('team-cookie').digest('hex');
 sql.prepare('INSERT INTO crm_auth_accounts(id,email,name,member_user_id,created_at) VALUES(?,?,?,?,?)').run('team-login','team@example.invalid','Manager',managerId,Date.now());
 sql.prepare('INSERT INTO crm_auth_sessions(token_hash,account_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),'team-login',Date.now()+86400000,Date.now());
 const team='__Host-mcar_session='+token;
 let result=await mutate(team,'billing.accept',{id:'LD-1001'});assert.deepEqual(result.data,{error:'CPL_DISABLED'});assert.equal(result.status,403);
 result=await mutate(team,'invoice',{period:'2026-12'});assert.deepEqual(result.data,{error:'CPL_DISABLED'});
 assert.equal((await call(`admin/workspaces/${ws}`,'PATCH',{cplBilling:true})).status,200);
 result=await mutate(team,'billing.accept',{id:'LD-1001'});assert.equal(result.status,200);
 const memberId='bound-sales';sql.prepare('INSERT INTO crm_members(user_id,workspace_id,role,employee_id,name,email,locale,active,created_at) VALUES(?,?,?,?,?,?,?,?,?)').run(memberId,ws,'sales','mali','Mali','mali@example.invalid','en',1,Date.now());
 let changed=await mutate(team,'employee.update',{employeeId:'mali',name:'Mali Updated',thai:'มะลิใหม่'});assert.equal(changed.status,200);
 assert.equal(sql.prepare('SELECT name FROM crm_members WHERE user_id=?').get(memberId).name,'Mali Updated');
 changed=await mutate(team,'employee.archive',{employeeId:'mali',active:false,reassignTo:'arun'});assert.equal(changed.status,200);
 const state=JSON.parse(sql.prepare('SELECT data FROM crm_workspaces WHERE id=?').get(ws).data);
 assert.equal(state.employees.find(e=>e.id==='mali').active,false);
 assert.ok(state.leads.filter(l=>l.id==='LD-1004'||l.id==='LD-1011').every(l=>l.owner==='arun'&&l.acceptedAt===null));
 assert.equal(sql.prepare('SELECT active FROM crm_members WHERE user_id=?').get(memberId).active,0);
 changed=await mutate(team,'employee.archive',{employeeId:'arun',active:false,reassignTo:null});assert.equal(changed.status,200);
 const unassigned=JSON.parse(sql.prepare('SELECT data FROM crm_workspaces WHERE id=?').get(ws).data).leads.filter(l=>l.id==='LD-1003'||l.id==='LD-1004'||l.id==='LD-1006'||l.id==='LD-1011');
 assert.ok(unassigned.every(lead=>lead.owner===null&&lead.assignedAt===null&&lead.acceptedAt===null));
 assert.ok(unassigned.every(lead=>lead.activities[0].key==='reassignedUnassigned'));
 const add=await mutate(team,'employee.create',{name:'New Seller',thai:'ผู้ขายใหม่'});assert.equal(add.status,200);assert.ok(add.data.data.employees.some(e=>e.name==='New Seller'&&e.thai==='ผู้ขายใหม่'));
 const noCpl=await call('admin/workspaces/'+ws,'PATCH',{cplBilling:false});assert.equal(noCpl.status,200);
});

test('mail settings fall back to primary and CPL UI stays hidden in SaaS mode',async t=>{
 const {out,sql}=await fixture(t);
 const {mailSettingsView,saveMailSettings}=await import(path.join(out,'mail-service.js'));
 const env={CRM_MAIL_SETTINGS_KEY:Buffer.alloc(32,7).toString('base64'),CRM_PUBLIC_ORIGIN:'https://mechanichead.com'};
 await saveMailSettings(globalThis.__mcarMultitenantTest.DB,env,'primary',{from:'MCar Lead <mail@example.invalid>',apiKey:'re_fixture_api_key_123'});
 const view=await mailSettingsView(globalThis.__mcarMultitenantTest.DB,env,'child-workspace');
 assert.equal(view.source,'stored');assert.equal(view.from,'MCar Lead <mail@example.invalid>');
 const crm=fs.readFileSync('app/crm.tsx','utf8'),pilot=fs.readFileSync('app/pilot-panel.tsx','utf8');
 assert.match(crm,/session\?\.data\.features\?\.cplBilling===true/);
 assert.match(crm,/cplEnabled&&selectedLead\.source==='platform'/);
 assert.match(pilot,/cplEnabled\?Number\(f\.get\('leadPrice'\)\):0/);
 assert.match(pilot,/\{cplEnabled&&<label>\{c\.leadPrice\}/);
 assert.ok(sql.prepare("SELECT count(*) AS n FROM crm_workspaces WHERE id='primary'").get().n===1);
});
