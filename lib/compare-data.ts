import type { Locale } from './types';

export type CompareSlug =
  | 'excel-line-vs-mcar-lead'
  | 'hubspot-vs-mcar-lead'
  | 'zoho-crm-vs-mcar-lead'
  | 'kommo-vs-mcar-lead';

export type CompareRow = {
  dimension: Record<Locale, string>;
  mcarLead: Record<Locale, string>;
  alternative: Record<Locale, string>;
};

export type CompareFaq = {
  q: Record<Locale, string>;
  a: Record<Locale, string>;
};

export type CompareEntry = {
  slug: CompareSlug;
  competitorName: Record<Locale, string>;
  updatedAt: string;
  title: Record<Locale, string>;
  metaDescription: Record<Locale, string>;
  eyebrow: Record<Locale, string>;
  h1: Record<Locale, string>;
  tldr: Record<Locale, string>;
  cardSummary: Record<Locale, string>;
  rows: CompareRow[];
  chooseMcar: Record<Locale, string[]>;
  chooseAlternative: Record<Locale, string[]>;
  migrationNote: Record<Locale, string>;
  faqs: CompareFaq[];
};

export const compareHubCopy: Record<Locale, {
  title: string;
  description: string;
  eyebrow: string;
  h1: string;
  intro: string;
  cardCta: string;
  asOfLabel: string;
  backToHub: string;
  tableFeature: string;
  tableMcar: string;
  bestForMcar: string;
  bestForAlt: string;
  migrationTitle: string;
  faqTitle: string;
  relatedTitle: string;
  ctaTitle: string;
  ctaBody: string;
  ctaPrimary: string;
  ctaSecondary: string;
}> = {
  th: {
    title: 'เปรียบเทียบ MCar Lead กับทางเลือกอื่นสำหรับโชว์รูมรถในไทย',
    description: 'เปรียบเทียบ MCar Lead กับ Excel + LINE, HubSpot CRM, Zoho CRM และ Kommo อย่างตรงไปตรงมา สำหรับเต็นท์รถมือสองและโชว์รูมรถไฟฟ้าในไทย',
    eyebrow: 'คู่มือเปรียบเทียบ CRM โชว์รูมรถไทย',
    h1: 'เปรียบเทียบ MCar Lead กับวิธีจัดการลีดแบบอื่นสำหรับเต็นท์รถและโชว์รูมไทย',
    intro: 'แต่ละโชว์รูมมีขนาดทีมและขั้นตอนต่างกัน เราสรุปข้อดี-ข้อจำกัดของแต่ละทางเลือกแบบตรงไปตรงมา (อัปเดต ธ.ค. 2026) เพื่อช่วยให้ผู้จัดการเลือกเครื่องมือที่เหมาะกับทีมขายจริง',
    cardCta: 'อ่านตารางเปรียบเทียบฉบับเต็ม',
    asOfLabel: 'ข้อมูลเปรียบเทียบ ณ',
    backToHub: 'ดูหน้าเปรียบเทียบทั้งหมด',
    tableFeature: 'หัวข้อเปรียบเทียบ',
    tableMcar: 'MCar Lead',
    bestForMcar: 'เหมาะจะเลือก MCar Lead เมื่อไหร่?',
    bestForAlt: 'เหมาะจะเลือกทางเลือกนี้มากกว่าเมื่อไหร่?',
    migrationTitle: 'การเริ่มต้นใช้งานและย้ายข้อมูล',
    faqTitle: 'คำถามที่พบบ่อย',
    relatedTitle: 'เปรียบเทียบกับทางเลือกอื่น',
    ctaTitle: 'อยากลองเช็กว่าเหมาะกับทีมขายของคุณไหม?',
    ctaBody: 'ทดลองใช้ MCar Lead ฟรี 30 วันแบบแยกพื้นที่โชว์รูมเฉพาะร้าน ไม่ต้องผูกบัตรเครดิต หรือลองใช้เครื่องมือคำนวณค่างวดรวม VAT 7% ฟรีได้ทันที',
    ctaPrimary: 'ดูตัวอย่างและขอทดลองฟรี 30 วัน',
    ctaSecondary: 'ลองเครื่องมือคำนวณค่างวดฟรี',
  },
  en: {
    title: 'Compare MCar Lead vs Alternatives for Car Dealerships in Thailand',
    description: 'Honest, side-by-side comparisons of MCar Lead vs Excel + LINE, HubSpot CRM, Zoho CRM, and Kommo for Thai used-car dealers and EV showrooms.',
    eyebrow: 'Thailand Dealership CRM Comparisons',
    h1: 'How MCar Lead compares to common CRM options for Thai car dealerships',
    intro: 'No single CRM fits every showroom. Below are straightforward, dated comparisons (as of Dec 2026) showing where MCar Lead fits best and when another tool is the smarter choice.',
    cardCta: 'Read full comparison',
    asOfLabel: 'Comparison reviewed',
    backToHub: 'All comparisons',
    tableFeature: 'Dimension',
    tableMcar: 'MCar Lead',
    bestForMcar: 'When MCar Lead is the better fit',
    bestForAlt: 'When the alternative is the better fit',
    migrationTitle: 'Getting started & switching',
    faqTitle: 'Frequently asked questions',
    relatedTitle: 'More comparisons',
    ctaTitle: 'See how MCar Lead works on a real showroom workflow',
    ctaBody: 'Start a free 30-day dedicated showroom pilot with no credit card required, or use our free Thailand flat-rate + 7% VAT quote card calculator right now.',
    ctaPrimary: 'View live preview & 30-day free pilot',
    ctaSecondary: 'Try free loan quote calculator',
  },
  zh: {
    title: '泰国车行 CRM 对比：MCar Lead vs Excel/LINE、HubSpot、Zoho、Kommo',
    description: '客观对比 MCar Lead 与 Excel + LINE、HubSpot CRM、Zoho CRM、Kommo 在泰国二手车行与新能源展厅场景下的优缺点与适用边界。',
    eyebrow: '泰国车行线索管理工具对比',
    h1: 'MCar Lead 与泰国车行常见线索管理方案对比',
    intro: '不同规模的展厅适合不同的工具。下面按 2026 年 12 月最新现状，诚实对比 4 种泰国车行最常用的方案，写清各自适合什么团队、不适合什么团队。',
    cardCta: '查看完整对比表',
    asOfLabel: '信息核对日期',
    backToHub: '查看全部对比',
    tableFeature: '对比维度',
    tableMcar: 'MCar Lead',
    bestForMcar: '什么情况更适合选 MCar Lead？',
    bestForAlt: '什么情况更适合选对方方案？',
    migrationTitle: '如何从现有方式平稳切换',
    faqTitle: '常见问题',
    relatedTitle: '其他方案对比',
    ctaTitle: '想先看一套中泰英三语展厅后台长什么样？',
    ctaBody: '可申请 30 天免费独立门店试用（免信用卡），或直接免注册试用泰国平息+7% VAT 三语报价图计算器。',
    ctaPrimary: '查看实机预览与 30 天免费试用',
    ctaSecondary: '试用免费分期报价图工具',
  },
};

export const compareEntries: CompareEntry[] = [
  {
    slug: 'excel-line-vs-mcar-lead',
    competitorName: {
      th: 'Excel / Google Sheets + แชต LINE',
      en: 'Excel / Google Sheets + LINE Chat',
      zh: 'Excel 表格 + LINE 聊天群',
    },
    updatedAt: '2026-12-11',
    title: {
      th: 'Excel + LINE vs MCar Lead สำหรับเต็นท์รถมือสองในไทย',
      en: 'Excel + LINE Chat vs MCar Lead for Thai Car Dealerships',
      zh: 'Excel 表格 + LINE 群 vs MCar Lead：泰国车行该何时升级 CRM？',
    },
    metaDescription: {
      th: 'เปรียบเทียบการจดลีดด้วย Excel และแชต LINE กับ MCar Lead สำหรับเต็นท์รถมือสองไทย ดูจุดที่ตารางเริ่มหลุดและวิธีแยกสิทธิ์ฝ่ายขาย',
      en: 'Compare tracking car buyer inquiries in Excel and LINE chat vs MCar Lead. Learn when spreadsheets work well and when Thai dealerships lose deals to missed follow-ups.',
      zh: '对比用 Excel + LINE 群管线索与 MCar Lead 三语车行 CRM 的差异：拆解交班漏单、跨语沟通与销售权限隔离问题。',
    },
    eyebrow: {
      th: 'Excel + LINE เทียบกับ MCar Lead',
      en: 'Spreadsheets + LINE vs MCar Lead',
      zh: '表格+微信/LINE 群 vs 专业车行 CRM',
    },
    h1: {
      th: 'Excel + LINE vs MCar Lead: เต็นท์รถควรเลิกจดตารางเมื่อไหร่?',
      en: 'Excel & LINE Chat vs MCar Lead for Car Dealerships in Thailand',
      zh: 'Excel + LINE 聊天群 vs MCar Lead：泰国车行什么时候该换 CRM？',
    },
    cardSummary: {
      th: 'เทียบการติดตามลีด สิทธิ์เข้าถึงข้อมูล และขั้นตอนออกใบเสนอราคา',
      en: 'Compare lead follow-ups, data access and quoting across the two workflows.',
      zh: '对比两种方案的线索跟进、数据权限与报价流程。',
    },
    tldr: {
      th: 'Excel และกลุ่ม LINE ใช้ได้ดีและฟรีสำหรับร้านขนาดเล็กที่มีเซลส์ 1–2 คน แต่เมื่อมีลีดเกิน 25–30 ราย/สัปดาห์ หรือมีทีมขายหลายคน ปัญหาลีดค้างไม่มีคนรับ เซลส์เห็นเบอร์ลูกค้าของคนอื่น และสลับภาษาไทย-จีนไม่ทันจะเริ่มทำให้เสียยอดขาย MCar Lead แก้จุดนี้ด้วยการมอบหมายงานรายคน แยกสิทธิ์เซลส์ และสลับ 3 ภาษาบนข้อมูลชุดเดียวกัน',
      en: 'Excel and LINE groups are free and fast for solo traders or 1–2 person lots handling under 20 inquiries a week. Once a showroom runs multiple shifts or 3+ salespeople, shared sheets expose customer phone numbers to everyone and hide overdue follow-ups. MCar Lead enforces one-owner lead assignment, strict rep isolation, and instant Thai/English/Chinese views on the same record.',
      zh: '如果车行只有 1–2 个人、每周询价不到 20 条，免费 Excel 表格配 LINE 群完全够用。但只要销售超过 3 人或中泰双语交接，共享表就会出现客户电话全员可见、换班不知谁跟进、试驾忘确认等漏单问题。MCar Lead 用单负责人认领、销售数据隔离和中泰英同库切换，专门解决这一阶段的管理断层。',
    },
    rows: [
      {
        dimension: { th: 'การแยกสิทธิ์ข้อมูลลูกค้า (PDPA)', en: 'Salesperson data isolation', zh: '销售数据隔离与客户隐私' },
        mcarLead: { th: 'เซลส์เห็นเฉพาะลีดที่ได้รับมอบหมาย ผู้จัดการเห็นภาพรวมทั้งร้าน', en: 'Each salesperson sees only their assigned leads; manager sees full pipeline', zh: '销售仅可见自己名下客户，店长查看全店进度，防飞单泄密' },
        alternative: { th: 'ทุกคนที่เปิดไฟล์ Excel หรืออยู่ในกลุ่ม LINE เห็นรายชื่อและเบอร์ลูกค้าทั้งหมด', en: 'Anyone with sheet or group access can view and copy the entire lead list', zh: '表内和群内所有人都可看到全部客户电话与报价记录' },
      },
      {
        dimension: { th: 'การติดตามนัดและคิวทดลองขับ', en: 'Follow-up & test-drive tracking', zh: '跟进提醒与试驾排期' },
        mcarLead: { th: 'แยกสถานะรอกดรับงาน ถึงเวลาติดตาม และนัดทดลองขับชัดเจนบนมือถือ', en: 'Built-in stages for unassigned, due follow-ups, and scheduled test drives on mobile', zh: '内置待接单、到期回访、试驾预约状态，手机打开直接看清单' },
        alternative: { th: 'ต้องเลื่อนแชตย้อนหลังหรือไล่กรองคอลัมน์ในชีตเอง มักตกหล่นช่วงวันหยุด', en: 'Requires manually scrolling chat threads and filtering spreadsheet rows', zh: '需要翻聊天记录或手动筛选日期，轮休交班极易漏跟' },
      },
      {
        dimension: { th: 'การทำงานร่วมกันข้ามภาษา (ไทย/EN/จีน)', en: 'Bilingual / trilingual teamwork', zh: '中泰英跨语言协作' },
        mcarLead: { th: 'ผู้จัดการดูภาษาจีนหรืออังกฤษ เซลส์ไทยกดอัปเดตเป็นภาษาไทยบนเคสเดียวกัน', en: 'Managers view Chinese or English while Thai staff work in Thai on one shared record', zh: '中国老板看中文后台、泰国销售看泰文界面，同一条线索实时同步' },
        alternative: { th: 'ต้องแปลหัวตารางเองและส่งภาพแคปหน้าจอสลับไปมาในแชต', en: 'Manual translation of notes and screenshots back and forth in chat', zh: '需要把聊天截图丢进翻译软件，沟通成本高且易失真' },
      },
      {
        dimension: { th: 'เครื่องมือช่วยขายรถไทย', en: 'Thailand dealership quoting tools', zh: '泰国车行配套工具' },
        mcarLead: { th: 'มีเครื่องมือคำนวณค่างวด Flat Rate + VAT 7% พร้อมรูป PNG, ค่าโอน และ PDPA ฟรี', en: 'Includes free Thai flat-rate + 7% VAT PNG quote cards, DLT transfer & margin calculators', zh: '内置免费泰国平息+7% VAT 三语报价图、过户费、毛利与 PDPA 模板' },
        alternative: { th: 'ต้องผูกสูตร Excel เองและแคปหน้าจอส่งลูกค้า', en: 'Must maintain manual spreadsheet formulas and crop screenshots', zh: '需手工维护公式并截图发客户，样式杂乱且易算错税口径' },
      },
      {
        dimension: { th: 'ต้นทุนเริ่มต้น', en: 'Upfront cost', zh: '初期成本' },
        mcarLead: { th: 'เครื่องมือคำนวณฟรีตลอดชีพ + ทดลองใช้ CRM โชว์รูมฟรี 30 วัน', en: 'Free calculators forever + 30-day free showroom pilot (no card)', zh: '6 个工具永久免费 + 30 天免费独立门店试用' },
        alternative: { th: 'ฟรี (Google Sheets / LINE ส่วนตัว)', en: 'Free (Google Sheets / personal LINE)', zh: '免费（仅隐性人力与漏单成本）' },
      },
    ],
    chooseMcar: {
      th: [
        'มีเซลส์ตั้งแต่ 3 คนขึ้นไป หรือมีหลายสาขาและต้องการแบ่งลีดให้ชัดเจน',
        'เจ้าของร้านหรือผู้จัดการใช้ภาษาจีน/อังกฤษ แต่ทีมขายใช้ภาษาไทย',
        'ต้องการป้องกันลูกค้าหลุดมือและป้องกันการนำฐานลูกค้าออกนอกร้านเมื่อพนักงานลาออก',
      ],
      en: [
        'Your showroom has 3+ salespeople and inquiries arrive across LINE, Facebook, and walk-ins.',
        'Owners or managers prefer Chinese or English while frontline sales reps work in Thai.',
        'You want to stop reps from seeing each other’s customer phone numbers and prevent handover gaps.',
      ],
      zh: [
        '展厅有 3 名以上销售，每天来自 LINE / Facebook / 到店的询价超过 10 条。',
        '中国老板或英文经理需要实时看懂泰国销售每天到底跟进了哪些车、约了几个试驾。',
        '希望销售离职带不走全店客户表，做到按人隔离数据。',
      ],
    },
    chooseAlternative: {
      th: [
        'คุณขายรถด้วยตัวเองคนเดียวหรือมีทีม 1–2 คน และมีลีดไม่เกิน 15–20 รายต่อสัปดาห์',
        'ยังต้องการทดลองจัดระเบียบข้อมูลเบื้องต้นก่อน — สามารถดาวน์โหลดไฟล์ CSV 3 ภาษาฟรีจากหน้าเครื่องคำนวณของเราไปเริ่มได้เลย',
      ],
      en: [
        'You operate solo or as a 2-person lot handling under 15–20 inquiries per week.',
        'You just want a cleaner spreadsheet first—download our free UTF-8 trilingual CSV tracker from the missed-lead calculator page.',
      ],
      zh: [
        '目前是个人买手或 1–2 人小店，每周咨询不到 15–20 条，靠聊天和表格完全顾得过来。',
        '如果想先把表格跑顺，也可以直接从我们的开源包免费下载中泰英三语 CSV 线索模板先用一周。',
      ],
    },
    migrationNote: {
      th: 'ไม่ต้องทิ้ง LINE เดิม — ทีมขายยังคงแชตคุยกับลูกค้าผ่าน LINE ตามปกติ แล้วบันทึกเฉพาะสถานะ นัดติดตาม และคิวทดลองขับลงใน MCar Lead บนเบราว์เซอร์มือถือ ใช้เวลาตั้งค่าไม่ถึง 15 นาที',
      en: 'You do not replace LINE—sales reps keep chatting with buyers on LINE as usual and log ownership, quotes, and test-drive dates in MCar Lead via mobile browser. Setup takes under 15 minutes.',
      zh: '无需放弃现有 LINE——泰国销售照常在 LINE 回复客户，只需把客户意向、报价和试驾时间记入手机网页端 MCar Lead，15 分钟即可完成切换。',
    },
    faqs: [
      {
        q: { th: 'ทีมขายต้องโหลดแอปใหม่ไหม?', en: 'Do salespeople need to install an app?', zh: '泰国销售需要下载安装新 App 吗？' },
        a: { th: 'ไม่ต้องโหลดแอปครับ ใช้งานผ่านเบราว์เซอร์บนมือถือ iOS และ Android ได้ทันที', en: 'No. MCar Lead runs directly in mobile and desktop browsers on iOS and Android.', zh: '不需要，iOS 和安卓手机浏览器打开网页就能直接用。' },
      },
      {
        q: { th: 'ถ้ายังอยากเริ่มจากไฟล์ตารางฟรีทำได้ไหม?', en: 'Can I start with a free spreadsheet template first?', zh: '如果我想先用免费表格试跑一周可以吗？' },
        a: { th: 'ได้ครับ เรามีไฟล์ CSV 3 ภาษาฟรีให้ดาวน์โหลดที่หน้า /calculator และมีเครื่องมือคำนวณค่างวดฟรีที่ /loan-calculator', en: 'Yes—grab our free trilingual CSV template on /calculator or our MIT GitHub repo before deciding on a pilot.', zh: '完全可以，在 /calculator 或我们的 GitHub 开源仓库可直接免费下载中泰英三语 CSV 模板。' },
      },
    ],
  },
  {
    slug: 'hubspot-vs-mcar-lead',
    competitorName: { th: 'HubSpot CRM', en: 'HubSpot CRM', zh: 'HubSpot CRM' },
    updatedAt: '2026-12-11',
    title: {
      th: 'HubSpot CRM vs MCar Lead สำหรับโชว์รูมรถและเต็นท์รถในไทย',
      en: 'HubSpot CRM vs MCar Lead for Car Dealerships in Thailand',
      zh: 'HubSpot CRM vs MCar Lead：泰国车行选通用大牌还是垂直三语工具？',
    },
    metaDescription: {
      th: 'เปรียบเทียบ HubSpot CRM กับ MCar Lead สำหรับธุรกิจขายรถในไทย ทั้งความง่ายในการใช้งานบนมือถือ ภาษาไทย/จีน และเครื่องมือคำนวณค่างวด VAT 7%',
      en: 'Honest comparison of HubSpot CRM vs MCar Lead for used-car dealers and EV showrooms in Thailand: setup effort, Thai/Chinese UI, mobile sales workflow, and auto finance tools.',
      zh: '客观对比 HubSpot CRM 与 MCar Lead 在泰国车行落地的真实差异：上手门槛、泰中英界面、移动端销售接受度与车贷报价工具。',
    },
    eyebrow: { th: 'HubSpot Alternative (โชว์รูมรถไทย)', en: 'HubSpot CRM vs MCar Lead', zh: 'HubSpot 替代方案对比' },
    h1: { th: 'HubSpot CRM vs MCar Lead: เลือกแบบไหนให้ทีมขายรถในไทยใช้จริง?', en: 'HubSpot CRM vs MCar Lead for Thailand Car Dealerships', zh: 'HubSpot CRM vs MCar Lead：泰国车行该怎么选？' },
    cardSummary: {
      th: 'เทียบระบบอัตโนมัติด้านการตลาดกับขั้นตอนขายและจัดไฟแนนซ์รถ',
      en: 'Compare marketing automation, showroom workflows and Thai car loan quoting.',
      zh: '对比营销自动化、展厅销售流程与泰国车贷报价功能。',
    },
    tldr: {
      th: 'HubSpot CRM เป็นแพลตฟอร์มการตลาดและ CRM ระดับโลกที่ครบเครื่องมากสำหรับทีมที่มีฝ่าย IT และเน้น Email Marketing อัตโนมัติ แต่สำหรับเต็นท์รถมือสองและโชว์รูมรถไทย หน้าจอของ HubSpot มักซับซ้อนเกินไปจนเซลส์ไม่ยอมกรอกข้อมูล และไม่มีเครื่องมือไฟแนนซ์รถไทยในตัว MCar Lead ตัดฟีเจอร์ที่ไม่จำเป็นออกให้เหลือเฉพาะงานรับลีด-ติดตาม-นัดทดลองขับ พร้อม 3 ภาษาไทย/อังกฤษ/จีน',
      en: 'HubSpot CRM is a mature global marketing and sales suite suited to companies with dedicated ops staff running email sequences and multi-channel automation. For used-car lots and EV showrooms in Thailand, general B2B fields often feel too heavy for floor salespeople and lack Thai hire-purchase VAT quoting. MCar Lead focuses strictly on showroom lead handoffs, test-drive tracking, and instant Thai/English/Chinese switching.',
      zh: 'HubSpot CRM 是非常成熟的全球化营销与销售套件，适合有专职运营/IT 团队、重度依赖邮件自动化和复杂报表的大公司。但放在泰国二手车行和展厅场景里，通用 B2B 字段对一线销售过于繁琐，且缺少泰国车贷 7% VAT 报价与中泰双语协同。MCar Lead 只保留车行真正每天用到的接单、跟进和试驾流程，让一线销售 5 分钟上手。',
    },
    rows: [
      {
        dimension: { th: 'ความเฉพาะทางสำหรับโชว์รูมรถไทย', en: 'Built for Thai auto showrooms', zh: '泰国车行场景贴合度' },
        mcarLead: { th: 'ออกแบบมาเพื่อเต็นท์รถและโชว์รูม EV ไทยโดยเฉพาะ (รุ่นรถ ค่างวด นัดทดลองขับ)', en: 'Purpose-built for Thai car showrooms (models, test drives, flat-rate + 7% VAT quotes)', zh: '专为泰国车行设计，开箱即用车型意向、试驾预约与平息+7% VAT 报价图' },
        alternative: { th: 'CRM ทั่วไปสำหรับทุกอุตสาหกรรม ต้องตั้งค่า Custom Properties และ Pipeline เอง', en: 'General-purpose CRM; dealership stages and vehicle fields require manual setup', zh: '通用跨行业 B2B CRM，需要自己新建车型字段、试驾流程与报表' },
      },
      {
        dimension: { th: 'ภาษาไทย / อังกฤษ / จีน ในระบบเดียว', en: 'Thai / English / Chinese UI', zh: '中泰英三语同库切换' },
        mcarLead: { th: 'สลับได้ทันที 3 ภาษา (ไทย/อังกฤษ/จีนตัวย่อ) บนหน้าจอของแต่ละคน', en: 'Built-in 1-click Thai, English, and Simplified Chinese UI per user', zh: '原生支持泰语/英语/简体中文一键切换，店长与泰国销售各看母语' },
        alternative: { th: 'รองรับหลายภาษาหลักทั่วโลก (ณ ธ.ค. 2026 หน้าเอกสารและปลั๊กอินส่วนใหญ่เน้นภาษาอังกฤษ)', en: 'Supports major global interface languages; setup docs and automotive add-ons are primarily English-centric (as of Dec 2026)', zh: '支持多国主流语言，但配置文档、模板与插件生态以英文 B2B 逻辑为主（截至 2026 年 12 月）' },
      },
      {
        dimension: { th: 'ความเร็วในการให้เซลส์ใช้งานจริง', en: 'Time to frontline adoption', zh: '一线销售上手速度' },
        mcarLead: { th: 'ใช้ผ่านมือถือได้ทันทีใน 15 นาที หน้าจอเรียบง่ายมีเฉพาะงานขายรถ', en: 'Under 15 minutes on mobile web; uncluttered role views for manager and sales', zh: '15 分钟开通即用，手机端界面极简，无多余营销菜单干扰' },
        alternative: { th: 'มีเมนูการตลาด อีเมล และออบเจกต์จำนวนมาก มักต้องมีผู้ดูแลอบรมทีม', en: 'Rich menu surface across marketing, deals, and tickets; typically requires admin onboarding', zh: '功能庞大，通常需要管理员裁剪权限与培训，否则销售容易弃用' },
      },
      {
        dimension: { th: 'ระบบ Automation & อีเมลการตลาดขั้นสูง', en: 'Marketing automation & ecosystem', zh: '营销自动化与第三方生态' },
        mcarLead: { th: 'เน้นความคล่องตัวของการติดตามลีดและนัดทดลองขับ ไม่มีระบบ Email Blast ขนาดใหญ่', en: 'Focused on lead handoff and test drives; no enterprise email marketing suite', zh: '专注线索流转与试驾成交，不提供重型邮件营销自动化' },
        alternative: { th: 'จุดแข็งระดับโลกด้าน Email Workflow, Landing Page, Ads Sync และ App Marketplace กว่า 1,000 แอป', en: 'Industry-leading email workflows, ad syncing, landing pages, and 1,000+ app integrations', zh: '拥有全球顶尖的邮件工作流、广告归因和上千个第三方应用集成' },
      },
    ],
    chooseMcar: {
      th: [
        'ต้องการระบบที่เซลส์รถในไทยเปิดมือถือใช้ได้ทันทีโดยไม่ต้องจ้างทีม IT ตั้งค่า',
        'เป็นโชว์รูมที่มีผู้บริหารชาวจีน/ต่างชาติทำงานร่วมกับทีมขายคนไทย',
        'อยากได้เครื่องมือสร้างใบเสนอราคาค่างวดรวม VAT 7% ส่งลูกค้าทาง LINE ในชุดเดียวกัน',
      ],
      en: [
        'You want Thai showroom salespeople adopting the CRM on day one without hiring an ops consultant.',
        'Your dealership mixes Chinese or English management with Thai-speaking sales reps.',
        'You want built-in Thailand flat-rate + 7% VAT quote cards and transfer-fee tools.',
      ],
      zh: [
        '你不想花几周配字段和培训，只想让泰国销售今天就能用手机把线索接起来。',
        '你的门店是中泰双语团队，需要老板看中文、销售看泰文。',
        '日常高频需要发泰国平息+7% VAT 报价图和算过户费。',
      ],
    },
    chooseAlternative: {
      th: [
        'เป็นกลุ่มดีลเลอร์ขนาดใหญ่ที่มีฝ่ายการตลาดและ IT เฉพาะทาง',
        'ต้องการเชื่อมระบบ ERP, Email Automation และแคมเปญโฆษณาหลายแบรนด์ในแพลตฟอร์มเดียว',
      ],
      en: [
        'Your company is a large multi-brand dealer group with dedicated marketing ops staff.',
        'You need advanced email automation, ad attribution, and enterprise marketplace integrations.',
      ],
      zh: [
        '你是大型多品牌 4S 集团，有专职 IT 和数字营销团队。',
        '需要打通复杂的邮件营销自动化、广告平台归因和大型 ERP 生态。',
      ],
    },
    migrationNote: {
      th: 'สามารถส่งออกรายชื่อลีดที่กำลังติดตามจาก HubSpot เป็น CSV แล้วเริ่มต้นพื้นที่ทดลองฟรี 30 วันบน MCar Lead โดยไม่กระทบฐานข้อมูลเดิม',
      en: 'Export active showroom leads from HubSpot as CSV and test MCar Lead in an isolated 30-day pilot workspace without touching your existing setup.',
      zh: '可从 HubSpot 导出活跃询价名单，在 MCar Lead 独立 30 天免费门店中并行试跑，不影响原系统。',
    },
    faqs: [
      {
        q: { th: 'HubSpot มีแพ็กเกจฟรี แล้วทำไมบางโชว์รูมยังเปลี่ยนมาใช้ MCar Lead?', en: 'HubSpot has a free tier—why do some Thai showrooms pick MCar Lead?', zh: 'HubSpot 也有免费版，为什么泰国中小车行还会选 MCar Lead？' },
        a: { th: 'เหตุผลหลักไม่ใช่แค่ราคา แต่คือ “เซลส์ยอมใช้จริงไหม” โชว์รูมรถมือสองต้องการหน้าจอมือถือที่กดรับงานและลงนัดทดลองขับได้ใน 2–3 คลิก พร้อมภาษาไทย/จีน และใบเสนอราคาค่างวดไทยครับ', en: 'Adoption on the showroom floor. Small and mid-size dealers often find general B2B CRMs too busy for sales reps on mobile, whereas MCar Lead mirrors exact car-sales handoffs in Thai, English, and Chinese.', zh: '核心原因是一线执行率。很多车行试过通用免费 CRM 后发现界面太复杂、销售不愿填；MCar Lead 把界面精简到只剩车行接单、回访、试驾和三语切换，真正能让销售天天用起来。' },
      },
    ],
  },
  {
    slug: 'zoho-crm-vs-mcar-lead',
    competitorName: { th: 'Zoho CRM', en: 'Zoho CRM', zh: 'Zoho CRM' },
    updatedAt: '2026-12-11',
    title: {
      th: 'Zoho CRM vs MCar Lead สำหรับเต็นท์รถมือสองและโชว์รูม EV ในไทย',
      en: 'Zoho CRM vs MCar Lead for Car Dealerships in Thailand',
      zh: 'Zoho CRM vs MCar Lead：泰国车行轻量线索管理对比',
    },
    metaDescription: {
      th: 'เทียบ Zoho CRM กับ MCar Lead ในงานขายรถไทย: การตั้งค่าเริ่มต้น การใช้งานบนมือถือ สิทธิ์ทีมขาย และเครื่องมือไฟแนนซ์รถมือสอง',
      en: 'Compare Zoho CRM vs MCar Lead for Thai car dealerships: customization depth vs zero-config showroom workflow, trilingual Thai/EN/ZH support, and free Thai finance calculators.',
      zh: '对比 Zoho CRM 与 MCar Lead：深度自定义企业套件 vs 开箱即用的泰国中泰英三语车行线索与试驾管理。',
    },
    eyebrow: { th: 'Zoho CRM Alternative (โชว์รูมรถไทย)', en: 'Zoho CRM vs MCar Lead', zh: 'Zoho CRM 替代方案对比' },
    h1: { th: 'Zoho CRM vs MCar Lead: เปรียบเทียบความคุ้มค่าและความง่ายสำหรับทีมขายรถไทย', en: 'Zoho CRM vs MCar Lead for Thailand Car Dealerships', zh: 'Zoho CRM vs MCar Lead：泰国车行怎么选更省心？' },
    cardSummary: {
      th: 'เทียบความยืดหยุ่นในการตั้งค่า CRM กับความง่ายในการเริ่มใช้งานของทีมขาย',
      en: 'Compare CRM customization, setup and day-to-day work for your sales team.',
      zh: '对比 CRM 自定义能力、配置成本与一线销售的日常操作。',
    },
    tldr: {
      th: 'Zoho CRM โดดเด่นมากเรื่องความยืดหยุ่นและชุดแอปสำนักงาน (บัญชี อีเมล เอกสาร) ที่ปรับแต่งได้ละเอียด เหมาะกับองค์กรที่มีแอดมินคอยดูแลระบบ ส่วน MCar Lead เหมาะกับโชว์รูมรถในไทยที่ต้องการเปิดใช้งานทันทีโดยไม่ต้องตั้งค่าโมดูลเอง พร้อมแยกสิทธิ์เซลส์ ภาษาไทย/อังกฤษ/จีน และชุดเครื่องมือคำนวณค่างวดรถไทยฟรี',
      en: 'Zoho CRM offers broad customizability and tight links across the Zoho suite (Books, Mail, Desk) when you have an admin to configure modules and rules. MCar Lead is built for Thai dealerships that want zero-config lead assignment, strict rep isolation, trilingual Thai/English/Chinese screens, and Thailand vehicle finance tools out of the box.',
      zh: 'Zoho CRM 的优势在于高性价比的企业级可定制能力和完整的 Zoho 办公全家桶（财务、邮箱、工单），适合有专人做模块配置的团队。MCar Lead 则为不想折腾配置的泰国车行提供开箱即用的三语线索分配、试驾跟踪和泰国车贷报价工具。',
    },
    rows: [
      {
        dimension: { th: 'การตั้งค่าก่อนเริ่มใช้งาน', en: 'Setup & configuration', zh: '上线配置复杂度' },
        mcarLead: { th: 'พร้อมใช้งานสำหรับโชว์รูมรถทันที ไม่ต้องสร้างโมดูลหรือกฎ Workflow เอง', en: 'Ready out of the box for dealership lead handoffs and test drives', zh: '针对车行预置好全部流程，无需自建模块、字段和权限规则' },
        alternative: { th: 'ปรับแต่งฟิลด์ Layout และ Blueprint ได้ลึกมาก แต่ต้องใช้เวลาตั้งค่าและดูแลระบบ', en: 'Highly customizable layouts, modules, and blueprints; requires admin configuration time', zh: '可深度自定义表单、审批流和蓝图，但前期搭建与维护需要专人投入' },
      },
      {
        dimension: { th: 'การทำงานร่วมกันไทย / จีน / อังกฤษ', en: 'Trilingual Thai / EN / ZH workflow', zh: '中泰英三语协同' },
        mcarLead: { th: 'ออกแบบให้ทีมขายไทยและผู้บริหารจีน/อังกฤษดูเคสเดียวกันคนละภาษาได้ทันที', en: 'Built specifically for mixed Thai, Chinese, and English dealership teams', zh: '专为在泰中泰双语及多语车行打造，同一条记录各自看母语' },
        alternative: { th: 'รองรับการตั้งค่าหลายภาษาและสกุลเงิน แต่ป้ายฟิลด์ที่สร้างเองต้องแปลเพิ่มเอง', en: 'Supports multi-language UI; custom dealership fields require manual translation maintenance', zh: '支持多语言界面，但自定义车行业务字段需自行维护翻译' },
      },
      {
        dimension: { th: 'ระบบบัญชีและชุดแอปหลังบ้าน (ERP)', en: 'Accounting & back-office suite', zh: '财务进销存与企业办公套件' },
        mcarLead: { th: 'โฟกัสเฉพาะหน้าบ้านฝ่ายขาย (รับลีด ติดตาม นัดทดลองขับ ใบเสนอราคา)', en: 'Focused strictly on front-office sales pipeline and showroom quoting tools', zh: '专注前端线索转化、试驾跟进与车贷报价，不碰重型财务 ERP' },
        alternative: { th: 'จุดแข็งมากหากต้องการเชื่อมต่อ Zoho Books, Zoho Inventory, Zoho Desk และ Zoho Sign', en: 'Strong fit if you want integrated Zoho Books accounting, inventory, desk, and e-signatures', zh: '强项在于与 Zoho Books 财务、库存、客服工单和电子签无缝联动' },
      },
      {
        dimension: { th: 'เครื่องมือขายรถไทยในตัว', en: 'Thailand car finance & DLT tools', zh: '泰国本土车务工具' },
        mcarLead: { th: 'มีคำนวณค่างวด Flat Rate + VAT 7% พร้อมรูป PNG, ค่าโอนขนส่ง และแบบฟอร์ม PDPA ฟรี', en: 'Built-in free Thai flat-rate + 7% VAT quote PNGs, DLT transfer fees, margin & PDPA tools', zh: '自带免费泰国平息+7% VAT 报价图、DLT 过户费、毛利与 PDPA 模板' },
        alternative: { th: 'ไม่มีเครื่องมือไฟแนนซ์รถไทยในตัว ต้องเขียนสูตรหรือพัฒนา Widget เพิ่มเอง', en: 'Not bundled; requires custom scripting or external calculators', zh: '无内置泰国车贷/过户工具，需自行开发或外接工具' },
      },
    ],
    chooseMcar: {
      th: [
        'ต้องการให้ทีมขายรถ 3–30 คนเริ่มใช้งานบนมือถือได้ในวันเดียวโดยไม่ต้องจ้างคนวางระบบ',
        'โฟกัสการลดลีดตกหล่นและเพิ่มจำนวนลูกค้ามาทดลองขับเป็นอันดับแรก',
        'ต้องการหน้าจอภาษาไทย/จีน/อังกฤษที่พร้อมใช้สำหรับโชว์รูมรถในไทย',
      ],
      en: [
        'You want a 3–30 person showroom live on mobile in one afternoon with zero admin engineering.',
        'Your #1 bottleneck is unfollowed LINE/Facebook leads and missed test drives.',
        'You run a Thai-Chinese or international car showroom in Thailand.',
      ],
      zh: [
        '你希望 3–30 人的车行团队一天内就能跑起来，不想花精力雇人配置 CRM。',
        '当前头号痛点是 LINE 询价没人跟、试驾没人确认，而不是重型财务系统。',
        '团队里同时有中文管理者和泰国本地销售。',
      ],
    },
    chooseAlternative: {
      th: [
        'บริษัทใช้ชุดแอป Zoho (Books / Mail / Inventory) อยู่แล้ว',
        'ต้องการเชื่อมงานบัญชีกับงานขายของหลายแผนก',
      ],
      en: [
        'Your business already uses Zoho Books, Inventory, and Desk.',
        'An operations administrator can customize modules across departments.',
      ],
      zh: [
        '公司已经在使用 Zoho 的财务、库存和工单工具。',
        '有专职人员维护跨部门定制流程。',
      ],
    },
    migrationNote: {
      th: 'เปิดพื้นที่ทดลองใช้ MCar Lead ฟรี 30 วันเพื่อลองเทียบความคล่องตัวกับทีมขายจริงก่อนตัดสินใจ ไม่ต้องผูกสัญญาหรือบัตรเครดิต',
      en: 'Test MCar Lead alongside your current process in a free 30-day isolated showroom pilot—no contract or credit card required.',
      zh: '可直接申请 30 天免费独立门店，挑一组销售试跑一周，对比一线使用率后再决定。',
    },
    faqs: [
      {
        q: { th: 'ข้อมูลของแต่ละโชว์รูมบน MCar Lead แยกกันหรือไม่?', en: 'Is dealership data isolated on MCar Lead?', zh: 'MCar Lead 上每家车行的数据是隔离的吗？' },
        a: { th: 'แยกครับ แต่ละโชว์รูมจะได้พื้นที่ทำงานและฐานข้อมูลแยกเฉพาะร้าน พร้อมสิทธิ์ที่เซลส์มองเห็นเฉพาะลีดของตนเอง', en: 'Yes—each dealership runs in its own isolated showroom workspace, and salespeople only see leads assigned to them.', zh: '是的，每家门店分配独立隔离的工作空间与数据库，且店内销售之间互相看不到对方客户。' },
      },
    ],
  },
  {
    slug: 'kommo-vs-mcar-lead',
    competitorName: { th: 'Kommo CRM', en: 'Kommo CRM', zh: 'Kommo CRM' },
    updatedAt: '2026-12-11',
    title: {
      th: 'Kommo vs MCar Lead สำหรับจัดการลีดจากแชตของโชว์รูมรถไทย',
      en: 'Kommo vs MCar Lead for Car Dealerships in Thailand',
      zh: 'Kommo vs MCar Lead：泰国车行聊天线索管理对比',
    },
    metaDescription: {
      th: 'เปรียบเทียบ Kommo CRM กับ MCar Lead สำหรับเต็นท์รถและโชว์รูมรถไฟฟ้าในไทย ดูความแตกต่างด้านบอทแชต การแยกสิทธิ์ทีมขาย และเครื่องมือไฟแนนซ์รถไทย',
      en: 'Compare Kommo vs MCar Lead for Thai car showrooms: messenger chatbot pipelines vs trilingual dealership role isolation and free Thailand flat-rate + 7% VAT quote tools.',
      zh: '客观对比 Kommo 与 MCar Lead：多渠道聊天机器人流水线 vs 泰国车行三语跟单隔离与免费车贷报价工具。',
    },
    eyebrow: { th: 'Kommo Alternative (โชว์รูมรถไทย)', en: 'Kommo vs MCar Lead', zh: 'Kommo 替代方案对比' },
    h1: { th: 'Kommo vs MCar Lead: เปรียบเทียบระบบจัดการลีดแชตสำหรับโชว์รูมรถในไทย', en: 'Kommo vs MCar Lead for Thailand Car Dealerships', zh: 'Kommo vs MCar Lead：泰国车行聊天获客选哪个？' },
    cardSummary: {
      th: 'เทียบการจัดการแชตกับขั้นตอนติดตามลีด นัดทดลองขับ และเสนอราคา',
      en: 'Compare chat management, lead follow-ups, test drives and quoting.',
      zh: '对比聊天管理、线索跟进、试驾预约与报价流程。',
    },
    tldr: {
      th: 'Kommo เป็น CRM ที่เน้นการรวมแชตหลายช่องทางและสร้าง Salesbot อัตโนมัติ (WhatsApp / Instagram / Messenger) เหมาะกับทีมที่ต้องการวางบอทตอบแชตอัตโนมัติในระดับกว้าง ส่วน MCar Lead ออกแบบมาให้เรียบง่ายสำหรับโชว์รูมรถในไทยโดยเฉพาะ เน้นการกระจายลีดให้เซลส์แบบแยกสิทธิ์ รองรับภาษาไทย/อังกฤษ/จีน และมีเครื่องมือทำใบเสนอราคาค่างวดรถไทยส่ง LINE ได้ทันที',
      en: 'Kommo excels at multi-messenger inbox automation and no-code Salesbots across WhatsApp, Instagram, and Messenger when you want automated chat flows. MCar Lead is built specifically for Thailand car dealerships that want simple manager-to-sales lead assignment, strict rep privacy, trilingual Thai/English/Chinese views, and instant Thai car-loan PNG quote cards.',
      zh: 'Kommo 擅长把 WhatsApp、Instagram、Messenger 统一收进一个聊天收件箱并搭建无代码机器人（Salesbot），适合重度依赖多平台自动回复的团队。MCar Lead 则专注泰国车行内部管理：店长派单、销售数据隔离、试驾排期、中泰英三语切换以及免费泰国车贷 7% VAT 报价图。',
    },
    rows: [
      {
        dimension: { th: 'จุดเด่นหลักของระบบ', en: 'Primary strength', zh: '核心强项' },
        mcarLead: { th: 'จัดการลีดโชว์รูมรถ แบ่งงานขาย แยกสิทธิ์เซลส์ นัดทดลองขับ และใบเสนอราคาค่างวดไทย', en: 'Dealership lead assignment, rep data isolation, test drives, and Thai finance quote cards', zh: '车行派单、销售隔离、试驾排期、中泰英三语同库与泰国车贷报价图' },
        alternative: { th: 'รวมกล่องแชตหลายแพลตฟอร์มและสร้าง Salesbot ตอบลูกค้าอัตโนมัติ', en: 'Omnichannel messenger inbox and visual no-code Salesbot automation', zh: '多渠道即时通讯聚合收件箱与可视化聊天机器人（Salesbot）' },
      },
      {
        dimension: { th: 'เครื่องมือเฉพาะทางธุรกิจรถไทย', en: 'Thailand automotive tools', zh: '泰国车行专用工具' },
        mcarLead: { th: 'มีคำนวณค่างวด Flat Rate + VAT 7% พร้อมรูป PNG, ค่าโอน, กำไรต่อคัน และเทมเพลต LINE ฟรี', en: 'Free Thai flat-rate + 7% VAT quote PNGs, DLT transfer fees, margin & LINE scripts included', zh: '内置免费平息+7% VAT 报价图、过户费、单车毛利与 LINE 话术模板' },
        alternative: { th: 'CRM แชตทั่วไป ไม่มีเครื่องมือคำนวณค่างวดหรือค่าโอนรถของไทยในตัว', en: 'Industry-agnostic messenger CRM; no built-in Thai vehicle finance or DLT tools', zh: '通用聊天 CRM，无泰国车贷、7% VAT 或 DLT 过户计算器' },
      },
      {
        dimension: { th: 'การรองรับทีมผู้บริหารจีน/ต่างชาติ + เซลส์ไทย', en: 'Thai / Chinese / English collaboration', zh: '中泰英跨语展厅协作' },
        mcarLead: { th: 'สลับภาษาไทย-อังกฤษ-จีนตัวย่อได้ทันทีบนข้อมูลลูกค้าชุดเดียวกัน', en: 'Native Thai, English, and Simplified Chinese switching per user', zh: '原生支持中泰英三语一键切换，专为在泰双语展厅优化' },
        alternative: { th: 'รองรับหลายภาษา แต่ไม่ได้ออกแบบขั้นตอนเฉพาะสำหรับโชว์รูมรถ 3 ภาษาในไทย', en: 'Multi-language interface available, though templates and setup are general-purpose', zh: '支持多语言界面，但流程和模板未针对泰国三语车行定制' },
      },
      {
        dimension: { th: 'ระยะเวลาทดลองและเริ่มต้น', en: 'Pilot & onboarding', zh: '试用门槛' },
        mcarLead: { th: 'เครื่องมือคำนวณฟรีตลอดชีพ + ทดลองใช้ระบบ CRM โชว์รูมฟรี 30 วัน', en: 'Free standalone tools forever + 30-day free showroom pilot (no card)', zh: '工具永久免费 + 30 天免费独立门店试点（免绑卡）' },
        alternative: { th: 'มีช่วงทดลองใช้งานมาตรฐานและคิดค่าบริการตามจำนวนผู้ใช้ต่อเดือน (ตรวจราคาปัจจุบันที่เว็บ Kommo)', en: 'Standard free trial followed by per-user monthly tiers (verify current pricing on Kommo’s site)', zh: '提供标准试用期并按坐席月费计费（具体价格以 Kommo 官网实时为准）' },
      },
    ],
    chooseMcar: {
      th: [
        'ต้องการระบบที่เน้นการจัดการทีมขายรถในไทยโดยตรง (รับลีด แยกสิทธิ์ นัดทดลองขับ) โดยไม่ต้องตั้งค่าบอทซับซ้อน',
        'ทีมขายต้องส่งรูปใบเสนอราคาค่างวดรวม VAT 7% ให้ลูกค้าทาง LINE ทุกวัน',
        'ต้องการระบบที่เจ้าของร้านดูภาษาจีน/อังกฤษได้พร้อมกับเซลส์ที่ทำงานภาษาไทย',
      ],
      en: [
        'You want clean dealership accountability (lead ownership, rep privacy, test-drive follow-up) without building complex chatbot flows.',
        'Your reps send flat-rate + 7% VAT installment quotes over LINE every day.',
        'You need Thai, English, and Chinese interfaces on the same customer records.',
      ],
      zh: [
        '你的核心痛点是“内部派单、销售隔离和试驾不漏单”，不想花时间维护复杂聊天机器人脚本。',
        '销售每天都需要发规范的泰国车贷 7% VAT 报价图。',
        '老板看中文/英文，泰国销售看泰文。',
      ],
    },
    chooseAlternative: {
      th: [
        'ธุรกิจของคุณเน้นตอบแชตปริมาณมากผ่าน WhatsApp, Instagram และ Facebook Messenger',
        'ต้องการใช้ Salesbot แบบครบวงจรเพื่อตอบแชตอัตโนมัติ',
      ],
      en: [
        'High-volume chatbot automation is your top priority.',
        'You want one inbox for WhatsApp, Instagram DM, and Facebook Messenger.',
      ],
      zh: [
        '需要接入 WhatsApp、Instagram 和 Facebook Messenger。',
        '核心诉求是用同一套 Salesbot 自动回复这三个渠道的消息。',
      ],
    },
    migrationNote: {
      th: 'คุณสามารถใช้เครื่องมือใบเสนอราคาค่างวดฟรีของ MCar Lead ควบคู่กับการแชตได้ทันที และเปิดพื้นที่ทดลองใช้ CRM ฟรี 30 วันเพื่อให้ผู้จัดการกับทีมขายลองใช้งานจริง',
      en: 'You can start using MCar Lead’s free loan quote-card generator today alongside your existing chat tools, then test the CRM in a 30-day free showroom pilot.',
      zh: '可以先免费让销售用上 MCar Lead 报价图计算器，再开一个 30 天免费独立门店测试完整线索与试驾流程。',
    },
    faqs: [
      {
        q: { th: 'จำเป็นต้องเชื่อมต่อ LINE OA แบบเสียเงินก่อนไหมถึงจะใช้ MCar Lead ได้?', en: 'Do I need a paid LINE OA integration to start using MCar Lead?', zh: '必须先接付费 LINE OA API 才能用 MCar Lead 吗？' },
        a: { th: 'ไม่จำเป็นครับ ทีมขายสามารถเริ่มบันทึกลีด แบ่งงาน และติดตามนัดทดลองขับผ่านเบราว์เซอร์มือถือได้ทันทีตั้งแต่วันแรก', en: 'No. Showrooms can start logging, assigning, and following up on inquiries immediately via mobile browser with zero paid API setup.', zh: '不需要。第一天就能直接在手机网页里录单、派单和管试驾，零额外 API 费用。' },
      },
    ],
  },
];

export function getCompareEntry(slug: string): CompareEntry | undefined {
  return compareEntries.find((entry) => entry.slug === slug);
}
