'use client';
import {useEffect,useRef,useState} from 'react';
import {KeyRound,X} from 'lucide-react';
import {authRequest} from './site-shared';
import {siteCopy} from '../lib/site-copy';
import {translate} from '../lib/i18n';
import type {Locale} from '../lib/types';
import './public.css';
type Settings={clientId:string;secretConfigured:boolean;enabled:boolean;callbackUrl:string};
export default function AuthPanel({locale}:{locale:Locale}){
 const c=siteCopy[locale],[open,setOpen]=useState(false),[settings,setSettings]=useState<Settings|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const root=useRef<HTMLElement|null>(null);
 useEffect(()=>{if(!open)return;const previous=document.activeElement as HTMLElement|null;const key=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!busy)setOpen(false);if(e.key==='Tab'){const nodes=Array.from(root.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled)')||[]);if(!nodes.length)return;if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes[nodes.length-1].focus();}else if(!e.shiftKey&&document.activeElement===nodes[nodes.length-1]){e.preventDefault();nodes[0].focus();}}};document.addEventListener('keydown',key);return()=>{document.removeEventListener('keydown',key);previous?.focus();};},[open,busy]);
 async function show(){setOpen(true);setSettings(null);setMessage('');try{setSettings(await authRequest<Settings>('settings'));}catch{setMessage(c.errors.SERVER_ERROR);}}
 async function save(e:React.FormEvent<HTMLFormElement>){e.preventDefault();if(busy)return;setBusy(true);setMessage('');const data=new FormData(e.currentTarget);try{setSettings(await authRequest<Settings>('settings',{clientId:data.get('clientId'),secret:data.get('secret'),enabled:data.get('enabled')==='on'}));(e.target as HTMLFormElement).querySelector<HTMLInputElement>('[name=secret]')!.value='';setMessage(c.saved);}catch(e){setMessage((c.errors as Record<string,string>)[e instanceof Error?e.message:'']||c.errors.SERVER_ERROR);}finally{setBusy(false);}}
 return <><button className="btn" onClick={show}><KeyRound className="icon"/>{c.authSettings}</button>{open&&<div className="overlay-backdrop"><section ref={root} className="dialog" role="dialog" aria-modal="true" aria-labelledby="auth-settings-title"><div className="dialog-head"><h2 id="auth-settings-title">{c.authSettings}</h2><button className="btn text" aria-label={translate(locale,'close')} onClick={()=>setOpen(false)} disabled={busy}><X className="icon"/></button></div><div className="dialog-body">{settings?<form className="auth-config-form" onSubmit={save} autoComplete="off"><label>{c.googleId}<input autoFocus name="clientId" defaultValue={settings.clientId} maxLength={250} autoComplete="off"/></label><label>{c.googleSecret}<input name="secret" type="password" maxLength={512} autoComplete="new-password" placeholder={settings.secretConfigured?c.keepSecret:''}/></label><label>{c.callback}<input readOnly value={settings.callbackUrl}/></label><label className="auth-config-toggle"><input type="checkbox" name="enabled" defaultChecked={settings.enabled}/>{c.enabled}</label><button className="btn primary" disabled={busy}>{c.save}</button></form>:null}{message&&<p className="notice" role="status">{message}</p>}</div></section></div>}</>;
}
