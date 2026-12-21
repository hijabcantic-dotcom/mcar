const assert=require('node:assert/strict');
const fs=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const {createHash,randomUUID}=require('node:crypto');
const ts=require('typescript');
const {test}=require('node:test');

function transpileLib(out, files) {
 for(const file of files){
  const js=ts.transpileModule(fs.readFileSync('lib/'+file+'.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
  fs.mkdirSync(path.dirname(path.join(out,file+'.js')),{recursive:true});
  fs.writeFileSync(path.join(out,file+'.js'),js.replace(/from '(\.\/[^']+)'/g,"from '$1.js'").replace(/from '(\.\.\/[^']+)'/g,"from '$1.js'").replace("from '../database.js'","from '../fixtures.js'").replace("from './database.js'","from './fixtures.js'"));
 }
}

async function fixture(t){
 fs.mkdirSync('work',{recursive:true});
 const out=fs.mkdtempSync(path.resolve('work/recruitment-qa-'));
 const sql=new DatabaseSync(':memory:');
 const envKeys=['CRM_MAIL_SETTINGS_KEY','CRM_PUBLIC_ORIGIN','RESEND_API_KEY','CRM_EMAIL_FROM',
  'CRM_OWNER_EMAIL','CRM_PILOT_NOTIFY_EMAIL','CRM_NOTIFY_WEBHOOK_URL','CRM_SUPPORT_LINE_URL','CRM_SUPPORT_EMAIL','CRM_GA_MEASUREMENT_ID','CRM_GTM_ID','CRM_GSC_VERIFICATION'];
 const previousEnv=Object.fromEntries(envKeys.map(key=>[key,process.env[key]]));
 t.after(()=>{
  for(const key of envKeys){
   if(previousEnv[key]===undefined)delete process.env[key];
   else process.env[key]=previousEnv[key];
  }
  delete globalThis.__mcarRecruitmentTest;
  sql.close();
  fs.rmSync(out,{recursive:true,force:true});
 });
 for(const key of envKeys)delete process.env[key];
 for(const file of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sql.exec(fs.readFileSync('drizzle/'+file,'utf8'));
 const db={
  prepare(query){
   let args=[];
   const statement={
    bind(...values){args=values;return statement;},
    async first(){return sql.prepare(query).get(...args)||null;},
    async all(){return {results:sql.prepare(query).all(...args)};},
    run(){return {meta:{changes:Number(sql.prepare(query).run(...args).changes)}};},
   };
   return statement;
  },
  async batch(statements){
   sql.exec('BEGIN');
   try{
    const results=statements.map(statement=>statement.run());
    sql.exec('COMMIT');
    return results;
   }catch(error){sql.exec('ROLLBACK');throw error;}
  },
 };
 process.env.CRM_MAIL_SETTINGS_KEY='test-only-key';
 process.env.CRM_PUBLIC_ORIGIN='https://mechanichead.com';
 fs.writeFileSync(path.join(out,'package.json'),'{"type":"module"}');
 fs.writeFileSync(path.join(out,'fixtures.js'),'export const getDatabase=()=>globalThis.__mcarRecruitmentTest.DB;');
 transpileLib(out,['server','ai-client','sales-desk','ai-service','ai-redact','ai-brief','ai-copy','i18n','client-network','account-auth','recruitment-server','inquiry-notify','pilot-funnel','analytics','referral','business','dealer-workflow','gamification','form-draft','customer-edit','intake-shared','intake-server','line-service','mail-service','mail-crypto','mail-template','pilot-backups','site-config','billing/provider','billing/paddle','billing/service','pricing-config']);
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
 const request=(target,method,body,cookie='',requestOrigin=origin,ip='192.0.2.10',afterResponse)=>handle(new Request(origin+'/api/'+target,{method,headers:{cookie,Origin:requestOrigin,'Content-Type':'application/json','x-vercel-forwarded-for':ip},body:body===undefined?undefined:JSON.stringify(body)}),target,afterResponse);
 const api=(method,body,cookie='',suffix='',requestOrigin=origin,ip='192.0.2.10')=>request(route+suffix,method,body,cookie,requestOrigin,ip);
 const application={requestId:randomUUID(),dealership:'โชว์รูมทดสอบ',city:'กรุงเทพฯ',contactName:'ทดสอบ',email:'Dealer@Example.invalid',phone:'+66 81 000 0000',kind:'used',teamSize:'2-3',enquiries:'30-100',tools:'表格和聊天',goal:'Record follow-ups',feedback:true,privacy:true,locale:'th',website:''};
 return {api,request,sql,db,out,application,owner,sales,outsider,baseline};
}

test('pilot dealer names are sanitized and limited to 80 characters', async t => {
 const out=fs.mkdtempSync(path.join(tmpdir(),'pilot-dealer-'));
 t.after(()=>fs.rmSync(out,{recursive:true,force:true}));
 fs.writeFileSync(path.join(out,'package.json'),'{"type":"module"}');
 transpileLib(out,['seo','site-config','calculator-copy','loan-calculator-copy','pdpa-template-copy','guide-copy','recruitment-copy', 'pricing-config', 'pricing-copy', 'refund-copy','site-copy','loan-calculator-math','loan-model-copy', 'margin-calculator-copy', 'transfer-fee-copy', 'script-templates-copy']);
 const {resolvePilotDealer}=await import(path.join(out,'seo.js'));

 assert.equal(resolvePilotDealer('โชว์รูมกรุงเทพ'), 'โชว์รูมกรุงเทพ');
 assert.equal(resolvePilotDealer('Bangkok Auto'), 'Bangkok Auto');
 assert.equal(resolvePilotDealer(['First Dealer', 'Second Dealer']), 'First Dealer');
 assert.equal(resolvePilotDealer([undefined, 'First String']), 'First String');
 assert.equal(resolvePilotDealer('  Bangkok \u00A0  Auto  '), 'Bangkok Auto');
 assert.equal(resolvePilotDealer('\u0000<Ban\t\ngkok> \u001FAuto\u007F'), 'Bangkok Auto');
 assert.equal(resolvePilotDealer('A'.repeat(81)), 'A'.repeat(80));
 assert.equal(resolvePilotDealer('A'.repeat(79)+' Auto'), 'A'.repeat(79));
 assert.equal(resolvePilotDealer(' <\u0000> '), '');
 assert.equal(resolvePilotDealer(''), '');
 assert.equal(resolvePilotDealer([]), '');
 assert.equal(resolvePilotDealer(), '');
});

test('pilot invite copy includes a dealer placeholder in all three locales', async t => {
 const out=fs.mkdtempSync(path.join(tmpdir(),'pilot-copy-'));
 t.after(()=>fs.rmSync(out,{recursive:true,force:true}));
 fs.writeFileSync(path.join(out,'package.json'),'{"type":"module"}');
 transpileLib(out,['recruitment-copy']);
 const {recruitmentCopy}=await import(path.join(out,'recruitment-copy.js'));

 for(const lang of ['zh', 'en', 'th']){
  assert.match(recruitmentCopy[lang].personalBadge, /\{dealer\}/);
  assert.match(recruitmentCopy[lang].personalNote, /\{dealer\}/);
 }
});

test('public applications are durable, replay-safe and isolated from dealership records',async t=>{
  const {api,sql,application,owner,sales,outsider,baseline}=await fixture(t);
  assert.equal((await api('POST',application,'','','https://other.example')).status,403);
  assert.equal((await api('POST',{...application,feedback:false})).status,400);
  assert.equal((await api('POST',{...application,website:'bot'})).status,400);
  const attributed={...application,utmSource:' google ',utmMedium:'cpc\n',utmCampaign:'bkk_pilot'.repeat(15)};
  const responses=await Promise.all(Array.from({length:8},()=>api('POST',attributed)));
  for(const response of responses){assert.equal(response.status,200);assert.deepEqual(await response.json(),{id:application.requestId,received:true});}
  assert.equal(sql.prepare('SELECT count(*) AS n FROM crm_pilot_applications').get().n,1);
  assert.equal((await api('POST',{...application,goal:'changed'})).status,409);
  assert.equal((await api('GET')).status,401);
  assert.equal((await api('GET',undefined,sales)).status,403);
  assert.equal((await api('GET',undefined,outsider)).status,403);
  const list=await (await api('GET',undefined,owner)).json();
  assert.equal(list.total,1);assert.equal(list.applications[0].email,'dealer@example.invalid');
  assert.equal(list.applications[0].dealership,application.dealership);
  const {utm_source,utm_medium,utm_campaign}=list.applications[0];
  assert.deepEqual({utm_source,utm_medium,utm_campaign},{utm_source:'google',utm_medium:'cpc',utm_campaign:attributed.utmCampaign.slice(0,100)});
  assert.equal((await api('POST',{...attributed,utmSource:'changed'})).status,200);
  assert.equal(sql.prepare('SELECT utm_source FROM crm_pilot_applications WHERE id=?').get(application.requestId).utm_source,'google');
  assert.equal(list.applications[0].ip_hash,undefined);assert.equal(list.applications[0].payload_hash,undefined);
  const suffix='/'+application.requestId;
  assert.equal((await api('PATCH',{status:'contacted',version:1},sales,suffix)).status,403);
  assert.equal((await api('PATCH',{status:'contacted',version:1},owner,suffix)).status,200);
  assert.equal((await api('PATCH',{status:'selected',version:1},owner,suffix)).status,409);
  assert.deepEqual({...sql.prepare('SELECT status,version FROM crm_pilot_applications').get()},{status:'contacted',version:2});
  for(let i=0;i<2;i++)assert.equal((await api('POST',{...application,requestId:randomUUID()})).status,200);
  assert.equal((await api('POST',{...application,requestId:randomUUID()})).status,429);
  const optional = {...application, email:'optional@example.invalid', tools:''};
  const submitOptional = body => api('POST', body, '', '', undefined, '192.0.2.11');
  const stored = sql.prepare('SELECT enquiries,tools,phone,utm_source,utm_medium,utm_campaign FROM crm_pilot_applications WHERE id=?');
  for (const enquiries of [undefined, '']) {
   const requestId = randomUUID();
   const response = await submitOptional({...optional,requestId,enquiries});
   assert.equal(response.status,200);
   assert.deepEqual({...stored.get(requestId)},{enquiries:'unknown',tools:'',phone:application.phone,utm_source:'',utm_medium:'',utm_campaign:''});
  }
  const lineId = {...optional,requestId:randomUUID(),phone:'@siam_auto99'};
  assert.equal((await submitOptional(lineId)).status,200);
  assert.equal(stored.get(lineId.requestId).phone,lineId.phone);
  for (const phone of ['<script>', '@siam_auto99\n', '"quoted"', 'a'.repeat(41)]) {
   assert.equal((await submitOptional({...lineId,requestId:randomUUID(),phone})).status,400);
  }
  assert.equal(sql.prepare('SELECT count(*) AS n FROM crm_auth_accounts').get().n,3);
  assert.deepEqual({...sql.prepare('SELECT revision,data FROM crm_workspaces').get()},{revision:42,data:baseline});
});

test('quick inquiry reuses the pilot inbox, consent checks and idempotent receipt', async t => {
 const {request,sql,baseline}=await fixture(t);
 process.env.CRM_NOTIFY_WEBHOOK_URL='https://open.feishu.cn/hook';
 const queued=[];
 const webhook=t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:204}));
 const inquiry={requestId:randomUUID(),name:'Mali',email:'Mali@example.invalid',phone:'@mali',
  message:'Can you call me on LINE?',locale:'en',pagePath:'/demo',website:'',privacy:true};
 const send=(body,origin)=>request('recruit/inquiry','POST',body,'',origin,undefined,task=>queued.push(task));
 assert.equal((await send(inquiry,'https://other.example')).status,403);
 for(const fields of [{privacy:false},{website:'bot'},{locale:'ja'},{pagePath:'//other.example'},{message:' '}]){
  assert.equal((await send({...inquiry,...fields})).status,400);
 }
 for(let i=0;i<2;i++){
  const response=await send(inquiry);
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{id:inquiry.requestId,received:true});
 }
 const result=sql.prepare('SELECT dealership,city,tools,goal,email,phone,utm_source,utm_medium,utm_campaign FROM crm_pilot_applications').all();
 assert.deepEqual(result.map(row=>({...row})),[{dealership:'Quick Web Inquiry',city:'Web Inquiry',tools:'web_widget',
  goal:inquiry.message,email:'mali@example.invalid',phone:'@mali',utm_source:'web_widget',utm_medium:'quick_inquiry',utm_campaign:'/demo'}]);
 assert.equal((await send({...inquiry,message:'Changed request'})).status,409);
 assert.equal(queued.length,1);
 assert.equal(webhook.mock.callCount(),0);
 assert.equal(await queued[0](),true);
 assert.match(JSON.parse(webhook.mock.calls[0].arguments[1].body).content.text,/New web inquiry/);
 assert.deepEqual({...sql.prepare('SELECT revision,data FROM crm_workspaces').get()},{revision:42,data:baseline});
});

test('public funnel records Bangkok daily counts and returns only 30 days to managers',async t=>{
 const now = Date.UTC(2026,10,28,17,30);
 t.mock.method(Date,'now',()=>now);
 const {request,api,sql,owner,sales}=await fixture(t);
 const track=(event,lang,utmSource,origin)=>request('recruit/events','POST',{event,lang,utmSource},'',origin);
 const getFunnel=async ()=>(await (await api('GET',undefined,owner)).json()).funnel;
 assert.deepEqual(await getFunnel(),{days:30,totals:{pilot_view:0,pilot_video_play:0,pilot_cta_click:0,pilot_line_click:0,pilot_form_start:0,pilot_submit_success:0,demo_view:0,quote_png_download:0,inquiry_submit_success:0},bySource:[]});
 assert.equal((await track('unknown','en','search')).status,400);
 assert.equal((await track('pilot_view','en','search','https://other.example')).status,403);
 const repeated=await Promise.all(Array.from({length:4},()=>track('pilot_view','en','search')));
 for(const response of repeated){
  assert.equal(response.status,200);
  assert.equal(response.headers.get('Set-Cookie'),null);
  assert.deepEqual(await response.json(),{ok:true});
 }
 assert.deepEqual({...sql.prepare('SELECT * FROM crm_pilot_funnel_daily').get()},{
  id:'2026-11-29|pilot_view|en|search',day:'2026-11-29',event:'pilot_view',lang:'en',utm_source:'search',count:4,updated_at:now,
 });
 for(const [event,lang,source] of [
  ['pilot_view','zh','search'],['pilot_form_start','th','search'],['pilot_submit_success','th','search'],
  ['pilot_line_click','wrong','wrong@example.invalid'],['pilot_video_play',undefined,'search\n'],['pilot_cta_click','en','search'],
  ['demo_view','en','tools'],['quote_png_download','th','tools'],['inquiry_submit_success','zh','tools'],
 ])assert.equal((await track(event,lang,source)).status,200);
 const direct=sql.prepare("SELECT event,lang,utm_source FROM crm_pilot_funnel_daily WHERE utm_source='direct' ORDER BY event").all();
 assert.deepEqual(direct.map(row=>({...row})),[
  {event:'pilot_line_click',lang:'th',utm_source:'direct'}, {event:'pilot_video_play',lang:'th',utm_source:'direct'},
 ]);
 const seed=sql.prepare('INSERT INTO crm_pilot_funnel_daily (id,day,event,lang,utm_source,count,updated_at) VALUES (?,?,?,?,?,?,?)');
 for(const [day,count] of [['2026-10-30',100],['2026-10-31',3],['2026-11-30',100]]){
  seed.run(`${day}|pilot_view|th|other`,day,'pilot_view','th','other',count,now);
 }
 assert.equal((await api('GET',undefined,sales)).status,403);
 assert.deepEqual(await getFunnel(),{
  days:30,totals:{pilot_view:8,pilot_video_play:1,pilot_cta_click:1,pilot_line_click:1,pilot_form_start:1,pilot_submit_success:1,demo_view:1,quote_png_download:1,inquiry_submit_success:1},
  bySource:[{source:'search',views:5,starts:1,submits:1,lineClicks:0},
   {source:'other',views:3,starts:0,submits:0,lineClicks:0},{source:'direct',views:0,starts:0,submits:0,lineClicks:1}],
 });
 for(let i=0;i<9;i++)assert.equal((await track('pilot_view','th','source-'+i)).status,200);
 assert.deepEqual((await getFunnel()).bySource.map(({source})=>source),[
  'search','other','source-0','source-1','source-2','source-3','source-4','source-5',
 ]);
});

test('built-in funnel fetch omits cookies and sends only allowed event fields',async t=>{
 const {out}=await fixture(t);
 const {trackEvent}=await import(path.join(out,'analytics.js'));
 const dispatchEvent=t.mock.fn();
 const gtag=t.mock.fn();
 let attribution={utm_source:'dealer-guide',utm_campaign:'pilot'};
 globalThis.window={sessionStorage:{getItem:()=>JSON.stringify(attribution)},dispatchEvent,gtag};
 t.after(()=>delete globalThis.window);
 const send=t.mock.method(globalThis,'fetch',()=>Promise.reject(new Error('offline')));
 trackEvent('pilot_video_play',{lang:'zh',source:'preview'});
 trackEvent('pilot_submit_error',{lang:'en',code:'NETWORK'});
 attribution={utm_source:'contact@example.invalid'};
 trackEvent('pilot_view');
 assert.equal(send.mock.callCount(),2);
 const [[url,options],[,directOptions]]=send.mock.calls.map(call=>call.arguments);
 assert.equal(url,'/api/recruit/events');
 assert.equal(options.method,'POST');
 assert.equal(options.credentials,'omit');
 assert.equal(options.keepalive,true);
 assert.deepEqual(JSON.parse(options.body),{event:'pilot_video_play',lang:'zh',utmSource:'dealer-guide'});
 assert.deepEqual(JSON.parse(directOptions.body),{event:'pilot_view',lang:'th',utmSource:''});
 assert.equal(dispatchEvent.mock.callCount(),3);
 assert.equal(gtag.mock.callCount(),3);
});

const lineUrl='https://line.me/ti/p/example-fixture?one=1&two=2';
const sender={
 CRM_PUBLIC_ORIGIN:'https://mechanichead.com',
 RESEND_API_KEY:'re_fixture_only',
 CRM_EMAIL_FROM:'MCar Lead <notifications@example.invalid>',
};

test('public runtime settings only expose validated values',async t=>{
 const {out}=await fixture(t);
 const {getPublicSiteConfig,getPublicPageContacts,PUBLIC_SOCIAL_DEFAULTS}=await import(path.join(out,'site-config.js'));
 assert.ok(Object.isFrozen(PUBLIC_SOCIAL_DEFAULTS));
 assert.equal(getPublicPageContacts({}).supportEmail,'hello@mechanichead.com');
 assert.equal(getPublicPageContacts({CRM_SUPPORT_EMAIL:'bad address'}).supportEmail,'hello@mechanichead.com');
 const defaults=getPublicSiteConfig({});
 assert.equal(defaults.lineUrl,'');
 assert.equal(defaults.facebookUrl,'');
 assert.equal(defaults.gaId,'');
 assert.equal(defaults.gtmId,'');
 assert.equal(defaults.gscVerification,'');
 assert.equal(defaults.metaPixelId,'');
 assert.equal(defaults.lineTagId,'');
 assert.match(defaults.supportEmail,/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
 const gscVerification=Buffer.from('search-console fixture').toString('base64url');
 const lineTagId='1234abcd-5678-90ef-abcd-1234567890ef';
 const facebookUrl='https://www.facebook.com/profile.php?id=100094296596299';
 assert.deepEqual(getPublicSiteConfig({
  CRM_SUPPORT_LINE_URL:' '+lineUrl+' ',
  CRM_SUPPORT_FACEBOOK_URL:facebookUrl,
  CRM_SUPPORT_EMAIL:' contact@example.invalid ',
  CRM_GA_MEASUREMENT_ID:' G-ABCD1234 ',
  CRM_GTM_ID:' GTM-WDCGVRRH ',
  CRM_GSC_VERIFICATION:' '+gscVerification+' ',
  CRM_META_PIXEL_ID:' 123456789012345 ',
  CRM_LINE_TAG_ID:' '+lineTagId+' ',
 }),{lineUrl,facebookUrl,supportEmail:'contact@example.invalid',gaId:'G-ABCD1234',gtmId:'GTM-WDCGVRRH',gscVerification,metaPixelId:'123456789012345',lineTagId});
 for(const url of ['https://facebook.com/example','https://m.facebook.com/example','https://fb.com/example']){
  assert.equal(getPublicSiteConfig({CRM_SUPPORT_FACEBOOK_URL:url}).facebookUrl,url);
 }
 for(const url of [
  'javascript:alert(1)','http://facebook.com/','https://facebook.com.example.invalid','https://evilfacebook.com',
  'https://facebook.com@evil.example','https://user@facebook.com','https://user:password@www.facebook.com',
  'https:facebook.com','https:///facebook.com','https://facebook.com\\evil','https://facebook.com/a b',
  ' https://fb.com/example','https://fb.com/example\n','https://fb.com/\u0000','https://fb.com/\u007f','https://fb.com/\u0085',
 ]){
  assert.equal(getPublicSiteConfig({CRM_SUPPORT_FACEBOOK_URL:url}).facebookUrl,'',url);
 }
 assert.equal(getPublicSiteConfig({CRM_SUPPORT_LINE_URL:'https://lin.ee/example-fixture'}).lineUrl,'https://lin.ee/example-fixture');
 for(const url of ['javascript:alert(1)','http://line.me/','https://example.invalid','https://line.me.example.invalid','https://line.me@evil.example','https:line.me','https:///line.me']){
  assert.equal(getPublicSiteConfig({CRM_SUPPORT_LINE_URL:url}).lineUrl,'',url);
 }
 for(const id of ['G-abc123','UA-1234','G-ABC','G-'+'A'.repeat(21),"G-ABCD';"]){
  assert.equal(getPublicSiteConfig({CRM_GA_MEASUREMENT_ID:id}).gaId,'',id);
 }
 for(const id of ['GTM-abc123','G-ABCD1234','GTM-ABC','GTM-'+'A'.repeat(21),"GTM-ABCD';"]){
  assert.equal(getPublicSiteConfig({CRM_GTM_ID:id}).gtmId,'',id);
 }
 for(const id of ['1234567','1'.repeat(21),'1234abcd',"12345678';"]){
  assert.equal(getPublicSiteConfig({CRM_META_PIXEL_ID:id}).metaPixelId,'',id);
 }
 for(const id of ['short','g'.repeat(12),'a'.repeat(65),"12345678';"]){
  assert.equal(getPublicSiteConfig({CRM_LINE_TAG_ID:id}).lineTagId,'',id);
 }
 for(const value of ['A'.repeat(15),'A'.repeat(129),gscVerification+'=',gscVerification+'<meta>',gscVerification+'\nX']){
  assert.equal(getPublicSiteConfig({CRM_GSC_VERIFICATION:value}).gscVerification,'',value);
 }
 assert.deepEqual(getPublicSiteConfig({CRM_SUPPORT_EMAIL:'two words@example.invalid'}),defaults);
});

function mailRecorder(reply=()=>Response.json({id:'synthetic-resend-id'})){
 const calls=[];
 const fetcher=async(url,options)=>{
  const call={url,options,key:options.headers['Idempotency-Key'],payload:JSON.parse(options.body)};
  calls.push(call);
  return reply(call);
 };
 return {calls,fetcher};
}

function verifyTransport(calls){
 for(const {url,options,key} of calls){
  assert.equal(url,'https://api.resend.com/emails');
  assert.equal(options.method,'POST');
  assert.equal(options.redirect,'manual');
  assert.ok(options.signal instanceof AbortSignal);
  assert.ok(!options.signal.aborted);
  assert.equal(options.headers.Authorization,'Bearer '+sender.RESEND_API_KEY);
  assert.ok(key);
 }
}

test('pilot email sends independent, escaped messages and quietly skips unconfigured mail',async t=>{
 const {sql,db,out,application}=await fixture(t);
 const {applicationInput}=await import(path.join(out,'recruitment-server.js'));
 const {sendPilotApplicationMails}=await import(path.join(out,'mail-service.js'));
 assert.equal(applicationInput({...application,locale:undefined}).locale,'th');
 const app=applicationInput({...application,dealership:'A & B <Auto>',contactName:'"Pat" <test>',
  goal:"Don't <script>",utmSource:'google',utmMedium:'cpc',utmCampaign:'bkk_pilot'});
 const reference=app.requestId.slice(0,8).toUpperCase();
 const {calls,fetcher}=mailRecorder();
 assert.deepEqual(await sendPilotApplicationMails(db,{},app,fetcher),{adminSent:false,applicantSent:false});
 assert.deepEqual(await sendPilotApplicationMails(db,{CRM_PUBLIC_ORIGIN:sender.CRM_PUBLIC_ORIGIN},app,fetcher),{adminSent:false,applicantSent:false});
 assert.equal(calls.length,0);

 const env={...sender,CRM_OWNER_EMAIL:'owner@example.invalid',CRM_PILOT_NOTIFY_EMAIL:' pilot@example.invalid ',CRM_SUPPORT_EMAIL:'hello@mechanichead.com',CRM_SUPPORT_LINE_URL:lineUrl};
 assert.deepEqual(await sendPilotApplicationMails(db,env,app,fetcher),{adminSent:true,applicantSent:true});
 verifyTransport(calls);
 const admin=calls.find(call=>call.key==='mcar-pilot-admin/'+app.requestId).payload;
 const applicant=calls.find(call=>call.key==='mcar-pilot-applicant/'+app.requestId).payload;
 assert.deepEqual(admin.to,['pilot@example.invalid']);
 assert.equal(admin.reply_to,'dealer@example.invalid');
 assert.equal(admin.subject,`[MCar Lead] 新体验店申请 · ${app.dealership} (${app.city})`);
 for(const value of [reference,app.dealership,app.city,app.contactName,app.phone,app.email,app.kind,app.teamSize,app.enquiries,app.tools,app.goal,app.locale,'google / cpc / bkk_pilot',sender.CRM_PUBLIC_ORIGIN+'/app']){
  assert.ok(admin.text.includes(value),value);
 }
 assert.match(admin.html,/A &amp; B &lt;Auto&gt;/);
 assert.match(admin.html,/&quot;Pat&quot; &lt;test&gt;/);
 assert.match(admin.html,/Don&#39;t &lt;script&gt;/);
 assert.deepEqual(applicant.to,['dealer@example.invalid']);
 assert.equal(applicant.reply_to,'hello@mechanichead.com');
 assert.match(applicant.html,/<html lang="th">/);
 assert.match(applicant.html,/mcar-email-logo\.png/);
 assert.ok(applicant.text.includes(reference));
 assert.match(applicant.text,/ฟรี 30 วัน/);
 assert.match(applicant.text,/15 นาที/);
 assert.match(applicant.text,/\/guide\?lang=th/);
 assert.match(applicant.html,/แอด LINE/);
 assert.ok(applicant.html.includes(lineUrl.replace('&','&amp;')));

 const ownerFallback=mailRecorder(({key})=>{
  if(key.startsWith('mcar-pilot-applicant/'))throw new Error('provider unavailable');
  return Response.json({id:'synthetic'});
 });
 assert.deepEqual(await sendPilotApplicationMails(db,{...sender,CRM_OWNER_EMAIL:' owner@example.invalid '},
  {...app,locale:'zh'},ownerFallback.fetcher),{adminSent:true,applicantSent:false});
 assert.deepEqual(ownerFallback.calls.find(call=>call.key.includes('-admin')).payload.to,['owner@example.invalid']);
 const chinese=ownerFallback.calls.find(call=>call.key.includes('-applicant')).payload;
 assert.match(chinese.text,/30 天免费体验/);
 assert.match(chinese.text,/\/guide\?lang=zh/);
 assert.doesNotMatch(chinese.html,/lin\.ee|line\.me/);

 const managerFallback=mailRecorder();
 await sendPilotApplicationMails(db,{...sender,CRM_PILOT_NOTIFY_EMAIL:'invalid'}, {...app,locale:'en'},managerFallback.fetcher);
 assert.deepEqual(managerFallback.calls.find(call=>call.key.includes('-admin')).payload.to,['manager@example.invalid']);
 assert.match(managerFallback.calls.find(call=>call.key.includes('-applicant')).payload.text,/15-minute demo/);
 sql.prepare("UPDATE crm_members SET active=0 WHERE role='manager'").run();
 const noAdmin=mailRecorder();
 assert.deepEqual(await sendPilotApplicationMails(db,sender,app,noAdmin.fetcher),{adminSent:false,applicantSent:true});
 assert.equal(noAdmin.calls.length,1);
});

test('only a new committed pilot row triggers mail, even when the provider rejects one email',async t=>{
 const {api,sql,application}=await fixture(t);
 const beforeConfig=mailRecorder();
 t.mock.method(globalThis,'fetch',beforeConfig.fetcher);
 assert.equal((await api('POST',{...application,requestId:randomUUID()})).status,200);
 assert.equal(beforeConfig.calls.length,0);
 Object.assign(process.env,sender);
 const attempted=mailRecorder(({key})=>{
  if(key.includes('-admin'))throw new Error('provider unavailable');
  return Response.json({id:'synthetic'});
 });
 t.mock.method(globalThis,'fetch',attempted.fetcher);
 const responses=await Promise.all(Array.from({length:8},()=>api('POST',application)));
 for(const response of responses){
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{id:application.requestId,received:true});
 }
 assert.equal((await api('POST',application)).status,200);
 assert.equal(sql.prepare('SELECT count(*) AS n FROM crm_pilot_applications WHERE id=?').get(application.requestId).n,1);
 assert.deepEqual(attempted.calls.map(call=>call.key).sort(),[
  'mcar-pilot-admin/'+application.requestId,'mcar-pilot-applicant/'+application.requestId,
 ]);
 verifyTransport(attempted.calls);
});

test('assign and intake convert notify the active salesperson once in real mode after commit',async t=>{
 const {request,sql,db,out,owner,sales}=await fixture(t);
 const {sendLeadAssignedMail}=await import(path.join(out,'mail-service.js'));
 const {emptyState}=await import(path.join(out,'business.js'));
 sql.prepare("UPDATE crm_members SET locale='th' WHERE employee_id='s1'").run();
 const setMode=sampleMode=>sql.prepare('UPDATE crm_workspaces SET data=? WHERE id=?').run(JSON.stringify({
  ...emptyState(),sampleMode,employees:[{id:'s1',name:'Sales',thai:'',active:true}],
 }),'primary');
 const revision=()=>sql.prepare('SELECT revision FROM crm_workspaces').get().revision;
 const mutation=(action,payload,requestId=randomUUID())=>({action,payload,requestId,revision:revision()});
 const mutate=body=>request('mutate','POST',body,owner);
 const addLead=async()=>{
  const response=await mutate(mutation('new',{name:'Pat <test>',model:'Truck & van',source:'line',
   consent:true,contactKind:'phone',contact:'+66 81 123 4567',consentEvidence:'fixture permission'}));
  assert.equal(response.status,200);
  return (await response.json()).data.leads[0].id;
 };
 const convert=async (email,cookie=owner,employeeId='s1')=>{
  const staged=await request('intake/manual','POST',{requestId:randomUUID(),channel:'website',fields:{
   name:'Intake buyer',model:'EV',email,consent:true,evidence:'fixture permission',
  }},cookie);
  assert.equal(staged.status,200);
  const {id}=await staged.json();
  const replay=()=>request('intake/items/'+id+'/convert','POST',{version:1,employeeId},cookie);
  const response=await replay();
  assert.equal(response.status,200);
  const result=await response.json();
  assert.deepEqual(Object.keys(result),['leadId']);
  assert.equal(sql.prepare('SELECT lead_id FROM crm_intake_items WHERE id=?').get(id).lead_id,result.leadId);
  assert.deepEqual(await (await replay()).json(),result);
  return {id,...result};
 };
 const delivery=mailRecorder(({payload})=>{
  if(payload.html.includes('Intake buyer'))throw new Error('transient transport error');
  return new Response(null,{status:503});
 });
 t.mock.method(globalThis,'fetch',delivery.fetcher);
 assert.equal(await sendLeadAssignedMail(db,{},{
  workspaceId:'primary',toEmail:'sales@example.invalid',requestId:randomUUID(),
 },delivery.fetcher),false);
 assert.equal(delivery.calls.length,0);
 Object.assign(process.env,sender);
 setMode(true);
 const sampleId=await addLead();
 assert.equal((await mutate(mutation('assign',{id:sampleId,employeeId:'s1'}))).status,200);
 await convert('sample-enquiry@example.invalid');
 assert.equal(delivery.calls.length,0);

 setMode(false);
 const id=await addLead();
 const body=mutation('assign',{id,employeeId:'s1'});
 const responses=await Promise.all([mutate(body),mutate(body)]);
 for(const response of responses){
  assert.equal(response.status,200);
  assert.equal((await response.json()).data.leads[0].owner,'s1');
 }
 assert.equal((await mutate(mutation('assign',{id,employeeId:'s1'}))).status,200);
 assert.equal(delivery.calls.length,1);
 const [notice]=delivery.calls;
 assert.equal(notice.key,'mcar-lead-assign/'+body.requestId);
 assert.deepEqual(notice.payload.to,['sales@example.invalid']);
 assert.match(notice.payload.html,/<html lang="th">/);
 assert.match(notice.payload.html,/Pat &lt;test&gt;/);
 assert.match(notice.payload.html,/Truck &amp; van/);
 assert.ok(notice.payload.text.includes(id));
 assert.match(notice.payload.text,/มอบหมายโดย: manager/);
 assert.match(notice.payload.html,/\/app\?lang=th/);

 const converted=await convert('intake-enquiry@example.invalid');
 assert.equal(delivery.calls.length,2);
 assert.equal(delivery.calls[1].key,'mcar-lead-assign/intake-convert-'+converted.id);
 assert.ok(delivery.calls[1].payload.text.includes(converted.leadId));
 await convert('sales-own-enquiry@example.invalid',sales);
 await convert('unassigned-enquiry@example.invalid',owner,null);
 assert.equal(delivery.calls.length,2);
 sql.prepare("UPDATE crm_members SET active=0 WHERE employee_id='s1'").run();
 await convert('inactive-enquiry@example.invalid');
 assert.equal(delivery.calls.length,2);
 verifyTransport(delivery.calls);
});
