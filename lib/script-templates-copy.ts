import { loanCalculatorCopy } from './loan-calculator-copy';
import type { Locale } from './types';

export const scriptScenarios = ['all', 'first_reply', 'ghosted', 'test_drive', 'loan_followup', 'finance_approved', 'post_delivery'] as const;
export type ScriptScenario = typeof scriptScenarios[number];
export type ScriptTemplateInput = {
  dealershipName: string;
  salesName: string;
  customerName: string;
  vehicleModel: string;
};

export const scriptFields = ['dealershipName', 'salesName', 'customerName', 'vehicleModel'] as const;

export const scriptTemplatesCopy = {
  th: {
    ...loanCalculatorCopy.th,
    navLabel: 'ข้อความขายรถทาง LINE',
    title: 'รวมข้อความตอบลูกค้า LINE ขายรถ',
    intro: 'ปรับชื่อและรุ่นรถครั้งเดียว แล้วคัดลอกข้อความสำหรับตอบลูกค้า นัดทดลองขับ หรือติดตามไฟแนนซ์ทาง LINE',
    inputsTitle: 'ใส่ชื่อและรุ่นรถ',
    libraryTitle: 'ข้อความพร้อมส่ง',
    labels: { dealershipName: 'ชื่อโชว์รูมหรือเต็นท์รถ', salesName: 'ชื่อฝ่ายขาย', customerName: 'ชื่อลูกค้า', vehicleModel: 'รุ่นรถ' },
    fallback: { dealershipName: 'โชว์รูมของเรา', salesName: 'ทีมฝ่ายขาย', customerName: 'ลูกค้า', vehicleModel: 'รถรุ่นที่คุณสนใจ' },
    scenarios: { all: 'ทั้งหมด', first_reply: 'ตอบครั้งแรก', ghosted: 'ลูกค้าเงียบ', test_drive: 'ทดลองขับ', loan_followup: 'ติดตามไฟแนนซ์', finance_approved: 'ไฟแนนซ์อนุมัติ', post_delivery: 'หลังส่งมอบ' },
    copyBtn: 'คัดลอกข้อความ',
    faqQ: ['ต้องกรอกทุกช่องหรือไม่?', 'ควรขอเอกสารไฟแนนซ์ทางแชตไหม?'],
    faqA: ['กรอกเฉพาะข้อมูลที่มี ช่องว่างจะใช้คำทั่วไป ตรวจทานข้อความก่อนส่งให้ลูกค้า', 'แจ้งรายการเอกสารใน LINE และส่งลิงก์ช่องทางรับเอกสารที่ปลอดภัยของร้านหรือไฟแนนซ์'],
  },
  en: {
    ...loanCalculatorCopy.en,
    navLabel: 'LINE Sales Scripts',
    title: 'Thailand Car Sales LINE Follow-Up Script Library',
    intro: 'Personalize ready-to-copy LINE messages for new inquiries, test drives, finance updates and delivery follow-ups.',
    inputsTitle: 'Personalize your messages',
    libraryTitle: 'Message templates',
    labels: { dealershipName: 'Dealership name', salesName: 'Salesperson name', customerName: 'Customer name', vehicleModel: 'Vehicle model' },
    fallback: { dealershipName: 'Your dealership', salesName: 'Sales team', customerName: 'there', vehicleModel: 'the car you asked about' },
    scenarios: { all: 'All', first_reply: 'First reply', ghosted: 'No reply', test_drive: 'Test drive', loan_followup: 'Loan follow-up', finance_approved: 'Finance approved', post_delivery: 'After delivery' },
    copyBtn: 'Copy message',
    faqQ: ['Can I leave some fields blank?', 'How should I request finance documents?'],
    faqA: ['Yes. Empty fields use generic wording. Read the message before sending it to your customer.', 'Use LINE to explain which documents are needed and share the dealership or lender’s secure upload channel.'],
  },
  zh: {
    ...loanCalculatorCopy.zh,
    navLabel: 'LINE 卖车话术',
    title: '泰国卖车 LINE 跟进话术库',
    intro: '填入姓名和车型，即可复制适合首次咨询、试驾邀约、车贷进度和交车回访的 LINE 消息。',
    inputsTitle: '填写消息中的称呼和车型',
    libraryTitle: '可复制话术',
    labels: { dealershipName: '车行名称', salesName: '销售姓名', customerName: '客户称呼', vehicleModel: '车型' },
    fallback: { dealershipName: '本店', salesName: '销售团队', customerName: '车友', vehicleModel: '您关注的车型' },
    scenarios: { all: '全部', first_reply: '首次回复', ghosted: '未回复跟进', test_drive: '预约试驾', loan_followup: '车贷跟进', finance_approved: '车贷获批', post_delivery: '交车后回访' },
    copyBtn: '复制话术',
    faqQ: ['可以留空部分字段吗？', '怎样向客户索取车贷资料？'],
    faqA: ['可以。留空的字段会自动使用通用称呼，发送前建议再核对一遍。', '在 LINE 上告知所需资料，再提供车行或贷款机构的安全上传渠道。'],
  },
};

type LocalizedScript = { title: string; body: string };
export type ScriptTemplate = {
  id: string;
  scenario: Exclude<ScriptScenario, 'all'>;
} & Record<Locale, LocalizedScript>;

export const scriptTemplates: readonly ScriptTemplate[] = [
  {
    id: 'availability', scenario: 'first_reply',
    th: { title: 'ตอบลูกค้าที่ถามว่ามีรถไหม', body: 'สวัสดีคุณ{{customerName}} ขอบคุณที่สนใจ {{vehicleModel}} ขอทราบสีหรือรุ่นย่อยที่เล็งไว้ได้ไหม จะเช็กสต็อกและวันรับรถให้' },
    en: { title: 'Reply to a stock inquiry', body: 'Hi {{customerName}}, thanks for asking about {{vehicleModel}}. Which trim or color are you looking for? I’ll check availability and the earliest delivery date.' },
    zh: { title: '回复现车咨询', body: '{{customerName}}，您好！感谢关注{{vehicleModel}}。您想看哪个配置或颜色？我帮您查一下库存和最快交车时间。' },
  },
  {
    id: 'quote', scenario: 'first_reply',
    th: { title: 'ถามข้อมูลก่อนทำใบเสนอราคา', body: 'สวัสดีคุณ{{customerName}} สำหรับ {{vehicleModel}} สนใจราคาเงินสดหรือแบบผ่อนดีครับ? ถ้าผ่อน แจ้งงบดาวน์คร่าว ๆ ได้เลย จะได้จัดตัวเลือกพร้อมค่าใช้จ่ายให้เทียบกัน' },
    en: { title: 'Ask what to include in a quote', body: 'Hi {{customerName}}, would you like a cash price or a finance quote for {{vehicleModel}}? If you’re financing, a rough down-payment budget will help me put together comparable options.' },
    zh: { title: '确认报价需求', body: '{{customerName}}，您好！您想了解{{vehicleModel}}的全款价还是分期方案？如果考虑分期，告诉我大致首付预算，我可以把费用和月供列给您对比。' },
  },
  {
    id: 'quote-followup', scenario: 'ghosted',
    th: { title: 'ตามหลังส่งใบเสนอราคา', body: 'สวัสดีคุณ{{customerName}} ขออนุญาตตามใบเสนอราคา {{vehicleModel}} ที่ส่งไป ถ้าอยากลองปรับเงินดาวน์หรือเทียบอีกรุ่นย่อย บอกได้เลยนะครับ' },
    en: { title: 'Follow up on a quote', body: 'Hi {{customerName}}, I’m checking in on the quote for {{vehicleModel}}. If you’d like a different down payment or a side-by-side trim comparison, I can send an update.' },
    zh: { title: '跟进已发报价', body: '{{customerName}}，您好！想跟进一下之前发给您的{{vehicleModel}}报价。如果想调整首付或比较其他配置，我可以重新整理一份。' },
  },
  {
    id: 'pause', scenario: 'ghosted',
    th: { title: 'เว้นระยะติดตามให้ลูกค้า', body: 'สวัสดีคุณ{{customerName}} ถ้ายังไม่สะดวกคุยเรื่อง {{vehicleModel}} ตอนนี้ ขอนัดทักอีกทีตามช่วงที่คุณสะดวก หรือให้พักการติดตามไว้ก่อนได้ครับ' },
    en: { title: 'Offer to pause follow-ups', body: 'Hi {{customerName}}, is there a better time to check in about {{vehicleModel}}? I’m happy to pause here if your plans have changed.' },
    zh: { title: '询问合适的跟进时间', body: '{{customerName}}，您好！关于{{vehicleModel}}，您希望我什么时候再联系？如果近期计划有变，我也可以先暂停跟进。' },
  },
  {
    id: 'invite-drive', scenario: 'test_drive',
    th: { title: 'ชวนนัดทดลองขับ', body: 'สวัสดีคุณ{{customerName}} สนใจลองขับ {{vehicleModel}} ไหมครับ? แจ้งวันและช่วงเวลาที่สะดวกได้เลย จะเช็กคิวรถและส่งพิกัดโชว์รูมให้' },
    en: { title: 'Invite the customer for a test drive', body: 'Hi {{customerName}}, would you like to test-drive {{vehicleModel}}? Send me a day and time window that works and I’ll check the demo car and share the map pin.' },
    zh: { title: '邀请客户试驾', body: '{{customerName}}，您好！您想试驾{{vehicleModel}}吗？告诉我方便的日期和时段，我确认试驾车后把门店定位发给您。' },
  },
  {
    id: 'confirm-drive', scenario: 'test_drive',
    th: { title: 'ยืนยันนัดทดลองขับ', body: 'สวัสดีคุณ{{customerName}} ขอยืนยันนัดทดลองขับ {{vehicleModel}} ตามเวลาที่ตกลงกัน ฝากนำใบขับขี่มาด้วยนะครับ หากต้องการเลื่อนนัด ทักแชตนี้ได้เลย' },
    en: { title: 'Confirm a test drive', body: 'Hi {{customerName}}, confirming your test drive for {{vehicleModel}} at the time we agreed. Please bring your driver’s license. If you need to reschedule, just reply here.' },
    zh: { title: '确认试驾预约', body: '{{customerName}}，您好！已为您确认约定时段的{{vehicleModel}}试驾。请带上驾照，如需改期，直接回复这条消息即可。' },
  },
  {
    id: 'loan-documents', scenario: 'loan_followup',
    th: { title: 'แจ้งเอกสารยื่นไฟแนนซ์', body: 'สวัสดีคุณ{{customerName}} ขอส่งรายการเอกสารสำหรับยื่นไฟแนนซ์ {{vehicleModel}} ให้ตรวจดูก่อน เมื่อพร้อมจะส่งช่องทางอัปโหลดเอกสารของไฟแนนซ์ให้ครับ' },
    en: { title: 'Share the finance document checklist', body: 'Hi {{customerName}}, I’ll share the lender’s document checklist for {{vehicleModel}}. Once you’re ready, I can send the lender’s secure upload instructions.' },
    zh: { title: '告知贷款所需资料', body: '{{customerName}}，您好！我把{{vehicleModel}}分期申请的资料清单发您先看。准备好后，我会发贷款机构的安全上传方式。' },
  },
  {
    id: 'loan-in-review', scenario: 'loan_followup',
    th: { title: 'อัปเดตว่ากำลังพิจารณา', body: 'สวัสดีคุณ{{customerName}} ตอนนี้ไฟแนนซ์กำลังพิจารณาคำขอสำหรับ {{vehicleModel}} ถ้ามีผลหรือต้องใช้เอกสารเพิ่ม จะติดต่อกลับทางแชตนี้ครับ' },
    en: { title: 'Update a pending application', body: 'Hi {{customerName}}, the lender is reviewing the application for {{vehicleModel}}. I’ll message you here when they have a decision or need another document.' },
    zh: { title: '更新贷款审核进度', body: '{{customerName}}，您好！贷款机构正在审核您的{{vehicleModel}}分期申请。如有结果或需要补充资料，我会在这里联系您。' },
  },
  {
    id: 'approved', scenario: 'finance_approved',
    th: { title: 'แจ้งผลอนุมัติและทบทวนเงื่อนไข', body: 'สวัสดีคุณ{{customerName}} ไฟแนนซ์ {{vehicleModel}} ผ่านการอนุมัติแล้วครับ สะดวกช่วงไหนให้โทรสรุปเงินดาวน์ ค่างวด และเงื่อนไขก่อนนัดเซ็นสัญญาครับ?' },
    en: { title: 'Share approval and review the terms', body: 'Hi {{customerName}}, the lender has approved the finance application for {{vehicleModel}}. When can I call to go over the down payment, installments and conditions before we book the signing?' },
    zh: { title: '通知获批并确认贷款条款', body: '{{customerName}}，您好！{{vehicleModel}}的分期申请已获批。您什么时候方便通电话？我们可以先核对首付、月供和贷款条件，再约签约时间。' },
  },
  {
    id: 'signing', scenario: 'finance_approved',
    th: { title: 'นัดเซ็นสัญญา', body: 'สวัสดีคุณ{{customerName}} พร้อมนัดเซ็นสัญญาไฟแนนซ์สำหรับ {{vehicleModel}} แล้วครับ แจ้งวันสะดวกได้เลย จะยืนยันเวลาและเอกสารที่ต้องนำมาอีกครั้ง' },
    en: { title: 'Schedule the signing', body: 'Hi {{customerName}}, we’re ready to schedule the finance signing for {{vehicleModel}}. What day works for you? I’ll confirm the time and which originals to bring.' },
    zh: { title: '预约签约', body: '{{customerName}}，您好！现在可以预约{{vehicleModel}}的分期签约了。您哪天方便？我会确认时间，并告知需要携带的原件。' },
  },
  {
    id: 'delivery-check', scenario: 'post_delivery',
    th: { title: 'ถามหลังรับรถ', body: 'สวัสดีคุณ{{customerName}} หลังรับ {{vehicleModel}} ไปแล้ว ขับเป็นอย่างไรบ้างครับ? ถ้ามีคำถามเรื่องการใช้งานหรืออยากให้ช่วยตั้งค่าอะไร ทักมาได้เลย' },
    en: { title: 'Check in after handover', body: 'Hi {{customerName}}, how’s {{vehicleModel}} treating you so far? If you have questions about setup or any controls, send me a note and I’ll walk you through them.' },
    zh: { title: '交车后回访', body: '{{customerName}}，您好！提走{{vehicleModel}}后这几天用得怎么样？如果对功能或设置有疑问，随时发消息，我来帮您。' },
  },
  {
    id: 'service-check', scenario: 'post_delivery',
    th: { title: 'ช่วยนัดเช็กระยะครั้งแรก', body: 'สวัสดีคุณ{{customerName}} หากอยากเช็กกำหนดเข้าศูนย์ครั้งแรกของ {{vehicleModel}} ส่งเลขไมล์ปัจจุบันมาได้ครับ จะช่วยตรวจรอบและประสานนัดให้' },
    en: { title: 'Help with the first service', body: 'Hi {{customerName}}, if you’d like help checking when the first service for {{vehicleModel}} is due, send me your current mileage and I can check the schedule and help you book.' },
    zh: { title: '协助预约首次保养', body: '{{customerName}}，您好！如果想确认{{vehicleModel}}的首次保养时间，可以把当前里程发给我，我帮您核对保养周期并协助预约。' },
  },
];

export function renderScriptTemplate(template: ScriptTemplate, lang: Locale, input: Partial<ScriptTemplateInput> = {}) {
  const { fallback } = scriptTemplatesCopy[lang];
  const values = {
    dealershipName: input.dealershipName?.trim() || fallback.dealershipName,
    salesName: input.salesName?.trim() || fallback.salesName,
    customerName: input.customerName?.trim() || fallback.customerName,
    vehicleModel: input.vehicleModel?.trim() || fallback.vehicleModel,
  };
  const { title, body } = template[lang];
  const message = body.replace(/\{\{(customerName|vehicleModel)\}\}/g, (_, field: 'customerName' | 'vehicleModel') => values[field]);
  return { title, text: `${message}\n— ${values.salesName} · ${values.dealershipName}` };
}
