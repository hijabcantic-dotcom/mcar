// Run after the official build. Creates a fresh local D1; never uses production.
const {spawn,spawnSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const persist=fs.mkdtempSync(path.join(os.tmpdir(),'mcar-pilot-qa-'));
const cli=['--import','./scripts/sites-env.mjs','./node_modules/wrangler/bin/wrangler.js'];
const origin='http://127.0.0.1:9174';
async function run(){
 for(const file of fs.readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort()){
  const r=spawnSync(process.execPath,[...cli,'d1','execute','DB','--local','--persist-to',persist,'--config','dist/server/wrangler.json','--file','drizzle/'+file],{encoding:'utf8'});
  if(r.status)throw Error(r.stdout+r.stderr);
 }
 const server=spawn(process.execPath,[...cli,'dev','--config','dist/server/wrangler.json','--local','--persist-to',persist,'--ip','127.0.0.1','--inspector-port','0','--port','9174','--var','CRM_OWNER_EMAIL:seedy@sites.test','--var','CRM_PUBLIC_ORIGIN:https://mechanichead.com','--var','CRM_MAIL_SETTINGS_KEY:'+Buffer.alloc(32,7).toString('base64')],{stdio:['ignore','pipe','pipe']});
 let logs='';const collect=c=>{logs=(logs+c).slice(-2500);};server.stdout.on('data',collect);server.stderr.on('data',collect);
 const stop=()=>server.kill('SIGINT');process.once('SIGINT',stop);
 try{
  let ready=false;
  for(let i=0;i<150;i++){
   if(server.exitCode!==null)throw Error(logs);
   try{const r=await fetch(origin+'/api/health',{signal:AbortSignal.timeout(500)});if(r.ok){ready=true;break;}}catch{}
   await new Promise(resolve=>setTimeout(resolve,200));
  }
  if(!ready)throw Error('Local Worker did not become ready. '+logs);
  const code=await new Promise((resolve,reject)=>{const p=spawn(process.execPath,['tests/pilot-api.test.cjs'],{env:{...process.env,CRM_TEST_ORIGIN:origin},stdio:'inherit'});p.on('error',reject);p.on('exit',resolve);});
  if(code)throw Error('Pilot API tests failed');
 }finally{
  process.removeListener('SIGINT',stop);stop();
  await Promise.race([new Promise(resolve=>server.once('exit',resolve)),new Promise(resolve=>setTimeout(resolve,2000))]);
  if(server.exitCode===null)server.kill('SIGTERM');
 }
}
run().catch(e=>{console.error(e.message);process.exitCode=1;});
