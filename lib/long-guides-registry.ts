import type { Locale } from './types';

export type LongGuideMeta = {
  slug: string;
  lang: Locale;
  updatedAt: string;
  coverImage: string;
  coverFit?: 'cover' | 'contain';
  imageSlug?: string;
  fallbackDescription: string;
  editions?: Partial<Record<Locale, string>>;
  tag: Record<Locale, string>;
  cardTitle: Record<Locale, string>;
  cardSummary: Record<Locale, string>;
};

type GuideCard = Pick<LongGuideMeta, 'tag' | 'cardTitle' | 'cardSummary'>;

// Keep the three editions in sync, including their localized previews.
function pillar(
  editions: Record<Locale, string>,
  card: GuideCard,
  cover: string,
  imageLocale: Locale = 'th',
  originals: Partial<Record<Locale, { updatedAt: string; cover?: string }>> = {},
  defaultUpdatedAt = '2026-12-18',
): LongGuideMeta[] {
  return (['th', 'en', 'zh'] as const).map((lang) => {
    const slug = editions[lang];
    const original = originals[lang];
    const imageSlug = original || lang === imageLocale ? undefined : editions[imageLocale];
    return {
      ...card,
      editions,
      slug,
      lang,
      updatedAt: original?.updatedAt ?? defaultUpdatedAt,
      coverImage: `/images/guides/${imageSlug ?? slug}/${original?.cover ?? cover}`,
      imageSlug,
      fallbackDescription: card.cardSummary[lang],
    };
  });
}

export const longGuidesRegistry: readonly LongGuideMeta[] = [
  ...pillar(
    {
      th: 'thai-used-car-crm-tent-rot',
      en: 'used-car-dealer-crm',
      zh: 'used-car-dealer-crm-zh',
    },
    {
      tag: { th: 'ค่าใช้จ่าย CRM', en: 'CRM costs', zh: '系统费用' },
      cardTitle: {
        th: 'เต็นท์รถมือสองควรเลือก CRM ตัวไหน ใช้งบเท่าไรในปี 2569',
        en: 'What does a used-car CRM cost in Thailand in 2026?',
        zh: '2026 年泰国二手车行用哪款 CRM？一年要花多少钱？',
      },
      cardSummary: {
        th: 'เทียบค่าใช้จ่ายของ MCar Lead, BossCarSoft และ TENTCAR รวมถึงค่า LINE OA และสิ่งที่ควรถามก่อนเซ็นสัญญา',
        en: 'Compare first-year costs in baht, check which fees are extra and choose a system that fits your sales team.',
        zh: '按泰铢比较各款系统的首年费用，了解哪些服务要另付费，以及签约前该问清哪些问题。',
      },
    },
    'thai-lot-toyotas.jpg',
    'en',
    {
      th: { updatedAt: '2026-12-16', cover: 'thai-hero-benz-certified.jpg' },
      en: { updatedAt: '2026-12-16' },
    },
  ),
  {
    slug: 'thai-crm-system-used-car-lot',
    lang: 'th',
    updatedAt: '2026-12-18',
    coverImage: '/images/guides/thai-crm-system-used-car-lot/hero-crm-showroom-exterior-bangkok.jpg',
    fallbackDescription:
      'ระบบ CRM คืออะไร และทำไมเต็นท์รถมือสองปี 2569 ใช้แค่สมุดกับ LINE ส่วนตัวไม่พอ พร้อมคำนวณต้นทุนลีดหลุดจริงเป็นบาท',
    tag: { th: 'พื้นฐาน CRM', en: 'CRM basics', zh: '客户管理入门' },
    cardTitle: {
      th: 'ทำไมเต็นท์รถมือสองใช้แค่สมุดกับ LINE ส่วนตัวไม่พอ',
      en: 'When should a used-car lot move beyond notebooks and personal LINE chats?',
      zh: '二手车行何时该从纸笔和个人 LINE 转用客户管理系统？',
    },
    cardSummary: {
      th: 'ดูว่า CRM ช่วยตามลูกค้าอย่างไร ลองคำนวณยอดขายที่เสียไปจากแชทที่ตกหล่น และเริ่มใช้งานในวันเดียว',
      en: 'Estimate how much missed inquiries cost your lot and see how to set up a shared customer list in a day.',
      zh: '估算漏回消息可能损失多少销售额，再用一天时间建起全店共用的客户名单。',
    },
  },
  ...pillar(
    {
      th: 'line-crm-used-car-showroom-thailand',
      en: 'line-crm-used-car-showroom-thailand-en',
      zh: 'line-crm-used-car-showroom-thailand-zh',
    },
    {
      tag: { th: 'ลูกค้าจาก LINE', en: 'LINE leads', zh: '客户跟进' },
      cardTitle: {
        th: 'วิธีใช้ LINE CRM เก็บประวัติลูกค้าและแจกงานให้เซลส์',
        en: 'How to keep LINE customer records and assign leads to your team',
        zh: '车行如何用 LINE CRM 保存客户记录、分配销售线索？',
      },
      cardSummary: {
        th: 'รวมข้อมูลจาก LINE OA และแชทส่วนตัว ระบุผู้รับผิดชอบแต่ละราย และส่งต่องานเมื่อเซลส์ลาออก',
        en: 'Bring inquiries from official and personal LINE accounts together so another rep can take over when a colleague leaves.',
        zh: '把官方账号和个人账号收到的咨询汇总到一份名单，明确跟进人，方便销售离职时交接。',
      },
    },
    'salesperson-showing-line-chat-phone.jpg',
  ),
  ...pillar(
    {
      th: 'how-to-calculate-used-car-installment-thailand',
      en: 'how-to-calculate-used-car-installment-thailand-en',
      zh: 'how-to-calculate-used-car-installment-thailand-zh',
    },
    {
      tag: { th: 'ค่างวดรถ', en: 'Car payments', zh: '车贷月供' },
      cardTitle: {
        th: 'วิธีคำนวณค่างวดรถมือสองใน 30 วินาทีแล้วส่งใบเสนอราคาทาง LINE',
        en: 'How to estimate a Thai used-car payment in 30 seconds',
        zh: '30 秒估算泰国二手车月供，用 LINE 发报价',
      },
      cardSummary: {
        th: 'ลองคำนวณดอกเบี้ยคงที่และ VAT 7% จากรถยอดนิยม 4 รุ่น พร้อมใช้เครื่องคำนวณฟรี',
        en: 'Work through flat-rate interest and 7% VAT for four popular models, then share a quote on LINE.',
        zh: '用 4 款热门车型演示平息和 7% 增值税怎么算，再用免费计算器生成报价。',
      },
    },
    'salesperson-customer-calculating-installment.jpg',
  ),
  ...pillar(
    {
      th: 'crm-software-used-car-dealer-thailand',
      en: 'crm-software-used-car-dealer-thailand-en',
      zh: 'crm-software-used-car-dealer-thailand-zh',
    },
    {
      tag: { th: 'เทียบซอฟต์แวร์', en: 'Software comparison', zh: '软件对比' },
      cardTitle: {
        th: 'เทียบโปรแกรม CRM สำหรับเต็นท์รถมือสองในไทยปี 2569',
        en: 'Which CRM fits your Thai used-car showroom in 2026?',
        zh: '2026 年泰国二手车行软件对比，哪款适合你的门店？',
      },
      cardSummary: {
        th: 'เทียบราคาและวิธีใช้ Oho Chat, Choco CRM, UsedCarCloud และ MCar Lead ในงานตอบแชท จัดการสต๊อก และตามลูกค้า',
        en: 'Compare Oho Chat, Choco CRM, UsedCarCloud and MCar Lead for messaging, inventory and sales follow-up.',
        zh: '从接待咨询、管理库存和跟进客户三方面，比较 Oho Chat、Choco CRM、UsedCarCloud 和 MCar Lead。',
      },
    },
    'thai-lot-canopy-morning.jpg',
  ),
  {
    slug: 'pdpa-guide-used-car-dealership-thailand',
    lang: 'th',
    updatedAt: '2026-12-18',
    coverImage: '/images/guides/pdpa-guide-used-car-dealership-thailand/pdpa-customer-files-desk.jpg',
    fallbackDescription:
      'PDPA คืออะไรสำหรับเต็นท์รถมือสองไทย เช็กลิสต์การขอความยินยอม สำเนาบัตรประชาชน และการเก็บข้อมูลลูกค้าใน LINE',
    tag: { th: 'ข้อมูลส่วนบุคคล', en: 'Data privacy', zh: '个人信息保护' },
    cardTitle: {
      th: 'เต็นท์รถมือสองต้องดูแลข้อมูลลูกค้าอย่างไรตามกฎหมาย PDPA',
      en: 'How to handle buyer data under Thailand’s PDPA',
      zh: '泰国二手车行如何按《个人数据保护法》管理客户资料？',
    },
    cardSummary: {
      th: 'ตรวจจุดเสี่ยงตั้งแต่รับแชท ทดลองขับ ยื่นไฟแนนซ์ จนถึงวันที่ลูกค้าขอให้ลบข้อมูล พร้อมแบบฟอร์มฟรี',
      en: 'Review how your team handles LINE chats, ID copies, test drives and requests to delete personal data.',
      zh: '逐项检查聊天记录、证件复印件和试驾资料的处理方式，了解如何回应客户的删除请求。',
    },
  },
  {
    slug: 'conversion-rate-used-car-showroom-line',
    lang: 'th',
    updatedAt: '2026-12-18',
    coverImage: '/images/guides/conversion-rate-used-car-showroom-line/conversion-showroom-car-door.jpg',
    fallbackDescription:
      'Conversion Rate คืออะไร วิธีวัดอัตราปิดการขายเต็นท์รถตั้งแต่ทัก LINE นัดดูรถ ทดลองขับ จนถึงส่งมอบ',
    tag: { th: 'วัดผลการขาย', en: 'Sales metrics', zh: '销售指标' },
    cardTitle: {
      th: 'วิธีวัดอัตราปิดการขายตั้งแต่ลูกค้าทัก LINE จนถึงวันส่งมอบรถ',
      en: 'How to track conversion from the first LINE message to delivery',
      zh: '从 LINE 咨询到交车，如何计算每一步的转化率？',
    },
    cardSummary: {
      th: 'คำนวณสัดส่วนลูกค้าที่นัดดูรถ ทดลองขับ และรับรถ เพื่อหาว่าลูกค้าหายไปช่วงไหนมากที่สุด',
      en: 'Calculate what share of buyers book a visit, take a test drive and complete a purchase to see where you lose the most leads.',
      zh: '分别算出预约看车、试驾和成交的客户占比，找出流失人数最多的环节。',
    },
  },
  {
    slug: 'after-sales-service-used-car-dealership',
    lang: 'th',
    updatedAt: '2026-12-18',
    coverImage: '/images/guides/after-sales-service-used-car-dealership/after-sales-family-pickup.jpg',
    fallbackDescription:
      'บริการหลังการขายสำหรับเต็นท์รถมือสอง ทำอย่างไรให้ลูกค้าประทับใจ แนะนำเพื่อน และกลับมาซื้อคันต่อไป',
    tag: { th: 'บริการหลังการขาย', en: 'After-sales service', zh: '售后服务' },
    cardTitle: {
      th: 'ดูแลลูกค้าหลังส่งมอบรถอย่างไรให้กลับมาซื้ออีกและแนะนำเพื่อน',
      en: 'How to earn repeat business and referrals after a used-car sale',
      zh: '二手车交付后，怎样回访才能带来复购和转介绍？',
    },
    cardSummary: {
      th: 'วางแผนติดตามลูกค้าหลังส่งมอบ 3 วันและ 30 วัน พร้อมบันทึกวันต่อ พ.ร.บ. และประกันรถ',
      en: 'Plan follow-ups three days and 30 days after delivery, then set reminders for insurance renewals.',
      zh: '安排交车后第 3 天和第 30 天的回访，记录车险到期日，及时提醒车主续保。',
    },
  },
  {
    slug: 'line-oa-guide-used-car-showroom-thailand',
    lang: 'th',
    updatedAt: '2026-12-18',
    coverImage: '/images/guides/line-oa-guide-used-car-showroom-thailand/line-oa-qr-counter.jpg',
    fallbackDescription:
      'LINE OA คืออะไร ราคาแพ็กเกจปี 2569 จุดคุ้มทุน Free / Basic / Pro และวิธีเชื่อมต่อการทำงานกับทีมเซลส์เต็นท์รถ',
    tag: { th: 'บัญชี LINE OA', en: 'LINE pricing', zh: '官方账号' },
    cardTitle: {
      th: 'เต็นท์รถเปิด LINE OA อย่างไรและเลือกแพ็กเกจไหนคุ้มในปี 2569',
      en: 'How to set up LINE Official Account and choose a plan in 2026',
      zh: '2026 年泰国车行如何开通 LINE 官方账号、选择套餐？',
    },
    cardSummary: {
      th: 'เทียบจำนวนข้อความและค่าใช้จ่ายของแพ็กเกจ Free, Basic และ Pro พร้อมจัดระบบให้ทีมเซลส์ตามลูกค้าได้ครบ',
      en: 'Compare message limits and fees across the Free, Basic and Pro plans, then set up a routine for following up with buyers.',
      zh: '对比三档套餐的消息额度和费用，按发送量判断何时升级划算，再安排销售跟进咨询。',
    },
  },
  {
    slug: 'automotive-dealer-crm-thailand',
    lang: 'en',
    updatedAt: '2026-12-18',
    coverImage: '/images/guides/automotive-dealer-crm-thailand/bangkok-lot-golden-hour.jpg',
    fallbackDescription:
      'How an independent used-car dealership in Thailand should evaluate and choose an automotive dealer CRM in 2026.',
    tag: { th: 'เลือก CRM', en: 'Choosing a CRM', zh: '系统选型' },
    cardTitle: {
      th: 'เต็นท์รถอิสระในไทยควรดูอะไรบ้างก่อนเลือก CRM ปี 2569',
      en: 'How independent Thai dealerships can evaluate a CRM in 2026',
      zh: '2026 年泰国独立车行选购 CRM 要看哪些指标？',
    },
    cardSummary: {
      th: 'เทียบค่าใช้จ่ายปีแรกเป็นบาท การใช้งานร่วมกับ LINE และเวลาที่ทีมต้องใช้ก่อนเริ่มงานจริง',
      en: 'Compare first-year costs in baht, LINE integration and the time your sales team needs to get started.',
      zh: '按泰铢核算首年费用，检查系统能否配合现有的 LINE 跟进流程，并估算团队上手时间。',
    },
  },
  {
    slug: 'auto-dealer-management-system-dms-thailand',
    lang: 'en',
    updatedAt: '2026-12-18',
    coverImage: '/images/guides/auto-dealer-management-system-dms-thailand/key-handover-hilux.jpg',
    fallbackDescription:
      'Does an independent Thai used-car lot need a full dealer management system or a lead CRM in 2026?',
    tag: { th: 'ระบบจัดการเต็นท์รถ', en: 'Dealer systems', zh: '门店管理' },
    cardTitle: {
      th: 'เต็นท์รถมือสองต้องใช้ DMS เต็มระบบหรือแค่ CRM ก็พอ',
      en: 'Does your used-car lot need a full dealer management system?',
      zh: '二手车行只用 CRM 够吗？什么时候需要经销商管理系统？',
    },
    cardSummary: {
      th: 'เทียบงานที่ DMS และ CRM รองรับ แล้วใช้รายการตรวจสอบเพื่อประเมินความพร้อมก่อนลงทุน',
      en: 'Compare what a DMS and a lead CRM each cover, then use the checklist to decide which features your lot needs.',
      zh: '对照功能清单，看看哪些日常工作用客户管理系统就能完成，哪些还需要全套门店管理软件。',
    },
  },
  ...pillar(
    {
      th: 'customer-database-sales-management-used-car-thailand',
      en: 'customer-database-sales-management-used-car-thailand-en',
      zh: 'customer-database-sales-management-used-car-thailand-zh',
    },
    {
      tag: { th: 'ระบบเก็บข้อมูลลูกค้า', en: 'Customer database', zh: '客户数据管理' },
      cardTitle: {
        th: 'ระบบเก็บข้อมูลลูกค้าและโปรแกรมบริหารงานขาย สำหรับเต็นท์รถมือสอง (2569)',
        en: 'Customer database and sales software for Thai used-car lots (2026)',
        zh: '2026 年泰国二手车行客户数据与销售管理软件怎么选？',
      },
      cardSummary: {
        th: 'กันเซลส์ลาออกเอาลูกค้าไปด้วย เทียบ MCar Lead, B CARHUB, BossCarSoft และ TENTCAR พร้อมเช็กลิสต์ส่งออกข้อมูลและ PDPA',
        en: 'Keep buyer history when a salesperson leaves: compare MCar Lead, B CARHUB, BossCarSoft and TENTCAR with export and PDPA checklists.',
        zh: '防销售离职带走客户：横向对比 MCar Lead、B CARHUB、BossCarSoft 和 TENTCAR，附数据导出与合规清单。',
      },
    },
    'p01-hero-showroom.webp',
    'th',
    {},
    '2026-12-23',
  ),
  ...pillar(
    {
      th: 'lead-management-pipeline-used-car-thailand',
      en: 'lead-management-pipeline-used-car-thailand-en',
      zh: 'lead-management-pipeline-used-car-thailand-zh',
    },
    {
      tag: { th: 'ฟันเนลการขาย', en: 'Lead pipeline', zh: '线索漏斗' },
      cardTitle: {
        th: 'Lead Management กับ Lead Pipeline สำหรับเต็นท์รถมือสอง (2570)',
        en: 'Lead Management and Lead Pipeline for Thai Used-Car Dealerships (2027)',
        zh: '2027 年泰国二手车行线索管理与销售漏斗指南',
      },
      cardSummary: {
        th: 'แยก 7 ขั้นของทางเดินลูกค้าพร้อมกฎค้างและสูตรหาจุดรั่ว เทียบ MCar Lead, HelloGrowthCRM, B CARHUB และ BossCarSoft',
        en: 'Map 7 dealership stages with exit rules and leak formulas, and compare MCar Lead, HelloGrowthCRM, B CARHUB and BossCarSoft.',
        zh: '拆解泰国二手车行 7 个漏斗阶段、超时红线与漏点算法，正面对比 MCar Lead、HelloGrowthCRM、B CARHUB 与 BossCarSoft。',
      },
    },
    'p02-hero-pipeline.webp',
    'th',
    {},
    '2027-01-01',
  ),
];

export function getLongGuideMeta(slug: string): LongGuideMeta | undefined {
  return longGuidesRegistry.find((item) => item.slug === slug);
}
