'use client';
import {useState} from 'react';
import {workspaceCopy} from '../lib/workspace-copy';
import {customerFields} from '../lib/customer-edit';
import type {IntakeFields} from '../lib/intake-shared';
import type {Lead,Locale} from '../lib/types';
type IdentityFields=Pick<IntakeFields,'name'|'model'|'phone'|'email'|'line'>;
export function CustomerIdentityFields({value,onChange,lang,disabled=false,required=false}:{value:IdentityFields;onChange:(value:IdentityFields)=>void;lang:Locale;disabled?:boolean;required?:boolean}){
 const c=workspaceCopy[lang];
 const [preferred,setPreferred]=useState<'phone'|'email'|'line'>(value.phone?'phone':value.email?'email':value.line?'line':'phone');
 const contact=(kind:'phone'|'email'|'line')=><label className="field field-wrap" key={kind}><span>{c[kind]}</span><input name={kind} type={kind==='email'?'email':kind==='phone'?'tel':'text'} autoComplete={kind==='phone'?'tel':kind==='email'?'email':'off'} autoCapitalize={kind==='line'?'none':undefined} maxLength={kind==='line'?31:kind==='phone'?40:200} disabled={disabled} value={value[kind]} onChange={e=>onChange({...value,[kind]:e.target.value})}/></label>;
 return <><div className="form-row">{(['name','model'] as const).map(k=><label className="field field-wrap" key={k}><span>{c[k]}</span><input name={k} maxLength={80} disabled={disabled} value={value[k]} required={required} onChange={e=>onChange({...value,[k]:e.target.value})}/></label>)}</div><fieldset className="customer-contact-choice"><legend>{c.chooseContact}</legend>{(['phone','email','line'] as const).map(k=><label key={k}><input type="radio" name="preferredContact" value={k} disabled={disabled} checked={preferred===k} onChange={()=>setPreferred(k)}/><span>{c[k]}</span></label>)}</fieldset>{contact(preferred)}<details className="customer-extra"><summary>{c.otherContacts}</summary>{(['phone','email','line'] as const).filter(k=>k!==preferred).map(contact)}</details></>;
}
export function CustomerEditFields({lead,lang}:{lead:Lead;lang:Locale}){
 const [f,setF]=useState(()=>customerFields(lead)),c=workspaceCopy[lang];
 return <><CustomerIdentityFields value={f} onChange={v=>setF({...f,...v})} lang={lang} required/><details className="customer-extra"><summary>{c.extra}</summary><div className="form-row">{(['budgetMin','budgetMax'] as const).map(k=><label className="field" key={k}><span>{c[k]}</span><input name={k} type="number" min="0" max="1000000000" step="1" defaultValue={f[k]}/></label>)}</div><label className="field"><span>{c.purchaseWindow}</span><input name="purchaseWindow" type="number" min="1" max="3650" step="1" defaultValue={f.purchaseWindow}/></label></details>{lead.frozenInvoice&&<p className="notice">{c.editingLocked}</p>}</>;
}
