import type {Lead} from './types';
export const intakeChannels=['line','facebook','instagram','website','event','other'] as const;
export type IntakeChannel=typeof intakeChannels[number];
export type ContactKind='phone'|'line'|'email'|'lineUser';
export type IntakeContact={kind:ContactKind;value:string};
export type IntakeFields={review?:DeskReview;name:string;model:string;phone:string;line:string;email:string;note:string;consent:boolean;evidence:string;campaign:string;adId:string;formId:string};
export type IntakeEntry={id:string;slug:string;name:string;channel:IntakeChannel;model:string;locale:'zh'|'en'|'th';active:number;sample_mode:number};
export type IntakeItem={id:string;channel:IntakeChannel;kind:'form'|'paste'|'csv'|'line'|'manual';entry_id:string|null;payload:IntakeFields;raw_text:string;status:'pending'|'converted'|'dismissed';lead_id:string|null;created_at:number;updated_at:number;version:number;line_preview?:string;line_message_type?:string;duplicates:{id:string;name:string;type:'lead'|'inquiry'}[]};
export const emptyIntake=():IntakeFields=>({name:'',model:'',phone:'',line:'',email:'',note:'',consent:false,evidence:'',campaign:'',adId:'',formId:''});
export function contactKey(kind:ContactKind,value:string){let v=value.trim();if(kind==='phone'){v=v.replace(/[\s().-]/g,'');if(/^0\d{8,9}$/.test(v))v='+66'+v.slice(1);if(/^0066\d+$/.test(v))v='+'+v.slice(2);}else v=v.toLowerCase().replace(kind==='line'?/^@/:/^(?!)$/,'');return kind+':'+v;}
export function contactsOf(f:Pick<IntakeFields,'phone'|'line'|'email'>):IntakeContact[]{return (['phone','line','email'] as const).filter(k=>f[k].trim()).map(k=>({kind:k,value:f[k].trim()}));}
export function validContact(kind:ContactKind,value:string){return kind==='phone'?/^\+?[0-9]{7,15}$/.test(contactKey(kind,value).slice(6)):kind==='email'?/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value):/^@?[A-Za-z0-9._-]{4,30}$/.test(value);}
export function extractChat(text:string):IntakeFields{
 const f=emptyIntake(),label=(p:string)=>text.match(new RegExp('(?:^|\\n)\\s*(?:'+p+')\\s*[:：]\\s*([^\\n]+)','i'))?.[1]?.trim()||'';
 f.name=label('name|customer|姓名|客户|稱呼|ชื่อ|ชื่อลูกค้า').slice(0,80);
 f.model=(label('model|vehicle|车型|意向车型|รุ่น|รุ่นรถ')||text.match(/\b(?:BYD\s+)?(?:ATTO\s*3|DOLPHIN|SEALION\s*7|SEAL)|\bDEEPAL\s+S0[57]\b/i)?.[0]||'').slice(0,80);
 const phone=label('phone|tel|mobile|电话|手机|เบอร์|โทร|เบอร์โทร')||text.match(/(?:\+66|0066|0)[\d ()-]{7,17}\d/)?.[0]||'';
 if(validContact('phone',phone))f.phone=phone;
 const line=label('line(?:\\s*id)?|LINE账号|ไลน์').replace(/^@/,'').split(/\s/)[0];if(line&&validContact('line',line))f.line=line;
 f.email=text.match(/[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/)?.[0]||'';
 return f;
}
// RFC4180-style quoted fields, including multiline text. Mapping uses column
// indexes so duplicate header names do not silently overwrite one another.
export const csvMaxBytes=256*1024;
export const csvMaxRows=100;
export function parseIntakeCSV(text:string):string[][]{
 if(text.length>csvMaxBytes)throw Error('CSV_SIZE');text=text.replace(/^\uFEFF/,'');
 const first=text.split(/\r?\n/,1)[0],delimiter=[';', '\t', ','].sort((a,b)=>first.split(b).length-first.split(a).length)[0];
 const rows:string[][]=[];let row:string[]=[],field='',quoted=false,closed=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=c;continue;}
  if(c==='"'&&!field&&!closed){quoted=true;continue;}if(closed&&![delimiter,'\r','\n',' ','\t'].includes(c))throw Error('CSV_FORMAT');
  if(c===delimiter){row.push(field.trim());field='';closed=false;}else if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field.trim());if(row.some(Boolean))rows.push(row);row=[];field='';closed=false;if(rows.length>csvMaxRows+1)throw Error('CSV_ROWS');}else if(!closed)field+=c;
 }
 if(quoted)throw Error('CSV_FORMAT');row.push(field.trim());if(row.some(Boolean))rows.push(row);
 if(rows.length<2||rows.length>csvMaxRows+1||rows[0].length>40||rows.some(r=>r.length!==rows[0].length))throw Error(rows.length<2||rows.length>csvMaxRows+1?'CSV_ROWS':'CSV_FORMAT');
 return rows;
}
export const csvFields=['name','phone','line','email','model','note','consent','evidence','campaign','adId','formId'] as const;
export type CSVField=typeof csvFields[number];
export function guessCSVMapping(headers:string[]):Record<CSVField,string>{const aliases:Record<CSVField,RegExp>={name:/^(name|full[ _]?name|customer|姓名|客户|ชื่อ|ชื่อ.*นามสกุล)$/i,phone:/^(phone|phone[ _]?number|mobile|tel|电话|手机|เบอร์โทร|โทรศัพท์)$/i,line:/^(line|line[ _]?id|ไลน์)$/i,email:/^(email|e[ _-]?mail|邮箱|อีเมล)$/i,model:/^(model|vehicle|车型|意向车型|รุ่น|รุ่นรถ)$/i,note:/^(note|message|备注|需求|ข้อความ|หมายเหตุ)$/i,consent:/^(consent|authorized|授权|ยินยอม)$/i,evidence:/^(evidence|consent[ _]?evidence|授权依据|หลักฐาน)$/i,campaign:/^(campaign|campaign[ _]?name|活动|แคมเปญ)$/i,adId:/^(ad[ _]?id|广告编号)$/i,formId:/^(form[ _]?id|表单编号)$/i};return Object.fromEntries(csvFields.map(k=>{const i=headers.findIndex(h=>aliases[k].test(h));return [k,i<0?'':String(i)];})) as Record<CSVField,string>;}
export function mappedCSV(rows:string[][],mapping:Record<CSVField,string>):{fields:IntakeFields;raw:string}[]{return rows.slice(1).map(row=>{const f=emptyIntake();for(const k of csvFields){if(k==='consent')continue;f[k]=mapping[k]===''?'':row[Number(mapping[k])]||'';}f.consent=mapping.consent!==''&&/^(true|yes|1|已授权|同意|ยินยอม)$/i.test(row[Number(mapping.consent)]||'')&&!!f.evidence;return {fields:f,raw:JSON.stringify(rows[0].map((h,i)=>[h,row[i]]))};});}

// Only these reviewed facts can travel from the capture form into a workspace.
export const deskCues = ['visit','quote','finance','family','compare','soon','later','pause','budget','monthly','tested'] as const;
export type DeskCue = typeof deskCues[number];
export type DeskReview = { cues: DeskCue[]; budget: string; monthly: string; days: string; next: string; at: string };
export function reviewFields(input: unknown): DeskReview | undefined {
 if (!input || typeof input !== 'object') return;
 const d = input as DeskReview;
 if (Object.keys(d).some(key=>!['cues','budget','monthly','days','next','at'].includes(key)) || !Array.isArray(d.cues) || d.cues.length > deskCues.length || !d.cues.every(c => deskCues.includes(c))) return;
 const valid = (s:string,max:number) => typeof s==='string' && (!s || (/^[1-9]\d{0,8}$/.test(s) && Number(s)<=max));
 if (!valid(d.budget,999999999) || !valid(d.monthly,999999999) || !valid(d.days,3650) ||
     typeof d.next !== 'string' || d.next.length>200 || typeof d.at !== 'string' ||
     (d.at && (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(d.at)||!Number.isFinite(Date.parse(d.at+':00+07:00'))))) return;
 const cues = d.cues.filter(c => !['tested','budget','monthly','soon'].includes(c));
 if(d.budget)cues.push('budget');
 if(d.monthly)cues.push('monthly');
 if(d.days)cues.push(Number(d.days)<=30?'soon':'later');
 return {cues:[...new Set(cues)], budget:d.budget, monthly:d.monthly, days:d.days, next:d.next.trim(), at:d.at};
}

export const pausePattern=/不再联系|(?:不要|不用|请勿|别|停止|拒绝)\s*(?:再|继续)?\s*(?:给我)?\s*(?:联系|打电话|发消息|来电|打扰)|不用了|没兴趣|不感兴趣|不考虑|不买了|退订|(?:do not|don['’]?t|stop|no more)\s+(?:ever\s+)?(?:contact|call|messag|text|reach out)|not interested|opt out|ไม่สนใจ|ไม่(?:ต้อง|อยากให้|ต้องการให้)(?:มา|ส่งข้อความ|ติดต่อ|โทร)|งดติดต่อ|อย่าติดต่อ|เลิกติดต่อ|ยกเลิก/i;
// A stored recommendation must never mask a newer opt-out. Check hand-entered evidence separately.
export function pauseOutreach(l:Lead){
 const reviewed=l.buyingSignals;
 if(reviewed?.cues.includes('pause'))return true;
 if(pausePattern.test(l.intake?.note??''))return true;
 return l.activities.some(e=>e.key==='follow'&&pausePattern.test(e.note??''));
}
