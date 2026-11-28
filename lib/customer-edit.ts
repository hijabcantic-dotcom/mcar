import {contactsOf,contactKey,validContact} from './intake-shared';
import type {Lead} from './types';

export function customerFields(l:Lead){
 const f={name:l.name,model:l.model,phone:'',line:'',email:'',budgetMin:l.budget.split('–')[0]?.replaceAll(',','')||'',budgetMax:l.budget.split('–')[1]?.replaceAll(',','')||'',purchaseWindow:l.purchaseWindow||''};
 for(const c of l.contacts?.length?l.contacts:l.contactKind?[{kind:l.contactKind,value:l.contact}]:[]){if(c.kind==='phone'||c.kind==='line'||c.kind==='email')f[c.kind]=c.value;}
 return f;
}
export function prepareCustomerEdit(l:Lead,p:Record<string,unknown>,leads:Lead[],sampleMode:boolean){
 const str=(k:string,max:number)=>typeof p[k]==='string'?String(p[k]).trim().slice(0,max):'';
 const name=str('name',80),model=str('model',80),fields={phone:str('phone',40),line:str('line',31),email:str('email',200)},contacts=contactsOf(fields);
 if(!name||!model)throw Error('CUSTOMER_FIELDS');
 if(contacts.some(c=>!validContact(c.kind,c.value)))throw Error('CONTACT_INVALID');
 const linked=(l.contacts||[]).filter(c=>c.kind==='lineUser');
 if(!sampleMode&&!contacts.length&&!linked.length)throw Error('CONTACT_INVALID');
 const keys=new Set(contacts.map(c=>contactKey(c.kind,c.value)));
 if(!['lost','delivered'].includes(l.stage)&&leads.some(other=>other.id!==l.id&&!['lost','delivered'].includes(other.stage)&&(other.contacts?.length?other.contacts:other.contactKind?[{kind:other.contactKind,value:other.contact}]:[]).some(c=>keys.has(contactKey(c.kind,c.value)))))throw Error('CONTACT_DUPLICATE');
 const min=str('budgetMin',20),max=str('budgetMax',20),days=str('purchaseWindow',8);
 if((min||max)&&(!/^\d+$/.test(min)||!/^\d+$/.test(max)||Number(min)>Number(max)||Number(max)>1000000000))throw Error('CUSTOMER_FIELDS');
 if(days&&(!/^\d+$/.test(days)||Number(days)<1||Number(days)>3650))throw Error('CUSTOMER_FIELDS');
 const all=[...contacts,...linked],primary=all.find(c=>c.kind===l.contactKind)||all[0];
 return {name,thai:name===l.name?l.thai:'',model,contacts:all,contact:primary?.value||l.contact,contactKind:primary?.kind||l.contactKind,budget:min?min+'–'+max:'',purchaseWindow:days};
}
