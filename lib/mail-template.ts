import type {Locale} from './types';
export const mailCopy={
 en:{testBody:'This is a test of your invitation email service. No invitation was created.',subject:'You are invited to MCar Lead',title:'Join your sales team',greeting:'Hello {name},',body:'Your manager has invited you to MCar Lead. Sign in with the MCar Lead account that uses this email:',button:'Sign in to MCar Lead',expires:'Invitation valid until {date} (Thailand time).',help:'After signing in, you will see the leads assigned to you. If you use a different account, sign out and switch accounts.',ignore:'If you were not expecting this invitation, you can ignore this email.',test:'MCar Lead · email test'},
 zh:{testBody:'这是一封邀请邮件服务测试信，没有创建新的门店邀请。',subject:'邀请你加入 MCar Lead',title:'加入销售团队',greeting:'你好，{name}：',body:'店长邀请你加入 MCar Lead。请使用以下邮箱对应的 MCar Lead 账号登录：',button:'登录 MCar Lead',expires:'邀请有效期至 {date}（泰国时间）。',help:'登录后即可查看分配给你的线索。如果当前登录的是其他账号，请退出并更换账号。',ignore:'如果你没有预期收到此邀请，可以忽略本邮件。',test:'MCar Lead · 发信测试'},
 th:{testBody:'นี่คือการทดสอบบริการอีเมลคำเชิญ โดยไม่มีการสร้างคำเชิญใหม่',subject:'คำเชิญเข้าร่วม MCar Lead',title:'เข้าร่วมทีมขายของคุณ',greeting:'สวัสดี {name}',body:'ผู้จัดการเชิญคุณเข้าร่วม MCar Lead โปรดเข้าสู่ระบบด้วยบัญชี MCar Lead ที่ใช้อีเมลนี้:',button:'เข้าสู่ระบบ MCar Lead',expires:'คำเชิญใช้ได้ถึง {date} (เวลาประเทศไทย)',help:'หลังเข้าสู่ระบบ คุณจะเห็นเฉพาะลูกค้าที่ได้รับมอบหมาย หากใช้บัญชีอื่นอยู่ โปรดออกจากระบบและเปลี่ยนบัญชี',ignore:'หากคุณไม่ได้คาดว่าจะได้รับคำเชิญนี้ สามารถละเว้นอีเมลนี้ได้',test:'MCar Lead · ทดสอบอีเมล'},
};
export interface MailPayload {from:string;to:string[];reply_to?:string;subject:string;html:string;text:string;tags:{name:string;value:string}[];}
const escape=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));

export function renderNotification(p: {
 from: string;
 email: string;
 replyTo?: string;
 origin: string;
 locale: Locale;
 subject: string;
 title: string;
 paragraphs?: string[];
 fields: [string, string][];
 links: {label: string; url: string; line?: boolean}[];
}): Omit<MailPayload,'tags'> {
 const paragraphs=p.paragraphs ?? [];
 const text=[p.title,...paragraphs,p.fields.map(([label,value])=>`${label}: ${value}`).join('\n'),
  ...p.links.map(({label,url})=>`${label}: ${url}`)].join('\n\n');
 const details=p.fields.map(([label,value])=>
  `<tr><th scope="row" style="padding:5px 12px 5px 0;text-align:left;vertical-align:top">${escape(label)}</th><td style="padding:5px 0;white-space:pre-wrap;overflow-wrap:anywhere">${escape(value)}</td></tr>`).join('');
 const links=p.links.map(({label,url,line})=>
  `<p style="margin:16px 0"><a href="${escape(url)}" style="display:inline-block;padding:14px 20px;border-radius:24px;background:${line?'#087b3b':'#0071e3'};color:#fff;text-decoration:none">${escape(label)}</a></p>`).join('');
 const html=`<!doctype html><html lang="${p.locale}"><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"></head>
 <body style="margin:0;background:#f5f5f7;font-family:Arial,sans-serif;color:#1d1d1f">
 <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:32px 16px">
 <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#fff;border-radius:24px"><tr><td style="padding:28px">
 <img src="${escape(p.origin)}/brand/mcar-email-logo.png" width="195" height="45" alt="MCar Lead" style="display:block;max-width:100%;height:auto">
 <h1 style="font-size:24px;margin:28px 0 16px">${escape(p.title)}</h1>
 ${paragraphs.map(value=>`<p style="line-height:1.65">${escape(value)}</p>`).join('')}
 <table cellspacing="0" cellpadding="0" style="width:100%;margin:20px 0;font-size:15px;line-height:1.5">${details}</table>
 ${links}</td></tr></table></td></tr></table></body></html>`;
 return {from:p.from,to:[p.email],...(p.replyTo?{reply_to:p.replyTo}:{}),subject:p.subject,html,text};
}

export function renderInvitation(p:{from:string;email:string;name:string;locale:Locale;expires:number;origin:string;jobId:string;test?:boolean}):MailPayload{
 const c=mailCopy[p.locale];const url=new URL('/',p.origin);url.searchParams.set('join','1');url.searchParams.set('lang',p.locale);
 const date=new Intl.DateTimeFormat(p.locale==='zh'?'zh-CN':p.locale==='th'?'th-TH':'en-GB',{timeZone:'Asia/Bangkok',year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(p.expires);
 const greeting=c.greeting.replace('{name}',p.name),expiry=c.expires.replace('{date}',date),subject=p.test?c.test:c.subject;
 const text=(p.test?[greeting,c.testBody,p.email,c.button+': '+url.href]:[greeting,c.body,p.email,c.button+': '+url.href,expiry,c.help,c.ignore]).join('\n\n');
 const html=`<!doctype html><html lang="${p.locale}"><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"></head><body style="margin:0;background:#f5f7fb;font-family:Arial,sans-serif;color:#172b4d"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 16px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fff;border-radius:16px"><tr><td style="padding:32px"><img src="${escape(new URL('/brand/mcar-email-logo.png',p.origin).href)}" width="195" height="45" alt="MCar Lead" style="display:block;border:0;max-width:100%;height:auto"><h1 style="font-size:24px;margin:28px 0 20px">${escape(p.test?c.test:c.title)}</h1><p>${escape(greeting)}</p><p style="line-height:1.7">${escape(p.test?c.testBody:c.body)}</p><p style="font-weight:700;word-break:break-all">${escape(p.email)}</p><p style="margin:28px 0"><a href="${escape(url.href)}" style="display:inline-block;padding:15px 24px;background:#2458df;border-radius:8px;color:#fff;text-decoration:none;font-weight:700">${escape(c.button)}</a></p><p style="line-height:1.7">${p.test?'':escape(expiry)}</p><p style="line-height:1.7">${p.test?'':escape(c.help)}</p><p style="font-size:13px;color:#62718a;line-height:1.7">${escape(c.ignore)}</p></td></tr></table></td></tr></table></body></html>`;
 return {from:p.from,to:[p.email],subject,html,text,tags:[{name:'app',value:'siam-lead'},{name:'job',value:p.jobId.replace(/[^\w-]/g,'-').slice(0,250)}]};
}
