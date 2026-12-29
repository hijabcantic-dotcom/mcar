import { ANNUAL_MONTHS_CHARGED, ANNUAL_MONTHS_FREE, PILOT_DAYS, REFUND_WINDOW_DAYS } from './pricing-config';
import type { Locale } from './types';

type PricingCopy = {
  eyebrow: string;
  title: string;
  heroTitle: string;
  intro: string;
  selectionGuide: string;
  billingLabel: string;
  billing: { monthly: string; annual: string };
  perShowroom: { monthly: string; annual: string };
  taxNote: string;
  annualHint: (price: string) => string;
  monthlyEquivalent: (price: string) => string;
  annualSavings: (price: string) => string;
  recommended: string;
  features: { starter: (maxSalesStaff: number) => string[]; pro: string[] };
  pilotCta: string;
  pilotNote: string;
  subscribeCta: string; checkoutTitle: string; checkoutIntro: string; showroomNameLabel: string;
  showroomNamePlaceholder: string; managerEmailLabel: string; continueCheckout: string; checkoutLoading: string;
  checkoutError: string; checkoutSignedIn: string; close: string;
  assurances: { id: 'pilot' | 'payment' | 'refund'; title: string; body: string }[];
  refundLink: string;
  termsLink: string;
  tools: { title: string; body: string; calculator: string; guides: string };
  faqTitle: string;
  linePrompt: string;
  faq: { question: string; answer: string }[];
};

export const pricingCopy: Record<Locale, PricingCopy> = {
  th: {
    eyebrow: 'แพ็กเกจ MCar Lead',
    title: 'ราคา CRM สำหรับโชว์รูมรถยนต์',
    heroTitle: 'ทดลองใช้ฟรี 30 วัน ไม่ต้องใช้บัตร แล้วค่อยเลือกแพ็กเกจ',
    intro: 'จัดสรรลีด ติดตามลูกค้า และนัดทดลองขับในที่เดียว เลือกแพ็กเกจตามจำนวนพนักงานขาย',
    selectionGuide: 'ทีมขาย 5 คนหรือน้อยกว่า ใช้ Starter / มากกว่า 5 คน หรืออยากให้ LINE รับลีดอัตโนมัติ ใช้ Pro',
    billingLabel: 'รอบการเรียกเก็บเงิน',
    billing: { monthly: 'รายเดือน', annual: `รายปี · จ่าย ${ANNUAL_MONTHS_CHARGED} เดือน ฟรี ${ANNUAL_MONTHS_FREE} เดือน` },
    perShowroom: { monthly: 'ต่อโชว์รูม / เดือน', annual: 'ต่อโชว์รูม / ปี' },
    taxNote: 'ราคายังไม่รวมภาษีที่เกี่ยวข้อง (เช่น VAT 7% ในประเทศไทย) คำนวณและเพิ่มตอนชำระเงินโดย Paddle',
    annualHint: (price) => `รายปี ${price} (ประหยัด ${ANNUAL_MONTHS_FREE} เดือน)`,
    monthlyEquivalent: (price) => `เฉลี่ย ${price} / เดือน`,
    annualSavings: (price) => `ประหยัด ${price} ต่อปี`,
    recommended: 'แนะนำ',
    features: {
      starter: (maxSalesStaff) => [
        'พื้นที่ทำงานแยกเฉพาะ 1 โชว์รูม',
        `พนักงานขายที่ใช้งานได้สูงสุด ${maxSalesStaff} คน พร้อมแดชบอร์ดผู้จัดการ`,
        'สลับภาษาไทย อังกฤษ และจีนได้ทันทีโดยใช้ข้อมูลลีดชุดเดียวกัน',
        'กล่องรับลีด มอบหมายในคลิกเดียว ติดตามลูกค้าและนัดทดลองขับผ่านมือถือ',
        'เพิ่มลีดด้วยตนเอง ส่งออก CSV และมีทีมช่วยเริ่มใช้งาน',
        'ผู้ช่วย AI ในตัว (30 ครั้ง/วัน): ร่างข้อความติดตาม LINE สรุปบันทึกข้ามภาษา และสรุปภาพรวมโชว์รูมรายวัน',
        'วงแหวนภารกิจติดตามลูกค้าประจำวัน และกระดาน Top 3 ประจำสัปดาห์ พร้อมส่งออกการ์ด PNG',
      ],
      pro: [
        'ครบทุกฟีเจอร์ของ Starter',
        'เพิ่มพนักงานขายได้ไม่จำกัดในพื้นที่ของโชว์รูม',
        'ผู้ช่วย AI 120 ครั้ง/วัน (มากกว่า Starter 4 เท่า)',
        'รับลีดอัตโนมัติผ่าน webhook ของ LINE Official Account (LINE OA)',
        'ทีมช่วยตั้งค่าและเริ่มใช้งานเป็นลำดับแรก พร้อมจัดสิทธิ์พนักงานและช่วยย้ายข้อมูล',
        'ให้คำปรึกษาในการเริ่มใช้งานหลายสาขา',
      ],
    },
    pilotCta: `เริ่มทดลองใช้ฟรี ${PILOT_DAYS} วัน`,
    pilotNote: 'ไม่ต้องใช้บัตรเครดิต ไม่มีการตัดเงินอัตโนมัติหรือค่าติดตั้ง',
    subscribeCta:'สมัครใช้งานเลย',checkoutTitle:'ยืนยันข้อมูลโชว์รูมก่อนชำระเงิน',checkoutIntro:'หลังชำระเงิน ระบบจะเปิดพื้นที่โชว์รูมให้ทันทีและส่งลิงก์เข้าสู่ระบบไปยังอีเมลผู้จัดการ',showroomNameLabel:'ชื่อโชว์รูม',showroomNamePlaceholder:'เช่น Bangkok EV Center',managerEmailLabel:'อีเมลผู้จัดการ (สำหรับรับลิงก์เข้าสู่ระบบ)',continueCheckout:'ไปหน้าชำระเงินปลอดภัย',checkoutLoading:'กำลังเปิดหน้าชำระเงิน…',checkoutError:'ยังไม่สามารถเปิดหน้าชำระเงินได้ในขณะนี้ กรุณาลองใหม่หรือเริ่มทดลองใช้ฟรี 30 วัน',checkoutSignedIn:'กำลังอัปเกรดโชว์รูมที่เข้าสู่ระบบอยู่: ',close:'ยกเลิก',
    assurances: [
      { id: 'pilot', title: `ทดลองใช้ฟรี ${PILOT_DAYS} วัน`, body: 'ทดลองใช้โดยไม่ต้องใช้บัตรเครดิต ไม่มีการตัดเงินอัตโนมัติหรือค่าติดตั้ง' },
      { id: 'payment', title: 'ชำระเงินและรับใบแจ้งหนี้ออนไลน์', body: 'ชำระค่าสมาชิกด้วยบัตรออนไลน์อย่างปลอดภัยผ่าน Paddle ผู้ขายที่รับผิดชอบธุรกรรม (Merchant of Record) ราคายังไม่รวมภาษีที่เกี่ยวข้อง โดย Paddle จะคำนวณตามประเทศผู้ซื้อและออกใบแจ้งหนี้และใบเสร็จอิเล็กทรอนิกส์' },
      { id: 'refund', title: `คืนเงินภายใน ${REFUND_WINDOW_DAYS} วันและยกเลิกได้ทุกเมื่อ`, body: `ขอคืนเงินเต็มจำนวนภายใน ${REFUND_WINDOW_DAYS} วันนับจากการชำระครั้งแรก ยกเลิกก่อนรอบถัดไปได้ และส่งออกข้อมูลได้ทุกเมื่อระหว่างที่พื้นที่ยังเปิดใช้งาน` },
    ],
    refundLink: 'นโยบายการคืนเงิน',
    termsLink: 'ข้อกำหนดการให้บริการ',
    tools: {
      title: 'เครื่องมือฟรีสำหรับโชว์รูม',
      body: 'เครื่องคำนวณและเทมเพลตสาธารณะสำหรับโชว์รูมใช้ฟรีตลอดไป (฿0) โดยไม่ต้องสมัครบัญชี',
      calculator: 'เครื่องคำนวณค่างวดรถ',
      guides: 'คู่มือโชว์รูม',
    },
    faqTitle: 'คำถามเกี่ยวกับราคา',
    linePrompt: 'มีคำถามเรื่องจำนวนพนักงานหรือแพ็กเกจรายปี? แชตถามเราทาง LINE ได้เลย',
    faq: [
      { question: 'คิดค่าบริการต่อโชว์รูมหรือต่อผู้ใช้?', answer: 'ทั้งสองแพ็กเกจคิดราคาต่อพื้นที่ทำงานของโชว์รูม แต่ละพื้นที่มีข้อมูลของตัวเอง ราคาที่แสดงครอบคลุมจำนวนพนักงานขายที่กำหนดในแพ็กเกจ' },
      { question: 'แพ็กเกจรายปีจ่ายอย่างไร?', answer: `ชำระล่วงหน้าครั้งเดียวสำหรับ 12 เดือน ในราคาเท่ากับค่าบริการรายเดือน ${ANNUAL_MONTHS_CHARGED} เดือน จึงประหยัดเท่ากับค่าบริการ ${ANNUAL_MONTHS_FREE} เดือน ราคาเฉลี่ยต่อเดือนใช้เพื่อเปรียบเทียบเท่านั้น` },
      { question: `ครบช่วงทดลองใช้ฟรี ${PILOT_DAYS} วันแล้วจะเกิดอะไรขึ้น?`, answer: 'การทดลองใช้จะสิ้นสุดโดยไม่มีการต่ออายุหรือเรียกเก็บเงินอัตโนมัติ หากต้องการใช้ต่อ ให้เลือกสมัครแพ็กเกจแบบชำระเงิน หรือขอส่งออกข้อมูลก่อนปิดพื้นที่ใช้งาน' },
      { question: 'ชำระเงินและรับใบเสร็จอย่างไร?', answer: 'ชำระค่าสมาชิกด้วยบัตรออนไลน์อย่างปลอดภัยผ่าน Paddle ในฐานะ Merchant of Record ราคายังไม่รวมภาษีที่เกี่ยวข้อง (เช่น VAT 7% ในประเทศไทย) Paddle จะคำนวณและเพิ่มภาษีตอนชำระเงินตามประเทศผู้ซื้อ พร้อมออกใบแจ้งหนี้และใบเสร็จอิเล็กทรอนิกส์' },
      { question: 'ขอคืนเงินและยกเลิกสมาชิกได้อย่างไร?', answer: `ขอคืนเงินเต็มจำนวนได้ภายใน ${REFUND_WINDOW_DAYS} วันปฏิทินนับจากการชำระครั้งแรกของแพ็กเกจรายเดือนหรือรายปี ยกเลิกก่อนวันต่ออายุเพื่อหยุดการเรียกเก็บครั้งถัดไปและใช้งานได้จนสิ้นสุดรอบที่ชำระแล้ว` },
      { question: 'อัปเกรดจาก Starter เป็น Pro แล้วข้อมูลจะเป็นอย่างไร?', answer: 'ติดต่อทีม MCar Lead เพื่อเปลี่ยนแพ็กเกจและใช้พื้นที่ทำงานเดิมต่อได้ ข้อมูลลูกค้าและลีดเป็นของโชว์รูม ผู้จัดการส่งออกข้อมูลได้ระหว่างที่พื้นที่ยังเปิดใช้งาน เครื่องมือครอบคลุมงานลีด การติดตาม และนัดทดลองขับ ส่วนสต็อกรถและงาน DMS หรือ ERP จัดการในระบบเดิมของโชว์รูม การเชื่อมต่อ LINE OA เป็นทางเลือกและระบบไม่อ่านข้อความ LINE ส่วนตัว' },
    ],
  },
  en: {
    eyebrow: 'MCar Lead plans',
    title: 'CRM pricing for car showrooms',
    heroTitle: 'Try free for 30 days, no card required—pick a plan later',
    intro: 'Assign leads, follow up with buyers, and book test drives in one workspace. Pick a plan by sales team size.',
    selectionGuide: 'Up to 5 salespeople: Starter / More than 5, or want automatic LINE OA lead capture: Pro',
    billingLabel: 'Billing period',
    billing: { monthly: 'Monthly', annual: `Annual · ${ANNUAL_MONTHS_FREE} months free` },
    perShowroom: { monthly: '/ showroom / month', annual: '/ showroom / year' },
    taxNote: 'Excludes applicable taxes (such as 7% VAT in Thailand), calculated by Paddle at checkout.',
    annualHint: (price) => `Annual ${price} (save ${ANNUAL_MONTHS_FREE} months)`,
    monthlyEquivalent: (price) => `Equivalent to ${price} / mo`,
    annualSavings: (price) => `Save ${price} per year`,
    recommended: 'Recommended',
    features: {
      starter: (maxSalesStaff) => [
        'One dedicated, isolated showroom workspace',
        `Up to ${maxSalesStaff} active salespeople and a manager dashboard`,
        'Instant Thai, English, and Simplified Chinese switching on shared leads',
        'Lead inbox, one-click assignment, mobile follow-ups, and test-drive booking',
        'Manual lead entry, CSV export, and guided onboarding',
        'Built-in AI Copilot (30 generations/day): LINE follow-up drafts, translated summaries, and daily showroom briefings',
        'Sales daily follow-up ring and weekly showroom Top 3 board with PNG share cards',
      ],
      pro: [
        'Everything in Starter',
        'Unlimited salespeople in your showroom workspace',
        'AI Copilot: 120 generations/day (4x Starter)',
        'Automatic lead intake via a LINE Official Account (LINE OA) webhook',
        'Priority onboarding, staff role setup, and migration support',
        'Multi-branch rollout consultation',
      ],
    },
    pilotCta: `Start ${PILOT_DAYS}-day free pilot`,
    pilotNote: 'No credit card required. There’s no automatic charge or setup fee.',
    subscribeCta:'Subscribe now',checkoutTitle:'Confirm showroom details to subscribe',checkoutIntro:'After payment, your isolated showroom workspace is created automatically and a sign-in link is emailed to the manager.',showroomNameLabel:'Showroom name',showroomNamePlaceholder:'e.g. Bangkok EV Center',managerEmailLabel:'Manager email (for workspace sign-in)',continueCheckout:'Continue to checkout',checkoutLoading:'Opening checkout…',checkoutError:'Unable to open checkout right now. Please try again or start the 30-day free pilot.',checkoutSignedIn:'Upgrading your signed-in showroom: ',close:'Cancel',
    assurances: [
      { id: 'pilot', title: `${PILOT_DAYS}-day free pilot`, body: 'Try the CRM without a credit card. There’s no automatic charge or setup fee.' },
      { id: 'payment', title: 'Online payment and invoicing', body: 'Paddle securely processes online card payments as Merchant of Record, calculates applicable taxes based on the buyer’s country at checkout, and issues electronic invoices and receipts.' },
      { id: 'refund', title: `${REFUND_WINDOW_DAYS}-day refund and flexible cancellation`, body: `Request a full refund within ${REFUND_WINDOW_DAYS} days of your first paid charge. Cancel before your next billing cycle and export data anytime while your workspace is active.` },
    ],
    refundLink: 'Refund Policy',
    termsLink: 'Terms of Service',
    tools: {
      title: 'Free showroom tools',
      body: 'All public showroom calculators and templates stay free forever (฿0), with no account required.',
      calculator: 'Car loan calculator',
      guides: 'Showroom guides',
    },
    faqTitle: 'Pricing questions',
    linePrompt: 'Questions about team seats, annual billing, or invoices? Chat with us on LINE',
    faq: [
      { question: 'Is pricing per showroom or per salesperson?', answer: 'Both plans are billed per showroom workspace. Each showroom has its own isolated workspace. The published price covers the number of active salespeople included in your plan.' },
      { question: 'How does annual billing work?', answer: `You pay upfront for 12 months at the cost of ${ANNUAL_MONTHS_CHARGED} monthly payments, saving the cost of ${ANNUAL_MONTHS_FREE} months. The monthly equivalent is shown for comparison.` },
      { question: `What happens when the ${PILOT_DAYS}-day pilot ends?`, answer: 'The pilot ends without an automatic renewal or charge. To keep using the CRM, choose a paid subscription. You can also request an export before closing the workspace.' },
      { question: 'How do I pay and get a receipt?', answer: 'Paddle securely processes online subscription card payments as Merchant of Record and provides electronic invoices and receipts. Listed prices exclude applicable taxes (such as 7% VAT in Thailand), which Paddle calculates and adds at checkout based on your country.' },
      { question: 'How do refunds and cancellation work?', answer: `Request a full refund within ${REFUND_WINDOW_DAYS} calendar days of your first paid monthly or annual charge. Cancel anytime before renewal to stop future charges and keep access through the current paid period.` },
      { question: 'Can I upgrade from Starter to Pro and keep my data?', answer: 'Contact MCar Lead to upgrade in your existing workspace. Your showroom owns its customer records and managers can export them while the workspace is active. Use MCar Lead for leads, follow-ups, and test drives, and keep inventory, DMS, and ERP records in your existing systems. The LINE OA connection is optional and never reads personal LINE chats.' },
    ],
  },
  zh: {
    eyebrow: 'MCar Lead 订阅方案',
    title: '汽车门店 CRM 定价',
    heroTitle: '免费试用 30 天，无需绑卡，用完再选方案',
    intro: '在同一个工作区分配线索、跟进客户并预约试驾，按销售团队人数选择方案。',
    selectionGuide: '5 名及以下销售选 Starter / 超过 5 名，或需要 LINE OA 自动收线索选 Pro',
    billingLabel: '计费周期',
    billing: { monthly: '月付', annual: `年付 · 买 ${ANNUAL_MONTHS_CHARGED} 送 ${ANNUAL_MONTHS_FREE}` },
    perShowroom: { monthly: '/ 门店 / 月', annual: '/ 门店 / 年' },
    taxNote: '价格不含税（泰国 7% VAT），结账时由 Paddle 自动计算。',
    annualHint: (price) => `年付 ${price}（省 ${ANNUAL_MONTHS_FREE} 个月）`,
    monthlyEquivalent: (price) => `折合 ${price} / 月`,
    annualSavings: (price) => `每年节省 ${price}`,
    recommended: '推荐',
    features: {
      starter: (maxSalesStaff) => [
        '一个独立门店工作区，数据单独存放',
        `最多 ${maxSalesStaff} 名在用销售人员，含店长看板`,
        '共享同一批线索，随时切换泰语、英语和简体中文界面',
        '线索收件箱、一键分配、手机跟进与试驾预约',
        '手动录入线索、导出 CSV 和上手指导',
        '内置 AI 助手（每日 30 次额度）：LINE 跟进话术草稿、跨语种进展摘要与每日门店简报',
        '销售每日跟进闭环与本周门店 Top 3 荣誉榜，支持导出 PNG 战报图',
      ],
      pro: [
        '包含 Starter 全部功能',
        '门店工作区内销售人员数量不限',
        'AI 助手额度 120 次/天（Starter 的 4 倍）',
        '通过 LINE 官方账号（LINE OA）Webhook 自动接收线索',
        '优先协助上手，支持员工权限配置和数据迁移',
        '多门店上线咨询',
      ],
    },
    pilotCta: `开始 ${PILOT_DAYS} 天免费试用`,
    pilotNote: '无需信用卡，到期不会自动扣费，免开通费。',
    subscribeCta:'直接付费订阅',checkoutTitle:'确认门店信息并前往付款',checkoutIntro:'付款成功后系统将自动开通独立门店空间，并发送免密登录链接至店长邮箱。',showroomNameLabel:'门店名称',showroomNamePlaceholder:'例如：Bangkok EV Center',managerEmailLabel:'店长邮箱（用于接收登录链接）',continueCheckout:'前往安全结账',checkoutLoading:'正在打开安全结账…',checkoutError:'暂时无法加载在线结账，请稍后重试或先开启 30 天免费试用。',checkoutSignedIn:'将为当前登录门店直接升级：',close:'取消',
    assurances: [
      { id: 'pilot', title: `${PILOT_DAYS} 天免费试用`, body: '试用无需信用卡，到期不会自动扣费，免开通费。' },
      { id: 'payment', title: '在线付款与电子账单', body: '订阅通过 Paddle 安全处理在线银行卡付款。Paddle 作为名义商户（Merchant of Record），按买家所在国家在结账时计算适用税费，并提供电子发票和收据。' },
      { id: 'refund', title: `${REFUND_WINDOW_DAYS} 天退款，可随时取消`, body: `首次付款后 ${REFUND_WINDOW_DAYS} 天内可申请全额退款。在下一计费周期前可取消订阅，工作区开放期间可随时导出数据。` },
    ],
    refundLink: '退款政策',
    termsLink: '服务条款',
    tools: {
      title: '免费门店工具',
      body: '公开的门店计算器和合规模板永久免费（฿0），无需注册账号。',
      calculator: '车贷月供计算器',
      guides: '门店实用指南',
    },
    faqTitle: '定价常见问题',
    linePrompt: '对团队人数、年付或开票有疑问？直接加 LINE 问我们',
    faq: [
      { question: '按门店还是按销售人数收费？', answer: '两个方案均按门店工作区收费。每家门店使用独立工作区，所示价格已涵盖方案规定的销售人员名额。' },
      { question: '年付如何扣款？', answer: `一次付清 12 个月，费用相当于 ${ANNUAL_MONTHS_CHARGED} 个月的月付金额，可省下 ${ANNUAL_MONTHS_FREE} 个月费用。页面所示折合月价仅供比较。` },
      { question: `${PILOT_DAYS} 天试用结束后会怎样？`, answer: '试用到期后不会自动续订或扣款。需要继续使用时，可主动选择付费方案。也可以在关闭工作区前申请导出数据。' },
      { question: '如何付款并取得收据？', answer: 'Paddle 作为名义商户（Merchant of Record），安全处理订阅的在线银行卡付款，并提供电子发票和收据。页面标价不含适用税费（泰国为 7% VAT），结账时由 Paddle 按买家所在国家自动计算并外加。' },
      { question: '如何申请退款或取消订阅？', answer: `月付和年付均可在首次付款后 ${REFUND_WINDOW_DAYS} 个自然日内申请全额退款。在续费日前可随时取消，取消后仍可用到当前已付费周期结束。` },
      { question: '从 Starter 升级到 Pro 可以保留数据吗？', answer: '联系 MCar Lead 即可在现有工作区升级。客户记录归门店所有，店长可在工作区开放期间导出。MCar Lead 用于分配线索、跟进和预约试驾，库存、DMS 和 ERP 记录仍由门店原有系统管理。LINE OA 可按需接入，系统不会读取个人 LINE 聊天。' },
    ],
  },
};
