export function tabStorage(){try{return sessionStorage;}catch{return undefined;}}
// Tab-local drafts survive refresh and sign-in redirects without sharing
// customer text between browsers. Unconfirmed writes never expire silently.
export function readFormDraft<T>(storage:Storage|undefined,key:string):{value:T;pending:boolean}|null{
 try{const raw=storage?.getItem(key);if(!raw)return null;const d=JSON.parse(raw);if(d.version!==1||typeof d.at!=='number'||!d.value||(!d.pending&&Date.now()-d.at>86400000)){storage?.removeItem(key);return null;}return {value:d.value as T,pending:d.pending===true};}catch{return null;}
}
export function writeFormDraft(storage:Storage|undefined,key:string,value:unknown,pending=false){
 try{if(!storage)return false;storage.setItem(key,JSON.stringify({version:1,at:Date.now(),pending,value}));return true;}catch{return false;}
}
export function clearFormDraft(storage:Storage|undefined,key:string){try{storage?.removeItem(key);}catch{/* A retained receipt remains safe to retry. */}}
export function thaiDay(value:number){return new Date(value+7*3600000).toISOString().slice(0,10);}
export function dueFollowUp(lead:{stage:string;nextFollowUpAt?:number|null;postDeliveryFollowUp?:boolean},now=Date.now()){return !!lead.nextFollowUpAt&&lead.stage!=='lost'&&(lead.stage!=='delivered'||lead.postDeliveryFollowUp===true)&&lead.nextFollowUpAt<=now;}
export function matchesLead(lead:{name:string;thai:string;id:string;model:string;contact:string;contacts?:{value:string}[]},query:string){const text=[lead.name,lead.thai,lead.id,lead.model,lead.contact,...(lead.contacts||[]).map(c=>c.value)].join(' ').toLowerCase();const q=query.trim().toLowerCase();return !q||text.includes(q)||(/^[+\d ()-]+$/.test(q)&&text.replace(/[ ()-]/g,'').includes(q.replace(/[ ()-]/g,'')));}
