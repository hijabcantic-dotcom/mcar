export type LongGuideMeta = {
  slug: string;
  lang: 'th' | 'en';
  updatedAt: string;
  coverImage: string;
  coverFit?: 'cover' | 'contain';
  fallbackDescription: string;
  pairedSlug?: string;
  tag: { th: string; en: string; zh: string };
  cardTitle: { th: string; en: string; zh: string };
  cardSummary: { th: string; en: string; zh: string };
};

export const longGuidesRegistry: readonly LongGuideMeta[] = [
  {
    slug: 'thai-used-car-crm-tent-rot',
    lang: 'th',
    updatedAt: '2026-12-16',
    coverImage: '/images/guides/thai-used-car-crm-tent-rot/thai-hero-benz-certified.jpg',
    fallbackDescription:
      'เปรียบเทียบระบบ CRM เต็นท์รถมือสองในไทยปี 2569 ราคาจริงเป็นบาท ตั้งแต่ MCar Lead ฿1,490/เดือน, BossCarSoft, TENTCAR และ LINE OA',
    pairedSlug: 'used-car-dealer-crm',
    tag: { th: 'ฉบับเต็ม · 2569', en: 'Thai Deep-Dive', zh: '泰语长文深度评测' },
    cardTitle: {
      th: 'ระบบ CRM เต็นท์รถ: เลือกตัวไหนดี ราคาเท่าไหร่ (2569)',
      en: 'ระบบ CRM เต็นท์รถ: Thai Used-Car CRM & Cost Guide (2569)',
      zh: 'ระบบ CRM เต็นท์รถ：泰国车行 CRM 选型与真实成本（2569）',
    },
    cardSummary: {
      th: 'เทียบ MCar Lead, BossCarSoft, TENTCAR และ LINE+Excel พร้อมราคาเป็นบาท ค่า LINE OA ปี 2569 และเช็กลิสต์ก่อนเซ็นสัญญา',
      en: 'Thai-language buyer guide comparing MCar Lead, BossCarSoft, TENTCAR, and LINE OA 2569 costs in THB.',
      zh: '泰语深度选型指南：对比 MCar Lead、BossCarSoft、TENTCAR 与 LINE OA 2569 年真实泰铢成本。',
    },
  },
  {
    slug: 'used-car-dealer-crm',
    lang: 'en',
    updatedAt: '2026-12-16',
    coverImage: '/images/guides/used-car-dealer-crm/thai-lot-toyotas.jpg',
    fallbackDescription:
      'Compare used car dealer CRM costs in 2026 for independent Thai and Southeast Asian showrooms, from ฿1,490/mo MCar Lead to BossCarSoft, TENTCAR, and US dealer tools.',
    pairedSlug: 'thai-used-car-crm-tent-rot',
    tag: { th: 'English Guide · 2026', en: '2026 Buyer Guide', zh: '英文深度评测 · 2026' },
    cardTitle: {
      th: 'Used Car Dealer CRM: What It Costs and Which One Fits Your Lot (2026)',
      en: 'Used Car Dealer CRM: What It Costs and Which One Fits Your Lot (2026)',
      zh: 'Used Car Dealer CRM: 2026 成本拆解与泰国车行适配评测',
    },
    cardSummary: {
      th: 'เปรียบเทียบค่าใช้จ่ายจริง 8 เครื่องมือ CRM เต็นท์รถ ทั้ง MCar Lead (฿1,490/เดือน), BossCarSoft และระบบต่างประเทศ',
      en: 'Honest 2026 cost & fit comparison across MCar Lead (฿1,490/mo), Thai DMS tools, and 7 global dealer CRMs.',
      zh: '拆解 MCar Lead（฿1,490/月）、泰国本地工具与 7 款海外车行 CRM 的首年真实成本与适用性。',
    },
  },
  {
    slug: 'thai-crm-system-used-car-lot',
    lang: 'th',
    updatedAt: '2026-12-18',
    coverImage: '/images/guides/thai-crm-system-used-car-lot/leak-cost-thb.png',
    coverFit: 'contain',
    fallbackDescription:
      'ระบบ CRM คืออะไร และทำไมเต็นท์รถมือสองปี 2569 ใช้แค่สมุดกับ LINE ส่วนตัวไม่พอ พร้อมคำนวณต้นทุนลีดหลุดจริงเป็นบาท',
    tag: { th: 'ระบบ CRM · 2569', en: 'Thai CRM Guide', zh: '泰语 · CRM 科普与算账' },
    cardTitle: {
      th: 'ระบบ CRM คืออะไร? ทำไมเต็นท์รถมือสองปี 2569 ใช้แค่สมุดกับ LINE ส่วนตัวไม่พอ',
      en: 'ระบบ CRM คืออะไร? Why Thai Used-Car Lots Outgrow Notebooks & Personal LINE',
      zh: 'ระบบ CRM คืออะไร? 2026 泰国二手车行为什么不能只靠笔记本和个人 LINE',
    },
    cardSummary: {
      th: 'อธิบายงานหลักของ CRM เต็นท์รถ คำนวณยอดขายที่หายจากลูกค้าหลุดแชท และวิธีเริ่มใช้ใน 1 วัน',
      en: 'Thai guide explaining used-car CRM fundamentals, missed-lead revenue math in THB, and 1-day setup.',
      zh: '拆解二手车行 CRM 核心作用、丢单真实成本测算与单店 1 天上手路径。',
    },
  },
  {
    slug: 'line-crm-used-car-showroom-thailand',
    lang: 'th',
    updatedAt: '2026-12-18',
    coverImage: '/images/guides/line-crm-used-car-showroom-thailand/line-assign-flow.png',
    coverFit: 'contain',
    fallbackDescription:
      'LINE CRM คืออะไร วิธีเก็บประวัติแชทลูกค้าไว้กับเต็นท์รถ ป้องกันเซลส์ลาออกแล้วลูกค้าหาย พร้อมวิธีแจกงานทันที',
    tag: { th: 'LINE CRM · 2569', en: 'Thai LINE CRM', zh: '泰语 · LINE CRM 防飞单' },
    cardTitle: {
      th: 'LINE CRM คืออะไร? เก็บประวัติแชทไว้กับเต็นท์รถ แล้วมอบหมายงานให้เซลส์ทันที (2569)',
      en: 'LINE CRM คืออะไร? Keep Chat History in the Showroom & Assign Leads Instantly',
      zh: 'LINE CRM คืออะไร? 把客户聊天留存在门店并即时分配销售（2569）',
    },
    cardSummary: {
      th: 'แนวทางจัดระเบียบลูกค้าจาก LINE OA และแชทส่วนตัว ให้เจ้าของเต็นท์ตรวจงานและโอนลูกค้าได้ทันทีเมื่อเซลส์ลาออก',
      en: 'How Thai showrooms prevent lost LINE leads, assign reps fast, and keep customer records when staff leave.',
      zh: '解决个人 LINE 客户随销售离职流失的痛点，建立门店级线索分配与交接流程。',
    },
  },
  {
    slug: 'how-to-calculate-used-car-installment-thailand',
    lang: 'th',
    updatedAt: '2026-12-18',
    coverImage: '/images/guides/how-to-calculate-used-car-installment-thailand/installment-4-models-thb.png',
    coverFit: 'contain',
    fallbackDescription:
      'วิธีคำนวณค่างวดรถมือสองแบบ Flat Rate + VAT 7% ใน 30 วินาที พร้อมตัวอย่าง 4 รุ่นยอดนิยมและเครื่องมือส่งใบเสนอราคาทาง LINE',
    tag: { th: 'ค่างวดรถ · 2569', en: 'Thai Loan Guide', zh: '泰语 · 30 秒算车贷分期' },
    cardTitle: {
      th: 'วิธีคำนวณค่างวดรถมือสองใน 30 วินาที — Flat Rate + VAT 7% พร้อมส่งใบเสนอราคาให้ลูกค้าทาง LINE',
      en: 'วิธีคำนวณค่างวดรถมือสอง: Flat Rate + 7% VAT Quote Cards for LINE in 30s',
      zh: '30 秒算出泰国二手车月供：Flat Rate + 7% VAT 与 LINE 报价图指南',
    },
    cardSummary: {
      th: 'สูตรคำนวณค่างวดรถมือสองที่ถูกต้องตามไฟแนนซ์ไทย เทียบ 4 รุ่นยอดนิยม พร้อมลิงก์เครื่องคำนวณฟรี',
      en: 'Step-by-step Thailand flat-rate + 7% VAT installment math across 4 popular models with free calculator links.',
      zh: '详解泰国二手车平息 + 7% 增值税月供算法，含 4 款热门车型实算与免费计算器入口。',
    },
  },
  {
    slug: 'crm-software-used-car-dealer-thailand',
    lang: 'th',
    updatedAt: '2026-12-18',
    coverImage: '/images/guides/crm-software-used-car-dealer-thailand/positioning-map-thb.png',
    coverFit: 'contain',
    fallbackDescription:
      'เปรียบเทียบโปรแกรม CRM สำหรับเต็นท์รถมือสองในไทยปี 2569: Oho Chat, Choco CRM, UsedCarCloud, BossCarSoft และ MCar Lead',
    tag: { th: 'เทียบโปรแกรม · 2569', en: 'Thai Comparison', zh: '泰语 · 泰国本土 CRM 对比' },
    cardTitle: {
      th: 'โปรแกรม CRM สำหรับเต็นท์รถมือสอง: Oho Chat, Choco CRM, UsedCarCloud หรือ MCar Lead เลือกตัวไหนดี (2569)',
      en: 'โปรแกรม CRM เต็นท์รถ: Oho Chat vs Choco CRM vs UsedCarCloud vs MCar Lead',
      zh: '泰国二手车行 CRM 横评：Oho Chat、Choco CRM、UsedCarCloud 与 MCar Lead',
    },
    cardSummary: {
      th: 'แยกให้ชัดระหว่างแชทบอท ระบบสต๊อก และ CRM ตามลูกค้า พร้อมราคาจริงที่ตรวจสอบแล้วปี 2569',
      en: 'Clear Thai comparison of chat tools, inventory systems, and lead-first CRMs with verified 2026 pricing.',
      zh: '理清客服聊天工具、库存系统与线索跟进 CRM 的差异，附 2026 核实价目对比。',
    },
  },
  {
    slug: 'pdpa-guide-used-car-dealership-thailand',
    lang: 'th',
    updatedAt: '2026-12-18',
    coverImage: '/images/guides/pdpa-guide-used-car-dealership-thailand/pdpa-fine-tiers-thb.png',
    coverFit: 'contain',
    fallbackDescription:
      'PDPA คืออะไรสำหรับเต็นท์รถมือสองไทย เช็กลิสต์การขอความยินยอม สำเนาบัตรประชาชน และการเก็บข้อมูลลูกค้าใน LINE',
    tag: { th: 'PDPA · 2569', en: 'Thai PDPA Guide', zh: '泰语 · 车行 PDPA 合规' },
    cardTitle: {
      th: 'PDPA คืออะไร? เต็นท์รถมือสองต้องรู้ก่อนลูกค้าขอใช้สิทธิ์ (2569)',
      en: 'PDPA คืออะไร? What Thai Used-Car Dealerships Must Know (2026)',
      zh: 'PDPA คืออะไร? 泰国二手车行必须掌握的客户隐私合规实操（2569）',
    },
    cardSummary: {
      th: 'สรุปจุดเสี่ยง PDPA ในเต็นท์รถ ตั้งแต่รับแชท ทดลองขับ ยื่นไฟแนนซ์ จนถึงคำขอลบข้อมูล พร้อมเทมเพลตฟรี',
      en: 'Practical PDPA compliance guide for Thai car lots covering LINE chats, ID copies, test drives, and data rights.',
      zh: '梳理留资、试驾、按揭与客户删档请求全流程 PDPA 风险与免费合规模板。',
    },
  },
  {
    slug: 'conversion-rate-used-car-showroom-line',
    lang: 'th',
    updatedAt: '2026-12-18',
    coverImage: '/images/guides/conversion-rate-used-car-showroom-line/conversion-funnel-200-thb.png',
    coverFit: 'contain',
    fallbackDescription:
      'Conversion Rate คืออะไร วิธีวัดอัตราปิดการขายเต็นท์รถตั้งแต่ทัก LINE นัดดูรถ ทดลองขับ จนถึงส่งมอบ',
    tag: { th: 'วัดยอดขาย · 2569', en: 'Thai Funnel Guide', zh: '泰语 · 车行转化率漏斗' },
    cardTitle: {
      th: 'Conversion Rate คืออะไร? เต็นท์รถวัดยอดขายจาก LINE ถึงส่งมอบยังไง (2569)',
      en: 'Conversion Rate คืออะไร? Measuring Car Showroom Funnel from LINE to Delivery',
      zh: 'Conversion Rate คืออะไร? 泰国车行如何衡量从 LINE 咨询到交付的转化率',
    },
    cardSummary: {
      th: 'สูตรวัด Conversion Rate ทีละขั้นของเต็นท์รถ พร้อมวิธีหาจุดรั่วระหว่างทักแชทกับนัดทดลองขับ',
      en: 'Stage-by-stage conversion rate formulas for Thai car lots to pinpoint drop-offs between LINE chat and test drives.',
      zh: '拆解咨询、约看、试驾到交付的分阶段转化率指标，定位线索流失环节。',
    },
  },
  {
    slug: 'after-sales-service-used-car-dealership',
    lang: 'th',
    updatedAt: '2026-12-18',
    coverImage: '/images/guides/after-sales-service-used-car-dealership/after-sales-timeline-thb.png',
    coverFit: 'contain',
    fallbackDescription:
      'บริการหลังการขายสำหรับเต็นท์รถมือสอง ทำอย่างไรให้ลูกค้าประทับใจ แนะนำเพื่อน และกลับมาซื้อคันต่อไป',
    tag: { th: 'หลังการขาย · 2569', en: 'Thai Retention Guide', zh: '泰语 · 车行售后与转介绍' },
    cardTitle: {
      th: 'บริการหลังการขายคืออะไร? เต็นท์รถมือสองทำยังไงให้ลูกค้ากลับมาซื้ออีก (2569)',
      en: 'บริการหลังการขาย: Used-Car After-Sales Playbook for Repeat Buyers & Referrals',
      zh: 'บริการหลังการขาย：二手车行如何靠售后回访撬动复购与转介绍（2569）',
    },
    cardSummary: {
      th: 'ตารางติดตามหลังส่งมอบ 3 วัน / 30 วัน / ต่อ พ.ร.บ. และประกัน พร้อมแนวทางเก็บประวัติลูกค้าไม่ให้หลุดมือ',
      en: '3-day, 30-day, and renewal follow-up schedules that turn delivered buyers into referrals for Thai lots.',
      zh: '交付后 3 天 / 30 天与续保回访 SOP，把已交付车主转化为稳定复购与口碑来源。',
    },
  },
  {
    slug: 'line-oa-guide-used-car-showroom-thailand',
    lang: 'th',
    updatedAt: '2026-12-18',
    coverImage: '/images/guides/line-oa-guide-used-car-showroom-thailand/line-oa-break-even-thb.png',
    coverFit: 'contain',
    fallbackDescription:
      'LINE OA คืออะไร ราคาแพ็กเกจปี 2569 จุดคุ้มทุน Free / Basic / Pro และวิธีเชื่อมต่อการทำงานกับทีมเซลส์เต็นท์รถ',
    tag: { th: 'LINE OA · 2569', en: 'Thai LINE OA Guide', zh: '泰语 · LINE OA 开号与资费' },
    cardTitle: {
      th: 'LINE OA คืออะไร? เต็นท์รถมือสองเปิดใช้ยังไงให้ลูกค้าไม่หาย (2569)',
      en: 'LINE OA คืออะไร? 2026 Pricing, Break-Even & Setup for Thai Used-Car Lots',
      zh: 'LINE OA คืออะไร? 2026 泰国车行开号、套餐盈亏线与防丢单实操',
    },
    cardSummary: {
      th: 'เทียบแพ็กเกจ LINE OA ปี 2569 (Free 300 ข้อความ, Basic ฿1,280, Pro ฿1,780) และวิธีต่อเข้ากับกระบวนการตามลูกค้า',
      en: '2026 LINE OA plan comparison (Free, Basic ฿1,280, Pro ฿1,780) and practical lead-tracking setup for showrooms.',
      zh: '详解 LINE OA 2026 套餐资费与盈亏点，以及如何配合 CRM 避免回复脱节。',
    },
  },
  {
    slug: 'automotive-dealer-crm-thailand',
    lang: 'en',
    updatedAt: '2026-12-18',
    coverImage: '/images/guides/automotive-dealer-crm-thailand/first-year-cost-thb.png',
    coverFit: 'contain',
    fallbackDescription:
      'How an independent used-car dealership in Thailand should evaluate and choose an automotive dealer CRM in 2026.',
    tag: { th: 'English · 2026', en: 'Dealer CRM Guide', zh: '英文 · 泰国车行 CRM 选型' },
    cardTitle: {
      th: 'Automotive Dealer CRM: How a Thai Used-Car Lot Should Choose One (2026)',
      en: 'Automotive Dealer CRM: How a Thai Used-Car Lot Should Choose One (2026)',
      zh: 'Automotive Dealer CRM：泰国二手车行选型指南（2026 英文版）',
    },
    cardSummary: {
      th: 'คู่มือภาษาอังกฤษสำหรับเจ้าของเต็นท์รถและทีมผู้บริหาร เปรียบเทียบต้นทุนปีแรกและการใช้งานจริงในไทย',
      en: 'English buying framework for Thai independent lots comparing first-year THB cost, LINE workflows, and rollout speed.',
      zh: '面向英文阅读车行管理者的 2026 选型框架：对比首年泰铢成本、LINE 适配度与落地速度。',
    },
  },
  {
    slug: 'auto-dealer-management-system-dms-thailand',
    lang: 'en',
    updatedAt: '2026-12-18',
    coverImage: '/images/guides/auto-dealer-management-system-dms-thailand/dms-crm-coverage-matrix.png',
    coverFit: 'contain',
    fallbackDescription:
      'Auto Dealer Management System (DMS) vs Lead CRM: does an independent Thai used-car lot actually need a full DMS in 2026?',
    tag: { th: 'English · DMS vs CRM', en: 'DMS vs CRM', zh: '英文 · DMS 与 CRM 抉择' },
    cardTitle: {
      th: 'Auto Dealer Management System (DMS): Does a Thai Used-Car Lot Actually Need One? (2026)',
      en: 'Auto Dealer Management System (DMS): Does a Thai Used-Car Lot Actually Need One? (2026)',
      zh: 'Auto Dealer Management System (DMS)：泰国二手车行真的需要重型 DMS 吗？',
    },
    cardSummary: {
      th: 'เทียบขอบเขตงานระหว่าง DMS เต็มระบบ กับ Lead CRM พร้อมตารางตรวจสอบความพร้อมก่อนลงทุน',
      en: 'Clear coverage matrix comparing full DMS suites against lightweight lead-first CRMs for independent Thai showrooms.',
      zh: '通过功能覆盖矩阵对比重型 DMS 与轻量线索 CRM，帮独立车行避免过度投入。',
    },
  },
] as const;

export function getLongGuideMeta(slug: string): LongGuideMeta | undefined {
  return longGuidesRegistry.find((item) => item.slug === slug);
}
