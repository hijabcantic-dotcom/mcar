// Authentication writes are submitted once. Recovery only confirms an existing
// authenticated session against the consumed proof; it never creates a session.
export async function authRequest<T>(path:string,body?:unknown,fetcher:typeof fetch=fetch):Promise<T>{
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 try{
  let response:Response;
  try{response=await fetcher('/api/auth/'+path,{method:body===undefined?'GET':'POST',credentials:'same-origin',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal:controller.signal});}
  catch{throw new Error('NETWORK');}
  let value:{error?:unknown};
  try{value=await response.json();}catch{throw new Error('NETWORK');}
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('NETWORK');
  if(!response.ok)throw new Error(typeof value.error==='string'?value.error:'SERVER_ERROR');
  return value as T;
 }finally{clearTimeout(timer);}
}

export async function verifyAccount(proof:unknown,fetcher:typeof fetch=fetch):Promise<void>{
 try{await authRequest('verify',proof,fetcher);}
 catch(error){
  const confirmation=await authRequest<{verified:boolean}>('verification-status',proof,fetcher).catch(()=>null);
  if(!confirmation?.verified)throw error;
 }
}
