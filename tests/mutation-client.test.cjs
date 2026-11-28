const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const {test}=require('node:test');
const compiled=ts.transpileModule(fs.readFileSync('lib/mutation-client.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const modulePromise=import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'));
class MemoryStorage {
 values=new Map();get length(){return this.values.size;}key(i){return [...this.values.keys()][i]??null;}
 getItem(k){return this.values.get(k)??null;}setItem(k,v){this.values.set(k,v);}removeItem(k){this.values.delete(k);}
}
const operation=(overrides={})=>({version:1,createdAt:1,scope:'store:owner',requestId:crypto.randomUUID(),revision:4,action:'appt.arrive',payload:{id:'AP-01'},...overrides});
test('response loss after commit retries the identical operation once',async()=>{
 const {sendMutation}=await modulePromise;const original=global.fetch;const requests=[];let writes=0;const receipts=new Set();
 global.fetch=async(_url,o)=>{requests.push(o.body);const p=JSON.parse(o.body);if(!receipts.has(p.requestId)){writes++;receipts.add(p.requestId);throw TypeError('response lost');}return Response.json({revision:5});};
 try{assert.equal((await sendMutation(operation())).revision,5);assert.equal(writes,1);assert.equal(requests.length,2);assert.equal(requests[0],requests[1]);}finally{global.fetch=original;}
});
test('failure before commit can retry without changing request ID',async()=>{
 const {sendMutation}=await modulePromise;const original=global.fetch;let attempts=0;
 global.fetch=async()=>{if(++attempts===1)throw TypeError('offline');return Response.json({revision:5});};
 try{assert.equal((await sendMutation(operation())).revision,5);assert.equal(attempts,2);}finally{global.fetch=original;}
});
test('persistent outage stops after two attempts and leaves the durable operation intact',async()=>{
 const {sendMutation,storePending,readPending}=await modulePromise;const storage=new MemoryStorage(),p=operation(),original=global.fetch;let attempts=0;storePending(storage,p);
 global.fetch=async()=>{attempts++;throw TypeError('offline');};
 try{await assert.rejects(sendMutation(p),e=>e.code==='NETWORK'&&e.uncertain);assert.equal(attempts,2);const reloaded=new MemoryStorage();reloaded.values=new Map(storage.values);assert.deepEqual(readPending(reloaded,p.scope),p);}finally{global.fetch=original;}
});
test('business rejection and permission denial are not automatically retried',async()=>{
 const {sendMutation}=await modulePromise;const original=global.fetch;
 try{for(const [status,error] of [[409,'CONFLICT'],[403,'FORBIDDEN'],[400,'INVALID_STAGE']]){let calls=0;global.fetch=async()=>{calls++;return Response.json({error},{status});};await assert.rejects(sendMutation(operation()),e=>e.code===error&&!e.uncertain);assert.equal(calls,1);}}finally{global.fetch=original;}
});
test('lost JSON body and HTTP 503 remain uncertain and retry with the same ID',async()=>{
 const {sendMutation}=await modulePromise;const original=global.fetch;
 try{for(const first of [()=>new Response('broken'),()=>Response.json({error:'SERVER_ERROR'},{status:503})]){const bodies=[];global.fetch=async(_u,o)=>{bodies.push(o.body);return bodies.length===1?first():Response.json({revision:5});};assert.equal((await sendMutation(operation())).revision,5);assert.equal(bodies[0],bodies[1]);}}finally{global.fetch=original;}
});
test('non-mutation requests such as sending email never auto-retry',async()=>{
 const {request}=await modulePromise;const original=global.fetch;let calls=0;global.fetch=async()=>{calls++;throw TypeError('offline');};
 try{await assert.rejects(request('/api/invites',{method:'POST',body:'{}'}),e=>e.code==='NETWORK');assert.equal(calls,1);}finally{global.fetch=original;}
});
test('request timeout is an uncertain outcome, never a business rejection',async()=>{
 const {request}=await modulePromise;const original=global.fetch;
 global.fetch=(_u,o)=>new Promise((_resolve,reject)=>o.signal.addEventListener('abort',()=>reject(Error('aborted'))));
 try{await assert.rejects(request('/api/mutate',{method:'POST',body:'{}'},5),e=>e.code==='NETWORK'&&e.uncertain);}finally{global.fetch=original;}
});
test('concurrent tab drafts cannot overwrite each other; confirmation removes only its own record',async()=>{
 const {storePending,readPending,clearPending}=await modulePromise,storage=new MemoryStorage(),first=operation(),second=operation({createdAt:2});
 storePending(storage,first);storePending(storage,second);assert.equal(storage.length,2);assert.deepEqual(readPending(storage,first.scope),first);clearPending(storage,first);assert.deepEqual(readPending(storage,second.scope),second);
});
test('pending records are isolated by user, store, sales identity and role',async()=>{
 const {mutationScope,storePending,readPending}=await modulePromise;const s={workspace:{id:'primary'},viewer:{userId:'owner',role:'manager',employeeId:null,isTest:false}},scope=mutationScope(s),storage=new MemoryStorage();storePending(storage,operation({scope}));
 for(const next of [{...s,workspace:{id:'other'}},{...s,viewer:{...s.viewer,userId:'other'}},{...s,viewer:{...s.viewer,role:'sales'}},{...s,viewer:{...s.viewer,employeeId:'mali',isTest:true}}])assert.equal(readPending(storage,mutationScope(next)),null);
});
test('storage failures fail closed before sending; corrupt records are never replayed',async()=>{
 const {storePending,readPending}=await modulePromise;assert.throws(()=>storePending({setItem(){throw Error('quota');}},operation()),e=>e.code==='LOCAL_STORAGE');
 const storage=new MemoryStorage(),p=operation();storePending(storage,p);storage.values.set(storage.key(0),'broken');assert.throws(()=>readPending(storage,p.scope),e=>e.code==='LOCAL_STORAGE');
});
test('signing in again recovers legacy auth rejections without changing operation identity or content',async()=>{
 const {storePending,authenticatedPending,readPending}=await modulePromise;
 for(const rejected of ['UNAUTHENTICATED','NOT_A_MEMBER','MEMBER_DISABLED']){
  const storage=new MemoryStorage(),p=operation({rejected});storePending(storage,p);
  const restored=authenticatedPending(storage,p.scope);
  assert.equal(restored.rejected,undefined);assert.equal(restored.requestId,p.requestId);
  assert.equal(restored.revision,p.revision);assert.deepEqual(restored.payload,p.payload);
  assert.deepEqual(readPending(storage,p.scope),restored);
 }
});
test('signing in never clears a conflict or exposes another identity draft',async()=>{
 const {storePending,authenticatedPending}=await modulePromise,storage=new MemoryStorage(),p=operation({rejected:'CONFLICT'});storePending(storage,p);
 assert.deepEqual(authenticatedPending(storage,p.scope),p);assert.equal(authenticatedPending(storage,'different-user'),null);
});
test('expired-session rejection is recoverable but is not retried automatically',async()=>{
 const {needsSession,sendMutation}=await modulePromise,original=global.fetch;let calls=0;
 global.fetch=async()=>{calls++;return Response.json({error:'UNAUTHENTICATED'},{status:401});};
 try{await assert.rejects(sendMutation(operation()),e=>needsSession(e.code)&&!e.uncertain);assert.equal(calls,1);assert.equal(needsSession('CONFLICT'),false);}finally{global.fetch=original;}
});
