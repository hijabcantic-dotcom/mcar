import {dueFollowUp,thaiDay} from './form-draft';
import type {Activity,Actor,Appointment,Lead} from './types';

export const openLead=(lead:Lead)=>lead.stage!=='lost'&&lead.stage!=='delivered';
export const verifiedLead=(lead:Lead)=>lead.quality==='valid'&&lead.consent&&!lead.duplicateOf;
export const assignableLead=(lead:Lead)=>openLead(lead)&&verifiedLead(lead);
export const canFollow=(lead:Lead)=>openLead(lead)||lead.stage==='delivered'&&lead.postDeliveryFollowUp===true;
export const canOrder=(lead:Lead)=>openLead(lead)&&lead.stage!=='ordered'&&(!!lead.contactedAt||lead.stage==='tested');

export function hasFirstContact(lead:Lead){
 if(lead.firstAttemptAt||lead.contactedAt)return true;
 const arrivals=lead.activities.filter(event=>event.key==='arrived');
 if(!arrivals.length)return false;
 const {corrected}=statusHistory(lead.activities);
 return arrivals.some(event=>!corrected.has(event.id));
}

export function correctionTarget(lead:Lead,eventId:unknown){
 const correction=lead.statusCorrection;
 if(!correction||correction.activityId!==eventId||lead.stage!==correction.to)return;
 return lead.activities.find(event=>event.id===eventId);
}

export const openAppointment=(appointment:Appointment)=>appointment.status==='booked'||appointment.status==='arrived';

export type LeadFilter='all'|'unassigned'|'verify'|'first'|'due'|'awaiting'|'active';
export function businessMinutes(start:number,end:number){
 const startDay=Date.parse(thaiDay(start)+'T00:00:00+07:00');
 const endDay=Date.parse(thaiDay(end)+'T00:00:00+07:00');
 const minutes=(day:number)=>Math.max(0,Math.min(end,day+18*3600000)-Math.max(start,day+9*3600000))/60000;
 if(startDay===endDay)return minutes(startDay);
 return minutes(startDay)+minutes(endDay)+Math.max(0,(endDay-startDay)/86400000-1)*540;
}
export function leadMatchesFilter(lead:Lead,filter:LeadFilter,now:number){
 switch(filter){
 case 'unassigned': return !lead.owner&&assignableLead(lead);
 case 'verify': return openLead(lead)&&!lead.duplicateOf&&(lead.quality==='pending'||lead.quality==='valid'&&!lead.consent);
 case 'first': return !!lead.owner&&assignableLead(lead)&&!hasFirstContact(lead)&&businessMinutes(lead.createdAt,now)>5;
 case 'due': return dueFollowUp(lead,now);
 case 'awaiting': return openLead(lead)&&!!lead.owner&&!lead.acceptedAt;
 case 'active': return openLead(lead)&&!!lead.acceptedAt;
 default: return true;
 }
}

export function salesLeadTabs(leads:Lead[],now:number){
 const today=thaiDay(now);
 const all=[...leads].sort((a,b)=>
  Number(dueFollowUp(b,now))-Number(dueFollowUp(a,now))||
  Number(!!a.acceptedAt)-Number(!!b.acceptedAt)||
  (a.nextFollowUpAt??Infinity)-(b.nextFollowUpAt??Infinity)||
  a.createdAt-b.createdAt);
 return {
  todo:all.filter(l=>(openLead(l)&&(!l.acceptedAt||!hasFirstContact(l)))||
    (canFollow(l)&&l.nextFollowUpAt!=null&&thaiDay(l.nextFollowUpAt)<=today)),
  active:all.filter(l=>leadMatchesFilter(l,'active',now)),
  all,
 };
}

export function appointmentGroups(appointments:Appointment[],now:number){
 const today=thaiDay(now);
 const groups={today:[] as Appointment[],upcoming:[] as Appointment[],overdue:[] as Appointment[],history:[] as Appointment[]};
 const ordered=[...appointments].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
 for(const appointment of ordered){
  const day=thaiDay(Date.parse(appointment.at));
  if(day===today&&appointment.status!=='cancelled')groups.today.push(appointment);
  else if(!openAppointment(appointment))groups.history.push(appointment);
  else if(day<today)groups.overdue.push(appointment);
  else groups.upcoming.push(appointment);
 }
 groups.history.reverse();
 return groups;
}

export function undoableArrival(lead:Lead,now:number){
 const correction=lead.statusCorrection;
 const event=lead.activities.find(item=>item.id===correction?.activityId);
 if(lead.acceptedAt&&lead.stage==='visited'&&correction?.to==='visited'&&event?.key==='arrived'&&
  now>=event.at&&now-event.at<=5*60000)return event;
}

export function canUndoArrival(lead:Lead,actor:Actor,now:number){
 if(actor.isTest||actor.role!=='sales'||lead.owner!==actor.employeeId)return false;
 const event=undoableArrival(lead,now);
 return !!event&&event.values?.actorUserId===actor.userId;
}

const stageEvents:Record<string,string>={created:'new',accepted:'following',assigned:'assigned',booked:'scheduled',arrived:'visited',tested:'tested',ordered:'ordered',delivered:'delivered',lost:'lost'};
export function statusHistory(events:Activity[]){
 const corrected=new Map<string,Activity>(),originals=new Map<string,Activity>(),repeated=new Map<string,Activity>();
 let previous:Activity|undefined;
 let previousCorrection:Activity|undefined;
 const byId=new Map(events.map(event=>[event.id,event]));
 for(const event of [...events].reverse()){
  if(event.key==='statusCorrected'){
   const linked=event.values?.correctedActivityId;
   // Older records did not include an ID. Only link the immediately preceding
   // status event when its resulting stage agrees with the recorded correction.
   const original=linked?byId.get(String(linked)):previous&&stageEvents[previous.key]===event.values?.from?previous:undefined;
   if(original){
    corrected.set(original.id,event);
    originals.set(event.id,original);
    previousCorrection=event;
   }else previousCorrection=undefined;
   previous=event;
  }else if(stageEvents[event.key]||event.key==='cancelled'||event.key==='follow'){
   if(event.key==='delivered'&&previousCorrection&&originals.get(previousCorrection.id)?.key==='delivered'){
    repeated.set(event.id,previousCorrection);
   }
   if(event.key==='delivered'||event.key==='lost')previousCorrection=undefined;
   previous=event;
  }
 }
 return {corrected,originals,repeated};
}
