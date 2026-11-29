import { clientIp, requestReference } from './client-network';
import type { Database } from './database';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { BusinessError, fail } from './business';
import { decryptSetting, encryptSetting, fingerprint } from './mail-crypto';
import { sendAccountMail, type MailEnv } from './mail-service';
import type { Locale } from './types';

export type AccountIdentity = {userId:string;email:string;displayName:string;fullName:string|null};
type Account = {id:string;email:string;name:string;member_user_id:string|null};
export type AuthEnv = MailEnv & {GOOGLE_CLIENT_ID?:string;GOOGLE_CLIENT_SECRET?:string};
type GoogleConfig = {clientId:string;secret:string;enabled:boolean};
const random = () => Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
const language = (v:unknown):Locale => v==='zh'||v==='en'?v:'th';
const emailAddress = (v:unknown) => typeof v==='string'?v.trim().toLowerCase():'';
const validEmail = (v:string) => v.length<=254&&/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(v);
const cookieName='mcar_session';
const googleCookie='mcar_google';
export class GoogleSignInError extends BusinessError {
 constructor(public stage:string,public reason:string,public providerStatus:number|null=null){super('GOOGLE_AUTH_FAILED',400);}
}
function googleFailure(stage:string,reason:string,status:number|null=null):never{throw new GoogleSignInError(stage,reason,status);}
const flowCookie=(hash:string)=>googleCookie+'_'+hash.slice(0,16);
export async function recordGoogleFailure(db:Database,r:Request,error:unknown){
 const detail=error instanceof GoogleSignInError?error:{stage:'callback',reason:error instanceof BusinessError?error.code:'INTERNAL_FAILURE',providerStatus:null};
 const result:{reference:string;reason:string;locale?:Locale}={reference:'',reason:detail.reason};
 const state=new URL(r.url).searchParams.get('state')||'';
 if(!/^[a-f0-9]{64}$/.test(state))return result;
 try{
  const hash=await fingerprint(state),now=Date.now();
  const flow=await db.prepare('SELECT locale FROM crm_auth_google_states WHERE state_hash=? AND created_at>?').bind(hash,now-86400000).first<{locale:Locale}>();
  if(!flow)return result;
  const reference=hash.slice(0,24);result.locale=flow.locale;
  const saved=await db.batch([db.prepare('DELETE FROM crm_auth_events WHERE created_at<?').bind(now-30*86400000),db.prepare('INSERT INTO crm_auth_events(id,stage,reason,provider_status,request_ref,created_at) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(reference,detail.stage,detail.reason,detail.providerStatus,requestReference(r),now)]);
  result.reference=reference;
  // Retain the first reason per issued flow. Repeated callbacks cannot overwrite it.
  if(saved[1].meta.changes)console.warn('mcar_google_failure',JSON.stringify({reference,stage:detail.stage,reason:detail.reason,status:detail.providerStatus}));
 }catch{/* Preserve the original failure even if diagnostic storage is unavailable. */}
 return result;
}
const hostCookie=(r:Request,name:string)=>new URL(r.url).protocol==='https:'?'__Host-'+name:name;
function cookie(r:Request,name:string){name=hostCookie(r,name);return r.headers.get('cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith(name+'='))?.slice(name.length+1)||'';}
function setCookie(r:Request,name:string,value:string,seconds:number){return `${hostCookie(r,name)}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${new URL(r.url).protocol==='https:'?'; Secure':''}`;}
function origin(env:AuthEnv){try{const u=new URL(env.CRM_PUBLIC_ORIGIN||'');if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw 0;return u.origin;}catch{return fail('MAIL_ORIGIN_MISSING',503);}}
async function codeHash(env:AuthEnv,id:string,code:string){if(!env.CRM_MAIL_SETTINGS_KEY)fail('MAIL_STORAGE_UNAVAILABLE',503);return fingerprint('mcar-email-code-v1:'+env.CRM_MAIL_SETTINGS_KEY+':'+id+':'+code);}
export async function currentAccount(db:Database,r:Request):Promise<AccountIdentity|null|undefined>{
 const raw=cookie(r,cookieName);if(!raw)return undefined;
 if(!/^[a-f0-9]{64}$/.test(raw))return null;
 const a=await db.prepare('SELECT a.* FROM crm_auth_sessions s JOIN crm_auth_accounts a ON a.id=s.account_id WHERE s.token_hash=? AND s.expires_at>?').bind(await fingerprint(raw),Date.now()).first<Account>();
 return a?{userId:a.member_user_id||a.id,email:a.email,displayName:a.name,fullName:a.name}:null;
}
async function accountFor(db:Database,email:string,name:string){
 // Bind only after mailbox ownership has been verified. Existing member IDs and logs stay intact.
 const member=await db.prepare('SELECT user_id FROM crm_members WHERE lower(email)=?').bind(email).first<{user_id:string}>();
 const id='account-'+crypto.randomUUID();
 await db.prepare('INSERT INTO crm_auth_accounts(id,email,name,member_user_id,created_at) VALUES(?,?,?,?,?) ON CONFLICT(email) DO NOTHING').bind(id,email,name||email.split('@')[0],member?.user_id||null,Date.now()).run();
 if(member)await db.prepare('UPDATE crm_auth_accounts SET member_user_id=? WHERE email=? AND member_user_id IS NULL').bind(member.user_id,email).run();
 return (await db.prepare('SELECT * FROM crm_auth_accounts WHERE email=?').bind(email).first<Account>())!;
}
async function newSession(db:Database,r:Request,a:Account){const raw=random(),expires=Date.now()+14*86400000;await db.prepare('INSERT INTO crm_auth_sessions(token_hash,account_id,expires_at,created_at) VALUES(?,?,?,?)').bind(await fingerprint(raw),a.id,expires,Date.now()).run();return setCookie(r,cookieName,raw,14*86400);}
export async function accountStatus(db:Database,r:Request){
 const account=await currentAccount(db,r);
 if(!account)return {authenticated:false};
 const member=await db.prepare('SELECT role,active FROM crm_members WHERE user_id=?').bind(account.userId).first<{role:string;active:number}>();
 return {authenticated:true,email:account.email,name:account.displayName,member:!!member,active:!!member?.active,role:member?.role||null,provider:'account'};
}
export async function requestEmailCode(db:Database,env:AuthEnv,r:Request,p:Record<string,unknown>,fetcher:typeof fetch=fetch){
 const email=emailAddress(p.email),locale=language(p.locale),name=typeof p.name==='string'?p.name.trim().slice(0,80):'';
 if(!validEmail(email)||p.mode!==undefined&&!['login','register'].includes(String(p.mode)))fail('BAD_INPUT');
 const now=Date.now(),id=crypto.randomUUID(),token=random();
 await db.batch([db.prepare('DELETE FROM crm_auth_challenges WHERE created_at<?').bind(now-2*86400000),db.prepare('DELETE FROM crm_auth_sessions WHERE expires_at<?').bind(now),db.prepare('DELETE FROM crm_auth_google_states WHERE expires_at<?').bind(now-86400000)]);
 const code=String(100000+(crypto.getRandomValues(new Uint32Array(1))[0]%900000));
 const ip=await fingerprint('auth-ip:'+env.CRM_MAIL_SETTINGS_KEY+':'+clientIp(r));
 // One INSERT reserves all quotas atomically, including concurrent requests.
 const inserted=await db.prepare(`INSERT INTO crm_auth_challenges(id,email,name,locale,code_hash,token_hash,ip_hash,created_at,expires_at,attempts,used_at)
 SELECT ?,?,?,?,?,?,?,?,?,0,NULL WHERE
 NOT EXISTS(SELECT 1 FROM crm_auth_challenges WHERE email=? AND created_at>?) AND
 (SELECT count(*) FROM crm_auth_challenges WHERE email=? AND created_at>?)<3 AND
 (SELECT count(*) FROM crm_auth_challenges WHERE ip_hash=? AND created_at>?)<10 AND
 (SELECT count(*) FROM crm_auth_challenges WHERE created_at>?)<70`).bind(id,email,name,locale,await codeHash(env,id,code),await fingerprint(token),ip,now,now+600000,email,now-60000,email,now-900000,ip,now-900000,now-86400000).run();
 if(inserted.meta.changes!==1)fail('AUTH_RATE_LIMIT',429);
 const url=new URL('/auth/verify',origin(env));url.searchParams.set('challenge',id);url.searchParams.set('lang',locale);url.hash='token='+token;
 try{await sendAccountMail(db,env,{email,code,url:url.href,locale,id},fetcher);}
 catch(e){await db.prepare('UPDATE crm_auth_challenges SET used_at=? WHERE id=?').bind(Date.now(),id).run();throw e;}
 // Do not expose a challenge until the provider accepts the email. Never store plaintext codes/links.
 await db.prepare('UPDATE crm_auth_challenges SET used_at=? WHERE email=? AND id<>? AND used_at IS NULL').bind(now,email,id).run();
 return {challenge:id,expiresIn:600,resendAfter:60};
}
export async function verifyEmailCode(db:Database,env:AuthEnv,r:Request,p:Record<string,unknown>){
 if(typeof p.challenge!=='string'||!/^[-\w]{36}$/.test(p.challenge))fail('AUTH_CODE_INVALID',400);
 const useToken=typeof p.token==='string';
 if(useToken?!/^[a-f0-9]{64}$/.test(String(p.token)):typeof p.code!=='string'||!/^\d{6}$/.test(p.code))fail('AUTH_CODE_INVALID',400);
 const now=Date.now();
 const row=await db.prepare('UPDATE crm_auth_challenges SET attempts=attempts+1 WHERE id=? AND used_at IS NULL AND expires_at>? AND attempts<5 RETURNING *').bind(p.challenge,now).first<{id:string;email:string;name:string;code_hash:string;token_hash:string}>();
 if(!row)fail('AUTH_CODE_INVALID',400);
 const hash=useToken?await fingerprint(String(p.token)):await codeHash(env,row.id,String(p.code));
 if(hash!==(useToken?row.token_hash:row.code_hash))fail('AUTH_CODE_INVALID',400);
 const used=await db.prepare('UPDATE crm_auth_challenges SET used_at=? WHERE id=? AND used_at IS NULL AND expires_at>? AND attempts<=5').bind(now,row.id,now).run();
 if(used.meta.changes!==1)fail('AUTH_CODE_INVALID',400);
 const account=await accountFor(db,row.email,row.name);
 return {cookie:await newSession(db,r,account),email:account.email};
}
export async function confirmEmailVerification(db:Database,env:AuthEnv,r:Request,p:Record<string,unknown>){
 const no={verified:false};
 if(typeof p.challenge!=='string'||!/^[-\w]{36}$/.test(p.challenge))return no;
 const useToken=typeof p.token==='string';
 if(useToken?!/^[a-f0-9]{64}$/.test(String(p.token)):typeof p.code!=='string'||!/^\d{6}$/.test(p.code))return no;
 const account=await currentAccount(db,r);if(!account)return no;
 const row=await db.prepare('SELECT email,code_hash,token_hash FROM crm_auth_challenges WHERE id=? AND used_at IS NOT NULL AND expires_at>?').bind(p.challenge,Date.now()).first<{email:string;code_hash:string;token_hash:string}>();
 if(!row||row.email!==account.email)return no;
 const hash=useToken?await fingerprint(String(p.token)):await codeHash(env,p.challenge,String(p.code));
 return {verified:hash===(useToken?row.token_hash:row.code_hash)};
}
export async function logoutAccount(db:Database,r:Request){const raw=cookie(r,cookieName);if(raw)await db.prepare('DELETE FROM crm_auth_sessions WHERE token_hash=?').bind(await fingerprint(raw)).run();return setCookie(r,cookieName,'',0);}
async function googleConfig(db:Database,env:AuthEnv):Promise<GoogleConfig>{
 const row=await db.prepare('SELECT * FROM crm_auth_config WHERE id=1').first<{client_id:string;secret_cipher:string|null;enabled:number}>();
 const clientId=row?.client_id||env.GOOGLE_CLIENT_ID||'';
 let secret=env.GOOGLE_CLIENT_SECRET||'';
 if(row?.secret_cipher){if(!env.CRM_MAIL_SETTINGS_KEY)fail('MAIL_STORAGE_UNAVAILABLE',503);secret=await decryptSetting(row.secret_cipher,env.CRM_MAIL_SETTINGS_KEY!,'auth:google-secret');}
 return {clientId,secret,enabled:(row?!!row.enabled:true)&&!!clientId&&!!secret};
}
export async function authSettings(db:Database,env:AuthEnv,publicView=false){const c=await googleConfig(db,env);return publicView?{googleEnabled:c.enabled}:{clientId:c.clientId,secretConfigured:!!c.secret,enabled:c.enabled,callbackUrl:origin(env)+'/api/auth/google/callback'};}
export async function saveAuthSettings(db:Database,env:AuthEnv,p:Record<string,unknown>){
 const clientId=typeof p.clientId==='string'?p.clientId.trim():'';const secret=typeof p.secret==='string'?p.secret.trim():'';
 if(typeof p.enabled!=='boolean'||clientId&&!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(clientId)||secret&&(!/^[\x21-\x7e]{10,512}$/.test(secret)))fail('BAD_INPUT');
 if(!env.CRM_MAIL_SETTINGS_KEY)fail('MAIL_STORAGE_UNAVAILABLE',503);
 const old=await googleConfig(db,env);if(p.enabled&&(!clientId||!(secret||old.secret)))fail('GOOGLE_NOT_CONFIGURED',400);
 if(old.clientId&&clientId!==old.clientId&&!secret&&p.enabled)fail('GOOGLE_NOT_CONFIGURED',400);
 const value=secret||old.secret;const cipher=value?await encryptSetting(value,env.CRM_MAIL_SETTINGS_KEY!,'auth:google-secret'):null;
 await db.prepare('INSERT INTO crm_auth_config(id,client_id,secret_cipher,enabled) VALUES(1,?,?,?) ON CONFLICT(id) DO UPDATE SET client_id=excluded.client_id,secret_cipher=excluded.secret_cipher,enabled=excluded.enabled').bind(clientId,cipher,p.enabled?1:0).run();
 return authSettings(db,env);
}
export async function startGoogle(db:Database,env:AuthEnv,r:Request){
 const root=origin(env),requestUrl=new URL(r.url),locale=language(requestUrl.searchParams.get('lang'));
 if(requestUrl.origin!==root)return Response.redirect(root+'/api/auth/google/start?lang='+locale,303);
 const c=await googleConfig(db,env);if(!c.enabled)fail('GOOGLE_NOT_CONFIGURED',503);
 const state=random(),binder=random(),verifier=random(),nonce=random(),hash=await fingerprint(state),now=Date.now();
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));
 const challenge=btoa(String.fromCharCode(...digest)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
 const cipher=await encryptSetting(verifier,env.CRM_MAIL_SETTINGS_KEY!,'auth:pkce:'+hash);
 const ip=await fingerprint('google-ip:'+env.CRM_MAIL_SETTINGS_KEY+':'+clientIp(r));
 const inserted=await db.prepare('INSERT INTO crm_auth_google_states(state_hash,binder_hash,verifier_cipher,nonce,client_id,locale,expires_at,used_at,created_at,ip_hash) SELECT ?,?,?,?,?,?,?,NULL,?,? WHERE (SELECT count(*) FROM crm_auth_google_states WHERE ip_hash=? AND created_at>?)<20 AND (SELECT count(*) FROM crm_auth_google_states WHERE created_at>?)<300').bind(hash,await fingerprint(binder),cipher,nonce,c.clientId,locale,now+600000,now,ip,ip,now-900000,now-86400000).run();
 if(inserted.meta.changes!==1)fail('AUTH_RATE_LIMIT',429);
 const url=new URL('https://accounts.google.com/o/oauth2/v2/auth');
 for(const [key,value] of Object.entries({client_id:c.clientId,redirect_uri:root+'/api/auth/google/callback',response_type:'code',scope:'openid email profile',state,nonce,code_challenge:challenge,code_challenge_method:'S256',prompt:'select_account'}))url.searchParams.set(key,value);
 return new Response(null,{status:302,headers:{Location:url.href,'Set-Cookie':setCookie(r,flowCookie(hash),binder,600),'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
}
const googleKeys=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
export async function finishGoogle(db:Database,env:AuthEnv,r:Request){
 const url=new URL(r.url),state=url.searchParams.get('state')||'',code=url.searchParams.get('code')||'';
 if(url.origin!==origin(env))googleFailure('callback','ORIGIN_MISMATCH');
 if(url.searchParams.has('error'))googleFailure('authorization',url.searchParams.get('error')==='access_denied'?'ACCESS_DENIED':'AUTHORIZATION_REJECTED');
 if(!/^[a-f0-9]{64}$/.test(state)||!code||code.length>4096)googleFailure('callback','INVALID_CALLBACK');
 const hash=await fingerprint(state),specificCookie=flowCookie(hash),cookieKey=cookie(r,specificCookie)?specificCookie:googleCookie,binder=cookie(r,cookieKey);
 if(!binder)googleFailure('browser','BROWSER_STATE_MISSING');
 const c=await googleConfig(db,env);if(!c.enabled)fail('GOOGLE_NOT_CONFIGURED',503);
 const row=await db.prepare('UPDATE crm_auth_google_states SET used_at=? WHERE state_hash=? AND binder_hash=? AND client_id=? AND used_at IS NULL AND expires_at>? RETURNING *').bind(Date.now(),hash,await fingerprint(binder),c.clientId,Date.now()).first<{verifier_cipher:string;nonce:string;locale:Locale}>();
 if(!row){const old=await db.prepare('SELECT used_at,expires_at FROM crm_auth_google_states WHERE state_hash=?').bind(hash).first<{used_at:number|null;expires_at:number}>();googleFailure('state',old?.used_at?'STATE_USED':old&&old.expires_at<=Date.now()?'STATE_EXPIRED':'STATE_MISMATCH');}
 const verifier=await decryptSetting(row.verifier_cipher,env.CRM_MAIL_SETTINGS_KEY!,'auth:pkce:'+hash);
 let response:Response;
 try{response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',redirect:'manual',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:c.clientId,client_secret:c.secret,code,code_verifier:verifier,redirect_uri:origin(env)+'/api/auth/google/callback',grant_type:'authorization_code'}),signal:AbortSignal.timeout(10000)});}catch{googleFailure('exchange','TOKEN_NETWORK');}
 if(!response!.ok){let reason='TOKEN_REJECTED';try{const body=await response!.json() as {error?:string};if(body.error==='invalid_grant')reason='TOKEN_INVALID_GRANT';if(body.error==='invalid_client')reason='TOKEN_INVALID_CLIENT';}catch{}googleFailure('exchange',reason,response!.status);}
 let value:{id_token?:string};try{value=await response!.json();}catch{googleFailure('exchange','TOKEN_RESPONSE_INVALID');}
 if(typeof value!.id_token!=='string')googleFailure('exchange','ID_TOKEN_MISSING');
 let claims;
 try{claims=(await jwtVerify(value!.id_token!,googleKeys,{issuer:['https://accounts.google.com','accounts.google.com'],audience:c.clientId,algorithms:['RS256'],requiredClaims:['exp','iat','sub','email','email_verified'],maxTokenAge:'10m'})).payload;}catch(e){const code=(e as {code?:string})?.code;googleFailure('identity',code&&['ERR_JWKS_TIMEOUT','ERR_JWKS_NO_MATCHING_KEY','ERR_JWS_SIGNATURE_VERIFICATION_FAILED','ERR_JWT_CLAIM_VALIDATION_FAILED','ERR_JWT_EXPIRED'].includes(code)?code:'ID_TOKEN_INVALID');}
 const email=emailAddress(claims!.email);
 if(claims!.nonce!==row.nonce)googleFailure('identity','NONCE_MISMATCH');
 if(claims!.email_verified!==true||!validEmail(email))googleFailure('identity','EMAIL_UNVERIFIED');
 if(claims!.azp&&claims!.azp!==c.clientId)googleFailure('identity','PRESENTER_MISMATCH');
 // Google is authoritative for Gmail/Workspace. Other addresses verify via our email flow.
 if(!email.endsWith('@gmail.com')&&!(typeof claims!.hd==='string'&&email.endsWith('@'+claims!.hd.toLowerCase())))fail('GOOGLE_EMAIL_VERIFY',400);
 const subject=claims!.sub;
 if(typeof subject!=='string'||!subject)googleFailure('identity','ID_TOKEN_INVALID');
 const linked=await db.prepare('SELECT a.* FROM crm_auth_google_ids g JOIN crm_auth_accounts a ON a.id=g.account_id WHERE g.subject=?').bind(subject).first<Account>();
 if(linked&&linked.email!==email)fail('GOOGLE_EMAIL_VERIFY',400);
 const a=linked||await accountFor(db,email,typeof claims!.name==='string'?claims!.name.slice(0,80):'');
 await db.prepare('INSERT INTO crm_auth_google_ids(subject,account_id) VALUES(?,?) ON CONFLICT(subject) DO NOTHING').bind(subject,a.id).run();
 const headers=new Headers({Location:'/app?join=1&lang='+row.locale,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});
 headers.append('Set-Cookie',await newSession(db,r,a));headers.append('Set-Cookie',setCookie(r,cookieKey,'',0));
 return new Response(null,{status:303,headers});
}
