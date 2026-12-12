import type { Locale } from './types';

export type ToolGuideStrip = {
  heading: string;
  summary: string;
  guideHref: string;
  guideLabel: string;
  compareHref?: string;
  compareLabel?: string;
};

export const loanGuideStrip: Record<Locale, ToolGuideStrip> = {
  th: {
    heading: 'วิธีคำนวณค่างวดเช่าซื้อ',
    summary: 'เงินต้นเท่ากับราคารถหักเงินดาวน์ ดอกเบี้ยรวมเท่ากับเงินต้น × อัตราดอกเบี้ยคงที่ต่อปี × จำนวนปี นำเงินต้นบวกดอกเบี้ยรวมหารด้วยจำนวนงวดแล้วปัดเป็นบาทเต็ม หากเลือกคิด VAT ให้เพิ่ม VAT 7% ที่ปัดเป็นบาทเต็มในแต่ละงวด',
    guideHref: '/guides/thai-used-car-loan-flat-rate-vat-7',
    guideLabel: 'อ่านวิธีคิดดอกเบี้ยคงที่และ VAT 7%',
    compareHref: '/guides/thailand-chinese-ev-installment-comparison-2026',
    compareLabel: 'เปรียบเทียบค่างวดรถ EV จีนในไทย ปี 2026',
  },
  en: {
    heading: 'How the hire-purchase estimate works',
    summary: 'Subtract the down payment from the car price to get the principal, then multiply the principal by the annual flat rate and the number of years to get total interest. Divide principal plus interest by the number of months and round to the nearest baht. If selected, add 7% VAT to each monthly payment, rounded to the nearest baht.',
    guideHref: '/guides/thai-used-car-loan-flat-rate-vat-7',
    guideLabel: 'Read the flat-rate and 7% VAT guide',
    compareHref: '/guides/thailand-chinese-ev-installment-comparison-2026',
    compareLabel: 'Compare 2026 Chinese EV installments in Thailand',
  },
  zh: {
    heading: '泰国汽车租购月供怎么算',
    summary: '车价减去首付得到贷款本金。总利息等于本金 × 年平息利率 × 贷款年数。本金与总利息之和除以期数，四舍五入到整泰铢。若选择计入增值税，则每期另加按整泰铢四舍五入的 7% VAT。',
    guideHref: '/guides/thai-used-car-loan-flat-rate-vat-7',
    guideLabel: '查看平息和 7% 增值税计算指南',
    compareHref: '/guides/thailand-chinese-ev-installment-comparison-2026',
    compareLabel: '比较 2026 年泰国市场中国电动车月供',
  },
};

export const transferGuideStrip: Record<Locale, ToolGuideStrip> = {
  th: {
    heading: 'วิธีคิดค่าโอนรถมือสอง',
    summary: 'ค่าคำขอ ฿5 และค่าโอน ฿100 หากต้องเสียอากรแสตมป์ เครื่องมือนี้ประมาณที่ 0.5% โดยคิด ฿5 ต่อทุก ฿1,000 หรือเศษของ ฿1,000 ของราคาประเมินกรมการขนส่งทางบก คู่มือด้านล่างอธิบายวิธีปัดเศษตามบัญชีอากรแสตมป์ที่ ฿1 ต่อทุก ฿200 หรือเศษของ ฿200',
    guideHref: '/guides/thailand-dlt-used-car-transfer-fee-stamp-duty',
    guideLabel: 'ดูคู่มือค่าโอนและอากรแสตมป์',
  },
  en: {
    heading: 'How the transfer fees are estimated',
    summary: 'The Department of Land Transport (DLT) charges a ฿5 application fee and a ฿100 transfer fee. When stamp duty applies, this tool estimates 0.5% at ฿5 per started ฿1,000 of DLT appraised value. The guide explains the statutory rounding rule of ฿1 per started ฿200.',
    guideHref: '/guides/thailand-dlt-used-car-transfer-fee-stamp-duty',
    guideLabel: 'Read the DLT transfer fees and stamp duty guide',
  },
  zh: {
    heading: '二手车过户费怎么算',
    summary: '泰国陆路运输厅（DLT）收取 5 泰铢申请费和 100 泰铢过户费。适用印花税时，本工具以 DLT 评估价的 0.5% 估算，每 1,000 泰铢或其零头按 5 泰铢计。下方指南说明法定取整规则，即每 200 泰铢或其零头计 1 泰铢。',
    guideHref: '/guides/thailand-dlt-used-car-transfer-fee-stamp-duty',
    guideLabel: '查看过户费用与印花税指南',
  },
};

export const pdpaGuideStrip: Record<Locale, ToolGuideStrip> = {
  th: {
    heading: 'การเก็บข้อมูลและความยินยอมทางการตลาด',
    summary: 'ตาม PDPA มาตรา 23 ให้แจ้งรายละเอียดก่อนหรือขณะเก็บข้อมูล และตรวจว่าข้อมูลสำหรับตอบคำถามหรือนัดทดลองขับใช้ฐานใดตามมาตรา 24 หากใช้ความยินยอมเพื่อส่งโปรโมชัน ให้ขอแยกและให้ถอนง่ายตามมาตรา 19 พร้อมเคารพสิทธิคัดค้านการตลาดทางตรงตามมาตรา 32',
    guideHref: '/guides/thai-car-dealership-pdpa-compliance-checklist',
    guideLabel: 'ดูเช็กลิสต์ PDPA สำหรับโชว์รูมรถ',
  },
  en: {
    heading: 'Customer data collection and marketing consent',
    summary: 'Give the Section 23 PDPA notice before or when collecting customer information and check which Section 24 basis applies to the enquiry or test drive. If you rely on consent for promotions, request it separately and make it easy to withdraw under Section 19. Honor direct-marketing objections under Section 32.',
    guideHref: '/guides/thai-car-dealership-pdpa-compliance-checklist',
    guideLabel: 'Read the Thailand dealership PDPA checklist',
  },
  zh: {
    heading: '客户信息收集与营销同意',
    summary: '按泰国 PDPA 第 23 条，在收集客户信息前或收集时提供告知，并按第 24 条核对处理咨询或试驾信息的依据。若推广以同意为依据，按第 19 条单独征求同意并提供便捷的撤回方式。按第 32 条处理客户对直接营销的异议。',
    guideHref: '/guides/thai-car-dealership-pdpa-compliance-checklist',
    guideLabel: '查看泰国车行 PDPA 合规清单',
  },
};

export const marginGuideStrip: Record<Locale, ToolGuideStrip> = {
  th: {
    heading: 'วิธีคำนวณกำไรสุทธิต่อคัน',
    summary: 'หักราคารับซื้อ ค่าปรับสภาพ ต้นทุนถือครองรวมดอกเบี้ยสินเชื่อสต็อก ค่าโฆษณา และค่าคอมมิชชันออกจากราคาขาย กำไรสุทธิต่อคันจะลดลงเมื่อรถอยู่ในสต็อกนานขึ้นและมีดอกเบี้ยเพิ่ม',
    guideHref: '/guides/used-car-dealership-gross-margin-breakeven-thailand',
    guideLabel: 'ดูคู่มือกำไรและจุดคุ้มทุนรถมือสอง',
  },
  en: {
    heading: 'How per-car net margin is estimated',
    summary: 'Subtract acquisition, reconditioning, holding costs such as floorplan interest, marketing and commission from the sale price to estimate per-car net profit. A longer holding period increases interest on financed stock and reduces that profit.',
    guideHref: '/guides/used-car-dealership-gross-margin-breakeven-thailand',
    guideLabel: 'Read the used-car margin and break-even guide',
  },
  zh: {
    heading: '单车净利润怎么算',
    summary: '用卖价减去收车成本、整备费、库存持有费用（如库存融资利息）、营销费和销售佣金，即可估算单车净利润。采用库存融资时，车辆存放时间越长，利息越高，单车利润也随之下降。',
    guideHref: '/guides/used-car-dealership-gross-margin-breakeven-thailand',
    guideLabel: '查看二手车利润和盈亏平衡指南',
  },
};

export const leadGuideStrip: Record<Locale, ToolGuideStrip> = {
  th: {
    heading: 'การส่งต่อลีดจาก LINE ในทีมสองภาษา',
    summary: 'บันทึกสิ่งที่ลูกค้าถามผ่าน LINE เป็นภาษาที่ทีมใช้ร่วมกัน ระบุผู้รับผิดชอบหนึ่งคนและกำหนดเวลาติดตามครั้งถัดไป เมื่อเปลี่ยนผู้ดูแล ให้ผู้รับช่วงยืนยันรับงานและให้ผู้จัดการตรวจลีดที่เลยกำหนด เพื่อป้องกันคำถามที่ยังไม่มีคนติดตาม',
    guideHref: '/guides/stop-losing-line-car-buyer-leads-bilingual-showroom',
    guideLabel: 'อ่านคู่มือป้องกันลีดจาก LINE ตกหล่น',
    compareHref: '/compare/excel-line-vs-mcar-lead',
    compareLabel: 'เปรียบเทียบ Excel และ LINE กับ MCar Lead',
  },
  en: {
    heading: 'Handing off LINE enquiries in a bilingual showroom',
    summary: 'Record what the customer asked in a language the team shares, assign one salesperson, and set a follow-up deadline. When ownership changes, have the receiving salesperson confirm the handoff and have the manager review overdue enquiries so customers get a reply.',
    guideHref: '/guides/stop-losing-line-car-buyer-leads-bilingual-showroom',
    guideLabel: 'Read the bilingual showroom LINE handoff guide',
    compareHref: '/compare/excel-line-vs-mcar-lead',
    compareLabel: 'Compare Excel and LINE with MCar Lead',
  },
  zh: {
    heading: '双语展厅如何交接 LINE 客户线索',
    summary: '用团队共通的语言记下客户在 LINE 上的需求，明确一位负责销售和下次跟进时间。换人时，由接手销售确认接单，店长检查逾期咨询，避免买家来信无人跟进。',
    guideHref: '/guides/stop-losing-line-car-buyer-leads-bilingual-showroom',
    guideLabel: '查看双语展厅 LINE 线索交接指南',
    compareHref: '/compare/excel-line-vs-mcar-lead',
    compareLabel: '对比 Excel 加 LINE 与 MCar Lead',
  },
};
