import { pausePattern, pauseOutreach, deskCues, extractChat, type DeskCue, type DeskReview } from './intake-shared';
import { canFollow, hasFirstContact, openAppointment, verifiedLead } from './dealer-workflow';
import { appointmentTime, validLeadEvents } from './ai-brief';
import { thaiDay } from './form-draft';
import type { Appointment, Lead } from './types';

export type Intent = 'high'|'warm'|'unknown'|'hold';
export type Advice = {focus:DeskCue|null; intent:Intent; priority?:'first'|'normal'};
export type DeskPlan = {items:Advice[]; cached:boolean; demoPreview?:boolean; remainingToday:number};
export type TaskKind = 'assign'|'accept'|'first'|'appointment'|'arrived'|'due'|'today'|'stale'|'opportunity';
export type Task = {lead:Lead; cues:DeskCue[]; kind:TaskKind; at:number; rank:number; advice:Advice};
const day=86400000;
const words: [DeskCue,RegExp][] = [
 ['pause',pausePattern],
 ['later',/以后再说|暂时不|等等再|明年|not (?:yet|ready|now)|next year|just looking|ยังไม่พร้อม|ปีหน้า|ดูก่อน/i],
 ['visit',/试驾|到店|看车|test[ -]?drive|visit (?:you|the|your)|showroom|ทดลองขับ|ลองขับ|ดูรถ|เข้าโชว์รูม/i],
 ['quote',/报价|询价|最低价|ขอราคา|ใบเสนอราคา|ราคาเท่า|quote|quotation|best price/i],
 ['finance',/贷款|分期|首付|月供|车贷|融资|finance|financing|loan|monthly|install?ment|down payment|ผ่อน|ดาวน์|สินเชื่อ|ค่างวด/i],
 ['family',/家人|夫妻|伴侣|老婆|妻子|丈夫|老公|family|wife|husband|partner|ครอบครัว|ภรรยา|สามี|แฟน/i],
 ['compare',/对比|比较|别家|竞品|compar(?:e|ing)|another dealer|เทียบ|เจ้าอื่น/i],
];
const normalized=(s:string)=>s.normalize('NFKC').replace(/[๐-๙]/g,d=>String(d.charCodeAt(0)-0x0e50));
const unique=(cues:DeskCue[])=>Array.from(new Set(cues));
export function readChat(input:string){
 const text=normalized(input);
 const identity=extractChat(text);
 if(!identity.model)identity.model=text.match(/\b(?:MG\s*(?:4|5|ZS|HS)|BYD\s+(?:ATTO\s*\d|SEALION\s*\d|SEAL|DOLPHIN)|GWM\s+ORA|AION\s+(?:Y|V|UT)|TOYOTA\s+(?:YARIS|CAMRY|COROLLA|FORTUNER)|HONDA\s+(?:CITY|CIVIC|HR-V))\b/i)?.[0]||'';
 const money=(re:RegExp)=>{
  const m=text.match(re);
  if(!m||/^0\d/.test(m[1]))return '';
  const value=Math.round(Number(m[1].replaceAll(',',''))*({万:10000,แสน:100000,ล้าน:1000000,k:1000,m:1000000}[m[2]?.toLowerCase()]||1));
  return value>0&&value<=999999999?String(value):'';
 };
 const budget=money(/(?:预算|budget|งบ(?:ประมาณ)?)[^\d\n]{0,14}(\d[\d,]*(?:\.\d+)?)\s*(万|แสน|ล้าน|k|m\b)?/i);
 const monthly=money(/(?:月供|monthly|per month|ค่างวด|ผ่อน(?:เดือนละ)?|เดือนละ)[^\d\n]{0,16}(\d[\d,]*(?:\.\d+)?)\s*(万|k)?(?!\d|[,.]\d|\s*(?:เดือน|งวด|ปี|期|个月|months?|years?|%))/i)
  ||money(/(\d[\d,]*(?:\.\d+)?)\s*(万|k)?\s*(?:บาท|thb|泰铢)?\s*(?:\/mo(?:nth)?\b|per month|ต่อเดือน|\/เดือน|每月)/i);
 // A loan term, a test drive or a callback in 3 days is not a purchase deadline.
 const buyingClause=text.split(/[\n。!?;，,]/).find(t=>/买车|提车|购车|买这|购买|buy|purchase|ซื้อ|ออกรถ/i.test(t)&&!/(?:ผ่อน|loan|installment|贷款|分期)\D{0,10}\d+\s*(?:个月|เดือน|months?)/i.test(t));
 const duration=buyingClause?.match(/(?:within|in|ภายใน|อีก|计划|预计|打算)?\s*(\d{1,3})\s*(days?\b|weeks?\b|months?\b|天|周|个月|วัน|สัปดาห์|เดือน)(?:内|后)?/i);
 const n=duration?Number(duration[1])*(/months?|个月|เดือน/i.test(duration[2])?30:/weeks?|周|สัปดาห์/i.test(duration[2])?7:1):0;
 const days=n&&n<=3650?String(n):/本月购车|这个月买|buy this month|ซื้อเดือนนี้/i.test(text)?'30':'';
 const cues=words.filter(([,re])=>re.test(text)).map(([c])=>c);
 if(/不(?:想|需要|用)?试驾|不去看车|ไม่(?:อยาก|ต้องการ)?ทดลองขับ|no test[ -]?drive/i.test(text)&&cues.includes('visit'))cues.splice(cues.indexOf('visit'),1);
 if(budget)cues.push('budget');
 if(monthly)cues.push('monthly');
 if(days)cues.push(Number(days)<=30?'soon':'later');
 return {identity,review:{budget,monthly,days,cues:unique(cues),next:'',at:''} as DeskReview};
}

export function advice(cues:DeskCue[]):Advice{
 const has=(c:DeskCue)=>cues.includes(c);
 const focus=(['pause','later','monthly','quote','visit','finance','family','compare','tested','soon','budget'] as const).find(has)??null;
 const high=has('tested')||has('soon')||has('visit')&&(has('quote')||has('budget')||has('monthly'));
 return {intent:has('pause')?'hold':has('later')?'warm':high?'high':focus?'warm':'unknown',focus};
}

export function parseAdvice(value:unknown, inputs:DeskCue[][]):Advice[]|undefined{
 const items=(value as {items?:unknown[]}|null)?.items;
 if(!Array.isArray(items)||items.length!==inputs.length)return;
 const result:Advice[]=[];
 for(const [i,item] of items.entries()){
  const cues=inputs[i], base=advice(cues);
  if(!item || typeof item!=='object')return;
  const {intent,focus,priority}=item as Advice;
  if(priority!==undefined&&priority!=='first'&&priority!=='normal')return;
  if(!['high','warm','unknown','hold'].includes(intent)||!cues.includes(focus as DeskCue))return;
  // Never promote a prospect on unsupported evidence or override a contact objection.
  if(base.intent==='hold'||cues.includes('later'))result.push(base);
  else {
   // A chat trace can change the recommended next step, not erase an explicit request.
   // Keep the same minimum evidence standard for intake, saved details and batch ranking.
   const strong=cues.includes('tested')||cues.includes('soon')||
    (cues.includes('visit')&&cues.includes('quote')&&(cues.includes('budget')||cues.includes('monthly')));
   const calibrated=strong||intent==='hold'||intent==='unknown'||intent==='high'&&base.intent!=='high'
    ?base.intent:intent;
   result.push({focus,...(priority?{priority}:{}),intent:calibrated});
  }
 }
 return result;
}

export function isCueList(input:unknown):input is DeskCue[]{
 return Array.isArray(input)&&input.length>0&&input.length<=deskCues.length&&new Set(input).size===input.length&&input.every(x=>deskCues.includes(x));
}
export function leadCues(l:Lead, now:number){
 const last=validLeadEvents(l).find(e=>e.key==='follow'&&e.note?.trim());
 const signals=l.buyingSignals;
 const recent=signals?signals.at:last?.at??l.createdAt;
 const fresh=now-recent<30*day;
 const extracted=signals?.cues??readChat(last?.note||l.intake?.note||'').review.cues;
 const cues:DeskCue[]=fresh?extracted.filter(c=>!['budget','soon'].includes(c)||!signals):extracted.filter(c=>c==='pause');
 if(l.stage==='tested'&&now-(validLeadEvents(l).find(e=>e.key==='tested')?.at??recent)<14*day)cues.push('tested');
 if(last?.note&&signals&&last.at>=signals.at&&now-last.at<30*day&&readChat(last.note).review.cues.includes('later'))cues.push('later');
 if(pauseOutreach(l))cues.push('pause');
 if(l.budget)cues.push('budget');
 if(l.purchaseWindow&&fresh&&Number(l.purchaseWindow)>0)cues.push(Number(l.purchaseWindow)<=30?'soon':'later');
 return unique(cues);
}
export const bangkokInput=(at:number)=>new Date(at+7*3600000).toISOString().slice(0,16);
// Reserve a stated time only for an explicit callback request, never a possible visit.
export function callbackTime(text:string,now:number){
 const message=normalized(text);
 const phrase=message.split(/[\n。!?;]/).find(s=>/明天|tomorrow|พรุ่งนี้/i.test(s)&&/联系|回电|打电话|call|contact|โทร|ติดต่อ/i.test(s)&&!/试驾|test.drive|ทดลองขับ|ดูรถ/i.test(s));
 if(!phrase)return '';
 const match=phrase.match(/(?:上午|下午|ตอนบ่าย|บ่าย)?\s*(\d{1,2})(?:[:.](\d{2})|点|โมง|(?=\s*[ap]m))\s*([ap]m)?/i);
 if(!match)return '';
 let hour=Number(match[1]);const minute=Number(match[2]||0);
 if((/下午|บ่าย|pm/i.test(match[0]))&&hour<12)hour+=12;
 if(/am/i.test(match[0])&&hour===12)hour=0;
 if(hour>23||minute>59)return '';
 return thaiDay(now+day)+'T'+String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');
}
export function suggestedTime(now:number){
 const rounded=Math.ceil((now+3600000)/1800000)*1800000;
 const slot=bangkokInput(rounded);
 if(slot.slice(11)<'09:00')return slot.slice(0,10)+'T09:00';
 if(slot.slice(11)>='18:00')return thaiDay(rounded+day)+'T09:00';
 return slot;
}

// One next action per customer. A real appointment or agreed callback always wins over inferred urgency.
export function planDay(leads:Lead[],appointments:Appointment[],now:number):Task[]{
 const today=thaiDay(now),tasks:Task[]=[];
 const visits=new Map(appointments.filter(openAppointment).map(a=>[a.leadId,a]));
 for(const lead of leads){
  if(!canFollow(lead)||!verifiedLead(lead))continue;
  const cues=leadCues(lead,now),hint=advice(cues);
  const visit=visits.get(lead.id),visitAt=visit?appointmentTime(visit.at):NaN;
  const due=lead.nextFollowUpAt;
  const add=(kind:TaskKind,rank:number,at:number)=>tasks.push({lead,cues,advice:hint,kind,rank,at});
  if(hint.intent==='hold'){add('opportunity',8,0);continue;}
  if(!lead.owner){add('assign',3,lead.createdAt);continue;}
  if(!lead.acceptedAt){add('accept',2,lead.assignedAt??lead.createdAt);continue;}
  if(visit?.status==='arrived'){add('arrived',0,visitAt);continue;}
  if(visit&&Number.isFinite(visitAt)&&thaiDay(visitAt)<=today&&(!due||visitAt<=due||visitAt<=now)){add('appointment',visitAt<=now?0:4,visitAt);continue;}
  if(due&&thaiDay(due)<=today){add(due<=now?'due':'today',due<=now?1:4,due);continue;}
  if(!hasFirstContact(lead)&&lead.stage!=='ordered'&&lead.stage!=='delivered'&&!cues.includes('later')){add('first',2,lead.acceptedAt);continue;}
  if(visit||due)continue;
  if(lead.stage==='ordered'||lead.stage==='delivered')continue;
  const last=validLeadEvents(lead).find(e=>['follow','tested','arrived'].includes(e.key))?.at??lead.contactedAt??lead.firstAttemptAt??lead.createdAt;
  if(cues.includes('later'))continue;
  if(now-last>=day*(lead.stage==='tested'?2:5))add('stale',5,last);
  else if(hint.intent==='high'&&thaiDay(last)<today)add('opportunity',6,last);
 }
 return tasks.sort((a,b)=>a.rank-b.rank||a.at-b.at||a.lead.id.localeCompare(b.lead.id));
}

// A closed vocabulary preserves word order and modality without sending any original text,
// names, contact details, prices, model strings or free-form prompts to the model.
const contextWords=[
 ['unsure',/อาจจะ|อาจ|น่าจะ|可能|也许|maybe|might/i],
 ['decline',/ไม่เอา|ไม่ต้อง|ไม่อยาก|取消|不想|不要|don't want|cancel/i],
 ['request',/อยาก|ขอ|想要|请|希望|can i|please|could you/i],
 ['commit',/ยืนยัน|ตกลง|确认|确定|confirmed|definitely/i],
 ['purchase',/ซื้อ|购车|买车|buy|purchase/i],
 ['weekend',/เสาร์|อาทิตย์นี้|周六|周日|周末|saturday|sunday|weekend/i],
 ['tomorrow',/พรุ่งนี้|明天|tomorrow/i],
 ['concern',/กังวล|แต่|担心|但是|worried|but\b/i],
] as const;
export const deskVocabulary:string[]=[...deskCues,...contextWords.map(([word])=>word)];
export function semanticTrace(text:string){
 const normalizedText=normalized(text);
 const spans=[...words,...contextWords].flatMap(([word,re])=>
  Array.from(normalizedText.matchAll(new RegExp(re.source,'gi')),m=>({word,index:m.index})));
 return spans.sort((a,b)=>a.index-b.index).slice(0,36).map(s=>s.word);
}
