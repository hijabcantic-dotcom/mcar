const decode=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const encode=(a:Uint8Array)=>btoa(String.fromCharCode(...a));
async function aes(secret:string){const raw=decode(secret);if(raw.length!==32)throw new Error('MAIL_STORAGE_UNAVAILABLE');return crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);}
export async function encryptSetting(value:string,key:string,scope:string){const iv=crypto.getRandomValues(new Uint8Array(12));const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(scope)},await aes(key),new TextEncoder().encode(value));return encode(iv)+'.'+encode(new Uint8Array(encrypted));}
export async function decryptSetting(value:string,key:string,scope:string){const [iv,body]=value.split('.');const out=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(iv),additionalData:new TextEncoder().encode(scope)},await aes(key),decode(body));return new TextDecoder().decode(out);}
export async function fingerprint(value:string){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))].map(x=>x.toString(16).padStart(2,'0')).join('');}
export async function verifyMailWebhook(raw:string,headers:Headers,secret:string,now:number){
 const id=headers.get('svix-id'),stamp=headers.get('svix-timestamp'),signatures=headers.get('svix-signature');
 if(!id||!stamp||!signatures||!/^\d+$/.test(stamp)||Math.abs(now/1000-Number(stamp))>300)return false;
 try{const key=await crypto.subtle.importKey('raw',decode(secret.replace(/^whsec_/,'')),{name:'HMAC',hash:'SHA-256'},false,['verify']);const body=new TextEncoder().encode(`${id}.${stamp}.${raw}`);for(const signature of signatures.split(' ')){const [version,value]=signature.split(',');if(version==='v1'&&value&&await crypto.subtle.verify('HMAC',key,decode(value),body))return true;}return false;}catch{return false;}
}
