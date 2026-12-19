import { reviewFields, type DeskReview } from './intake-shared';
import {customerFields,prepareCustomerEdit} from './customer-edit';
import {canOrder,canUndoArrival,correctionTarget,openAppointment} from './dealer-workflow';
import type {Actor,Activity,Appointment,BusinessState,FollowUpSnapshot,Lead,Source,Stage} from './types';
export class BusinessError extends Error {code:string;status:number;constructor(code:string,status=400){super(code);this.code=code;this.status=status;}}
export function fail(code:string,status=400):never{throw new BusinessError(code,status);}
export const periodOf=(at:number)=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit'}).format(new Date(at)).replace('/','-');
export function period(at:number){const parts=new Intl.DateTimeFormat('en',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit'}).formatToParts(new Date(at));return `${parts.find(p=>p.type==='year')!.value}-${parts.find(p=>p.type==='month')!.value}`;}
export function emptyState():BusinessState{return {sampleMode:true,employees:[{id:'mali',name:'Mali',thai:'มะลิ',active:true},{id:'arun',name:'Arun',thai:'อรุณ',active:true}],leads:[],appointments:[],invoices:[],audit:[]};}
export function seedState(now:number):BusinessState{
 const s=emptyState();
 const rows:[string,string,string,string,Source,Stage,string|null,number,Lead['quality'],Lead['billing']][]=[
 ['1001','Narin','นรินทร์','BYD ATTO 3','platform','new',null,3,'valid','pending'],
 ['1002','Kanya','กัญญา','DEEPAL S05','facebook','new',null,12,'valid','na'],
 ['1003','Thanawat','ธนวัฒน์','BYD SEALION 7','line','assigned','arun',23,'valid','na'],
 ['1004','Suda','สุดา','BYD DOLPHIN','platform','contacted','mali',55,'valid','accepted'],
 ['1005','Ploy','พลอย','DEEPAL S05','website','scheduled','mali',95,'valid','na'],
 ['1006','Anan','อนันต์','BYD ATTO 3','platform','scheduled','arun',125,'valid','accepted'],
 ['1007','Chai','ชัย','BYD SEALION 7','platform','tested','arun',180,'valid','disputed'],
 ['1008','Orathai','อรทัย','BYD DOLPHIN','facebook','ordered','mali',250,'valid','na'],
 ['1009','Somchai','สมชาย','DEEPAL S05','platform','delivered','arun',400,'valid','accepted'],
 ['1010','Dao','ดาว','BYD ATTO 3','platform','new',null,8,'pending','pending'],
 ['1011','Mint','มิ้นท์','BYD SEALION 7','platform','contacted','mali',160,'valid','pending'],
 ['1012','Preecha','ปรีชา','DEEPAL S05','line','lost','arun',300,'valid','na']];
 const sampleFollowUps:Record<string,{actor:string;method:'line'|'phone'|'visit';note:string;details?:Partial<Pick<Lead,'contact'|'contactKind'|'contacts'|'nextTask'|'nextFollowUpAt'>>}>={
  '1004':{actor:'Mali',method:'line',note:'ลูกค้าสอบถาม BYD DOLPHIN รุ่น Standard Range ใช้ขับไปทำงานในกรุงเทพฯ กังวลเรื่องจุดชาร์จที่คอนโดและค่างวดต่อเดือน'},
  '1005':{actor:'Mali',method:'phone',note:'ยืนยันนัดทดลองขับ DEEPAL S05 วันนี้ ลูกค้าจะพาครอบครัวมาดูพื้นที่เบาะหลังและเทียบราคากับรถน้ำมันคันเดิม',
   details:{contactKind:'phone',contact:'081-555-0105',contacts:[{kind:'phone',value:'081-555-0105'},{kind:'line',value:'ploy.ev'}]}},
  '1006':{actor:'Arun',method:'line',note:'ลูกค้าจองเวลาทดลองขับ BYD ATTO 3 ช่วงบ่าย สอบถามสีรถพร้อมส่งมอบภายในเดือนนี้',
   details:{contactKind:'line',contact:'anan.auto',contacts:[{kind:'line',value:'anan.auto'}]}},
  '1007':{actor:'Arun',method:'visit',note:'ทดลองขับ BYD SEALION 7 แล้วชอบอัตราเร่ง แต่ยังรอปรึกษาเรื่องเทิร์นรถคันเก่าและขอโปรโมชันประกันชั้น 1'},
  '1011':{actor:'Mali',method:'line',note:'ลูกค้าสนใจ BYD SEALION 7 สีขาว อยากเปรียบเทียบเงินดาวน์ 15% กับ 20% และขอเช็กเวลาทดลองขับเสาร์นี้',
   details:{contactKind:'line',contact:'mint.sealion',contacts:[{kind:'line',value:'mint.sealion'}],
    nextFollowUpAt:now-15*60000,nextTask:'ส่งตารางผ่อน BYD SEALION 7 และยืนยันวันนัดดูรถ'}}
 };
 s.leads=rows.map(([id,name,thai,model,source,stage,owner,age,quality,billing],i)=>{
  const createdAt=now-age*60000;
  const attempted=['contacted','scheduled','visited','tested','ordered','delivered','lost'].includes(stage);
  const activities:Activity[]=[{id:crypto.randomUUID(),at:createdAt,actor:'MCar Lead',key:'created',values:{source}}];
  const follow=sampleFollowUps[id];
  if(follow)activities.unshift({id:crypto.randomUUID(),at:createdAt+240000,actor:follow.actor,key:'follow',values:{method:follow.method,result:'connected'},note:follow.note});
  return {id:'LD-'+id,name,thai,model,source,stage,owner,createdAt,assignedAt:owner?createdAt+60000:null,acceptedAt:owner&&stage!=='assigned'?createdAt+120000:null,firstAttemptAt:attempted?createdAt+240000:null,contactedAt:attempted&&stage!=='lost'?createdAt+240000:null,quality,billing,consent:true,duplicateOf:null,price:source==='platform'?250:0,budget:i%2?'900,000–1,200,000':'600,000–900,000',purchaseWindow:i%3?'30':'90',contact:'SAMPLE-'+String(i+1).padStart(3,'0'),nextTask:'',disputeReason:billing==='disputed'?'sampleDuplicate':'',frozenInvoice:null,period:period(now),activities,...follow?.details};
 });
 s.appointments=[{id:'AP-01',leadId:'LD-1005',at:new Date(now+90*60000).toISOString(),status:'booked',note:''},{id:'AP-02',leadId:'LD-1006',at:new Date(now+240*60000).toISOString(),status:'booked',note:''},{id:'AP-03',leadId:'LD-1007',at:new Date(now-60*60000).toISOString(),status:'completed',note:''}];return s;
}
export function eligible(l:Lead){return l.source==='platform'&&l.quality==='valid'&&l.consent&&!l.duplicateOf;}
const str=(v:unknown,max=600)=>typeof v==='string'&&v.trim().length<=max?v.trim():fail('BAD_INPUT');
function followUpOf(lead:Lead):FollowUpSnapshot {
 return {task:lead.nextTask,at:lead.nextFollowUpAt??null,postDelivery:lead.postDeliveryFollowUp===true};
}
function applyFollowUp(lead:Lead,next:FollowUpSnapshot){
 lead.nextTask=next.task;
 lead.nextFollowUpAt=next.at;
 if(next.postDelivery)lead.postDeliveryFollowUp=true;
 else delete lead.postDeliveryFollowUp;
}
function followUpTime(value:unknown){
 if(value===null||value==='')return null;
 const time=typeof value==='string'?Date.parse(value):NaN;
 return Number.isFinite(time)&&time>=0?time:fail('BAD_INPUT');
}
export function applyDeskReview(lead:Lead, review:DeskReview, now:number){
 const before={budget:lead.budget,purchaseWindow:lead.purchaseWindow,monthly:lead.buyingSignals?.monthly||''};
 if(review.budget)lead.budget=review.budget+'–'+review.budget;
 if(review.days)lead.purchaseWindow=review.days;
 lead.buyingSignals={cues:review.cues,monthly:review.monthly,at:now};
 const after={budget:lead.budget,purchaseWindow:lead.purchaseWindow,monthly:review.monthly};
 return (Object.keys(before) as (keyof typeof before)[]).filter(k=>before[k]!==after[k]).map(field=>({field,before:before[field],after:after[field]}));
}
export function mutate(s:BusinessState,a:Actor,action:string,p:Record<string,unknown>,now:number,verifiedLine?:{userId:string}){
 if(a.isTest)fail('READ_ONLY_VIEW',403);
 const manager=()=>{if(a.role!=='manager')fail('FORBIDDEN',403);};
 const find=(id:unknown)=>{const l=s.leads.find(x=>x.id===id);if(!l||a.role==='sales'&&l.owner!==a.employeeId)fail('NOT_FOUND',404);return l!;};
 const sale=(l:Lead)=>{if(a.role!=='sales'||l.owner!==a.employeeId)fail('FORBIDDEN',403);};
 const opened=(l:Lead)=>{sale(l);if(!l.acceptedAt)fail('ACCEPT_FIRST');if(['lost','delivered'].includes(l.stage))fail('LEAD_CLOSED');};
 const log=(l:Lead|undefined,key:string,values?:Record<string,string|number>,note?:string)=>{const e:Activity={id:crypto.randomUUID(),at:now,actor:a.name,key,values:{...values,actorUserId:a.userId,isTest:a.isTest?1:0},note,leadId:l?.id};if(l)l.activities.unshift(e);s.audit.unshift(e);return e;};
 const locked=(l:Lead)=>{if(l.frozenInvoice||s.invoices.some(i=>i.period===l.period))fail('INVOICE_LOCKED');};
 if(s.features?.cplBilling===false&&(action.startsWith('billing.')||action==='invoice'))fail('CPL_DISABLED',403);
 if(action==='pilot.start'){manager();if(!s.sampleMode)fail('SAMPLE_ONLY');if(p.confirmation!=='START'||p.confirmed!==true||!Number.isSafeInteger(p.subscription)||!Number.isSafeInteger(p.leadPrice)||Number(p.subscription)<0||Number(p.subscription)>1000000||Number(p.leadPrice)<0||Number(p.leadPrice)>1000000)fail('PILOT_SETTINGS');return {...s,sampleMode:false,pricing:{subscription:Number(p.subscription),leadPrice:Number(p.leadPrice),confirmed:true},leads:[],appointments:[],invoices:[],audit:[{id:crypto.randomUUID(),at:now,actor:a.name,key:'pilotStarted',values:{actorUserId:a.userId}},...s.audit]};}
 if(action==='seed') {manager();if(!s.sampleMode)fail('SAMPLE_ONLY');const seeded=seedState(now);seeded.employees=s.employees;seeded.audit=[{id:crypto.randomUUID(),at:now,actor:a.name,key:'seed'},...s.audit];return seeded;}
 if(action==='employee.create'){
  manager();const name=str(p.name,80),thai=p.thai===undefined?'':str(p.thai,80);if(!name)fail('BAD_INPUT');
  const employee={id:'sales-'+crypto.randomUUID().slice(0,8),name,thai,active:true};s.employees.push(employee);
  const event:Activity={id:crypto.randomUUID(),at:now,actor:a.name,key:'employeeCreated',values:{employeeId:employee.id,name,actorUserId:a.userId}};s.audit.unshift(event);return s;
 }
 if(action==='employee.update'){
  manager();const id=str(p.employeeId,100),name=str(p.name,80),thai=p.thai===undefined?'':str(p.thai,80);if(!name)fail('BAD_INPUT');
  const employee=s.employees.find(e=>e.id===id);if(!employee)fail('BAD_EMPLOYEE');
  const beforeName=employee.name,beforeThai=employee.thai||'';if(beforeName===name&&beforeThai===thai)return s;
  employee.name=name;employee.thai=thai;
  s.audit.unshift({id:crypto.randomUUID(),at:now,actor:a.name,key:'employeeUpdated',values:{employeeId:id,before:beforeName,after:name,beforeThai,afterThai:thai,actorUserId:a.userId}});return s;
 }
 if(action==='employee.archive'){
  manager();const id=str(p.employeeId,100);if(typeof p.active!=='boolean')fail('BAD_INPUT');const employee=s.employees.find(e=>e.id===id);if(!employee)fail('BAD_EMPLOYEE');
  if(p.active){if(employee.active)return s;employee.active=true;s.audit.unshift({id:crypto.randomUUID(),at:now,actor:a.name,key:'employeeEnabled',values:{employeeId:id,actorUserId:a.userId}});return s;}
  if(!employee.active)return s;
  const open=s.leads.filter(l=>l.owner===id&&!['lost','delivered'].includes(l.stage));
  const reassign=p.reassignTo;
  if(open.length&&reassign!==undefined){
   let target:typeof employee|undefined;
   if(reassign!==null){if(typeof reassign!=='string')fail('BAD_EMPLOYEE');target=s.employees.find(e=>e.id===reassign&&e.active&&e.id!==id);if(!target)fail('BAD_EMPLOYEE');}
   for(const lead of open){
    if(reassign===null){lead.owner=null;lead.assignedAt=null;lead.acceptedAt=null;if(lead.stage==='assigned'||lead.stage==='following')lead.stage='new';const event:Activity={id:crypto.randomUUID(),at:now,actor:a.name,key:'reassignedUnassigned',values:{from:employee.name,actorUserId:a.userId},leadId:lead.id};lead.activities.unshift(event);s.audit.unshift(event);}
    else {lead.owner=target!.id;lead.assignedAt=now;lead.acceptedAt=null;if(lead.stage==='new')lead.stage='assigned';const event:Activity={id:crypto.randomUUID(),at:now,actor:a.name,key:'assigned',values:{name:target!.name,from:employee.name,actorUserId:a.userId},leadId:lead.id};lead.activities.unshift(event);s.audit.unshift(event);}
   }
  }
  employee.active=false;s.audit.unshift({id:crypto.randomUUID(),at:now,actor:a.name,key:'employeeDisabled',values:{employeeId:id,reassigned:open.length&&reassign!==undefined?open.length:0,actorUserId:a.userId}});return s;
 }
 if(action==='new'){manager();const name=str(p.name,80);if(!name||p.consent!==true)fail('CONSENT_REQUIRED');const source=str(p.source) as Source;if(!['platform','facebook','line','website'].includes(source))fail('BAD_INPUT');const model=str(p.model,80);if(!model)fail('BAD_INPUT');let contact='SAMPLE-'+crypto.randomUUID().slice(0,6);let contactKind:Lead['contactKind'];let consentEvidence='';if(!s.sampleMode){contact=str(p.contact,128);contactKind=p.contactKind as Lead['contactKind'];consentEvidence=str(p.consentEvidence,500);if(!consentEvidence)fail('CONSENT_EVIDENCE');const patterns={phone:/^\+?[0-9][0-9 ()-]{6,24}$/,email:/^[^\s@]+@[^\s@]+\.[^\s@]+$/,line:/^[A-Za-z0-9._-]{4,30}$/};if(verifiedLine&&/^U[a-f0-9]{32}$/.test(verifiedLine.userId)){contact=verifiedLine.userId;contactKind='lineUser';}else if(!contactKind||contactKind==='lineUser'||!patterns[contactKind]||!patterns[contactKind].test(contact))fail('CONTACT_INVALID');if(s.leads.some(l=>l.contactKind===contactKind&&(contactKind==='phone'?l.contact.replace(/[ ()-]/g,''):l.contact.toLowerCase())===(contactKind==='phone'?contact.replace(/[ ()-]/g,''):contact.toLowerCase())&&!['lost','delivered'].includes(l.stage)))fail('CONTACT_DUPLICATE');}const l:Lead={id:'LD-'+crypto.randomUUID().slice(0,8).toUpperCase(),name,thai:'',model,source,stage:'new',owner:null,createdAt:now,assignedAt:null,acceptedAt:null,firstAttemptAt:null,contactedAt:null,quality:'valid',billing:source==='platform'?'pending':'na',consent:true,duplicateOf:null,price:source==='platform'?(s.sampleMode?250:s.pricing?.leadPrice||0):0,budget:'',purchaseWindow:'',contact,...(!s.sampleMode?{contactKind,consentEvidence,consentAt:now,consentBy:a.userId}:{}),nextTask:'',disputeReason:'',frozenInvoice:null,period:period(now),activities:[]};s.leads.unshift(l);log(l,'created',{source});return s;}
 if(action==='invoice'){manager();const current=period(now),per=p.period===undefined?current:p.period;if(typeof per!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(per)||per>current)fail('PERIOD_CURRENT_ONLY');if(!s.sampleMode&&!s.pricing?.confirmed)fail('PILOT_SETTINGS');if(s.invoices.some(i=>i.period===per))return s;const lines=s.leads.filter(l=>l.period===per&&eligible(l)&&l.billing==='accepted'&&!l.frozenInvoice);const inv={id:'INV-'+per.replace('-',''),period:per,at:now,subscription:s.sampleMode?5000:s.pricing!.subscription,lines:lines.map(l=>({id:l.id,name:l.name,model:l.model,price:l.price})),leadTotal:lines.reduce((n,l)=>n+l.price,0),total:(s.sampleMode?5000:s.pricing!.subscription)+lines.reduce((n,l)=>n+l.price,0)};s.invoices.push(inv);lines.forEach(l=>l.frozenInvoice=inv.id);log(undefined,'invoiced',{invoice:inv.id,total:inv.total});return s;}
 if(action.startsWith('appt.')){const ap=s.appointments.find(x=>x.id===p.id);if(!ap)fail('NOT_FOUND',404);const l=find(ap!.leadId);if(['ordered','delivered','lost'].includes(l.stage))fail('LEAD_CLOSED');if(a.role==='sales')opened(l);else manager();if(action==='appt.arrive'){if(ap!.status!=='booked')fail('INVALID_STAGE');const from=l.stage;ap!.status='arrived';l.stage='visited';const event=log(l,'arrived');l.statusCorrection={activityId:event.id,from,to:l.stage,appointments:[{id:ap!.id,before:'booked',after:'arrived'}]};}
 else if(action==='appt.complete'){if(p.confirmed!==true)fail('CONFIRM_REQUIRED');if(ap!.status!=='arrived')fail('ARRIVE_FIRST');const from=l.stage;ap!.status='completed';l.stage='tested';const event=log(l,'tested');l.statusCorrection={activityId:event.id,from,to:l.stage,appointments:[{id:ap!.id,before:'arrived',after:'completed'}]};}
 else if(action==='appt.reschedule'){if(ap!.status!=='booked')fail('INVALID_STAGE');const at=str(p.at,50);if(!Number.isFinite(Date.parse(at))||Date.parse(at)<=now)fail('FUTURE_TIME');ap!.at=at;log(l,'rescheduled',{at});}
 else if(action==='appt.cancel'){if(!['booked','arrived'].includes(ap!.status))fail('INVALID_STAGE');const note=str(p.reason);if(!note)fail('REASON_REQUIRED');ap!.status='cancelled';l.stage=l.contactedAt?'contacted':'following';log(l,'cancelled',undefined,note);}
 else fail('BAD_ACTION');return s;}
 const l=find(p.id);
 if(action==='customer.update'){
  if(a.role==='sales')sale(l);else manager();
  let next:ReturnType<typeof prepareCustomerEdit>;try{next=prepareCustomerEdit(l,p,s.leads,s.sampleMode);}catch(e){return fail(e instanceof Error?e.message:'CUSTOMER_FIELDS');}
  const before=customerFields(l),after=customerFields({...l,...next});
  const changes=(Object.keys(before) as (keyof typeof before)[]).filter(k=>before[k]!==after[k]).map(field=>({field,before:before[field],after:after[field]}));
  if(!changes.length)return s;
  Object.assign(l,next);log(l,'customerUpdated').changes=changes;
 }
 else if(action==='status.correct'){
  if(a.role!=='manager'&&!canUndoArrival(l,a,now))fail('FORBIDDEN',403);
  const reason=str(p.reason,600),correction=l.statusCorrection;
  if(!reason)fail('REASON_REQUIRED');
  if(!correction||!correctionTarget(l,p.eventId))fail('CORRECTION_STALE',409);
  for(const saved of correction.appointments){const appointment=s.appointments.find(ap=>ap.id===saved.id);if(!appointment||appointment.status!==saved.after)fail('CORRECTION_STALE',409);}
  l.stage=correction.from;for(const saved of correction.appointments)s.appointments.find(ap=>ap.id===saved.id)!.status=saved.before;
  const followUp=correction.followUp;
  if(followUp){
   const current=followUpOf(l);
   if(current.task===followUp.after.task&&current.at===followUp.after.at&&current.postDelivery===followUp.after.postDelivery)applyFollowUp(l,followUp.before);
   else if(l.stage!=='delivered')delete l.postDeliveryFollowUp;
  }
  delete l.statusCorrection;
  log(l,'statusCorrected',{from:correction.to,to:correction.from,correctedActivityId:correction.activityId},reason);
 }
 else if(action==='assign'){manager();const e=s.employees.find(e=>e.id===p.employeeId&&e.active);if(!e)fail('BAD_EMPLOYEE');if(l.quality!=='valid'||!l.consent||l.duplicateOf)fail('VERIFY_FIRST');if(['lost','delivered'].includes(l.stage))fail('LEAD_CLOSED');if(l.owner===e!.id)return s;l.owner=e!.id;l.assignedAt=now;l.acceptedAt=null;if(['new','assigned'].includes(l.stage))l.stage='assigned';log(l,'assigned',{name:e!.name});}
 else if(action==='verify'){manager();locked(l);if(p.valid===true&&(!l.consent||l.duplicateOf))fail('VERIFY_FIRST');l.quality=p.valid===true?'valid':'invalid';if(l.quality==='invalid')l.billing=l.source==='platform'?'rejected':'na';log(l,l.quality==='valid'?'verified':'invalid');}
 else if(action==='duplicate'){manager();locked(l);const other=find(p.other);if(other.id===l.id)fail('BAD_INPUT');l.duplicateOf=other.id;l.billing=l.source==='platform'?'rejected':'na';log(l,'duplicate',{id:other.id});}
 else if(action==='accept'){sale(l);if(l.acceptedAt)fail('ALREADY_ACCEPTED');l.acceptedAt=now;if(l.stage==='assigned')l.stage='following';log(l,'accepted');}
 else if(action==='follow'){
  const postDelivery=l.stage==='delivered'&&l.postDeliveryFollowUp===true;
  if(postDelivery){sale(l);if(!l.acceptedAt)fail('ACCEPT_FIRST');}else opened(l);
  const note=str(p.note),result=str(p.result,30),method=str(p.method,20),next=str(p.next||'',200);
  if(!note)fail('NOTE_REQUIRED');
  if(!['connected','unreachable','verify'].includes(result)||!['phone','line','visit','email'].includes(method))fail('BAD_INPUT');
  const nextAt=p.nextAt===undefined?l.nextFollowUpAt??null:followUpTime(p.nextAt);
  const review=p.review===undefined?undefined:reviewFields(p.review);
  if(p.review!==undefined&&(!review||postDelivery))fail('BAD_INPUT');
  l.firstAttemptAt=l.firstAttemptAt||now;
  if(result==='connected'){l.contactedAt=l.contactedAt||now;if(['following','assigned'].includes(l.stage))l.stage='contacted';}
  applyFollowUp(l,{task:next,at:nextAt,postDelivery:postDelivery&&!!(next||nextAt)});
  const entry=log(l,'follow',{method,result},note);
  if(review)entry.changes=applyDeskReview(l,review,now);
  else if(result==='connected')delete l.buyingSignals;
 }
 else if(action==='book'){opened(l);const at=str(p.at,50);if(!Number.isFinite(Date.parse(at))||Date.parse(at)<=now)fail('FUTURE_TIME');if(s.appointments.some(ap=>ap.leadId===l.id&&['booked','arrived'].includes(ap.status)))fail('APPT_EXISTS');if(['tested','ordered'].includes(l.stage))fail('INVALID_STAGE');const ap:Appointment={id:'AP-'+crypto.randomUUID().slice(0,8),leadId:l.id,at,status:'booked',note:str(p.note||'',500)};s.appointments.push(ap);l.stage='scheduled';log(l,'booked',{at},ap.note);}
 else if(action==='order'||action==='deliver'){
  opened(l);
  if(p.confirmed!==true)fail('CONFIRM_REQUIRED');
  const ordering=action==='order';
  if(ordering&&!canOrder(l))fail('INVALID_STAGE');
  if(!ordering&&l.stage!=='ordered')fail('ORDER_FIRST');
  const note=str(p.note??'',600),from=l.stage;
  const affected=ordering?s.appointments.filter(ap=>ap.leadId===l.id&&openAppointment(ap)):[];
  // The current UI supplies the exact appointments shown in its confirmation.
  if(p.appointments!==undefined&&JSON.stringify(p.appointments)!==JSON.stringify(affected.map(ap=>({id:ap.id,at:ap.at,status:ap.status}))))fail('CONFIRMATION_STALE',409);
  const before=followUpOf(l);
  let after=before;
  if(p.followUp!==undefined){
   if(p.followUp==='complete')after={task:'',at:null,postDelivery:false};
   else if(p.followUp==='keep')after={...before,postDelivery:!ordering&&!!(before.task||before.at)};
   else if(p.followUp==='update'){
    const task=str(p.next,200),at=followUpTime(p.nextAt??null);
    if(!task)fail('BAD_INPUT');
    after={task,at,postDelivery:!ordering};
   }else fail('BAD_INPUT');
  }
  const appointments=affected.map(ap=>({id:ap.id,before:ap.status,after:'cancelled' as const}));
  for(const ap of affected){ap.status='cancelled';log(l,'cancelledByOrder',{at:ap.at});}
  l.stage=ordering?'ordered':'delivered';
  if(after!==before)applyFollowUp(l,after);
  const event=log(l,l.stage,p.followUp===undefined?undefined:{followUp:String(p.followUp),nextTask:after.task,nextAt:after.at??0},note||undefined);
  l.statusCorrection={activityId:event.id,from,to:l.stage,appointments,...(after!==before?{followUp:{before,after}}:{})};
 }
 else if(action==='lost'){opened(l);const reason=str(p.reason);if(!reason)fail('REASON_REQUIRED');l.stage='lost';s.appointments.filter(ap=>ap.leadId===l.id&&['booked','arrived'].includes(ap.status)).forEach(ap=>ap.status='cancelled');log(l,'lost',undefined,reason);}
 else if(action.startsWith('billing.')){manager();locked(l);if(l.source!=='platform')fail('OWN_LEAD');if(action==='billing.accept'){if(!eligible(l))fail('VERIFY_FIRST');if(l.billing==='disputed')fail('RESOLVE_FIRST');l.billing='accepted';log(l,'billingAccepted');}
 else if(action==='billing.dispute'){const reason=str(p.reason);if(!reason)fail('REASON_REQUIRED');l.billing='disputed';l.disputeReason=reason;log(l,'billingDisputed',undefined,reason);}
 else if(action==='billing.reject'){if(l.billing!=='disputed')fail('INVALID_STAGE');l.billing='rejected';log(l,'billingRejected');}
 else if(action==='billing.return'){if(l.billing!=='disputed'||!eligible(l))fail('VERIFY_FIRST');l.billing='pending';log(l,'billingReturned');}
 else fail('BAD_ACTION');}
 else fail('BAD_ACTION');return s;
}
export function projectState(s:BusinessState,a:Actor):BusinessState{if(a.role==='manager')return s;const leads=s.leads.filter(l=>l.owner===a.employeeId).map(l=>({...l,billing:'na' as const,price:0,disputeReason:'',frozenInvoice:null,activities:l.activities.filter(e=>!e.key.startsWith('billing'))}));const ids=new Set(leads.map(l=>l.id));return {...s,pricing:undefined,employees:s.employees.filter(e=>e.id===a.employeeId),leads,appointments:s.appointments.filter(ap=>ids.has(ap.leadId)),invoices:[],audit:[]};}
