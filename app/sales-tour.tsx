'use client';
import {useState} from 'react';
import {ArrowRight,Check,ChevronRight,MessageSquareText} from 'lucide-react';
import {trackEvent} from '../lib/analytics';
import {sampleChat,deskCopy} from '../lib/sales-desk-copy';
import {readChat,advice} from '../lib/sales-desk';
import type {Locale} from '../lib/types';
import './sales-tour.css';

const copy={
 th:{title:'จากข้อความ สู่แผนติดตาม',body:'เซลส์วางข้อความแล้วตรวจข้อมูลก่อนบันทึก ผู้จัดการเห็นว่าลูกค้าสนใจอะไรและทีมควรทำอะไรต่อ',tabs:['กรอกข้อมูล','ดูความสนใจ','จัดงานวันนี้'],example:'ตัวอย่างแชต',who:'งานของมะลิ',note:'ยังไม่ยืนยันวันทดลองขับ',cta:'ขอทดลองใช้กับทีม',next:'ถัดไป',why:'มีงบและค่างวดในใจ สนใจทดลองขับ'},
 en:{title:'From one chat to a plan.',body:'Reps check the details before saving. Managers see what matters to each buyer and what the team should do next.',tabs:['Capture','Buying intent','Today’s plan'],example:'Sample chat',who:'Mali’s day',note:'Test drive not confirmed',cta:'Try it with your team',next:'Next',why:'A clear budget, a monthly target and interest in a test drive'},
 zh:{title:'聊完这一句，接下来做什么？',body:'销售粘贴消息，核对后再保存。店长能看到客户在意什么，以及谁来跟进。',tabs:['提取需求','判断意向','安排今天'],example:'示例聊天',who:'Mali 的今日行动',note:'试驾日期待确认',cta:'申请门店试用',next:'下一步',why:'预算和月供明确，有试驾意向'}
};
export default function SalesTour({lang,placement='home'}:{lang:Locale;placement?:'home'|'demo'}){
 const [step,setStep]=useState(0);
 const c=copy[lang],d=deskCopy[lang],chat=readChat(sampleChat[lang]),hint=advice(chat.review.cues);
 const pick=(n:number)=>{setStep(n);trackEvent('sales_tour_step',{lang,placement,step:n+1});};
 return <section id="sales-ai" className="sales-tour" aria-labelledby="tour-title">
  <div className="tour-intro">
   <span>MCar Lead AI · {{th:'ตัวอย่างในเครื่อง',en:'Local demo',zh:'本地演示'}[lang]}</span><h2 id="tour-title">{lang==='zh'?<>聊完这一句，<br/>接下来做什么？</>:c.title}</h2><p>{c.body}</p>
   <a className="site-text-link" href={'/pilot?lang='+lang} onClick={()=>trackEvent('sales_tour_apply',{lang,placement,step:step+1})}>
    {c.cta}<ArrowRight size={17}/></a>
  </div>
  <div className="tour-demo">
   <div className="tour-chat"><b><MessageSquareText size={16}/>{c.example}</b><p>{sampleChat[lang]}</p></div>
   <div role="group" className="tour-switch" aria-label={c.title}>{c.tabs.map((text,i)=>
    <button type="button" key={text} aria-pressed={step===i} onClick={()=>pick(i)}>{text}</button>)}</div>
   <div className="tour-result" aria-live="polite">
    {step===0?<><b><Check size={17}/>{chat.identity.model}</b>
     <div className="tour-numbers">{(['budget','monthly'] as const).map(k=><span key={k}>{d[k]}<strong>{Number(chat.review[k]).toLocaleString('en-US')}</strong></span>)}</div></>:
     step===1?<><b><i/>{d[hint.intent]}</b><p>{c.why}</p><span>{c.note}</span></>:
     <><b>{c.who}</b><p><time>10:00</time>{d.action.monthly}</p><p><time>14:00</time>{d.action.visit}</p></>}
   </div>
   <button type="button" className="tour-next" onClick={()=>pick((step+1)%3)}>{step===2?c.tabs[0]:c.next}<ChevronRight size={16}/></button>
  </div>
 </section>;
}
