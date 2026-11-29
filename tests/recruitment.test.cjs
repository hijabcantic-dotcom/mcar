const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const {createHash,randomUUID}=require('node:crypto');
const ts=require('typescript');
const {test}=require('node:test');

test('public applications are durable, replay-safe and isolated from dealership records',async()=>{
 fs.mkdirSync('work',{recursive:true});
 const out=fs.mkdtempSync(path.resolve('work/recruitment-qa-'));
 const sql=new DatabaseSync(':memory:');
 const previousMailKey=process.env.CRM_MAIL_SETTINGS_KEY;
 try{
  for(const file of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sql.exec(fs.readFileSync('drizzle/'+file,'utf8'));
  const db={prepare(query){let args=[];const p={bind(...v){args=v;return p;},async first(){return sql.prepare(query).get(...args)||null;},async all(){return {results:sql.prepare(query).all(...args)};},async run(){return {meta:{changes:Number(sql.prepare(query).run(...args).changes)}};}};return p;}};
  process.env.CRM_MAIL_SETTINGS_KEY='test-only-key';
  fs.writeFileSync(path.join(out,'package.json'),'{"type":"module"}');
  fs.writeFileSync(path.join(out,'fixtures.js'),'export const getDatabase=()=>globalThis.__mcarRecruitmentTest.DB;');
  for(const file of ['server','client-network','account-auth','recruitment-server','business','dealer-workflow','form-draft','customer-edit','intake-shared','intake-server','line-service','mail-service','mail-crypto','mail-template','pilot-backups']){
   const js=ts.transpileModule(fs.readFileSync('lib/'+file+'.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
   fs.writeFileSync(path.join(out,file+'.js'),js.replace(/from '(\.\/[^']+)'/g,"from '$1.js'").replace("from './database.js'","from './fixtures.js'"));
  }
  globalThis.__mcarRecruitmentTest={DB:db};
  const {handle}=await import(path.join(out,'server.js'));
  const now=Date.now(),baseline=JSON.stringify({employees:[{id:'s1',name:'Sales',active:true}],leads:[{id:'original-lead'}],invoices:[{id:'original-invoice'}]});
  sql.prepare('INSERT INTO crm_workspaces(id,name,owner_user_id,revision,data,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').run('primary','Original','manager',42,baseline,now,now);
  const makeSession=(id,role,employee)=>{
   const email=id+'@example.invalid',cookie=createHash('sha256').update(id).digest('hex');
   if(role)sql.prepare('INSERT INTO crm_members(user_id,workspace_id,role,employee_id,name,email,locale,active,created_at) VALUES(?,?,?,?,?,?,?,?,?)').run(id,'primary',role,employee,id,email,'en',1,now);
   sql.prepare('INSERT INTO crm_auth_accounts(id,email,name,member_user_id,created_at) VALUES(?,?,?,?,?)').run(id,email,id,role?id:null,now);
   sql.prepare('INSERT INTO crm_auth_sessions(token_hash,account_id,expires_at,created_at) VALUES(?,?,?,?)').run(createHash('sha256').update(cookie).digest('hex'),id,now+3600000,now);
   return '__Host-mcar_session='+cookie;
  };
  const owner=makeSession('manager','manager',null),sales=makeSession('sales','sales','s1'),outsider=makeSession('outside',null,null);
  const origin='https://mechanichead.com',route='recruit/applications';
  const api=(method,body,cookie='',suffix='',requestOrigin=origin,ip='192.0.2.10')=>handle(new Request(origin+'/api/'+route+suffix,{method,headers:{cookie,Origin:requestOrigin,'Content-Type':'application/json','x-vercel-forwarded-for':ip},body:body===undefined?undefined:JSON.stringify(body)}),route+suffix);
  const application={requestId:randomUUID(),dealership:'โชว์รูมทดสอบ',city:'กรุงเทพฯ',contactName:'ทดสอบ',email:'Dealer@Example.invalid',phone:'+66 81 000 0000',kind:'used',teamSize:'2-3',enquiries:'30-100',tools:'表格和聊天',goal:'Record follow-ups',feedback:true,privacy:true,locale:'th',website:''};
  assert.equal((await api('POST',application,'','','https://other.example')).status,403);
  assert.equal((await api('POST',{...application,feedback:false})).status,400);
  assert.equal((await api('POST',{...application,website:'bot'})).status,400);
  const responses=await Promise.all(Array.from({length:8},()=>api('POST',application)));
  for(const response of responses){assert.equal(response.status,200);assert.deepEqual(await response.json(),{id:application.requestId,received:true});}
  assert.equal(sql.prepare('SELECT count(*) AS n FROM crm_pilot_applications').get().n,1);
  assert.equal((await api('POST',{...application,goal:'changed'})).status,409);
  assert.equal((await api('GET')).status,401);
  assert.equal((await api('GET',undefined,sales)).status,403);
  assert.equal((await api('GET',undefined,outsider)).status,403);
  const list=await (await api('GET',undefined,owner)).json();
  assert.equal(list.total,1);assert.equal(list.applications[0].email,'dealer@example.invalid');
  assert.equal(list.applications[0].dealership,application.dealership);
  assert.equal(list.applications[0].ip_hash,undefined);assert.equal(list.applications[0].payload_hash,undefined);
  const suffix='/'+application.requestId;
  assert.equal((await api('PATCH',{status:'contacted',version:1},sales,suffix)).status,403);
  assert.equal((await api('PATCH',{status:'contacted',version:1},owner,suffix)).status,200);
  assert.equal((await api('PATCH',{status:'selected',version:1},owner,suffix)).status,409);
  assert.deepEqual({...sql.prepare('SELECT status,version FROM crm_pilot_applications').get()},{status:'contacted',version:2});
  for(let i=0;i<2;i++)assert.equal((await api('POST',{...application,requestId:randomUUID()})).status,200);
  assert.equal((await api('POST',{...application,requestId:randomUUID()})).status,429);
  const optional = {...application, email:'optional@example.invalid', tools:''};
  const submitOptional = body => api('POST', body, '', '', origin, '192.0.2.11');
  const stored = sql.prepare('SELECT enquiries,tools,phone FROM crm_pilot_applications WHERE id=?');
  for (const enquiries of [undefined, '']) {
   const requestId = randomUUID();
   const response = await submitOptional({...optional,requestId,enquiries});
   assert.equal(response.status,200);
   assert.deepEqual({...stored.get(requestId)},{enquiries:'unknown',tools:'',phone:application.phone});
  }
  const lineId = {...optional,requestId:randomUUID(),phone:'@siam_auto99'};
  assert.equal((await submitOptional(lineId)).status,200);
  assert.equal(stored.get(lineId.requestId).phone,lineId.phone);
  for (const phone of ['<script>', '@siam_auto99\n', '"quoted"', 'a'.repeat(41)]) {
   assert.equal((await submitOptional({...lineId,requestId:randomUUID(),phone})).status,400);
  }
  assert.equal(sql.prepare('SELECT count(*) AS n FROM crm_auth_accounts').get().n,3);
  assert.deepEqual({...sql.prepare('SELECT revision,data FROM crm_workspaces').get()},{revision:42,data:baseline});
 }finally{if(previousMailKey===undefined)delete process.env.CRM_MAIL_SETTINGS_KEY;else process.env.CRM_MAIL_SETTINGS_KEY=previousMailKey;delete globalThis.__mcarRecruitmentTest;sql.close();fs.rmSync(out,{recursive:true,force:true});}
});
