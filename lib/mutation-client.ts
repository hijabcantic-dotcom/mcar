import type {SessionState} from './types';

export class ApiError extends Error {
 constructor(public code:string,public uncertain=false){super(code);}
}

// A timeout stops waiting, not the server transaction. Only mutations with a
// stable receipt ID may be retried automatically.
export async function request<T>(url:string,options:RequestInit={},timeout=15000):Promise<T>{
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);
 try{
  const r=await fetch(url,{...options,signal:controller.signal,credentials:'same-origin',headers:{...(options.body?{'Content-Type':'application/json'}:{}),...options.headers},cache:'no-store'});
  let value:unknown;
  try{value=await r.json();}catch{throw new ApiError('SERVER_ERROR',true);}
  if(!r.ok)throw new ApiError((value as {error?:string})?.error||'SERVER_ERROR',r.status>=500);
  return value as T;
 }catch(e){if(e instanceof ApiError)throw e;throw new ApiError('NETWORK',true);}
 finally{clearTimeout(timer);}
}

export type PendingMutation={version:1;createdAt:number;rejected?:string;scope:string;requestId:string;revision:number;action:string;payload:Record<string,unknown>};
export const mutationScope=(s:SessionState)=>JSON.stringify([s.workspace.id,s.viewer.userId,s.viewer.role,s.viewer.employeeId,s.viewer.isTest]);
const prefix=(scope:string)=>'mcar-pending-v1:'+scope+':';
const key=(p:PendingMutation)=>prefix(p.scope)+p.requestId;
export function readPending(storage:Storage,scope:string):PendingMutation|null{
 try{
  const records:PendingMutation[]=[];
  for(let i=0;i<storage.length;i++){
   const name=storage.key(i);if(!name?.startsWith(prefix(scope)))continue;
   const raw=storage.getItem(name);if(!raw)continue;
   const p=JSON.parse(raw) as PendingMutation;
   if(p.version!==1||p.scope!==scope||!/^[-\w]{8,80}$/.test(p.requestId)||!Number.isSafeInteger(p.revision)||!Number.isFinite(p.createdAt)||typeof p.action!=='string'||!p.payload||typeof p.payload!=='object'||Array.isArray(p.payload)||name!==key(p))throw Error();
   records.push(p);
  }
  return records.sort((a,b)=>a.createdAt-b.createdAt||a.requestId.localeCompare(b.requestId))[0]||null;
 }catch{throw new ApiError('LOCAL_STORAGE');}
}
export function storePending(storage:Storage,p:PendingMutation){
 try{storage.setItem(key(p),JSON.stringify(p));}catch{throw new ApiError('LOCAL_STORAGE');}
}
export function clearPending(storage:Storage,p:PendingMutation){
 try{storage.removeItem(key(p));}catch{throw new ApiError('LOCAL_STORAGE');}
}
export const needsSession=(code:string)=>['UNAUTHENTICATED','NOT_A_MEMBER','MEMBER_DISABLED'].includes(code);
// Call only after /api/session has verified the current identity and scope.
// Older clients persisted auth expiry as a final rejection. It is recoverable
// after sign-in; the original receipt ID and body must remain unchanged.
export function authenticatedPending(storage:Storage,scope:string):PendingMutation|null{
 const p=readPending(storage,scope);
 if(!p?.rejected||!needsSession(p.rejected))return p;
 const {rejected,...restored}=p;storePending(storage,restored);return restored;
}
export async function sendMutation(p:PendingMutation):Promise<SessionState>{
 const body=JSON.stringify({action:p.action,payload:p.payload,revision:p.revision,requestId:p.requestId});
 for(let attempt=0;;attempt++){
  try{return await request<SessionState>('/api/mutate',{method:'POST',body});}
  catch(e){if(!(e instanceof ApiError)||!e.uncertain||attempt===1)throw e;}
 }
}
