'use client';
import React,{useEffect,useRef,useState} from 'react';
import {LayoutDashboard,ContactRound,CalendarDays,ReceiptText,UsersRound,History,Inbox,Plus,Search,ArrowLeft,ArrowRight,RefreshCw,LogOut,Check,X,Download,Car,Clock3,ShieldCheck,Loader2,Copy,Settings,MoreHorizontal,Pencil,Building2} from 'lucide-react';
import {DailyDesk,IntentPanel} from './sales-desk';
import {pauseOutreach} from '../lib/intake-shared';
import {planDay} from '../lib/sales-desk';
import {deskCopy} from '../lib/sales-desk-copy';
import Brand from './brand';
import {SalesDailyRingBanner,ShowroomTop3Card} from './gamification-panel';
import {LeadDraftPanel,ManagerLeadSummary,ManagerDailyBriefCard} from './ai-copilot';
import {aiCopy} from '../lib/ai-copy';
import {gamificationCopy} from '../lib/gamification-copy';
import {FollowFields,AssignmentFields,followDraftKey} from './mobile-fields';
import {mobileCopy} from '../lib/mobile-copy';
import {clearFormDraft,tabStorage,thaiDay,dueFollowUp,matchesLead} from '../lib/form-draft';
import LinePanel,{LineConversation} from './line-panel';
import {lineCopy} from '../lib/line-copy';
import IntakePanel,{type IntakeRefresh} from './intake-panel';
import CustomerCapture from './customer-capture';
import {CustomerEditFields} from './customer-fields';
import {dealerCopy} from '../lib/dealer-copy';
import {appointmentGroups,assignableLead,businessMinutes,canFollow,canOrder,canUndoArrival,correctionTarget,leadMatchesFilter,openAppointment,openLead,salesLeadTabs,statusHistory,undoableArrival,type LeadFilter} from '../lib/dealer-workflow';
import {StatusFollowUpFields} from './dealer-fields';
import {workspaceCopy} from '../lib/workspace-copy';
import {statementView} from '../lib/statement';
import './workspace-upgrade.css';
import {intakeCopy} from '../lib/intake-copy';
import AuthPanel from './auth-panel';
import PilotPanel from './pilot-panel';
import {pilotCopy} from '../lib/pilot-copy';
import {Language,authRequest} from './site-shared';
import {siteCopy} from '../lib/site-copy';
import MailPanel,{MailState,type MailStatus} from './mail-panel';
import RecruitmentPanel from './recruitment-panel';
import AdminWorkspacesPanel,{type ApplicationPrefill} from './admin-workspaces-panel';
import {adminCopy} from '../lib/admin-copy';
import {translate} from '../lib/i18n';
import {ApiError,request,sendMutation,mutationScope,readPending,storePending,clearPending,needsSession,authenticatedPending,type PendingMutation} from '../lib/mutation-client';
import type {Locale,SessionState,Lead,Appointment,Activity,Invoice} from '../lib/types';

type SalesTab=keyof ReturnType<typeof salesLeadTabs>|'drive'|'intake';
type Page='intake'|'overview'|'leads'|'appointments'|'billing'|'team'|'audit'|'settings'|'admin'|'more';
type ModalState={kind:string;id?:string;title?:string;action?:string;payload?:Record<string,unknown>;url?:string;requestId?:string;mail?:MailStatus;error?:string};
type TeamData={members:{user_id:string;name:string;email:string;role:string;employee_id:string|null;active:number}[];invites:{id:string;name:string;email:string;employee_id:string;expires_at:number;used_by:string|null;revoked:number;mail_status:string|null;mail_code:string|null}[]};
const sourceKey=(s:string)=>s==='line'?'source_line':s;
const isEligible=(l:Lead)=>l.source==='platform'&&l.quality==='valid'&&l.consent&&!l.duplicateOf;
function Button({children,onClick,kind='',disabled=false,type='button',title}: {children:React.ReactNode;onClick?:()=>void;kind?:string;disabled?:boolean;type?:'button'|'submit';title?:string}){return <button type={type} className={'btn '+kind} onClick={onClick} disabled={disabled} title={title}>{children}</button>;}
function Field({label,children}:{label:string;children:React.ReactNode}){return <label className="field field-wrap"><span>{label}</span>{children}</label>;}
function Pill({children,color=''}:{children:React.ReactNode;color?:string}){return <span className={'pill '+color}>{children}</span>;}
const nav:[Page,React.ElementType,string][]=[['overview',LayoutDashboard,'workspace'],['leads',ContactRound,'leads'],['intake',Inbox,'intake'],['appointments',CalendarDays,'appointments'],['billing',ReceiptText,'billing'],['team',UsersRound,'team'],['audit',History,'audit'],['settings',Settings,'settings']];
const formErrors=new Set(['BAD_INPUT','CUSTOMER_FIELDS','CONTACT_INVALID','CONTACT_DUPLICATE','CONSENT_REQUIRED','CONSENT_EVIDENCE','NOTE_REQUIRED','REASON_REQUIRED','FUTURE_TIME','APPT_EXISTS','VERIFY_FIRST','PILOT_SETTINGS','OWN_LEAD','INVALID_STAGE','BAD_EMPLOYEE','PERIOD_CURRENT_ONLY']);
export default function Crm(){
 const deskAccount=useRef<string>('');
 const [session,setSession]=useState<SessionState|null>(null),[lang,setLang]=useState<Locale>('th'),[gate,setGate]=useState<string|null>(null),[booting,setBooting]=useState(true),[busy,setBusy]=useState(false),[page,setPage]=useState<Page>('overview'),[filter,setFilter]=useState<LeadFilter>('all'),[search,setSearch]=useState(''),[selected,setSelected]=useState<string|null>(null),[modal,setModal]=useState<ModalState|null>(null),[toast,setToast]=useState<string|null>(null),[team,setTeam]=useState<TeamData|null>(null),[mobileTab,setMobileTab]=useState<SalesTab>('todo'),[salesSearch,setSalesSearch]=useState('');
 const [statementMonth,setStatementMonth]=useState(''),[auditSearch,setAuditSearch]=useState(''),[lineSettingsOpened,setLineSettingsOpened]=useState(false);
 const [workspaceName,setWorkspaceName]=useState(''),[adminPrefill,setAdminPrefill]=useState<ApplicationPrefill|null>(null),[adminProvisionSignal,setAdminProvisionSignal]=useState(0);
 const [refreshing,setRefreshing]=useState(false),[refreshTrigger,setRefreshTrigger]=useState<IntakeRefresh|null>(null),[signingOut,setSigningOut]=useState(false),[teamLoading,setTeamLoading]=useState(true);
 const refreshingRef=useRef(false);
 const previewReturn=useRef<string|null>(null);
 const [pending,setPending]=useState<PendingMutation|null>(null),[recoveryOpen,setRecoveryOpen]=useState(false);
 const pendingRef=useRef<PendingMutation|null>(null);
 const initial=useRef(false),serial=useRef(0),teamSerial=useRef(0),toastTimer=useRef<ReturnType<typeof setTimeout>|null>(null),busyRef=useRef(false),langRef=useRef<Locale>('th'),joinAttempt=useRef(false);
 const t=(k:string,v:Record<string,string|number>={})=>k==='error.CONFIRMATION_STALE'?dealerCopy[lang].confirmationStale:translate(lang,k,v);
 const toastText=toast&&(workspaceCopy[lang][toast as keyof typeof workspaceCopy.en]||t(toast));
 const pilotError=(code:string)=>(pilotCopy[lang].errors as Record<string,string>)[code];
 const notify=(key:string)=>{setToast(key);if(toastTimer.current)clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>setToast(null),4000);};
 const error=(e:unknown)=>{const c=e instanceof ApiError?e.code:'SERVER_ERROR';if(['UNAUTHENTICATED','NOT_A_MEMBER','MEMBER_DISABLED'].includes(c)){setGate(c);setSession(null);setTeam(null);setSelected(null);}notify(pilotError(c)||'error.'+c);};
 async function load(silent=false){
  const id=++serial.current;
  try{
   let state:SessionState;
   try{state=await request<SessionState>('/api/session');}
   catch(e){
    if(!(e instanceof ApiError)||e.code!=='NOT_A_MEMBER'||joinAttempt.current)throw e;
    joinAttempt.current=true;
    const token=new URLSearchParams(location.search).get('invite');
    try{await request('/api/join',{method:'POST',body:JSON.stringify({...(token?{token}:{}),locale:langRef.current})});}
    catch(joinError){if(joinError instanceof ApiError&&joinError.code==='INVITE_INVALID'&&!token)throw new ApiError('NOT_A_MEMBER');throw joinError;}
    state=await request<SessionState>('/api/session');
   }
   if(id!==serial.current)return false;
   const saved=authenticatedPending(localStorage,mutationScope(state));
   let confirmed=false;
   if(saved){try{confirmed=(await request<{applied:boolean}>('/api/mutation-status/'+saved.requestId)).applied;}catch{/* Keep the pending operation when confirmation is unavailable. */}}
   if(id!==serial.current)return false;
   if(confirmed&&saved){state=await request<SessionState>('/api/session');if(id!==serial.current)return false;clearPending(localStorage,saved);setRecoveryOpen(false);setModal(null);notify('saved');}
   pendingRef.current=confirmed?null:saved;setPending(pendingRef.current);
   const account=JSON.stringify([state.workspace.id,state.viewer.userId,state.data.sampleMode]);
   if(deskAccount.current&&account!==deskAccount.current){
    setModal(null);setSelected(null);setRecoveryOpen(false);setSalesSearch('');setSearch('');
   }
   deskAccount.current=account;
   setSession(state);setGate(null);
   if(!initial.current){
    initial.current=true;let saved:string|null=null;try{saved=localStorage.getItem('siam-language');}catch{}
    const params=new URLSearchParams(location.search),queryLang=params.get('lang'),fromLogin=params.has('join')||params.has('invite');
    const valid=(v:string|null|undefined):v is Locale=>v==='th'||v==='en'||v==='zh';
    const language=!fromLogin&&valid(queryLang)?queryLang:valid(state.viewer.locale)?state.viewer.locale:valid(queryLang)?queryLang:valid(saved)?saved:'th';
    setLang(language);langRef.current=language;try{localStorage.setItem('siam-language',language);}catch{}
   }
   if(new URLSearchParams(location.search).has('invite')||new URLSearchParams(location.search).has('join')){const clean=new URL(location.href);clean.searchParams.delete('invite');clean.searchParams.delete('join');clean.searchParams.set('lang',langRef.current);history.replaceState(null,'',clean.pathname+clean.search);}
   setBooting(false);
   return true;
  }catch(e){
   if(id!==serial.current)return false;
   const code=e instanceof ApiError?e.code:'SERVER_ERROR';
   if(!silent||['UNAUTHENTICATED','NOT_A_MEMBER','MEMBER_DISABLED'].includes(code)){setGate(code);setSession(null);setTeam(null);setSelected(null);}
   if(!silent&&!['UNAUTHENTICATED','NOT_A_MEMBER'].includes(code))notify('error.'+code);
   setBooting(false);
   return false;
  }
 }
 const goPage=(next:Page)=>{
  if(next!=='settings')setLineSettingsOpened(false);
  setPage(next);setSelected(null);window.scrollTo({top:0});
 };
 const goSalesTab=(next:SalesTab)=>{setMobileTab(next);setSelected(null);window.scrollTo({top:0});};
 useEffect(()=>{
  let saved:string|null=null;try{saved=localStorage.getItem('siam-language');}catch{}
  const queryLang=new URLSearchParams(location.search).get('lang');
  if(new URLSearchParams(location.search).get('section')==='intake'){setPage('intake');setMobileTab('intake');}
  const language=['en','zh','th'].includes(queryLang||'')?queryLang as Locale:['en','zh','th'].includes(saved||'')?saved as Locale:'th';
  setLang(language);langRef.current=language;
  load();
  const timer=setInterval(()=>{if(initial.current&&!busyRef.current&&!refreshingRef.current&&document.visibilityState==='visible')load(true);},12000);
  const online=()=>{if(!busyRef.current&&!refreshingRef.current)load(true);};const storage=(e:StorageEvent)=>{if(e.key?.startsWith('mcar-pending-v1:'))online();};window.addEventListener('online',online);window.addEventListener('storage',storage);
  return()=>{window.removeEventListener('online',online);window.removeEventListener('storage',storage);clearInterval(timer);if(toastTimer.current)clearTimeout(toastTimer.current);};
 },[]);
 useEffect(()=>{if(!modal&&!selected&&!recoveryOpen)return;const previous=document.activeElement as HTMLElement|null;const frame=requestAnimationFrame(()=>{const root=document.querySelector('.recovery-overlay .dialog')||document.querySelector('.dialog')||document.querySelector('.drawer');((root?.querySelector('input,textarea,select')||root?.querySelector('button')) as HTMLElement|null)?.focus();});const key=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!busyRef.current){setRecoveryOpen(false);setModal(null);if(!modal)setSelected(null);}if(e.key==='Tab'){const root=document.querySelector('.recovery-overlay .dialog')||document.querySelector('.dialog')||document.querySelector('.drawer');if(!root)return;const nodes=Array.from(root.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled)'));if(!nodes.length)return;if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes[nodes.length-1].focus();}else if(!e.shiftKey&&document.activeElement===nodes[nodes.length-1]){e.preventDefault();nodes[0].focus();}}};document.addEventListener('keydown',key);return()=>{cancelAnimationFrame(frame);document.removeEventListener('keydown',key);previous?.focus();};},[modal?.kind,modal?.id,selected,recoveryOpen]);
 useEffect(()=>{if(!booting&&gate==='UNAUTHENTICATED')location.replace('/login?lang='+lang);},[booting,gate,lang]);
 useEffect(()=>{document.documentElement.lang=lang==='zh'?'zh-CN':lang;},[lang]);
 const u=workspaceCopy[lang];
 const manager=session?.viewer.role==='manager';
 const cplEnabled=session?.data.features?.cplBilling===true;
 const platformAdmin=!!session?.viewer.isPlatformAdmin&&!session?.viewer.isTest;
 const managerNav=nav.filter(([id])=>cplEnabled||id!=='billing');
 const adminNav:[Page,React.ElementType,string][]=[...managerNav,...(platformAdmin?[['admin',Building2,'admin'] as [Page,React.ElementType,string]]:[])];
 useEffect(()=>{if(session)setWorkspaceName(session.workspace.name);},[session?.workspace.name]);
 useEffect(()=>{if(page==='billing'&&!cplEnabled)setPage('overview');if(page==='admin'&&!platformAdmin)setPage('overview');},[page,cplEnabled,platformAdmin]);
 const intakeVisible=!!session&&(manager?page==='intake':!session.viewer.isTest&&mobileTab==='intake'&&!selected);
 const pageTitle=(id:Page)=>id==='settings'?u.settings:id==='intake'?intakeCopy[lang].title:id==='admin'?adminCopy[lang].title:id==='more'?u.more:t(id==='overview'?'workspace':id);
 const currentTitle=!session||gate?t('loginTitle'):manager?pageTitle(page):t('leads');
 useEffect(()=>{
  if(!booting)document.title=`${currentTitle} · MCar Lead`;
 },[booting,currentTitle,lang,manager,page]);
 async function language(l:Locale){setLang(l);langRef.current=l;const url=new URL(location.href);url.searchParams.set('lang',l);history.replaceState(null,'',url.pathname+url.search);try{localStorage.setItem('siam-language',l);}catch{}if(session&&!session.viewer.isTest){try{await request('/api/profile',{method:'PATCH',body:JSON.stringify({locale:l})});notify('profileSaved');}catch(e){error(e);}}}
 async function sendPending(p:PendingMutation){
  if(!session||busyRef.current||p.scope!==mutationScope(session))return false;
  busyRef.current=true;setBusy(true);++serial.current;
  if(modal?.error)setModal({...modal,error:undefined});
  try{
   const state=await sendMutation(p);
   clearPending(localStorage,p);pendingRef.current=null;setPending(null);setRecoveryOpen(false);
   setSession(state);setSelected(selected&&state.data.leads.some(l=>l.id===selected)?selected:null);setModal(null);notify(p.action==='verify'&&p.payload.valid===true?dealerCopy[lang].verified:'saved');return true;
  }catch(e){
   if(e instanceof ApiError&&needsSession(e.code)){error(e);return false;}
   if(e instanceof ApiError&&!e.uncertain&&e.code!=='LOCAL_STORAGE'){
    if(modal&&!recoveryOpen&&formErrors.has(e.code)){
     try{
      clearPending(localStorage,p);pendingRef.current=null;setPending(null);
      setModal({...modal,error:e.code});return false;
     }catch(storageError){error(storageError);}
    }
    const rejected={...p,rejected:e.code};try{storePending(localStorage,rejected);}catch(storageError){error(storageError);}pendingRef.current=rejected;setPending(rejected);setRecoveryOpen(true);setModal(null);
    if(['CONFLICT','CONFIRMATION_STALE','CORRECTION_STALE'].includes(e.code))await load(true);
    error(e);
   }else{setModal(null);if(!(e instanceof ApiError&&e.code==='LOCAL_STORAGE'))setRecoveryOpen(true);notify(e instanceof ApiError&&e.code==='LOCAL_STORAGE'?'error.LOCAL_STORAGE':'pendingOperation');}
   return false;
  }finally{busyRef.current=false;setBusy(false);}
 }
 async function act(action:string,payload:Record<string,unknown>={}){
  if(!session||busyRef.current)return false;
  if(session.viewer.isTest){notify('error.READ_ONLY_VIEW');return false;}
  try{const saved=readPending(localStorage,mutationScope(session));if(saved){pendingRef.current=saved;setPending(saved);setRecoveryOpen(true);notify('pendingOperation');return false;}}catch(e){error(e);return false;}
  const p:PendingMutation={version:1,createdAt:Date.now(),scope:mutationScope(session),action,payload,revision:session.revision,requestId:crypto.randomUUID()};
  try{storePending(localStorage,p);}catch(e){error(e);return false;}
  if(action==='follow'&&typeof payload.id==='string')clearFormDraft(tabStorage(),followDraftKey(mutationScope(session),payload.id));
  pendingRef.current=p;setPending(p);return sendPending(p);
 }
 async function startTest(employeeId:string,leadId?:string){if(busyRef.current||pendingRef.current)return;busyRef.current=true;setBusy(true);try{await request('/api/trial-view',{method:'POST',body:JSON.stringify({employeeId})});previewReturn.current=leadId||null;setSelected(leadId||null);setModal(null);setMobileTab('todo');await load();notify('trialReady');}catch(e){error(e);}finally{busyRef.current=false;setBusy(false);}}
 async function exitTest(){if(busyRef.current||pendingRef.current)return;busyRef.current=true;setBusy(true);try{await request('/api/trial-view',{method:'DELETE',body:'{}'});setSelected(previewReturn.current);previewReturn.current=null;if(await load())notify('exitedPreview');}catch(e){error(e);}finally{busyRef.current=false;setBusy(false);}}
 async function loadTeam(){
  const id=++teamSerial.current;setTeamLoading(true);
  try{const data=await request<TeamData>('/api/members');if(id===teamSerial.current)setTeam(data);return true;}
  catch(e){if(id===teamSerial.current)error(e);return false;}
  finally{if(id===teamSerial.current)setTeamLoading(false);}
 }
 useEffect(()=>{if(page!=='team'||session?.viewer.role!=='manager')return;loadTeam();const timer=setInterval(()=>{if(!busyRef.current&&!refreshingRef.current&&document.visibilityState==='visible')loadTeam();},12000);return()=>clearInterval(timer);},[page,session?.viewer.role,session?.revision]);
 useEffect(()=>{if(refreshTrigger&&(!intakeVisible||gate))refreshTrigger.complete(!gate);},[refreshTrigger,intakeVisible,gate]);
 async function refresh(){
  if(refreshingRef.current||busyRef.current)return;
  refreshingRef.current=true;setRefreshing(true);
  try{
   const requests=[load(true)];
   if(manager&&page==='team')requests.push(loadTeam());
   if(intakeVisible)requests.push(new Promise<boolean>(complete=>setRefreshTrigger({complete})));
   const results=await Promise.all(requests);
   notify(results.every(Boolean)?'refreshed':'error.refreshFailed');
  }finally{refreshingRef.current=false;setRefreshing(false);setRefreshTrigger(null);}
 }
 const money=(n:number)=>new Intl.NumberFormat(lang==='th'?'th-TH':lang==='zh'?'zh-CN':'en-US',{style:'currency',currency:'THB',maximumFractionDigits:0}).format(n);
 function formatBudget(budget:Lead['budget']){
  const value=budget?.trim();
  if(!value)return t('unknown');
  const amounts=value.split(/\s*[–-]\s*/);
  if(amounts.length>2||amounts.some(amount=>!/^\d+(?:,\d{3})*(?:\.\d+)?$/.test(amount)))return value;
  const numbers=amounts.map(amount=>Number(amount.replaceAll(',','')));
  return numbers.every(Number.isFinite)?[...new Set(numbers)].map(money).join(' – '):value;
 }
 const date=(value:number|string,full=true)=>new Intl.DateTimeFormat(lang==='th'?'th-TH':lang==='zh'?'zh-CN':'en-GB',{timeZone:'Asia/Bangkok',...(full?{month:'short',day:'numeric'}:{}),hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(value));
 const formatZone=(formatted:string)=>lang==='en'?`${formatted} ICT`:formatted;
 const correctionDate=(value:number)=>new Intl.DateTimeFormat(lang==='th'?'th-TH':lang==='zh'?'zh-CN':'en-GB',{timeZone:'Asia/Bangkok',dateStyle:'medium',timeStyle:'short',hourCycle:'h23'}).format(value);
 const defaultTime=()=>{const dt=new Date(Date.now()+3600000+7*3600000);return dt.toISOString().slice(0,16);};
 const fromThai=(s:FormDataEntryValue|null)=>String(s||'')+':00+07:00';
 const currentPeriod=()=>{const ps=new Intl.DateTimeFormat('en',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit'}).formatToParts(new Date());return ps.find(p=>p.type==='year')!.value+'-'+ps.find(p=>p.type==='month')!.value;};
 const langControl=()=> <Language lang={lang} onChange={language}/>;
 async function logout(){if(signingOut)return;setSigningOut(true);try{await authRequest('logout',{});location.assign('/login?lang='+lang);}catch(e){error(e);setSigningOut(false);}}
 const signOut=(_returnTo='/',label='signOut')=> <button className="btn text small" onClick={logout} title={t(label)} disabled={signingOut}>{signingOut?<Loader2 className="icon spin"/>:<LogOut className="icon"/>}<span>{t(label)}</span></button>;
 const brand=(inverse=false)=> <div className="brand"><Brand inverse={inverse}/></div>;
 if(booting)return <div className="loading-screen"><Brand/><Loader2 className="icon spin"/></div>;
 if(!session||gate){
  const invite=typeof location!=='undefined'?new URLSearchParams(location.search).get('invite'):null;
  const ret=(invite?'/app?invite='+encodeURIComponent(invite):'/app?join=1')+'&lang='+lang;
  const anonymous=gate==='UNAUTHENTICATED'||!gate;
  const connectionGate=['NETWORK','SERVER_ERROR','DATABASE_UNAVAILABLE','LOCAL_STORAGE'].includes(gate||'');
  return <><header className="login-toolbar">{langControl()}</header><main className="login-shell"><div className="login-brand">{brand()}</div><section className="login-card"><h1>{t(anonymous?'loginTitle':connectionGate?'connectionTitle':'joinTitle')}</h1>{anonymous?<a className="btn primary wide-btn" href={'/login?lang='+lang}>{siteCopy[lang].login}</a>:<><p role="status">{t(gate==='NOT_A_MEMBER'?'noMember':gate==='MEMBER_DISABLED'?'disabledMember':'error.'+gate)}</p>{!['MEMBER_DISABLED'].includes(gate||'')&&<Button kind="primary wide-btn" disabled={busy} onClick={()=>{joinAttempt.current=false;load();}}>{t('retry')}</Button>}{!connectionGate&&signOut(ret,'switchAccount')}<a className="btn text wide-btn" href={'/?lang='+lang}>{siteCopy[lang].home}</a></>}</section></main>{toast&&<div id="toasts"><div className="toast error">{toastText}</div></div>}</>;
 }
 const d=dealerCopy[lang];
 const onGamificationExported=()=>notify(gamificationCopy[lang].exportSuccess);
 const {viewer,data}=session;const ls=data.leads;const selectedLead=ls.find(l=>l.id===selected);const employee=(id:string|null)=>data.employees.find(e=>e.id===id);const name=(l:Lead)=>lang==='th'&&l.thai?l.thai:l.name;
 const employeeName=(id:string|null)=>{const e=employee(id);return e?(lang==='th'&&e.thai?e.thai:e.name):'';};
 const actorLabel=(actor:string)=>{
  const actorName=actor.toLowerCase();
  const e=data.employees.find(e=>e.name.toLowerCase()===actorName);
  return e?(lang==='th'&&e.thai?e.thai:e.name):actor;
 };
 const salesDisplayName = employeeName(viewer.employeeId) || viewer.name;
 const salesDisabled=busy||viewer.isTest;
 const readOnlyTitle=viewer.isTest?u.noWrite:undefined;
 const sourceLabel=(l:Lead)=>l.intake?(intakeCopy[lang].channels as Record<string,string>)[l.intake.channel]||t(sourceKey(l.source)):t(sourceKey(l.source));
 const stagePill=(l:Lead)=>{
  const stage=l.stage==='assigned'&&l.acceptedAt?'following':l.stage;
  return <Pill color={['visited','tested','delivered'].includes(stage)?'green':['new','assigned'].includes(stage)?'orange':stage==='lost'?'':'blue'}>{t('stage.'+stage)}</Pill>;
 };
 const now=Date.now();
 const deskEnabled=session.aiEnabled&&!viewer.isTest&&!session.subscription?.readOnly;
 const tasks=planDay(ls,data.appointments,now);
 const deskKey=JSON.stringify([mutationScope(session),session.revision,lang,thaiDay(now)]);
 const intent=(lead:Lead)=><IntentPanel key={deskKey+lead.id} lang={lang} now={now} enabled={deskEnabled} lead={lead}/>;
 const filtered=ls.filter(l=>matchesLead(l,search)&&leadMatchesFilter(l,filter,now));
 const overdue=(l:Lead)=>leadMatchesFilter(l,'first',now)||dueFollowUp(l,now);
 const salesLeadDetails=(id:string)=>{setSelected(id);window.scrollTo({top:0});};
 const queues:LeadFilter[]=['unassigned','verify','first','due'];
 const filterName=(key:LeadFilter)=>key==='unassigned'||key==='verify'||key==='first'||key==='due'?d[key]:t(key);
 const showLeads=(key:LeadFilter='all')=>{setSearch('');setFilter(key);goPage('leads');};
 const schedule=appointmentGroups(data.appointments,now);
 const todayActive=schedule.today;
 const needsAttention=(l:Lead)=>queues.some(key=>leadMatchesFilter(l,key,now));
 const navCounts:Partial<Record<Page,number>>={leads:ls.filter(needsAttention).length,appointments:todayActive.filter(openAppointment).length};
 const clearSearch=(clear:()=>void)=> <button className="search-clear" type="button" aria-label={u.clearSearch} title={u.clearSearch} onClick={e=>{e.currentTarget.parentElement?.querySelector('input')?.focus();clear();}}><X size={16}/></button>;
 const period=statementMonth||currentPeriod(),statement=statementView(data,period),{invoice}=statement,fee=statement.leadTotal;
 const months=[...new Set([currentPeriod(),...ls.map(l=>l.period),...data.invoices.map(i=>i.period)])].sort().reverse();
 const canBill=!invoice&&period<=currentPeriod();
 const leadDraft=(lead:Lead)=>session.aiEnabled&&openLead(lead)&&!pauseOutreach(lead)&&<LeadDraftPanel
  key={JSON.stringify([mutationScope(session),lead.id,lang])} lead={lead} lang={lang}
  followDisabled={viewer.isTest||(!manager&&!lead.acceptedAt)||busy}
  onUse={manager||viewer.isTest?undefined:note=>setModal({kind:'follow',id:lead.id,payload:{aiNote:note.slice(0,600)}})}
  unacceptedHint={!manager&&!viewer.isTest&&!lead.acceptedAt?aiCopy[lang].acceptToFillHint:undefined} onToast={notify}/>;
 const orderImpact=(id:string|undefined)=>data.appointments.filter(a=>a.leadId===id&&openAppointment(a)).map(a=>({id:a.id,at:a.at,status:a.status}));
 const open=(kind:string,id?:string,draft?:Record<string,unknown>)=>setModal({kind,id,...(kind==='invite'?{requestId:crypto.randomUUID()}:{}),...(kind==='criticalOrder'?{payload:{appointments:orderImpact(id),draft}}:kind==='criticalDeliver'?{payload:{draft}}:{})});
 const correctStatus=(lead:Lead)=>setModal({kind:'correctStatus',id:lead.id,payload:{eventId:lead.statusCorrection?.activityId}});
 const arrivalCorrection=(lead:Lead)=>lead.statusCorrection&&lead.stage===lead.statusCorrection.to&&lead.activities.some(e=>e.id===lead.statusCorrection?.activityId&&e.key==='arrived')&&(manager||(viewer.isTest
  ? lead.owner===viewer.employeeId&&typeof undoableArrival(lead,now)?.values?.actorUserId==='string'
  : canUndoArrival(lead,viewer,now)));
 const highlight=(id:string)=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
  const row=document.getElementById('activity-'+id);
  row?.scrollIntoView({block:'center'});
  row?.focus({preventScroll:true});
 }));
 const auditLink=(label:string,id:string)=><button type="button" className="history-link" onClick={()=>highlight(id)}>{label}</button>;
 const statusEventDetails=(e:Activity,history:ReturnType<typeof statusHistory>)=>{
  const correction=history.corrected.get(e.id),original=history.originals.get(e.id),previous=history.repeated.get(e.id);
  const choice=e.values?.followUp;
  return <>{correction&&<><Pill color="orange">{d.corrected}</Pill>{auditLink(d.viewCorrection,correction.id)}</>}{original&&auditLink(d.viewOriginal,original.id)}{previous&&<><Pill color="blue">{d.repeated}</Pill>{auditLink(d.viewPreviousCorrection,previous.id)}</>}
   {(choice==='keep'||choice==='complete'||choice==='update')&&<div>{d[choice]}{e.values?.nextTask?' · '+e.values.nextTask:''}{e.values?.nextAt?' · '+formatZone(date(Number(e.values.nextAt))):''}</div>}
  </>;
 };

 function download(filename:string,rows:(string|number)[][]){const safe=(v:string|number)=>{let s=String(v);if(/^[\t\r\n ]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};const blob=new Blob(['\uFEFF'+rows.map(r=>r.map(safe).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('exported');}
 function exportInvoice(i:Invoice){download(i.id+'.csv',[[t('monthlyStatement'),i.period],[t('event'),t('total')],[t('subscription'),i.subscription],...i.lines.map(l=>[l.id+' / '+l.name,l.price] as (string|number)[]),[t('total'),i.total]]);}
 const eventText=(e:Activity,lead?:Lead)=>{
  if(e.key==='created'&&lead?.intake){
   const kinds={manual:d.addedManually,form:d.addedFromForm,paste:d.addedFromChat,csv:d.addedFromCsv,line:d.addedFromLine};
   return (lead.intake.kind?kinds[lead.intake.kind]:d.addedFromIntake)+' · '+t('source')+' '+sourceLabel(lead);
  }
  const values={...e.values};if(values.source)values.source=t(sourceKey(String(values.source)));if(values.method)values.method=t(String(values.method));if(values.result)values.result=t(values.result==='verify'?'verifyContact':String(values.result));if(values.at)values.at=date(String(values.at));if(values.total)values.total=money(Number(values.total));if(values.from)values.from=t('stage.'+values.from);if(values.to)values.to=t('stage.'+values.to);return e.key==='pilotStarted'?pilotCopy[lang].eventPilot:e.key==='backupRestored'?pilotCopy[lang].eventRestore:t('event.'+e.key,values);};
 const historyBlock=(l:Lead)=>{
  const history=statusHistory(l.activities);
  const effective=l.stage==='delivered'?l.activities.find(e=>e.key==='delivered'&&!history.corrected.has(e.id)):undefined;
  return <section className="phone-info"><h3>{t('history')}</h3>
   {effective&&<p className="notice"><strong>{d.effectiveDelivery}</strong> · {formatZone(date(effective.at))} · {actorLabel(effective.actor)}</p>}
   {l.activities.map(e=><div key={e.id} id={'activity-'+e.id} tabIndex={-1} className="activity">
    <small>{date(e.at)} · {actorLabel(e.actor)}</small><div>{eventText(e,l)}</div>{statusEventDetails(e,history)}
    {e.changes&&<dl className="customer-change-list">{e.changes.map(change=><div key={change.field}><dt>{change.field==='monthly'?deskCopy[lang].monthly:(u as Record<string,string>)[change.field]||change.field}</dt><dd>{change.before||'—'} → {change.after||'—'}</dd></div>)}</dl>}
    {e.note&&<div>{e.note==='sampleDuplicate'?t('sampleDuplicate'):e.note}</div>}
   </div>)}
  </section>;
 };
 const followSummary=(lead:Lead)=>canFollow(lead)&&(lead.nextTask||lead.nextFollowUpAt)?<section className="phone-info"><h3>{lead.postDeliveryFollowUp?d.followAfter:t('nextTask')}</h3>{lead.nextTask&&<div>{lead.nextTask}</div>}{lead.nextFollowUpAt&&<time>{formatZone(date(lead.nextFollowUpAt))}</time>}</section>:null;
 const attention=(lead:Lead)=>leadMatchesFilter(lead,'first',now)?d.waiting+' '+Math.floor(businessMinutes(lead.createdAt,now))+' '+d.minutes:dueFollowUp(lead,now)?d.nextDue+' · '+formatZone(date(lead.nextFollowUpAt!)):'';
 const info=(l:Lead)=> <><section className="phone-info"><h3>{t('details')}</h3>{[[u.leadId,l.id],[t('model'),l.model],[t('budget'),formatBudget(l.budget)],[t('purchaseWindow'),l.purchaseWindow?l.purchaseWindow+' '+t('days'):t('unknown')],[t('contact'),l.contact],[t('source'),sourceLabel(l)],[t('consent'),t(l.consent?'consentYes':'consentNo')],...(l.consentEvidence?[[pilotCopy[lang].evidence,l.consentEvidence]]:[]),[t('quality'),t('quality.'+l.quality)]].map(([label,value])=><div className="kv" key={label}><span>{label}</span><b>{value}</b></div>)}</section>{l.intake&&<section className="phone-info intake-source-detail"><h3>{intakeCopy[lang].rawNote}</h3>{l.contacts?.map(contact=><div className="kv" key={contact.kind}><span>{contact.kind==='lineUser'?lineCopy[lang].lineUser:intakeCopy[lang][contact.kind]}</span><b>{viewer.isTest?contact.value:contact.kind==='phone'?<a href={'tel:'+contact.value.replace(/[^+0-9]/g,'')}>{contact.value}</a>:contact.kind==='email'?<a href={'mailto:'+encodeURIComponent(contact.value)}>{contact.value}</a>:contact.value}</b></div>)}{l.intake.campaign&&<div className="kv"><span>{intakeCopy[lang].campaign}</span><b>{l.intake.campaign}</b></div>}{l.intake.adId&&<div className="kv"><span>{intakeCopy[lang].adId}</span><b>{l.intake.adId}</b></div>}{l.intake.formId&&<div className="kv"><span>{intakeCopy[lang].formId}</span><b>{l.intake.formId}</b></div>}{l.intake.note&&<p>{l.intake.note}</p>}{l.intake.raw&&<pre>{l.intake.raw}</pre>}{l.contacts?.some(c=>c.kind==='lineUser')&&<LineConversation intakeId={l.intake.id} lang={lang}/>}</section>}</>;
 const contactActions=(l:Lead)=>{
  const contacts=l.contacts?.length?l.contacts:l.contactKind?[{kind:l.contactKind,value:l.contact}]:[];
  const actions=contacts.filter(c=>c.value&&c.kind!=='lineUser');
  if(!actions.length)return null;
  const m=mobileCopy[lang];
  return <div className="contact-actions">{actions.map(c=>{
   if(c.kind==='line')return <Button key={c.kind} disabled={viewer.isTest} title={readOnlyTitle} onClick={async()=>{
    try{await navigator.clipboard.writeText(c.value);notify(m.lineCopied);}
    catch{notify('error.copyFailed');}
   }}><Copy className="icon" aria-hidden="true"/>{m.copyLine}</Button>;
   const label=c.kind==='phone'?m.call:m.email;
   if(viewer.isTest)return <Button key={c.kind} disabled title={u.noWrite}>{label}</Button>;
   const href=c.kind==='phone'?'tel:'+c.value.replace(/[^+0-9]/g,''):'mailto:'+encodeURIComponent(c.value);
   return <a className="btn" key={c.kind} href={href}>{label}</a>;
  })}</div>;
 };
 const salesActionCard=(l:Lead)=>{
  if(!canFollow(l))return null;
  if(!l.acceptedAt)return <section className="sales-action-card">
   <Button kind="primary wide-btn" disabled={salesDisabled} title={readOnlyTitle} onClick={()=>act('accept',{id:l.id})}><Check className="icon"/>{t('acceptLead')}</Button>
  </section>;

  const appointments=data.appointments.filter(a=>a.leadId===l.id);
  const ap=appointments.find(openAppointment);
  const stageActions:{label:string;run:()=>void;readOnly?:boolean}[]=[];
  if(l.stage!=='delivered'){
   if(!ap&&!['tested','ordered'].includes(l.stage))stageActions.push({label:t('book'),run:()=>open('book',l.id)});
   else if(appointments.length)stageActions.push({label:t('viewAppointment'),run:()=>goSalesTab('drive'),readOnly:true});
   if(ap?.status==='booked')stageActions.push({label:t('arrive'),run:()=>act('appt.arrive',{id:ap.id})});
   if(ap?.status==='arrived')stageActions.push({label:t('completeDrive'),run:()=>open('criticalComplete',ap.id)});
   if(arrivalCorrection(l))stageActions.push({label:d.undoArrival,run:()=>correctStatus(l)});
   if(l.stage==='ordered')stageActions.push({label:t('deliver'),run:()=>open('criticalDeliver',l.id)});
   else if(canOrder(l))stageActions.push({label:t('order'),run:()=>open('criticalOrder',l.id)});
  }
  return <section className="sales-action-card">
   <div className="sales-action-bar">
    <Button kind="primary sales-primary-cta" disabled={salesDisabled} title={readOnlyTitle} onClick={()=>open('follow',l.id)}>{l.stage==='delivered'?d.followAfter:t('follow')}</Button>
    {!!stageActions.length&&<div className="sales-stage-actions">{stageActions.map(({label,run,readOnly})=>
     <Button key={label} disabled={readOnly?busy:salesDisabled} title={readOnly?undefined:readOnlyTitle} onClick={run}>{label}</Button>
    )}</div>}
   </div>
   {contactActions(l)}
  </section>;
 };
 const leadTable=(items:Lead[],compact=false,reset?:()=>void)=> <><div className="manager-lead-cards">{items.map(l=><article className="manager-lead-card" key={l.id}><button className="lead-card-open" onClick={()=>setSelected(l.id)}><div className="flex-between"><strong>{name(l)}</strong>{stagePill(l)}</div><p>{l.model}</p><div className="flex-between"><span>{employee(l.owner)?(lang==='th'&&employee(l.owner)?.thai?employee(l.owner)?.thai:employee(l.owner)?.name):t('noOwner')}</span><span>{sourceLabel(l)}</span></div>{attention(l)&&<div className="due-label">{attention(l)}</div>}</button><div className="lead-card-actions"><Button kind="soft" disabled={busy||!assignableLead(l)} onClick={()=>open('assign',l.id)}>{t(l.owner?'reassign':'assign')}</Button><Button kind="text" onClick={()=>setSelected(l.id)}>{t('details')}</Button>{leadMatchesFilter(l,'verify',now)&&<Button kind="text" onClick={()=>open('verify',l.id)}>{t('verify')}</Button>}</div></article>)}</div><div className="table-wrap manager-lead-table"><table><thead><tr><th>{t('customer')}</th><th>{t('model')}</th><th>{t('stage')}</th><th>{t('owner')}</th>{!compact&&<th>{t('quality')}</th>}<th>{t('actions')}</th></tr></thead><tbody>{items.map(l=><tr key={l.id} data-testid={'lead-'+l.id}><td><button type="button" className="customer customer-open" onClick={()=>setSelected(l.id)}><span className="avatar" aria-hidden="true">{name(l)[0]}</span><span><b>{name(l)}</b><small>{l.id}</small></span></button></td><td><div>{l.model}</div><span className={'source '+l.source}><i/>{sourceLabel(l)}</span></td><td>{stagePill(l)}{attention(l)&&<div className="due-label">{attention(l)}</div>}</td><td>{(lang==='th'&&employee(l.owner)?.thai)||employee(l.owner)?.name||t('noOwner')}</td>{!compact&&<td>{t('quality.'+l.quality)}</td>}<td><div className="table-action">{!l.owner&&assignableLead(l)&&<Button kind="soft small" onClick={()=>open('assign',l.id)}>{t('assign')}</Button>}<Button kind="text small" onClick={()=>setSelected(l.id)}>{t('details')}</Button>{leadMatchesFilter(l,'verify',now)&&<Button kind="text small" onClick={()=>open('verify',l.id)}>{t('verify')}</Button>}{l.owner&&!compact&&assignableLead(l)&&<Button kind="text small" onClick={()=>open('assign',l.id)}>{t('reassign')}</Button>}</div></td></tr>)}</tbody></table></div>{!items.length&&<div className="empty"><p>{t('noLeads')}</p>{reset&&<Button kind="soft small" onClick={reset}>{u.resetFilters}</Button>}</div>}</>;
 const stat=(label:string,value:React.ReactNode,Icon:React.ElementType,warn=false,onClick?:()=>void)=>{
  const content=<><div className="stat-top">{label}<span className="stat-icon"><Icon className="icon"/></span></div><div className="stat-value mono">{value}</div></>;
  const className='stat '+(warn?'warn':'');
  return onClick?<button type="button" className={className+' stat-link'} onClick={onClick}>{content}</button>:<div className={className}>{content}</div>;
 };
 const stats=()=> <div className="stats workbench-stats">
  {stat(t('totalLeads'),ls.length,ContactRound,false,()=>showLeads())}
  {queues.map((key,index)=><React.Fragment key={key}>{stat(filterName(key),ls.filter(l=>leadMatchesFilter(l,key,now)).length,[UsersRound,ShieldCheck,Clock3,Clock3][index],index>1,()=>showLeads(key))}</React.Fragment>)}
  {stat(mobileCopy[lang].todayCount,todayActive.length,CalendarDays,false,()=>goPage('appointments'))}
 </div>;
 const head=(title:string,actions?:React.ReactNode)=> <div className="page-heading"><h1>{title}</h1><div className="page-actions">{actions}</div></div>;
 const appointmentCard=(a:Appointment,past=false)=>{
  const l=ls.find(l=>l.id===a.leadId);
  if(!l)return null;
  const owner=employeeName(l.owner);
  const selectCustomer=()=>manager?setSelected(l.id):salesLeadDetails(l.id);
  return <article className="appointment-card" key={a.id} data-testid={'appointment-'+l.id}>
   <div className="flex-between"><span className="time mono">{date(a.at,false)}</span><Pill color={a.status==='completed'?'green':a.status==='cancelled'?'':'blue'}>{t('appt.'+a.status)}</Pill></div>
   <div className="muted appointment-date">{formatZone(date(a.at))}</div>
   <button type="button" className="appointment-customer" onClick={selectCustomer}>{name(l)}<ArrowRight size={16}/></button>
   <p>{l.model}{owner&&' · '+owner}</p>{a.note&&<p>{a.note}</p>}
   {past&&<p className="due-label">{a.status==='booked'?d.awaitCheckIn:d.awaitCompletion}</p>}
   {contactActions(l)}
   <div className="actions">
    <Button kind="text small" onClick={selectCustomer}>{t('details')}</Button>
    {a.status==='booked'&&<>
     <Button kind="primary small" disabled={salesDisabled} title={readOnlyTitle} onClick={()=>act('appt.arrive',{id:a.id})}>{t('arrive')}</Button>
     <Button kind="small" disabled={salesDisabled} title={readOnlyTitle} onClick={()=>open('reschedule',a.id)}>{t('reschedule')}</Button>
     <Button kind="text small" disabled={salesDisabled} title={readOnlyTitle} onClick={()=>open('cancelDrive',a.id)}>{t('cancel')}</Button>
    </>}
    {a.status==='arrived'&&<Button kind="primary small" disabled={salesDisabled} title={readOnlyTitle} onClick={()=>open('criticalComplete',a.id)}>{t('completeDrive')}</Button>}
    {a.status==='arrived'&&arrivalCorrection(l)&&<Button kind="text small" disabled={salesDisabled} title={readOnlyTitle} onClick={()=>correctStatus(l)}>{d.undoArrival}</Button>}
   </div>
  </article>;
 };
 const scheduleBody=()=> <div className="schedule-sections">
  <section><h2>{mobileCopy[lang].todayCount} · {todayActive.length}</h2>
   <p className="schedule-counts">{d.stillToHandle} {todayActive.filter(openAppointment).length}{!!todayActive.length&&<> · {t('appt.booked')} {todayActive.filter(a=>a.status==='booked').length} · {t('appt.arrived')} {todayActive.filter(a=>a.status==='arrived').length} · {t('appt.completed')} {todayActive.filter(a=>a.status==='completed').length}</>}</p>
   {todayActive.length?<div className="appointment-grid">{todayActive.map(a=>appointmentCard(a))}</div>:<div className="empty">{d.todayEmpty}</div>}
  </section>
  {!!schedule.overdue.length&&<section><h2>{d.overdue} · {schedule.overdue.length}</h2><div className="appointment-grid">{schedule.overdue.map(a=>appointmentCard(a,true))}</div></section>}
  {!!schedule.upcoming.length&&<section><h2>{d.upcoming} · {schedule.upcoming.length}</h2><div className="appointment-grid">{schedule.upcoming.map(a=>appointmentCard(a))}</div></section>}
  {!!schedule.history.length&&<details className="schedule-history"><summary>{d.history} · {schedule.history.length}</summary><div className="appointment-grid">{schedule.history.map(a=>appointmentCard(a))}</div></details>}
 </div>;
 const overview=()=> <>{head(t('workspace'),<Button kind="primary" onClick={()=>open('capture')}><Plus className="icon"/>{u.newCustomer}</Button>)}{stats()}<div className="grid-main"><div className="stack">
 <DailyDesk key={deskKey} manager lang={lang} enabled={deskEnabled} owner={employeeName} tasks={tasks} onSelect={setSelected}/>{!ls.length?<div className="card empty"><p>{t('noLeads')}</p><Button kind="primary" disabled={busy} onClick={()=>open('capture')}>{u.newCustomer}</Button></div>:<><section className="card"><div className="card-head"><h2>{t('needAttention')}</h2><Button kind="text small" onClick={()=>showLeads()}>{t('viewAll')}<ArrowRight className="icon"/></Button></div>{leadTable(ls.filter(needsAttention).sort((a,b)=>Number(overdue(b))-Number(overdue(a))||a.createdAt-b.createdAt).slice(0,6),true)}</section><section className="card"><div className="card-head"><h2>{t('active')}</h2></div>{leadTable(ls.filter(l=>leadMatchesFilter(l,'active',now)).slice(0,5),true)}</section></>}</div><div className="stack">{session.aiEnabled&&<ManagerDailyBriefCard key={JSON.stringify([mutationScope(session),lang,thaiDay(now)])} lang={lang} leads={ls} onSelect={setSelected}/>}<ShowroomTop3Card recognition={session.recognition} lang={lang} workspaceName={session.workspace.name} onExported={onGamificationExported}/><section className="card"><div className="card-head"><h2>{t('salesLoad')}</h2></div><div className="card-body sellers">{data.employees.filter(e=>e.active).map(e=>{const n=ls.filter(l=>l.owner===e.id&&leadMatchesFilter(l,'active',now)).length;return <div className="seller-row" key={e.id}><span className="avatar">{e.name[0]}</span><div className="seller-info"><b>{lang==='th'&&e.thai?e.thai:e.name}</b><div className="seller-load"><i style={{width:Math.min(100,n*15)+'%'}}/></div></div><span className="seller-number">{n} {d.items}</span></div>;})}</div></section><section className="card"><div className="card-head"><h2>{t('sourceDistribution')}</h2></div><div className="card-body source-bars">{['platform','facebook','line','website'].map(source=><div className="bar-row" key={source}><label>{t(sourceKey(source))}</label><div className="bar-track"><i style={{width:100*ls.filter(l=>l.source===source).length/Math.max(1,ls.length)+'%'}}/></div><b>{ls.filter(l=>l.source===source).length}</b></div>)}</div></section></div></div></>;
 const leadsPage=()=> <>{head(t('leads'),<Button kind="primary" onClick={()=>open('capture')}><Plus className="icon"/>{u.newCustomer}</Button>)}<section className="card"><div className="searchbar"><div className="search-input"><Search className="icon"/><input aria-label={t('search')} placeholder={t('search')} value={search} onChange={e=>setSearch(e.target.value)}/>{search&&clearSearch(()=>setSearch(''))}</div></div><div className="tabs">{(['all',...queues,'awaiting','active'] as LeadFilter[]).map(f=><button key={f} className={filter===f?'active':''} onClick={()=>setFilter(f)}>{filterName(f)}<span>{ls.filter(l=>leadMatchesFilter(l,f,now)).length}</span></button>)}</div>{leadTable(filtered,false,search||filter!=='all'?()=>showLeads():undefined)}</section></>;
 const rowBilling=(lead:Lead)=>statement.included(lead)?(invoice?t('locked'):t('billing.accepted')):invoice?d.notOnInvoice:lead.source!=='platform'?t('excludeOwn'):lead.billing==='pending'||lead.billing==='disputed'||lead.billing==='rejected'?d[lead.billing]:d.excluded;
 const billingPage=()=> <>{head(t('billing'),<><label className="statement-month"><span>{u.period}</span><select value={period} onChange={e=>setStatementMonth(e.target.value)}>{months.map(m=><option key={m} value={m}>{m}</option>)}</select></label><Button disabled={!statement.rows.length} onClick={()=>download('MCar-Lead-'+period+'.csv',[[u.period,t('customer'),t('model'),t('source'),t('billingState'),t('leadFee')],...statement.rows.map(l=>[period,l.id+' / '+statement.identity(l).name,statement.identity(l).model,sourceLabel(l),rowBilling(l),statement.rowFee(l)])])}><Download className="icon"/>{u.monthExport}</Button></>)}{period!==currentPeriod()&&invoice&&<p className="notice">{u.historical}</p>}<div className="stats">{stat(t('platform'),statement.rows.filter(l=>l.source==='platform').length,ContactRound)}{stat(t('billable'),statement.accepted.length,Check)}{stat(t('pendingOrDisputed'),statement.rows.filter(l=>l.source==='platform'&&['pending','disputed'].includes(l.billing)).length,ShieldCheck,true)}{stat(t('leadFee'),money(fee),ReceiptText)}</div><div className="ledger-grid"><section className="card"><div className="card-head"><h2>{period}</h2><Pill color={invoice?'green':'orange'}>{t(invoice?'locked':'notLocked')}</Pill></div><div className="table-wrap"><table><thead><tr><th>{t('customer')}</th><th>{t('source')}</th><th>{t('stage')}</th><th>{t('billingState')}</th><th>{t('actions')}</th></tr></thead><tbody>{statement.rows.map(l=><tr key={l.id} data-testid={'ledger-'+l.id}><td><b>{statement.identity(l).name}</b><div className="muted record-id">{l.id}</div></td><td>{sourceLabel(l)}{statement.included(l)&&<div className="muted record-id">{d.included} {money(statement.rowFee(l))}</div>}</td><td>{stagePill(l)}</td><td><Pill color={statement.included(l)?'green':l.billing==='disputed'?'red':l.billing==='pending'?'orange':''}>{rowBilling(l)}</Pill></td><td>{l.source==='platform'&&canBill&&!l.frozenInvoice?<div className="table-action">{l.billing==='pending'&&<Button kind="soft small" disabled={busy||!isEligible(l)} onClick={()=>act('billing.accept',{id:l.id})}>{t('acceptBilling')}</Button>}{l.billing==='disputed'?<Button kind="text small" onClick={()=>open('resolve',l.id)}>{t('resolve')}</Button>:l.billing!=='rejected'&&<Button kind="text small" onClick={()=>open('dispute',l.id)}>{t('dispute')}</Button>}</div>:null}</td></tr>)}</tbody></table>{!statement.rows.length&&<div className="empty">{t('noRecords')}</div>}</div></section><section className="card"><div className="amount-summary"><h2>{t('monthlyStatement')} · {period}</h2><div className="amount-line"><span>{t('subscription')}</span><b>{money(statement.subscription)}</b></div><div className="amount-line"><span>{t('leadFee')}{statement.accepted.length>0&&<small className="fee-calculation">{statement.unitPrice!==null?statement.accepted.length+' '+d.items+' × '+money(statement.unitPrice):d.mixed}</small>}</span><b>{money(fee)}</b></div><div className="amount-line"><span>{t('ownLeads')}</span><b>{money(0)}</b></div><div className="amount-total"><span className="muted">{t('total')} · {t('beforeTax')}</span><strong data-testid="bill-total">{money(statement.total)}</strong></div>{invoice?<Button kind="primary" onClick={()=>exportInvoice(invoice)}><Download className="icon"/>{t('exportInvoice')}</Button>:canBill?<Button kind="primary" disabled={busy||!statement.rows.length} onClick={()=>open('invoice')}>{t('generateInvoice')}</Button>:null}{canBill&&<p>{d.lockEffect}</p>}<div className="payment-status">{t('noRealPayment')}</div></div></section></div></>;
 const openLeadCount=(employeeId:string)=>ls.filter(lead=>lead.owner===employeeId&&!['lost','delivered'].includes(lead.stage)).length;
 const teamPage=()=> <>{head(t('team'),<div className="row"><Button onClick={()=>setModal({kind:'employeeEdit',title:lang==='zh'?'新增销售档案':lang==='th'?'เพิ่มโปรไฟล์พนักงานขาย':'Add salesperson'})}><Plus className="icon"/>{lang==='zh'?'新增销售档案':lang==='th'?'เพิ่มโปรไฟล์พนักงานขาย':'Add salesperson'}</Button><Button kind="primary" onClick={()=>open('invite')}><Plus className="icon"/>{t('inviteSales')}</Button></div>)}<div className="stack"><section className="card"><div className="card-head"><h2>{t('employees')}</h2></div><div className="table-wrap"><table><thead><tr><th>{lang==='zh'?'姓名（中 / 英 · 泰语名）':lang==='th'?'ชื่อ · ภาษาไทย':'Name · Thai name'}</th><th>{lang==='zh'?'跟进线索':lang==='th'?'ลีดที่ดูแล':'Open leads'}</th><th>{lang==='zh'?'登录账号':lang==='th'?'บัญชีเข้าสู่ระบบ':'Login account'}</th><th>{t('status')}</th><th>{t('actions')}</th></tr></thead><tbody>{data.employees.map(e=>{const member=team?.members.find(m=>m.employee_id===e.id);return <tr key={e.id}><td><strong>{e.name}</strong>{e.thai&&<div className="muted">{e.thai}</div>}</td><td>{openLeadCount(e.id)}</td><td>{member?.email|| (lang==='zh'?'未绑定':lang==='th'?'ยังไม่ผูกบัญชี':'Not linked')}</td><td><Pill color={e.active?'green':''}>{t(e.active?'enabled':'disabled')}</Pill></td><td><div className="table-action"><Button kind="soft small" onClick={()=>setModal({kind:'employeeEdit',id:e.id,title:lang==='zh'?'编辑销售档案':lang==='th'?'แก้ไขโปรไฟล์':'Edit salesperson'})}>{lang==='zh'?'编辑':lang==='th'?'แก้ไข':'Edit'}</Button>{e.active&&<Button kind="soft small" disabled={busy} onClick={()=>startTest(e.id)}>{u.preview}</Button>}{e.active?<Button kind="text small" onClick={()=>setModal({kind:'employeeArchive',id:e.id,title:lang==='zh'?'停用销售档案':lang==='th'?'ปิดใช้งานโปรไฟล์':'Archive salesperson'})}>{lang==='zh'?'停用':lang==='th'?'ปิดใช้งาน':'Archive'}</Button>:<Button kind="text small" onClick={()=>act('employee.archive',{employeeId:e.id,active:true})}>{lang==='zh'?'启用':lang==='th'?'เปิดใช้งาน':'Enable'}</Button>}</div></td></tr>;})}</tbody></table></div></section><section className="card"><div className="card-head"><h2>{t('members')}</h2></div><div className="table-wrap"><table><thead><tr><th>{t('name')}</th><th>{t('email')}</th><th>{t('role')}</th><th>{t('status')}</th><th>{t('actions')}</th></tr></thead><tbody>{team?.members.map(m=><tr key={m.user_id}><td>{m.name}</td><td>{m.email}</td><td>{t(m.role)}</td><td>{t(m.active?'enabled':'disabled')}</td><td>{m.role==='sales'&&<Button kind="text small" onClick={()=>setModal({kind:'member',id:m.user_id,title:t(m.active?'confirmDisable':'confirmEnable'),payload:{active:!m.active}})}>{t(m.active?'disable':'enable')}</Button>}</td></tr>)}</tbody></table></div></section><section className="card"><div className="card-head"><h2>{t('invitations')}</h2></div><div className="table-wrap"><table><thead><tr><th>{t('name')}</th><th>{t('email')}</th><th>{d.inviteJoin}</th><th>{d.inviteMail}</th><th>{t('actions')}</th></tr></thead><tbody>{team?.invites.map(i=><tr key={i.id}><td>{i.name}</td><td>{i.email}</td><td>{t(i.revoked?'inviteRevoked':i.used_by?'inviteUsed':i.expires_at<Date.now()?'inviteExpired':'invitePending')}</td><td><MailState locale={lang} mail={{id:null,status:i.mail_status||'not_sent',code:i.mail_code,nextAttemptAt:0,updatedAt:0}}/></td><td>{!i.used_by&&<div className="table-action">{!i.revoked&&i.expires_at>Date.now()&&<Button kind="soft small" disabled={busy} onClick={()=>['submitted','delivered','bounced','complained','delivery_failed','review'].includes(i.mail_status||'')?setModal({kind:'mailResend',id:i.id,title:t('mailResendTitle'),requestId:crypto.randomUUID()}):sendInviteMail(i.id,false)}>{t(['submitted','delivered','bounced','complained','delivery_failed','review'].includes(i.mail_status||'')?'mailResend':'mailRetry')}</Button>}<Button kind="soft small" onClick={()=>setModal({kind:'renew',id:i.id,title:t('renewInvite'),requestId:crypto.randomUUID()})}>{t('renewInvite')}</Button>{!i.revoked&&<Button kind="text small" onClick={()=>setModal({kind:'revoke',id:i.id,title:t('confirmRevoke')})}>{t('revoke')}</Button>}</div>}</td></tr>)}</tbody></table>{!team?.invites.length&&(teamLoading&&!team?<div className="empty" role="status"><Loader2 className="icon spin" aria-hidden="true"/>{t('loading')}</div>:<div className="empty">{t('noRecords')}</div>)}</div></section></div></>;
 const settingsPage=()=> <>{head(u.settings)}<section className="card system-settings"><form className="workspace-name-form" onSubmit={async e=>{e.preventDefault();try{const next=await request<SessionState>('/api/workspace',{method:'PATCH',body:JSON.stringify({name:workspaceName})});setSession(next);notify('saved');}catch(e){error(e);}}}><label>{lang==='zh'?'门店展示名':lang==='th'?'ชื่อโชว์รูม':'Workspace display name'}<input value={workspaceName} onChange={e=>setWorkspaceName(e.target.value)} maxLength={80} required/></label><Button type="submit" kind="primary">{t('save')}</Button><Pill color={data.sampleMode?'orange':'green'}>{data.sampleMode?(lang==='zh'?'模拟数据模式':lang==='th'?'โหมดข้อมูลตัวอย่าง':'Sample data mode'):(lang==='zh'?'正式运行':lang==='th'?'ใช้งานจริง':'Live')}</Pill>{cplEnabled&&<Pill color="blue">{lang==='zh'?'CPL 对账已启用':lang==='th'?'เปิดใช้การคิดค่าลีด CPL':'CPL billing enabled'}</Pill>}</form>{session?.subscription&&<section className="subscription-card"><div className="card-head"><h2>{lang==='zh'?'订阅方案':lang==='th'?'แพ็กเกจสมาชิก':'Subscription'}</h2><Pill color={session.subscription.status==='active'?'green':session.subscription.readOnly?'red':'orange'}>{t('subscription.'+session.subscription.status)}</Pill></div><p><strong>{session.subscription.plan==='starter'?'Starter':'Pro'}</strong> · {session.subscription.interval==='annual'?(lang==='zh'?'年付':lang==='th'?'รายปี':'Annual'):(lang==='zh'?'月付':lang==='th'?'รายเดือน':'Monthly')}</p><p>{lang==='zh'?'每日 AI 额度':lang==='th'?'โควตา AI ต่อวัน':'AI daily allowance'}: {session.subscription.aiDailyLimit}</p>{session.subscription.graceUntil&&<p>{lang==='zh'?'宽限期截止':lang==='th'?'สิ้นสุดระยะผ่อนผัน':'Grace period ends'}: {new Date(session.subscription.graceUntil).toLocaleDateString(lang==='zh'?'zh-CN':lang==='th'?'th-TH':'en-US')}</p>}{session.subscription.nextBilledAt&&<p>{lang==='zh'?'下次续费':lang==='th'?'ต่ออายุครั้งถัดไป':'Next renewal'}: {new Date(session.subscription.nextBilledAt).toLocaleDateString(lang==='zh'?'zh-CN':lang==='th'?'th-TH':'en-US')}</p>}<a className="btn" href={'/pricing?lang='+lang}>{lang==='zh'?'升级或管理方案':lang==='th'?'อัปเกรดหรือจัดการแพ็กเกจ':'Upgrade or manage plan'}</a></section>}<div className="settings-group"><PilotPanel locale={lang} session={session!} blocked={busy||!!pending} onMutate={act}/><a className="btn" href={'/guide?lang='+lang}>{lang==='zh'?'使用指引':lang==='th'?'คู่มือใช้งาน':'Getting started'}</a></div><details className="line-settings-group" onToggle={e=>{if(e.currentTarget.open)setLineSettingsOpened(true);}}><summary>{lineCopy[lang].title}</summary>{lineSettingsOpened&&<LinePanel lang={lang} onError={error}/>}</details>{data.sampleMode&&<details><summary>{u.demoTools}</summary><p>{t('resetBody')}</p><Button disabled={busy||!!pending} onClick={()=>open('reset')}>{u.demoReset}</Button></details>}</section></>;
 const adminPage=()=> <>{head(adminCopy[lang].title)}<div className="stack"><AdminWorkspacesPanel locale={lang} onError={code=>notify('error.'+code)} onChanged={()=>void load(true)} prefill={adminPrefill} provisionSignal={adminProvisionSignal}/><section className="card system-settings"><h2>{adminCopy[lang].recruit}</h2><RecruitmentPanel locale={lang} onProvision={application=>{setAdminPrefill(application);setAdminProvisionSignal(value=>value+1);}}/></section><section className="card system-settings"><p>{adminCopy[lang].global}</p><div className="settings-group"><AuthPanel locale={lang}/><MailPanel locale={lang} onError={code=>notify('error.'+code)}/></div></section></div></>;
 const morePage=()=> <>{head(u.more)}<div className="workspace-more-grid">{adminNav.filter(([id])=>!['overview','leads','appointments'].includes(id)).map(([id,Icon,label])=><button key={id} onClick={()=>goPage(id)}><Icon size={23}/>{id==='settings'?u.settings:id==='admin'?adminCopy[lang].title:id==='intake'?u.intake:t(label)}<ArrowRight size={18}/></button>)}</div></>;
 const auditPage=()=>{
  const customerById=new Map(ls.map(lead=>[lead.id,lead]));
  const histories=new Map(ls.map(lead=>[lead.id,statusHistory(lead.activities)]));
  const query=auditSearch.trim().toLowerCase();
  const visible=data.audit.filter(e=>{
   const lead=e.leadId?customerById.get(e.leadId):undefined;
   return !query||[e.actor,actorLabel(e.actor),e.leadId,lead?.name,lead?.thai].some(value=>value?.toLowerCase().includes(query));
  });
  return <>{head(t('audit'))}<section className="card"><div className="searchbar"><div className="search-input"><Search className="icon"/><input aria-label={d.auditSearch} placeholder={d.auditSearch} value={auditSearch} onChange={e=>setAuditSearch(e.target.value)}/>{auditSearch&&clearSearch(()=>setAuditSearch(''))}</div></div>
   <div className="audit-list">{visible.map(e=>{
    const lead=e.leadId?customerById.get(e.leadId):undefined,history=lead?histories.get(lead.id):undefined;
    return <div className="audit-row" key={e.id}><div className="muted">{date(e.at)}</div><div>{actorLabel(e.actor)}</div><div>
     {lead?<button className="history-link" onClick={()=>{setSelected(lead.id);highlight(e.id);}}>{name(lead)} · {lead.id}</button>:e.leadId&&<b>{e.leadId}</b>}
     <div>{eventText(e,lead)}</div>{history?.corrected.has(e.id)&&<Pill color="orange">{d.corrected}</Pill>}{history?.repeated.has(e.id)&&<Pill color="blue">{d.repeated}</Pill>}
     {e.note&&<div>{e.note==='sampleDuplicate'?t('sampleDuplicate'):e.note}</div>}
    </div></div>;
   })}{!visible.length&&<div className="empty"><p>{t('noAudit')}</p>{auditSearch&&<Button kind="soft small" onClick={()=>setAuditSearch('')}>{u.clearSearch}</Button>}</div>}</div></section></>;
 };
 const intake=()=> <IntakePanel key={mutationScope(session)} session={session} lang={lang} refreshTrigger={refreshTrigger} onChanged={async()=>{await load(true);}} onToast={notify} onError={error} onSelect={id=>{if(manager)goPage('leads');else goSalesTab('all');setSelected(id);}}/>;
 const managerPage=()=>{const renderers:Record<Page,()=>React.ReactNode>={settings:settingsPage,admin:adminPage,more:morePage,intake,overview,leads:leadsPage,appointments:()=> <>{head(t('appointments'))}{scheduleBody()}</>,billing:billingPage,team:teamPage,audit:auditPage};return <div className="layout mvp-layout" lang={lang}><aside className="sidebar">{brand(false)}<nav className="nav">{adminNav.map(([id,Icon])=><button key={id} className={page===id?'active':''} title={pageTitle(id)} onClick={()=>goPage(id)}><Icon className="icon"/><span className="nav-text">{pageTitle(id)}</span>{!!navCounts[id]&&<span className="nav-count">{navCounts[id]}</span>}</button>)}</nav><div className="sidebar-bottom"><div className="profile"><span className="avatar manager">{viewer.name[0]}</span><div><b>{viewer.name}</b><small>{t('manager')}</small><small className="profile-email" title={viewer.email}>{viewer.email}</small></div></div></div></aside><div className="workspace"><header className="topbar"><div className="breadcrumb"><Brand/><b className="breadcrumb-page">{pageTitle(page)}</b></div><div className="row"><Pill color="orange">{data.sampleMode?t('sampleData'):pilotCopy[lang].live}</Pill>{langControl()}<Button kind="icon-only" title={t('refresh')} disabled={busy||refreshing} onClick={refresh}><RefreshCw className={'icon'+(refreshing?' spin':'')}/></Button>{signOut()}</div></header><nav className="manager-mobile-nav" aria-label={t('workspace')}>{([['overview',LayoutDashboard,t('workspace')],['leads',ContactRound,t('leads')],['appointments',CalendarDays,t('appointments')],['more',MoreHorizontal,u.more]] as const).map(([id,Icon,label])=><button key={id} className={page===id||(id==='more'&&!['overview','leads','appointments'].includes(page))?'active':''} onClick={()=>goPage(id)}><Icon size={20}/><span>{label}</span></button>)}</nav><main className="main">{session.subscription&&(session.subscription.status==='past_due'||session.subscription.readOnly)&&<div className="subscription-notice" role="status">{session.subscription.readOnly?t('error.SUBSCRIPTION_READ_ONLY'):(lang==='zh'?'订阅付款待处理，请在宽限期内更新付款方式。':lang==='th'?'การต่ออายุยังไม่สำเร็จ กรุณาอัปเดตการชำระเงินภายในระยะผ่อนผัน':'Renewal payment is pending. Please update payment details during the grace period.')}</div>}{renderers[page]()}</main></div></div>;};
 const salesPage=()=>{
  const work=mobileTab!=='drive'&&mobileTab!=='intake';
  const tabs=[['todo',t('toHandle')],['active',t('active')],['all',t('all')]] as const;
  const lists=salesLeadTabs(ls,now);
  lists.todo=tasks.map(t=>t.lead);
  const searchScope=tabs.find(([id])=>id===mobileTab)?.[1]||t('all');
  const visible=work?lists[mobileTab].filter(l=>matchesLead(l,salesSearch)):[];
  const searchQuery=salesSearch.trim();
  const todoAllClear=mobileTab==='todo'&&!searchQuery&&!visible.length&&lists.active.length>0;
  const m=mobileCopy[lang];
  return <div className={'sales-live'+(selectedLead?' is-detail':'')} lang={lang}>
   <div className="sales-sticky">
    <header className="sales-live-top">
     <div className="sales-live-top-inner">
      <Brand/>
      <div className="row">
       {data.sampleMode&&<Pill color="orange">{t('sampleData')}</Pill>}
       {langControl()}
       <button type="button" className="btn text sales-refresh" title={t('refresh')} aria-label={t('refresh')} disabled={refreshing||busy} onClick={refresh}>
        <RefreshCw className={refreshing?'icon spin':'icon'} aria-hidden="true"/>
       </button>
       {!viewer.isTest&&signOut()}
      </div>
     </div>
    </header>
    {viewer.isTest&&<div className="trial-bar"><div className="trial-bar-inner">
     <span>{u.previewBanner} · {salesDisplayName}</span>
     <Button kind="small" disabled={busy||!!pendingRef.current} onClick={exitTest}>{busy&&<Loader2 className="icon spin"/>}{t('exitTest')}</Button>
    </div></div>}
    {selectedLead&&<header className="phone-header"><div className="phone-header-inner">
     <div className="phone-header-top">
      <button type="button" className="phone-back" onClick={()=>setSelected(null)}><ArrowLeft className="icon"/>{t('back')}</button>
      <div className="phone-header-actions">
       {stagePill(selectedLead)}
       <Button kind="small" disabled={salesDisabled} title={readOnlyTitle||u.editCustomer} onClick={()=>open('editCustomer',selectedLead.id)}>
        <Pencil className="icon"/>{u.editCustomer}
       </Button>
      </div>
     </div>
     <h2>{name(selectedLead)}</h2>
     <p className="phone-header-model">{selectedLead.model}</p>
    </div></header>}
   </div>
   <main className="phone-screen">
    {selectedLead?<div className="phone-detail">
     {viewer.isTest&&<p className="notice sales-readonly-notice">{u.noWrite}</p>}
     <div className="phone-detail-main">
      <div className="phone-detail-slot slot-actions">{salesActionCard(selectedLead)}</div>
      <div className="phone-detail-slot slot-ai">{intent(selectedLead)}{leadDraft(selectedLead)}</div>
      <div className="phone-detail-slot slot-history">{historyBlock(selectedLead)}</div>
     </div>
     <div className="phone-detail-side">
      <div className="phone-detail-slot slot-follow">{followSummary(selectedLead)}</div>
      <div className="phone-detail-slot slot-info">{info(selectedLead)}</div>
      {openLead(selectedLead)&&selectedLead.acceptedAt&&<div className="phone-detail-slot slot-danger"><section className="sales-danger-zone">
       <Button kind="danger wide-btn" disabled={salesDisabled} title={readOnlyTitle} onClick={()=>open('lost',selectedLead.id)}>{t('lost')}</Button>
      </section></div>}
     </div>
    </div>:<>
     <nav className="sales-main-nav" aria-label={u.work}>
      <button type="button" className={work?'active':''} aria-pressed={work} onClick={()=>goSalesTab('todo')}>{u.work}</button>
      <button type="button" className={mobileTab==='drive'?'active':''} aria-pressed={mobileTab==='drive'} onClick={()=>goSalesTab('drive')}>
       {u.schedule}{todayActive.length>0&&<span className="phone-tab-count">{todayActive.length}</span>}
      </button>
      {!viewer.isTest&&<button type="button" className={mobileTab==='intake'?'active':''} aria-pressed={mobileTab==='intake'} onClick={()=>goSalesTab('intake')}>{u.intake}</button>}
     </nav>
     {work?<>
      <SalesDailyRingBanner data={data} employeeId={viewer.employeeId} recognition={session.recognition} lang={lang} workspaceName={session.workspace.name} salesName={salesDisplayName} onNavigateTab={goSalesTab} onExported={onGamificationExported} now={now}/>
      <div className="phone-tabs" role="group" aria-label={t('leads')}>
       {tabs.map(([id,label])=><button type="button" className={mobileTab===id?'active':''} aria-pressed={mobileTab===id} key={id} onClick={()=>goSalesTab(id)}>
        {label}<span className="phone-tab-count">{lists[id].length}</span>
       </button>)}
      </div>
      <div className="sales-toolbar">
       <div className="sales-search">
        <Search size={18} aria-hidden="true"/>
        <input type="search" aria-label={m.search+' · '+searchScope} placeholder={m.search} value={salesSearch} onChange={e=>setSalesSearch(e.target.value)}/>
        {salesSearch&&clearSearch(()=>setSalesSearch(''))}
       </div>
       <Button kind="primary sales-quick-add" disabled={salesDisabled} title={readOnlyTitle||u.newCustomer} onClick={()=>open('capture')}>
        <Plus size={16} aria-hidden="true"/>{u.newCustomer}
       </Button>
      </div>
      <div className="phone-list">
       {mobileTab==='todo'?<DailyDesk key={deskKey+salesSearch} tasks={tasks.filter(t=>matchesLead(t.lead,salesSearch))} enabled={deskEnabled} lang={lang} owner={employeeName} onSelect={salesLeadDetails}/>:visible.map(l=>{
        const due=overdue(l);
        const followAt=canFollow(l)?l.nextFollowUpAt:null;
        const nextTask=canFollow(l)?l.nextTask:null;
        return <button type="button" key={l.id} className="phone-lead phone-lead-button" onClick={()=>salesLeadDetails(l.id)} data-testid={'mobile-'+l.id}>
         <div className="phone-lead-row"><h3>{name(l)}</h3>{stagePill(l)}</div>
         <div className="phone-lead-row">
          <span className="model"><Car className="icon"/>{l.model}</span>
          <span className={'source '+l.source}><i/>{sourceLabel(l)}</span>
         </div>
         {(due||followAt||nextTask)&&<div className="phone-lead-row phone-lead-next">
          {due&&<Pill color="orange">{t('due')}</Pill>}
          {followAt&&<time className="follow-due" dateTime={new Date(followAt).toISOString()}>{formatZone(date(followAt))}</time>}
          {nextTask&&<><span className="next" title={nextTask}>{nextTask}</span><ArrowRight className="icon"/></>}
         </div>}
        </button>;
       })}
       {!visible.length&&<div className="empty">
        <p>{todoAllClear?m.todoAllClear:searchQuery?d.searchEmpty.replace('{scope}',searchScope):t('noLeads')}</p>
        {todoAllClear&&<Button kind="soft" onClick={()=>goSalesTab('active')}>{m.viewActiveLeads.replace('{n}',String(lists.active.length))}</Button>}
        {searchQuery&&mobileTab!=='all'&&<Button kind="soft" onClick={()=>goSalesTab('all')}>{d.searchAll}</Button>}
       </div>}
      </div>
     </>:<div className="phone-list">{mobileTab==='drive'?scheduleBody():viewer.isTest?null:intake()}</div>}
    </>}
   </main>
  </div>;
 };

 async function sendInviteMail(id:string,resend:boolean,requestId?:string){
  if(busyRef.current)return false;busyRef.current=true;setBusy(true);
  try{const result=await request<{mail:MailStatus}>('/api/invites/'+id+'/mail',{method:'POST',body:JSON.stringify({resend,requestId})});await loadTeam();notify(result.mail.code?'error.'+result.mail.code:'mail.'+result.mail.status);return true;}catch(e){error(e);return false;}finally{busyRef.current=false;setBusy(false);}
 }
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();if(!modal||busyRef.current)return;if(pendingRef.current){setRecoveryOpen(true);return;}const f=new FormData(e.currentTarget),s=(k:string)=>String(f.get(k)||'');let ok=false;
 const teamError=(e:unknown)=>setModal({...modal,error:e instanceof ApiError?e.code:'SERVER_ERROR'});
 if(modal.kind==='verify')ok=await act('verify',{id:modal.id,valid:true});
 else if(modal.kind==='editCustomer')ok=await act('customer.update',{id:modal.id,...Object.fromEntries(f.entries())});
 else if(modal.kind==='employeeEdit'){
  ok=await act(modal.id?'employee.update':'employee.create',{...(modal.id?{employeeId:modal.id}:{}),name:s('employeeName'),thai:s('employeeThai')});
  if(ok)await loadTeam();
 }
 else if(modal.kind==='employeeArchive'){
  const choice=s('reassignTo');const payload:Record<string,unknown>={employeeId:modal.id,active:false};
  if(choice==='unassigned')payload.reassignTo=null;else if(choice&&choice!=='keep')payload.reassignTo=choice;
  ok=await act('employee.archive',payload);if(ok)await loadTeam();
 }
 else if(modal.kind==='correctStatus')ok=await act('status.correct',{id:modal.id,eventId:modal.payload?.eventId,reason:s('reason')});
 else if(modal.kind==='criticalOrder'||modal.kind==='criticalDeliver')ok=await act(modal.kind==='criticalOrder'?'order':'deliver',{
  id:modal.id,confirmed:true,note:s('note'),followUp:s('followUp'),next:s('next'),nextAt:s('nextAt')?fromThai(f.get('nextAt')):null,
  appointments:modal.kind==='criticalOrder'?modal.payload?.appointments:[]
 });
 else if(modal.kind==='criticalComplete')ok=await act('appt.complete',{id:modal.id,confirmed:true});
 else if(modal.kind==='assign')ok=await act('assign',{id:modal.id,employeeId:s('employee')});
 else if(modal.kind==='follow'&&!manager)ok=await act('follow',{id:modal.id,...(s('review')?{review:JSON.parse(s('review'))}:{}),method:s('method'),result:s('result'),note:s('note'),next:s('next'),nextAt:s('nextAt')?fromThai(f.get('nextAt')):null});
 else if(modal.kind==='book')ok=await act('book',{id:modal.id,at:fromThai(f.get('at')),note:s('note')});
 else if(modal.kind==='new')ok=await act('new',{name:s('name'),model:s('model'),source:s('source'),consent:f.has('consent'),...(!data.sampleMode?{contact:s('contact'),contactKind:s('contactKind'),consentEvidence:s('consentEvidence')}:{} )});
 else if(modal.kind==='lost')ok=await act('lost',{id:modal.id,reason:s('reason')});
 else if(modal.kind==='dispute')ok=await act('billing.dispute',{id:modal.id,reason:s('reason')});
 else if(modal.kind==='reschedule')ok=await act('appt.reschedule',{id:modal.id,at:fromThai(f.get('at'))});
 else if(modal.kind==='cancelDrive')ok=await act('appt.cancel',{id:modal.id,reason:s('reason')});
 else if(modal.kind==='duplicate')ok=await act('duplicate',{id:modal.id,other:s('other')});
 else if(modal.kind==='invoice')ok=await act('invoice',{period});
 else if(['seed','reset'].includes(modal.kind))ok=await act('seed');
 else if(modal.kind==='invite'){busyRef.current=true;setBusy(true);try{const out=await request<{url:string;mail:MailStatus}>('/api/invites',{method:'POST',body:JSON.stringify({name:s('name'),email:s('email'),employeeId:s('employee')||undefined,locale:s('inviteLocale')||'th',requestId:modal.requestId})});await load();await loadTeam();setModal({kind:'inviteLink',url:out.url,mail:out.mail});notify('inviteReady');}catch(e){teamError(e);}finally{busyRef.current=false;setBusy(false);}return;}
 else if(modal.kind==='mailResend')ok=await sendInviteMail(modal.id!,true,modal.requestId);
 else if(modal.kind==='renew'){busyRef.current=true;setBusy(true);try{const out=await request<{url:string;mail:MailStatus}>('/api/invites/'+modal.id+'/renew',{method:'POST',body:JSON.stringify({requestId:modal.requestId})});await load();await loadTeam();setModal({kind:'inviteLink',url:out.url,mail:out.mail});notify('inviteReady');}catch(e){teamError(e);}finally{busyRef.current=false;setBusy(false);}return;}
 else if(['member','revoke'].includes(modal.kind)){busyRef.current=true;setBusy(true);try{await request('/api/'+(modal.kind==='member'?'members/':'invites/')+encodeURIComponent(modal.id!),{method:modal.kind==='member'?'PATCH':'DELETE',body:JSON.stringify(modal.payload||{})});await load();await loadTeam();notify(modal.kind==='member'?'updated':'saved');ok=true;}catch(e){teamError(e);}finally{busyRef.current=false;setBusy(false);}}
 if(ok)setModal(null);
 }
 function dialog(){
  if(!modal)return null;
  if(modal.kind==='capture')return <CustomerCapture key={mutationScope(session!)} session={session!} lang={lang} onClose={()=>setModal(null)} onError={error} onComplete={async id=>{
   await load(true);
   setModal(null);
   if(manager){
    goPage(id?'leads':'intake');
    if(id)setSelected(id);
   }else{
    goSalesTab(id?'all':'intake');
    if(id)salesLeadDetails(id);
   }
  }}/>;
  const l=ls.find(l=>l.id===modal.id);const a=data.appointments.find(a=>a.id===modal.id);const titles:Record<string,string>={assign:l?.owner?'reassign':'assign',follow:'follow',book:'book',new:'newLead',lost:'lost',dispute:'dispute',resolve:'resolve',reschedule:'reschedule',cancelDrive:'cancelAppointment',duplicate:'duplicate',invoice:'lockTitle',seed:'seed',reset:'resetTitle',invite:'inviteTitle',inviteLink:'inviteLink'};
 let body:React.ReactNode=null;
 const original=modal.kind==='correctStatus'&&l?correctionTarget(l,modal.payload?.eventId):undefined;
 const managedEmployee=modal.id?employee(modal.id):undefined;
 const specialTitle=modal.kind==='verify'?d.verifyTitle:modal.kind==='editCustomer'?u.editCustomer:modal.kind==='correctStatus'?u.correctStatus:modal.kind.startsWith('critical')?u.confirmStatus:undefined;
 if(modal.kind==='verify'&&l)body=<><strong>{name(l)} · {l.id}</strong><p>{d.verifyHelp}</p><dl className="recovery-values">
  <div><dt>{t('model')}</dt><dd>{l.model||'—'}</dd></div>
  <div><dt>{t('contact')}</dt><dd>{l.contacts?.map(contact=>contact.value).join(' · ')||l.contact||'—'}</dd></div>
  <div><dt>{u.contactPermission}</dt><dd>{t(l.consent?'consentYes':'consentNo')}</dd></div>
  {l.consentEvidence&&<div><dt>{u.evidence}</dt><dd>{l.consentEvidence}</dd></div>}
 </dl>{!l.consent&&<p>{d.verifyBlocked}</p>}</>;
 if(modal.kind==='employeeEdit')body=<><Field label={lang==='zh'?'显示名称（英文 / 中文）':lang==='th'?'ชื่อที่แสดง':'Display name'}><input name="employeeName" maxLength={80} required defaultValue={managedEmployee?.name}/></Field><Field label={lang==='zh'?'泰语名称（选填）':lang==='th'?'ชื่อภาษาไทย (ไม่บังคับ)':'Thai name (optional)'}><input name="employeeThai" maxLength={80} defaultValue={managedEmployee?.thai}/></Field></>;
 if(modal.kind==='employeeArchive'&&managedEmployee){const openCount=openLeadCount(managedEmployee.id);body=<><p>{lang==='zh'?'历史跟进记录与已成交数据将完整保留，停用后其登录账号立即失效。':lang==='th'?'ประวัติการติดตามและข้อมูลการขายที่ปิดแล้วจะคงอยู่ครบ บัญชีจะถูกระงับทันที':'History and closed sales data stay intact. The login is disabled immediately.'}</p>{openCount>0&&<><p>{lang==='zh'?`该销售有 ${openCount} 条未关闭线索。`:lang==='th'?`มีลีดที่ยังไม่ปิด ${openCount} รายการ`:`${openCount} open leads`}</p><Field label={lang==='zh'?'线索处理方式':lang==='th'?'จัดการลีด':'Open lead handling'}><select name="reassignTo" required defaultValue="unassigned"><option value="unassigned">{lang==='zh'?'退回待分配队列':lang==='th'?'ส่งกลับคิวที่ยังไม่มอบหมาย':'Return to unassigned queue'}</option>{data.employees.filter(e=>e.active&&e.id!==managedEmployee.id).map(e=><option key={e.id} value={e.id}>{lang==='zh'?'转交给 ':lang==='th'?'โอนไปยัง ':'Transfer to '}{e.name}</option>)}<option value="keep">{lang==='zh'?'暂不改派':lang==='th'?'ยังไม่มอบหมายใหม่':'Leave assignments unchanged'}</option></select></Field></>}</>};
 if(modal.kind==='editCustomer'&&l)body=<CustomerEditFields lead={l} lang={lang}/>;
 if(modal.kind==='correctStatus'&&l){
  const correction=original?l.statusCorrection:undefined;
  const restored=correction?.appointments.flatMap(saved=>{
   const ap=data.appointments.find(a=>a.id===saved.id);
   return ap?[{...ap,restored:saved.before}]:[];
  })||[];
  body=correction&&original?<><strong>{name(l)}</strong><p className="notice">{t('stage.'+correction.to)} → {t('stage.'+correction.from)}</p>
   <section className="notice correction-original"><strong>{original.key==='delivered'?d.deliveryRecord:d.correctionRecord}</strong>
    <div>{original.key==='delivered'?t('deliver'):eventText(original,l)} · {formatZone(correctionDate(original.at))} · {actorLabel(original.actor)}</div>
    {original.note&&<div>{original.note}</div>}
   </section>
   {restored.length?<div><p>{d.restoreThese}</p><ul>{restored.map(ap=><li key={ap.id}>{formatZone(date(ap.at))} · {t('appt.'+ap.restored)}</li>)}</ul></div>:<p>{d.noAppointmentsChange}</p>}
   <Field label={u.reason}><textarea name="reason" required maxLength={600}/></Field></>:<p role="alert">{t('error.CORRECTION_STALE')}</p>;
 }
 if(modal.kind.startsWith('critical')){
  const customer=l||ls.find(l=>l.id===a?.leadId);
  const action=modal.kind==='criticalOrder'?'order':modal.kind==='criticalDeliver'?'deliver':'completeDrive';
  const affected=action==='order'?(modal.payload?.appointments as ReturnType<typeof orderImpact>|undefined)||[]:action==='completeDrive'&&a?[a]:[];
  body=<><strong>{customer?name(customer):t('customer')}</strong><p className="notice">{t(action)}</p>
   {affected.length?<div><p>{action==='order'?d.cancelThese:d.completeThis}</p><ul>{affected.map(ap=><li key={ap.id}>{formatZone(date(ap.at))} · {t('appt.'+ap.status)}</li>)}</ul></div>:<p>{d.noAppointmentsChange}</p>}
   {l&&<>{followSummary(l)}<StatusFollowUpFields lead={l} lang={lang} draft={modal.payload?.draft as Record<string,unknown>|undefined}/></>}
  </>;
 }

 if(modal.kind==='assign'&&l)body=<AssignmentFields session={session!} current={l.owner} lang={lang}/>;
 const aiNote=typeof modal.payload?.aiNote==='string'?modal.payload.aiNote:undefined;
 if(modal.kind==='follow'&&l)body=manager
  ?<><p>{aiCopy[lang].managerDraftNote}</p><Field label={t('note')}><textarea rows={4} readOnly value={aiNote}/></Field></>
  :<FollowFields key={JSON.stringify([mutationScope(session!),l.id])} lead={l} lang={lang} scope={mutationScope(session!)} initialNote={aiNote} enabled={deskEnabled}/>;
 if(['book','reschedule'].includes(modal.kind))body=<><Field label={t('appointmentTime')+' · '+t('thaiTime')}><input type="datetime-local" name="at" required defaultValue={a?new Date(Date.parse(a.at)+7*3600000).toISOString().slice(0,16):defaultTime()}/></Field>{modal.kind==='book'&&<Field label={t('appointmentNote')}><textarea name="note" maxLength={500}/></Field>}</>;
 if(['lost','dispute','cancelDrive'].includes(modal.kind))body=<Field label={t('reason')}><textarea name="reason" required maxLength={600}/></Field>;
 if(modal.kind==='duplicate')body=<Field label={t('originalLead')}><select name="other">{ls.filter(x=>x.id!==l?.id).map(x=><option key={x.id} value={x.id}>{x.id} · {name(x)}</option>)}</select></Field>;
 if(modal.kind==='new')body=<><Field label={t('name')}><input name="name" required maxLength={80}/></Field><Field label={t('model')}>{data.sampleMode?<select name="model">{['BYD ATTO 3','BYD DOLPHIN','BYD SEALION 7','DEEPAL S05'].map(m=><option key={m}>{m}</option>)}</select>:<input name="model" maxLength={80} required/>}</Field>{!data.sampleMode&&<><Field label={pilotCopy[lang].contactKind}><select name="contactKind">{(['phone','line','email'] as const).map(v=><option value={v} key={v}>{pilotCopy[lang][v]}</option>)}</select></Field><Field label={pilotCopy[lang].contact}><input name="contact" required maxLength={128}/></Field><Field label={pilotCopy[lang].evidence}><input name="consentEvidence" required maxLength={500} placeholder={pilotCopy[lang].evidencePlaceholder}/></Field></>}<Field label={t('source')}><select name="source">{['platform','facebook','line','website'].map(v=><option key={v} value={v}>{t(sourceKey(v))}</option>)}</select></Field><label className="check-label"><input type="checkbox" name="consent" required/>{t('requiredConsent')}</label></>;
 if(modal.kind==='resolve')body=<><div className="notice orange">{l?.disputeReason==='sampleDuplicate'?t('sampleDuplicate'):l?.disputeReason}</div><div className="stack" style={{marginTop:18}}><Button kind="primary" disabled={busy} onClick={async()=>{if(await act('billing.reject',{id:modal.id}))setModal(null);}}>{t('rejectDispute')}</Button><Button disabled={busy} onClick={async()=>{if(await act('billing.return',{id:modal.id}))setModal(null);}}>{t('returnDispute')}</Button></div></>;
 if(modal.kind==='invoice')body=<><p>{t('lockBody')}</p><p>{d.lockEffect}</p><div className="notice">{u.period} {period} · {t('total')} {money(statement.total)}</div></>;
 if(modal.kind==='reset')body=<p>{t('resetBody')}</p>;
 if(modal.kind==='seed')body=<p>{t('seedFirst')}</p>;
 if(modal.kind==='invite')body=<><Field label={t('inviteEmail')}><input type="email" name="email" autoComplete="email" inputMode="email" autoFocus required maxLength={254}/></Field><details className="invite-options"><summary>{t('inviteOptions')}</summary><div className="stack"><Field label={t('optionalName')}><input name="name" maxLength={80}/></Field><Field label={t('employee')}><select name="employee"><option value="">{t('newEmployee')}</option>{data.employees.filter(e=>e.active&&!team?.members.some(m=>m.employee_id===e.id)).map(e=><option value={e.id} key={e.id}>{employeeName(e.id)}</option>)}</select></Field><Field label={t('language')}><select name="inviteLocale" defaultValue="th"><option value="th">ไทย</option><option value="en">English</option><option value="zh">中文</option></select></Field></div></details></>;
 if(modal.kind==='mailResend')body=<p>{t('mailResendBody')}</p>;
 if(modal.kind==='inviteLink')body=<>{modal.mail&&<MailState mail={modal.mail} locale={lang}/>}<input className="invite-url" aria-label={t('inviteLink')} readOnly value={modal.url}/><Button kind="primary wide-btn" onClick={async()=>{try{await navigator.clipboard.writeText(modal.url!);notify('copied');}catch{notify('error.copyFailed');}}}><Copy className="icon"/>{t('copyInvite')}</Button>{typeof navigator!=='undefined'&&typeof navigator.share==='function'&&<Button kind="wide-btn" onClick={async()=>{try{await navigator.share({title:'MCar Lead',url:modal.url});}catch(e){if(!(e instanceof DOMException&&e.name==='AbortError'))notify('error.NETWORK');}}}>{t('shareInvite')}</Button>}</>;
 return <div className="overlay-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)setModal(null);}}><section className="dialog" role="dialog" aria-modal="true" aria-label={modal.title||specialTitle||t(titles[modal.kind]||'confirm')}><div className="dialog-head"><h2>{modal.title||specialTitle||t(titles[modal.kind]||'confirm')}</h2><Button kind="text" disabled={busy} title={t('close')} onClick={()=>setModal(null)}><X className="icon"/></Button></div><div className="dialog-body"><form key={modal.kind+'-'+modal.id} onSubmit={submit}>{body}{modal.error&&<p className="notice orange" role="alert">{pilotError(modal.error)||t('error.'+modal.error)}</p>}{!['resolve','inviteLink'].includes(modal.kind)&&!(manager&&modal.kind==='follow')&&<div className="dialog-footer"><Button disabled={busy} onClick={()=>setModal(null)}>{t('cancel')}</Button><Button type="submit" kind="primary" disabled={busy||modal.kind==='correctStatus'&&!original||modal.kind==='verify'&&(!l||!l.consent||!leadMatchesFilter(l,'verify',now))}>{busy?<Loader2 className="icon spin"/>:null}{modal.kind==='verify'?d.verifySubmit:modal.kind==='correctStatus'?d.confirmCorrection:t(['invoice','reset','seed','member','employeeArchive','revoke','renew','mailResend','criticalOrder','criticalDeliver','criticalComplete','correctStatus'].includes(modal.kind)?'confirm':'save')}</Button></div>}</form></div></section></div>;
 }
 const recoveryDialog=()=>{
  if(!pending||!recoveryOpen)return null;
  const actionKeys:Record<string,string>={'appt.arrive':'arrive','appt.complete':'completeDrive','appt.reschedule':'reschedule','appt.cancel':'cancelAppointment',new:'newLead',accept:'acceptLead',follow:'follow',book:'book',assign:'assign',order:'order',deliver:'deliver',lost:'lost',invoice:'generateInvoice',seed:'seed','billing.accept':'acceptBilling','billing.dispute':'dispute','billing.reject':'rejectDispute','billing.return':'returnDispute',duplicate:'duplicate',verify:'verify','customer.update':'editCustomer','status.correct':'correctStatus','pilot.start':'start','backup.restore':'restore'};
  const critical=['order','deliver','appt.complete'].includes(pending.action);
  const reconfirm=critical&&['CONFIRM_REQUIRED','CONFIRMATION_STALE','CONFLICT'].includes(pending.rejected||'');
  const canResubmit=pending.rejected==='CONFLICT'&&!critical&&!['status.correct','verify'].includes(pending.action)&&!['invoice','seed','pilot.start','backup.restore'].includes(pending.action)&&!pending.action.startsWith('billing.');
  const recoveryText=(key:string)=>{const translated=t(key);return translated!==key?translated:(u as Record<string,string>)[key]||(d as Record<string,string>)[key]||(pilotCopy[lang] as unknown as Record<string,string>)[key]||t('pendingOperation');};
  const labels:Record<string,string>={review:deskCopy[lang].review,followUp:'followChoice',id:'customer',employeeId:'owner',name:'name',model:'model',source:'source',method:'method',result:'result',note:'note',next:'next',at:'appointmentTime',reason:'reason',other:'originalLead',consent:'consent',valid:'quality',contact:'contact',contactKind:'method',consentEvidence:'evidence',subscription:'subscription',leadPrice:'leadPrice',confirmed:'confirmPrice',confirmation:'confirm',backupId:'restore'};
  const recoveryValue=(key:string,value:unknown)=>{
   const raw=String(value??'');
   if(typeof value==='boolean')return t(value?'confirmedValue':'no');
   if(key==='id'&&typeof value==='string'){
    const leadId=data.appointments.find(a=>a.id===value)?.leadId??value;
    const lead=ls.find(l=>l.id===leadId);
    if(lead)return name(lead)+' · '+value;
   }
   if(key==='employeeId'&&typeof value==='string')return employeeName(value)||raw;
   if(key==='at'||key==='nextAt'){
    const timestamp=typeof value==='number'?new Date(value).getTime():Date.parse(raw);
    if(Number.isFinite(timestamp))return formatZone(correctionDate(timestamp));
   }
   if(key==='source')return t(sourceKey(raw));
   if(key==='result')return t(raw==='verify'?'verifyContact':raw);
   if(key==='method')return t(raw);
   if(key==='review'&&value&&typeof value==='object'){
    const r=value as import('../lib/intake-shared').DeskReview;
    return [r.budget&&'฿'+r.budget,r.monthly&&deskCopy[lang].monthly+' '+r.monthly,r.days&&deskCopy[lang].days+' '+r.days,...r.cues.map(k=>deskCopy[lang].cues[k])].filter(Boolean).join(' · ');
   }
   if(key==='followUp')return recoveryText(raw);
   return raw;
  };
  return <div className="overlay-backdrop recovery-overlay"><section className="dialog" role="dialog" aria-modal="true" aria-label={t('pendingOperation')}><div className="dialog-head"><h2>{recoveryText(actionKeys[pending.action]||'pendingOperation')}</h2><Button kind="text" title={t('close')} disabled={busy} onClick={()=>setRecoveryOpen(false)}><X className="icon"/></Button></div><div className="dialog-body"><p>{pending.rejected?pilotError(pending.rejected)||t('error.'+pending.rejected):t('pendingOperation')}</p><dl className="recovery-values">{Object.entries(pending.payload).filter(([key])=>!['appointments','eventId'].includes(key)).map(([key,value])=><div key={key}><dt>{key==='nextAt'?mobileCopy[lang].nextDate:recoveryText(labels[key]||key)}</dt><dd>{recoveryValue(key,value)}</dd></div>)}</dl><div className="dialog-footer">{reconfirm&&<Button onClick={()=>{clearPending(localStorage,pending);pendingRef.current=null;setPending(null);setRecoveryOpen(false);open(pending.action==='order'?'criticalOrder':pending.action==='deliver'?'criticalDeliver':'criticalComplete',String(pending.payload.id),pending.payload);}}>{u.reviewConfirm}</Button>}{pending.rejected&&<Button disabled={busy} onClick={()=>{try{clearPending(localStorage,pending);pendingRef.current=null;setPending(null);setRecoveryOpen(false);}catch(e){error(e);}}}>{t('discardPending')}</Button>}{(!pending.rejected||canResubmit)&&<Button kind="primary" disabled={busy} onClick={()=>{if(busyRef.current)return;if(pending.rejected==='CONFLICT'){const next={...pending,revision:session.revision,requestId:crypto.randomUUID(),createdAt:Date.now(),rejected:undefined};try{storePending(localStorage,next);clearPending(localStorage,pending);pendingRef.current=next;setPending(next);sendPending(next);}catch(e){error(e);}}else sendPending(pending);}}>{t(pending.rejected==='CONFLICT'?'resubmitPending':'retryPending')}</Button>}</div></div></section></div>;
 };
 const managerDetail=()=>selectedLead&&manager?<div className="drawer-bg" onMouseDown={e=>{if(e.target===e.currentTarget)setSelected(null);}}><aside className="drawer" role="dialog" aria-modal="true" aria-label={t('details')} lang={lang}><div className="dialog-head"><div><h2>{name(selectedLead)}</h2><span className="muted record-id">{selectedLead.id}</span></div><Button kind="text" title={t('close')} onClick={()=>setSelected(null)}><X className="icon"/></Button></div><div className="drawer-content"><div className="flex-between" style={{marginBottom:16}}>{stagePill(selectedLead)}<span>{employeeName(selectedLead.owner)||t('noOwner')}</span></div><div className="row detail-manager-actions"><Button kind="small" onClick={()=>open('editCustomer',selectedLead.id)}>{u.editCustomer}</Button>{selectedLead.statusCorrection&&selectedLead.stage===selectedLead.statusCorrection.to&&<Button kind="small" onClick={()=>correctStatus(selectedLead)}>{arrivalCorrection(selectedLead)?d.undoArrival:u.correctStatus}</Button>}<Button kind="primary small" onClick={()=>open('assign',selectedLead.id)} disabled={!assignableLead(selectedLead)}>{t(selectedLead.owner?'reassign':'assign')}</Button>{selectedLead.owner&&<Button kind="small" disabled={!employee(selectedLead.owner)?.active} onClick={()=>startTest(selectedLead.owner!,selectedLead.id)}>{u.preview}</Button>}{leadMatchesFilter(selectedLead,'verify',now)&&<Button kind="small" onClick={()=>open('verify',selectedLead.id)}>{t('verify')}</Button>}</div>{intent(selectedLead)}{contactActions(selectedLead)}{info(selectedLead)}{session.aiEnabled&&!pauseOutreach(selectedLead)&&<ManagerLeadSummary key={JSON.stringify([mutationScope(session),selectedLead.id,lang])} lead={selectedLead} lang={lang} onToast={notify}/>}<div className="ai-drawer-draft">{leadDraft(selectedLead)}</div>{followSummary(selectedLead)}{cplEnabled&&selectedLead.source==='platform'&&!selectedLead.frozenInvoice&&!data.invoices.some(i=>i.period===selectedLead.period)&&<section className="phone-info"><Button kind="small" onClick={()=>open('duplicate',selectedLead.id)}>{t('duplicate')}</Button></section>}{historyBlock(selectedLead)}</div></aside></div>:null;
 return <>{pending&&!busy&&<div className="pending-operation" role="status"><span>{t('pendingOperation')}</span><Button kind="small" onClick={()=>setRecoveryOpen(true)}>{t('details')}</Button>{!pending.rejected&&<Button kind="primary small" disabled={busy} onClick={()=>pendingRef.current&&sendPending(pendingRef.current)}>{busy?t('loading'):t('retryPending')}</Button>}</div>}{manager?managerPage():salesPage()}{managerDetail()}{dialog()}{recoveryDialog()}{toast&&<div id="toasts"><div className={'toast '+(toast.startsWith('error.')?'error':'')}>{toastText}</div></div>}</>;
}
