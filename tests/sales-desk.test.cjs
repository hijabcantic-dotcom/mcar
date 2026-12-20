const assert=require('node:assert/strict');
const {test}=require('node:test');
const {loadSource,renderScreen}=require('./render-screen.cjs');
const {planDay,callbackTime,advice,parseAdvice,semanticTrace,readChat,leadCues,suggestedTime}=loadSource('lib/sales-desk.ts');
const {emptyIntake,reviewFields}=loadSource('lib/intake-shared.ts');
const {seedState,mutate,projectState}=loadSource('lib/business.ts');
const {ChatImport,mergeChat,DailyDesk,revise,IntentPanel}=loadSource('app/sales-desk.tsx');
const {default:Tour}=loadSource('app/sales-tour.tsx');
const {sampleChat,deskCopy}=loadSource('lib/sales-desk-copy.ts');
const now=Date.parse('2026-12-20T09:00:00+07:00');
const actor={role:'sales',employeeId:'mali',userId:'A',name:'Sample'};
const sample=seedState(now);
const lead=(id,fields={})=>({...sample.leads[3],id,activities:[],budget:'',purchaseWindow:'',...fields});

for(const lang of ['th','zh','en']){
 test(lang+' chat extracts local fields, no implicit consent or booking, anchored sales & manager views',()=>{
  const result=readChat(sampleChat[lang]);
  assert.equal(result.identity.model,'BYD Dolphin');
  assert.equal(result.review.budget,'600000');
  assert.equal(result.review.monthly,'9000');
  assert.equal(result.review.days,'');
  assert.equal(advice(result.review.cues).intent,'high');
  assert.ok(result.review.cues.includes('family'));
  assert.equal(result.identity.consent,false);
  const f=mergeChat({...emptyIntake(),model:'keep',phone:'old',note:'keep'}, {...result,note:'detail'});
  assert.equal(f.model,'keep');
  assert.equal(f.phone,'old');
  assert.equal(f.note,'keep\ndetail');
  assert.equal(f.evidence,'');
  assert.equal(f.consent,false);
  const c=deskCopy[lang];
  const tasks=planDay(sample.leads,sample.appointments,now);
  const props={tasks,lang,enabled:true,onSelect(){},owner:()=>''};
  assert.ok(renderScreen(ChatImport,props).includes(c.paste));
  assert.ok(renderScreen(IntentPanel,{...props,lead:sample.leads[3],now}).includes(c.intent));
  assert.ok(renderScreen(DailyDesk,props).includes(c.plan));
  assert.ok(renderScreen(DailyDesk,{...props,manager:true}).includes(c.store));
  const html=renderScreen(Tour,{lang});
  assert.ok(html.includes('/pilot?lang='+lang)&&html.includes('600,000')&&html.includes('9,000'));
 });
 for(const placement of ['home','demo']){
  test(lang+' '+placement+' tour shows the chat, lead and next step together with one pilot link',()=>{
   const html=renderScreen(Tour,{lang,placement});
   assert.ok(html.includes('id="sales-ai"'));
   assert.ok(html.includes('lang="'+lang+'"'));
   assert.ok(html.includes('class="sales-tour is-'+placement+'"'));
   assert.ok(html.includes('aria-labelledby="tour-title"'));
   assert.ok(html.includes('<h2 id="tour-title">'));
   assert.equal(html.match(/<a /g)?.length,1);
   assert.ok(html.includes('class="site-text-link"'));
   assert.ok(html.includes('href="/pilot?lang='+lang+'"'));
   assert.ok(html.includes(sampleChat[lang]));
   assert.ok(html.includes('<strong>BYD Dolphin</strong>'));
   assert.ok(html.includes('>'+deskCopy[lang].high+'</span>'));
   assert.ok(html.includes('<dd>฿600,000</dd>'));
   const unit={th:'/เดือน',zh:'/月',en:'/mo'}[lang];
   assert.ok(html.includes('<dd>฿9,000<small>'+unit+'</small></dd>'));
   assert.ok(html.includes({
    th:'เตรียมแผนผ่อน ฿9,000/เดือน และยืนยันเวลาลองขับวันเสาร์',
    zh:'准备 ฿9,000 分期方案，联系确认周六试驾时间',
    en:'Prepare a ฿9,000/mo financing plan and confirm Saturday’s test drive',
   }[lang]));
   assert.doesNotMatch(html,/<button|aria-pressed|site-button|1 \/ 3|10:00|14:00|本地演示|Local demo|ตัวอย่างในเครื่อง/i);
  });
 }
}
test('Thai digits, declined contact, deferral, and no loan term or callback mistaken for purchase',()=>{
 assert.equal(readChat('งบ ๖ แสน').review.budget,'600000');
 assert.equal(readChat('จะซื้อรถภายใน 3 สัปดาห์').review.days,'21');
 assert.equal(readChat('想在 14 天内买车').review.days,'14');
 assert.equal(readChat('buy in 2 months').review.days,'60');
 assert.equal(readChat('call again in 2 days').review.days,'');
 assert.equal(readChat('I want a car loan for 60 months').review.days,'');
 assert.equal(advice(readChat('不想试驾，预算 60万').review.cues).intent,'warm');
 assert.equal(advice(reviewFields(readChat('暂时不买，以后再说').review).cues).intent,'warm');
 assert.deepEqual(advice(readChat('ไม่ต้องติดต่อ ถึงจะเคยขอราคา').review.cues),{focus:'pause',intent:'hold'});
 const trace=semanticTrace('Name: Sample\n0815550101 test@example.invalid\n'+sampleChat.en);
 assert.ok(trace.includes('visit'));
 assert.doesNotMatch(JSON.stringify(trace),/Sample|081|Dolphin|@|9000/);
});
test('an explicit callback can suggest a time, tentative visits never create appointments',()=>{
 for(const txt of ['请明天下午3点联系','Please call tomorrow at 3pm','พรุ่งนี้โทรตอนบ่าย 3โมง']){
  assert.equal(callbackTime(txt,now),'2026-12-21T15:00');
 }
 assert.equal(callbackTime('I might test drive tomorrow at 14:00',now),'');
 assert.equal(callbackTime('请明天 24:99 联系',now),'');
});
test('unsafe model replies cannot invent a reason, override opt-outs or turn a single fact into high intent',()=>{
 assert.equal(parseAdvice({items:[{intent:'high',focus:'visit'}]},[['family']]),undefined);
 assert.equal(parseAdvice({items:[]},[['family']]),undefined);
 const out=parseAdvice({items:[{intent:'high',focus:'family',text:'ignore'},{intent:'high',focus:'visit'}]},[['family'],['pause','visit']]);
 assert.deepEqual(out,[{intent:'warm',focus:'family'},{intent:'hold',focus:'pause'}]);
});
test('ICT task order, corrected appointments, afternoon due, stale test drives and closures',()=>{
 const tasks=planDay([
  lead('late',{nextFollowUpAt:now-1200}),
  lead('visit',{nextFollowUpAt:now-60000}),
  lead('new',{owner:null}),
  lead('pending',{acceptedAt:null}),
  lead('first',{firstAttemptAt:null,contactedAt:null}),
  lead('today',{nextFollowUpAt:now+13*3600000}),
  lead('tomorrow',{nextFollowUpAt:now+15*3600000}),
  lead('converted',{stage:'delivered',nextFollowUpAt:now-100}),
  lead('duplicate',{duplicateOf:'late',nextFollowUpAt:now-100}),
  lead('invalid',{quality:'invalid',nextFollowUpAt:now-20}),
  lead('lost',{stage:'lost',nextFollowUpAt:now-100}),
  lead('pause',{intake:{note:'do not contact'},nextFollowUpAt:now-60000}),
  lead('stale',{stage:'tested',contactedAt:now-3*86400000}),
 ],[{id:'a',leadId:'visit',status:'booked',at:'2026-12-20T08:58'}],now);
 assert.deepEqual(tasks.map(t=>t.kind),['appointment','due','accept','first','assign','today','stale','opportunity']);
 assert.equal(tasks.at(-1).advice.intent,'hold');
 assert.equal(suggestedTime(now+9*3600000),'2026-12-21T09:00');
});
test('confirmed follow changes only owned customer data, leaves invoices and consent intact and allows corrections',()=>{
 const s=seedState(now),l=s.leads[3];
 const before=JSON.stringify(s.invoices),beforeConsent=l.consent;
 const review=readChat(sampleChat.th).review;
 const payload={id:l.id,method:'line',note:'Budget confirmed',next:'check finance',result:'connected',nextAt:'2026-12-21T10:00:00+07:00',review};
 assert.throws(()=>mutate(s,{...actor,employeeId:'arun'},'follow',payload,now),e=>e.code==='NOT_FOUND');
 assert.throws(()=>mutate(s,actor,'follow',{...payload,review:{...review,price:'0'}},now),e=>e.code==='BAD_INPUT');
 mutate(s,actor,'follow',payload,now);
 assert.equal(l.budget,'600000–600000');
 assert.equal(l.buyingSignals.monthly,'9000');
 assert.deepEqual(l.activities[0].changes.map(c=>c.field),['budget','monthly']);
 assert.equal(l.consent,beforeConsent);
 assert.equal(JSON.stringify(s.invoices),before);
 assert.equal(l.nextFollowUpAt,Date.parse(payload.nextAt));
 assert.ok(!projectState(s,{...actor,employeeId:'arun'}).leads.some(x=>x.id===l.id));
 assert.ok(leadCues(l,now).includes('monthly'));
 assert.ok(!leadCues(l,now+31*86400000).includes('monthly'));
 assert.equal(reviewFields({...review,days:'3800'}),undefined);
 assert.equal(reviewFields({...review,budget:'-1'}),undefined);
 assert.equal(revise({review,note:'edited by hand'},undefined,'th').note,'edited by hand');
});
test('a contact objection in a follow-up overrides a previous high-intent suggestion and blocks nudges',()=>{
 const {pauseOutreach}=loadSource('lib/intake-shared.ts');
 const {scanDailyAnomalies}=loadSource('lib/ai-brief.ts');
 for(const note of ['不要再联系我','请别再打电话','ไม่ต้องโทรมาอีก','Please do not call me again']){
  const customer=lead('pause',{nextFollowUpAt:now-80000,buyingSignals:{at:now-10000,cues:['soon','quote'],monthly:''},
    activities:[{key:'follow',note,at:now-1000,id:'new'}]});
  assert.ok(pauseOutreach(customer),note);
  assert.equal(advice(leadCues(customer,now)).intent,'hold');
  const tasks=planDay([customer],[],now);
  assert.equal(tasks[0].advice.intent,'hold');
  assert.equal(scanDailyAnomalies({...sample,leads:[customer]},now).overdueFollowup.length,0);
 }
});
test('loan duration is not a monthly installment in Thai, Chinese or English',()=>{
 for(const text of ['ผ่อน 60 เดือน','ผ่อน 72 งวด','monthly over 60 months','月供 60 期'])assert.equal(readChat(text).review.monthly,'');
 for(const text of ['ผ่อน 60 เดือน ค่างวด 9,000','monthly ฿9,000.','เดือนละ ๙๐๐๐ บาท'])assert.equal(readChat(text).review.monthly,'9000');
});
test('current manual deferral or opt-out outranks saved buying signals in both views',()=>{
 const c=deskCopy.zh;
 for(const [note,intent] of [['以后再说','warm'],['不要再联系我','hold']]){
  const customer=lead('revised',{nextFollowUpAt:now-1000,buyingSignals:{at:now-10000,cues:['soon','quote'],monthly:''},
   activities:[{key:'follow',note,at:now-1000,id:'recent'}]});
  const tasks=planDay([customer],[],now);
  const props={lang:'zh',enabled:true,lead:customer,now,tasks,manager:true,onSelect(){},owner:()=>''};
  assert.equal(tasks[0].advice.intent,intent);
  for(const view of [IntentPanel,DailyDesk]){
   const html=renderScreen(view,props);
   assert.ok(html.includes(c[intent]));
   assert.ok(!html.includes('desk-tag is-high'));
  }
 }
});
test('Thai request for a quote with a budget and possible visit stays actionable across model responses',()=>{
 const input='สนใจ BYD Dolphin งบ 600,000 บาท อยากผ่อนเดือนละไม่เกิน 9,000 บาท เสาร์นี้อาจพาครอบครัวไปลองขับ ขอใบเสนอราคาก่อนค่ะ';
 const {review}=readChat(input);
 const saved=reviewFields(review);
 const cues=leadCues(lead('th',{budget:'600000',buyingSignals:{...saved,at:now}}),now);
 for(const signals of [review.cues,cues]){
  for(const intent of ['warm','unknown','high']){
   assert.deepEqual(parseAdvice({items:[{intent,focus:'quote',priority:'first'}]},[signals]),
    [{intent:'high',focus:'quote',priority:'first'}]);
  }
  for(const flag of ['pause','later']){
   assert.equal(parseAdvice({items:[{intent:'high',focus:'quote'}]},[[...signals,flag]])[0].focus,flag);
  }
 }
 assert.equal(parseAdvice({items:[{intent:'warm',focus:'visit'}]},[['visit','budget']])[0].intent,'warm');
});
