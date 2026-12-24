import { publicGrowthCopy } from './site-copy';
import { demoSalespeople, type DemoLead, type DemoSalesperson } from './demo-state';
import type { Locale } from './types';

export const demoCopy = {
  th: {
    ...publicGrowthCopy.th,
    details: 'รายละเอียด / สรุป AI', close: 'ปิด', history: 'ประวัติการติดตาม', area: 'พื้นที่', stage: 'สถานะปัจจุบัน',
    ownerAccepted: 'รับงานแล้ว', overview: 'ความคืบหน้า', noNotes: 'ยังไม่มีบันทึกการติดตาม',
    tryNotes: 'เพิ่มบันทึกในมุมมองฝ่ายขาย หรือดูบันทึกของคุณกัญญา ท. และคุณวิชัย ก.',
    speedHint: 'เวลารับงานเฉลี่ยจำลอง คิดงานที่รับใหม่รายการละ 1 นาที',
    top: 'Top 3 โชว์รูมสัปดาห์นี้', speed: 'เวลาตอบรับ', drives: 'นัดทดลองขับ', deals: 'ส่งมอบแล้ว', minute: 'นาที',
    priority: ['ทำก่อน', 'ถัดไป', 'ภายหลัง'],
    tasks: { unassigned: 'มอบหมายลีดใหม่', waiting: 'เตือนทีมให้รับงาน', booked: 'ยืนยันนัดทดลองขับ', active: 'ติดตามลูกค้าที่สนใจ', delivered: 'สอบถามหลังส่งมอบ', total: 'ดูลีดทั้งหมด' },
    ring: 'วงแหวนติดตามวันนี้', remaining: 'เหลือ {n} รายการ', cleared: 'ทำงานวันนี้ครบแล้ว', seeActive: 'ดูลูกค้าที่กำลังติดตาม {n} ราย',
    back: 'กลับไปที่รายการ', changeTime: 'เปลี่ยนเวลาทดลองขับ', info: 'ข้อมูลลูกค้า', saved: 'บันทึกแล้ว',
    copyFailed: 'กรุณาเลือกข้อความแล้วคัดลอกเอง', local: 'เดโมนี้สร้างข้อความบนอุปกรณ์ของคุณ',
    home: 'หน้าแรก', reset: 'รีเซ็ตเดโม', role: 'มุมมองการใช้งาน',
    manager: 'มุมมองผู้จัดการบนคอมพิวเตอร์', sales: 'มุมมองฝ่ายขายบนมือถือ', salesperson: 'พนักงานขาย',
    isolation: 'พนักงานขายเห็นเฉพาะลีดที่ได้รับมอบหมายให้ตนเอง',
    sampleOnly: 'ใช้ข้อมูลสมมติเท่านั้น การเปลี่ยนแปลงจะบันทึกในเบราว์เซอร์นี้',
    total: 'ลีดทั้งหมด', unassigned: 'รอมอบหมาย', booked: 'นัดทดลองขับ', delivered: 'ส่งมอบแล้ว',
    statement: 'สรุปยอดรายเดือน', accepted: 'รับลีดแล้ว', pending: 'ยังไม่รับลีด', totalThb: 'ยอดค่าลีดตัวอย่าง',
    statementNote: 'คิดค่าลีดตัวอย่าง ฿200 ต่อรายการที่พนักงานขายรับแล้ว',
    add: 'เพิ่มลีดตัวอย่าง', name: 'ชื่อลูกค้า', model: 'รุ่นรถ', paste: 'วางข้อความแชตตัวอย่าง (ไม่บังคับ)',
    pasteHint: 'เช่น ชื่อ: นิดา และ รุ่นรถ: BYD ATTO 3 คนละบรรทัด',
    importChat: 'ดึงข้อมูลจากแชต', addButton: 'เพิ่มลีด', leads: 'ลีดในโชว์รูม', myLeads: 'ลีดของฉัน',
    empty: 'ยังไม่มีลีดในมุมมองนี้', assign: 'มอบหมายให้', accept: 'รับงาน', contacted: 'บันทึกว่าติดต่อแล้ว',
    note: 'บันทึกการติดตาม', saveNote: 'บันทึกโน้ต', driveTime: 'วันและเวลาทดลองขับ (เวลาไทย)',
    book: 'บันทึกนัดทดลองขับ', deliver: 'บันทึกว่าส่งมอบแล้ว', selectSales: 'เลือกพนักงานขาย',
    pilot: 'สมัครทดลองใช้ฟรี 30 วัน',
    tabTodo: 'ต้องทำ', tabActive: 'กำลังติดตาม', tabAll: 'ทั้งหมด', awaitingAcceptance: 'รอรับงาน',
    stages: { new: 'ใหม่', assigned: 'กำลังติดตาม', contacted: 'ติดต่อแล้ว', test_drive: 'นัดทดลองขับแล้ว', delivered: 'ส่งมอบแล้ว' },
  },
  en: {
    ...publicGrowthCopy.en,
    details: 'Details / AI summary', close: 'Close', history: 'Follow-up history', area: 'Area', stage: 'Current stage',
    ownerAccepted: 'Accepted', overview: 'Progress', noNotes: 'No follow-up notes yet.',
    tryNotes: 'Add a note in sales view or open the notes for Kanya T. or Wichai K.',
    speedHint: 'Simulated average response time. Each new acceptance counts as one minute.',
    top: 'Showroom Top 3 this week', speed: 'Response time', drives: 'Test drives', deals: 'Delivered', minute: 'min',
    priority: ['First', 'Next', 'Later'],
    tasks: { unassigned: 'Assign new leads', waiting: 'Remind reps to accept', booked: 'Confirm test drives', active: 'Follow up with buyers', delivered: 'Check in after delivery', total: 'Review all leads' },
    ring: 'Daily follow-up ring', remaining: '{n} left', cleared: 'All caught up today', seeActive: 'View active customers ({n})',
    back: 'Back to list', changeTime: 'Reschedule test drive', info: 'Customer details', saved: 'Note saved',
    copyFailed: 'Select the text and copy it manually.', local: 'This preview runs on your device.',
    home: 'Home', reset: 'Reset demo', role: 'Demo view',
    manager: 'Manager desktop view', sales: 'Sales mobile view', salesperson: 'Salesperson',
    isolation: 'Salespeople can only see leads assigned to them.',
    sampleOnly: 'Use fictional data only. Your changes are saved in this browser.',
    total: 'All leads', unassigned: 'Unassigned', booked: 'Test drives booked', delivered: 'Delivered',
    statement: 'Monthly statement', accepted: 'Accepted leads', pending: 'Awaiting acceptance', totalThb: 'Sample lead fees',
    statementNote: 'Example fees are ฿200 per lead accepted by a salesperson.',
    add: 'Add a sample lead', name: 'Customer name', model: 'Vehicle model', paste: 'Paste sample chat (optional)',
    pasteHint: 'For example, put Name: Nida and Model: BYD ATTO 3 on separate lines.',
    importChat: 'Fill fields from chat', addButton: 'Add lead', leads: 'Dealership leads', myLeads: 'My leads',
    empty: 'There are no leads in this view yet.', assign: 'Assign to', accept: 'Accept lead', contacted: 'Mark contacted',
    note: 'Follow-up note', saveNote: 'Save note', driveTime: 'Test drive date and time (Thailand time)',
    book: 'Save test drive', deliver: 'Mark delivered', selectSales: 'Choose a salesperson',
    pilot: 'Apply for a free 30-day pilot',
    tabTodo: 'To do', tabActive: 'Active', tabAll: 'All', awaitingAcceptance: 'Awaiting acceptance',
    stages: { new: 'New', assigned: 'Following up', contacted: 'Contacted', test_drive: 'Test drive booked', delivered: 'Delivered' },
  },
  zh: {
    ...publicGrowthCopy.zh,
    details: '详情 / AI 摘要', close: '关闭', history: '跟进记录', area: '区域', stage: '当前阶段',
    ownerAccepted: '已接单', overview: '进展概述', noNotes: '暂无跟进备注',
    tryNotes: '切换到销售视图添加备注，或查看 Kanya T. 和 Wichai K. 的记录。',
    speedHint: '模拟平均接单时间，新增接单按 1 分钟计算。',
    top: '本周门店 Top 3', speed: '响应速度', drives: '预约试驾', deals: '已交车', minute: '分钟',
    priority: ['优先', '其次', '稍后'],
    tasks: { unassigned: '分配新线索', waiting: '提醒销售接单', booked: '确认试驾安排', active: '跟进意向客户', delivered: '回访已交车客户', total: '查看门店线索' },
    ring: '今日跟进进度', remaining: '剩余 {n} 项', cleared: '今日待办已清零', seeActive: '查看进行中的 {n} 位客户',
    back: '返回列表', changeTime: '调整试驾时间', info: '客户详情', saved: '备注已保存',
    copyFailed: '请手动选择并复制文字。', local: '演示在本机生成。',
    home: '首页', reset: '重置演示', role: '演示视图',
    manager: '店长桌面视图', sales: '销售手机视图', salesperson: '销售顾问',
    isolation: '销售顾问只能查看分配给自己的线索。',
    sampleOnly: '请仅使用虚构资料。操作进度会保存在当前浏览器。',
    total: '全部线索', unassigned: '待分配', booked: '已约试驾', delivered: '已交车',
    statement: '月度对账', accepted: '已接收线索', pending: '待接收线索', totalThb: '示例线索费用',
    statementNote: '示例按销售顾问每接收一条线索计费 200 泰铢。',
    add: '添加示例线索', name: '客户姓名', model: '意向车型', paste: '粘贴示例聊天（选填）',
    pasteHint: '例如，分两行输入「姓名：小丽」和「车型：BYD ATTO 3」。',
    importChat: '从聊天填入资料', addButton: '添加线索', leads: '门店线索', myLeads: '我的线索',
    empty: '此视图暂无线索。', assign: '分配给', accept: '确认接单', contacted: '标记已联系',
    note: '跟进备注', saveNote: '保存跟进备注', driveTime: '试驾日期与时间（泰国时间）',
    book: '保存试驾预约', deliver: '标记已交车', selectSales: '选择销售顾问',
    pilot: '申请 30 天免费试用',
    tabTodo: '待处理', tabActive: '进行中', tabAll: '全部', awaitingAcceptance: '待接单',
    stages: { new: '新线索', assigned: '跟进中', contacted: '已联系', test_drive: '已约试驾', delivered: '已交车' },
  },
} as const;

export type DemoAhaStep = 'chat' | 'sales' | 'manager';
export type DemoAhaCopy = {
  windowTitle: string;
  windowCount: string;
  steps: Record<DemoAhaStep, string>;
  journeyTitle: string;
  presetLabel: string;
  presetThai: string;
  presetNamed: string;
  presetNamedText: string;
  extractTitle: string;
  budget: string;
  monthly: string;
  detectedModel: string;
  detectedName: string;
  nextStep: string;
  addFromChat: string;
  phoneBar: string;
  companionTitle: string;
  isolationStat: string;
  isolationDetail: string;
  syncRing: string;
  syncAccepted: string;
  backToManager: string;
  ctaProgress: string;
  ctaIdleTitle: string;
  ctaIdleBody: string;
  ctaAhaTitle: string;
  ctaAhaBody: string;
  viewPricing: string;
};

export const demoAhaCopy: Record<Locale, DemoAhaCopy> = {
  zh: {
    windowTitle: 'MCar Lead · MCar Motors · 曼谷', windowCount: '{n} 条线索',
    steps: { chat: 'AI 解析泰语聊天', sales: '销售手机与 LINE 话术', manager: '店长泰语摘要与简报' },
    journeyTitle: '点选体验 3 个核心场景', presetLabel: '一键填入示例消息',
    presetThai: '泰语分期与试驾咨询', presetNamed: '带姓名的建档消息',
    presetNamedText: '姓名：Nida\n车型：BYD ATTO 3\n预算 85 万泰铢，想约本周末试驾',
    extractTitle: '实时解析结果', budget: '识别预算', monthly: '目标月供', detectedModel: '识别车型',
    detectedName: '客户姓名', nextStep: '建议下一步', addFromChat: '一键添加这条线索',
    phoneBar: 'MCar Lead · 销售端', companionTitle: '数据隔离与同步状态',
    isolationStat: '当前可见 {shown} / {total} 条',
    isolationDetail: '其余 {hidden} 位客户的联系方式对当前销售不可见，避免跨员撞单。',
    syncRing: '今日跟进进度', syncAccepted: '已接单线索', backToManager: '切回店长桌面查看同步',
    ctaProgress: '已完成 {done}/3 项体验', ctaIdleTitle: '用展厅里的真实线索试跑 30 天',
    ctaIdleBody: '独立门店空间，无需绑卡，支持协助导入现有 Excel 与 LINE 线索。',
    ctaAhaTitle: '刚体验的流程，15 分钟即可在展厅上线',
    ctaAhaBody: '开通独立门店空间，30 天免费试用，无需绑卡。我们协助迁移原有表格。',
    viewPricing: '查看方案与价格',
  },
  en: {
    windowTitle: 'MCar Lead · MCar Motors · Bangkok', windowCount: '{n} leads',
    steps: { chat: 'AI Thai chat extraction', sales: 'Sales phone & LINE reply', manager: 'Manager summary & brief' },
    journeyTitle: 'Try 3 core workflows', presetLabel: 'Load a sample chat',
    presetThai: 'Thai finance & test drive', presetNamed: 'Inquiry with name',
    presetNamedText: 'Name: Nida\nModel: BYD ATTO 3\nBudget ฿850,000. Looking to test drive this weekend.',
    extractTitle: 'Live extraction', budget: 'Budget', monthly: 'Monthly target', detectedModel: 'Model',
    detectedName: 'Name', nextStep: 'Suggested next step', addFromChat: 'Add this lead',
    phoneBar: 'MCar Lead · Sales', companionTitle: 'Isolation & live sync',
    isolationStat: 'Showing {shown} of {total} leads',
    isolationDetail: '{hidden} other customers stay hidden from this salesperson to prevent overlap.',
    syncRing: 'Daily ring progress', syncAccepted: 'Accepted leads', backToManager: 'Back to manager view',
    ctaProgress: '{done}/3 workflows tried', ctaIdleTitle: 'Test it with real showroom leads for 30 days',
    ctaIdleBody: 'Private store workspace, no card required, with help moving from Excel and LINE.',
    ctaAhaTitle: 'Bring this workflow to your showroom in 15 minutes',
    ctaAhaBody: 'Start a private 30-day pilot with no card required. We help import your existing sheets.',
    viewPricing: 'See plans & pricing',
  },
  th: {
    windowTitle: 'MCar Lead · MCar Motors · กรุงเทพฯ', windowCount: '{n} ลีด',
    steps: { chat: 'AI แยกข้อมูลจากแชตไทย', sales: 'หน้าจอมือถือเซลส์และ LINE', manager: 'สรุปไทยและรายงานผู้จัดการ' },
    journeyTitle: 'ลองเล่น 3 ขั้นตอนหลัก', presetLabel: 'ลองใส่ข้อความตัวอย่าง',
    presetThai: 'แชตไทยถามผ่อนและลองขับ', presetNamed: 'แชตพร้อมชื่อลูกค้า',
    presetNamedText: 'ชื่อ: นิดา\nรุ่นรถ: BYD ATTO 3\nงบ 850,000 บาท อยากนัดลองขับเสาร์นี้',
    extractTitle: 'ผลแยกข้อมูลทันที', budget: 'งบประมาณ', monthly: 'ผ่อนต่อเดือน', detectedModel: 'รุ่นรถ',
    detectedName: 'ชื่อลูกค้า', nextStep: 'ขั้นถัดไปที่แนะนำ', addFromChat: 'เพิ่มลีดนี้ทันที',
    phoneBar: 'MCar Lead · ฝ่ายขาย', companionTitle: 'การแยกข้อมูลและซิงก์สด',
    isolationStat: 'เห็น {shown} จาก {total} ลีด',
    isolationDetail: 'อีก {hidden} รายการถูกซ่อนจากเซลส์คนนี้ เพื่อกันลูกค้ารายเดียวกันชนกัน',
    syncRing: 'ความคืบหน้าวันนี้', syncAccepted: 'ลีดที่รับงานแล้ว', backToManager: 'กลับไปดูมุมมองผู้จัดการ',
    ctaProgress: 'ลองครบแล้ว {done}/3 ขั้นตอน', ctaIdleTitle: 'ลองใช้กับลีดจริงของโชว์รูมฟรี 30 วัน',
    ctaIdleBody: 'พื้นที่ร้านส่วนตัว ไม่ต้องใช้บัตร พร้อมช่วยย้ายข้อมูลจาก Excel และ LINE',
    ctaAhaTitle: 'เริ่มใช้งานจริงในโชว์รูมได้ภายใน 15 นาที',
    ctaAhaBody: 'เปิดพื้นที่ร้านส่วนตัว ทดลองฟรี 30 วันไม่ต้องใช้บัตร เราช่วยนำเข้าตารางเดิมให้',
    viewPricing: 'ดูแพ็กเกจและราคา',
  },
};

export const demoGuidedCopy = {
  zh: {
    navOverview: '工作台', navLeads: '线索', navDrives: '试驾预约', navManagerRole: '店长',
    sampleBadge: '示例数据', addCustomer: '新增客户',
    colCustomer: '客户', colModel: '意向车型', colStage: '阶段', colOwner: '负责人', colActions: '操作',
    sourceLine: 'LINE', sourceFacebook: 'Facebook', sourceWebsite: '官网', sourcePlatform: '平台线索',
    noOwner: '待分配', drivesTitle: '试驾预约', drivesEmpty: '当前暂无试驾预约。',
    stepLabel: '第 {step} 步 / 共 3 步', doneLabel: '已完成 3/3 项核心体验',
    guideChat: '点击右上角「新增客户」，粘贴泰语消息一键提取需求并分配给销售。',
    guideChatModal: '已填入泰语 LINE 询价，点「提取需求」查看自动识别结果。',
    guideChatSave: '已自动填好字段，点「保存并分配给销售」进入销售手机端。',
    guideSalesAccept: '销售端只看到分给自己的线索，点「确认接单」解锁 AI LINE 话术。',
    guideSalesDraft: 'AI 已生成可直接复制的泰语话术（支持切换 ครับ / ค่ะ），复制后进入第 3 步。',
    guideManager: '切回店长桌面端，点开「Kanya T.」的详情直接看懂泰语跟进摘要。',
    guideDone: '已完成 3 步核心体验，你可以继续自由浏览，或用门店真实线索免费试用 30 天。',
    guideAuto: '帮我演示这一步', guideRestart: '重新引导', guideFree: '自由体验', guideResume: '开启引导',
    spotlightHere: '点这里',
    modalAssignTo: '分配给销售', modalUnassigned: '暂不分配', modalExtractBtn: '提取需求',
    modalSubmitAssign: '保存并分配给销售', modalSubmitNew: '保存线索', modalDefaultCustomer: 'Nida',
    modalHint: '直接粘贴客户的泰 / 英 / 中消息，提取后可随时手动修改。',
    previewAsSales: '预览销售视角',
    isolationStrip: '防飞单隔离：{rep} 仅可见 {shown}/{total} 条线索，其余 {hidden} 条已隐藏',
    goStep3: '下一步：切回店长看 AI 摘要',
    toastAdded: '已建档并分配给 {rep}', toastAccepted: '已接单，可以复制 AI 话术发送给客户',
    toastNoteSaved: '已保存跟进备注，店长端实时可见',
    viewAll: '查看全部',
    actionDetail: '详情',
    backToManagerShort: '店长端',
    scopeNote: '演示仅展示核心功能与模拟数据，完整功能与实际界面以开通后的正式后台为准。',
    drawerDoneTitle: '已完成全部 3 步核心体验',
    drawerDoneBody: '刚体验的建档、防飞单与泰语摘要，15 分钟即可在展厅上线。',
    continueExplore: '继续自由体验',
    navIntake: '线索录入', navTeam: '团队', navAudit: '操作日志', navSettings: '设置',
    salesLoadTitle: '销售负载', sourceDistTitle: '线索来源分布',
    searchPlaceholder: '搜索客户姓名或车型', itemsUnit: '条',
    teamTitle: '销售团队', teamColName: '姓名', teamColLeads: '在跟线索', teamColStatus: '状态',
    teamActive: '已启用', teamPreview: '预览',
    intakeTitle: '线索录入中心', intakeIntro: '正式后台可配置 LINE OA 自动接入（Pro），也可手动粘贴 LINE、Facebook 或官网咨询由 AI 提取建档。',
    intakeOpenChat: 'AI 聊天建档', intakePro: 'Pro 版支持', intakeManual: '手动粘贴录入', intakeReady: '演示可用',
    auditTitle: '操作日志', auditEmpty: '暂无操作记录。',
    auditSeedAssign: '已将 Pim S. 分配给 Mali', auditSeedNote: '已记录 DEEPAL S05 分期咨询备注',
    auditSeedDrive: '已确认周六 14:00 试驾预约', auditAdded: '通过 AI 聊天建档：{name}（{model}）',
    auditAssigned: '已分配 {name} 给 {rep}', auditAccepted: '{rep} 已接单：{name}',
    auditNote: '{rep} 已保存 {name} 的跟进备注', auditAdvanced: '{rep} 已更新 {name} 的阶段',
    settingsTitle: '门店设置', settingsStore: '门店展示名', settingsLine: 'LINE OA Webhook',
    settingsBackup: '每日自动备份', settingsPlan: '当前方案', settingsReady: 'Pro 版可选',
    settingsBackupVal: 'SQLite 在线快照', settingsPlanVal: 'Starter / Pro（30 天免费试用）',
    salesNavWork: '工作', salesNavSchedule: '日程', salesNavIntake: '录入',
    noDrivesRep: '当前暂无分配给你的试驾预约。',
    statusAll: '全部', statusUnassigned: '待分配', statusAwaiting: '待接单', statusBooked: '已约试驾', statusDelivered: '已交车',
  },
  en: {
    navOverview: 'Workspace', navLeads: 'Leads', navDrives: 'Test drives', navManagerRole: 'Manager',
    sampleBadge: 'Sample data', addCustomer: 'New customer',
    colCustomer: 'Customer', colModel: 'Model', colStage: 'Stage', colOwner: 'Owner', colActions: 'Actions',
    sourceLine: 'LINE', sourceFacebook: 'Facebook', sourceWebsite: 'Website', sourcePlatform: 'Platform',
    noOwner: 'Unassigned', drivesTitle: 'Test drives', drivesEmpty: 'No test drives scheduled yet.',
    stepLabel: 'Step {step} of 3', doneLabel: '3/3 workflows completed',
    guideChat: 'Click “New customer” to extract a Thai LINE chat and assign it to a rep.',
    guideChatModal: 'A Thai LINE inquiry is loaded. Click “Extract details” to see it parsed.',
    guideChatSave: 'Fields are filled in. Click “Save & assign” to jump to the rep’s phone.',
    guideSalesAccept: 'Reps only see their own leads. Click “Accept lead” to unlock AI LINE drafts.',
    guideSalesDraft: 'Ready-to-send Thai drafts are open (toggle ครับ / ค่ะ). Copy one, then continue.',
    guideManager: 'Back in the manager view, open “Kanya T.” to read the AI summary of her Thai note.',
    guideDone: 'Tour complete. Keep exploring freely, or try it with real leads for 30 days.',
    guideAuto: 'Show me this step', guideRestart: 'Restart guide', guideFree: 'Explore freely', guideResume: 'Guide me',
    spotlightHere: 'Click here',
    modalAssignTo: 'Assign to', modalUnassigned: 'Leave unassigned', modalExtractBtn: 'Extract details',
    modalSubmitAssign: 'Save & assign', modalSubmitNew: 'Save lead', modalDefaultCustomer: 'Nida',
    modalHint: 'Paste any Thai, English or Chinese chat. You can edit every field before saving.',
    previewAsSales: 'Preview sales view',
    isolationStrip: 'Lead isolation: {rep} sees {shown}/{total} leads ({hidden} hidden)',
    goStep3: 'Next: Check AI summary as manager',
    toastAdded: 'Lead created and assigned to {rep}', toastAccepted: 'Lead accepted. AI LINE drafts are ready.',
    toastNoteSaved: 'Follow-up note saved and synced to manager view',
    viewAll: 'View all',
    actionDetail: 'Details',
    backToManagerShort: 'Manager',
    scopeNote: 'This demo highlights core workflows with sample data. Full features and actual screens appear in your live workspace.',
    drawerDoneTitle: 'All 3 core workflows completed',
    drawerDoneBody: 'Launch this capture, lead isolation and AI summary workflow in your showroom in 15 minutes.',
    continueExplore: 'Keep exploring',
    navIntake: 'Intake', navTeam: 'Team', navAudit: 'Audit log', navSettings: 'Settings',
    salesLoadTitle: 'Sales load', sourceDistTitle: 'Lead sources',
    searchPlaceholder: 'Search customer or model', itemsUnit: 'open',
    teamTitle: 'Sales team', teamColName: 'Name', teamColLeads: 'Open leads', teamColStatus: 'Status',
    teamActive: 'Active', teamPreview: 'Preview',
    intakeTitle: 'Lead intake', intakeIntro: 'Connect a LINE OA webhook on Pro, or paste LINE, Facebook and website inquiries for AI extraction.',
    intakeOpenChat: 'AI chat capture', intakePro: 'Pro plan', intakeManual: 'Manual / paste', intakeReady: 'Demo ready',
    auditTitle: 'Audit log', auditEmpty: 'No activity recorded yet.',
    auditSeedAssign: 'Assigned Pim S. to Mali', auditSeedNote: 'Logged DEEPAL S05 financing note',
    auditSeedDrive: 'Confirmed Saturday 14:00 test drive', auditAdded: 'Added via AI chat: {name} ({model})',
    auditAssigned: 'Assigned {name} to {rep}', auditAccepted: '{rep} accepted {name}',
    auditNote: '{rep} saved a note for {name}', auditAdvanced: '{rep} updated stage for {name}',
    settingsTitle: 'Workspace settings', settingsStore: 'Showroom name', settingsLine: 'LINE OA Webhook',
    settingsBackup: 'Daily backup', settingsPlan: 'Plan', settingsReady: 'Optional on Pro',
    settingsBackupVal: 'SQLite online snapshot', settingsPlanVal: 'Starter / Pro (30-day free pilot)',
    salesNavWork: 'Work', salesNavSchedule: 'Schedule', salesNavIntake: 'Intake',
    noDrivesRep: 'No test drives assigned to this rep yet.',
    statusAll: 'All', statusUnassigned: 'Unassigned', statusAwaiting: 'Awaiting', statusBooked: 'Test drives', statusDelivered: 'Delivered',
  },
  th: {
    navOverview: 'หน้าทำงาน', navLeads: 'ลีดทั้งหมด', navDrives: 'นัดทดลองขับ', navManagerRole: 'ผู้จัดการ',
    sampleBadge: 'ข้อมูลตัวอย่าง', addCustomer: 'เพิ่มลูกค้า',
    colCustomer: 'ลูกค้า', colModel: 'รุ่นรถ', colStage: 'สถานะ', colOwner: 'ผู้ดูแล', colActions: 'จัดการ',
    sourceLine: 'LINE', sourceFacebook: 'Facebook', sourceWebsite: 'เว็บไซต์', sourcePlatform: 'แพลตฟอร์ม',
    noOwner: 'รอมอบหมาย', drivesTitle: 'นัดทดลองขับ', drivesEmpty: 'ยังไม่มีนัดทดลองขับ',
    stepLabel: 'ขั้นตอน {step} / 3', doneLabel: 'ลองครบ 3/3 ขั้นตอนแล้ว',
    guideChat: 'กด “เพิ่มลูกค้า” มุมขวาบน เพื่อแยกข้อมูลจากแชตไทยและมอบหมายให้เซลส์',
    guideChatModal: 'ใส่แชต LINE ภาษาไทยไว้ให้แล้ว กด “แยกข้อมูล” เพื่อดูผลทันที',
    guideChatSave: 'กรอกข้อมูลให้อัตโนมัติแล้ว กด “บันทึกและมอบหมาย” เพื่อไปหน้าจอมือถือเซลส์',
    guideSalesAccept: 'เซลส์เห็นเฉพาะลีดของตัวเอง กด “รับงาน” เพื่อใช้ข้อความ LINE จาก AI',
    guideSalesDraft: 'สร้างข้อความไทยพร้อมส่งแล้ว (สลับ ครับ / ค่ะ ได้) คัดลอกแล้วไปต่อขั้นตอนที่ 3',
    guideManager: 'กลับมุมมองผู้จัดการแล้ว กดเปิดรายละเอียดของ “กัญญา ท.” เพื่อดูสรุปจาก AI',
    guideDone: 'ทดลองครบขั้นตอนแล้ว ใช้งานต่อได้อิสระ หรือเริ่มทดลองฟรี 30 วันด้วยลีดจริง',
    guideAuto: 'ทำให้ดูขั้นตอนนี้', guideRestart: 'เริ่มแนะนำใหม่', guideFree: 'ใช้งานอิสระ', guideResume: 'เปิดคำแนะนำ',
    spotlightHere: 'กดตรงนี้',
    modalAssignTo: 'มอบหมายให้เซลส์', modalUnassigned: 'ยังไม่มอบหมาย', modalExtractBtn: 'แยกข้อมูล',
    modalSubmitAssign: 'บันทึกและมอบหมาย', modalSubmitNew: 'บันทึกลีด', modalDefaultCustomer: 'นิดา',
    modalHint: 'วางข้อความไทย อังกฤษ หรือจีนได้ แก้ไขทุกช่องก่อนบันทึกได้ตลอด',
    previewAsSales: 'ดูมุมมองเซลส์',
    isolationStrip: 'แยกลูกค้า: {rep} เห็น {shown}/{total} ลีด (ซ่อนอีก {hidden} รายการ)',
    goStep3: 'ถัดไป: กลับดูสรุป AI มุมผู้จัดการ',
    toastAdded: 'สร้างลีดและมอบหมายให้ {rep} แล้ว', toastAccepted: 'รับงานแล้ว พร้อมคัดลอกข้อความ LINE',
    toastNoteSaved: 'บันทึกการติดตามแล้ว ซิงก์ให้ผู้จัดการเห็นทันที',
    viewAll: 'ดูทั้งหมด',
    actionDetail: 'ดู',
    backToManagerShort: 'ผู้จัดการ',
    scopeNote: 'เดโมนี้แสดงเฉพาะฟีเจอร์หลักด้วยข้อมูลตัวอย่าง ฟังก์ชันครบถ้วนและหน้าจอจริงอ้างอิงจากระบบหลังบ้านหลังเปิดใช้งาน',
    drawerDoneTitle: 'ลองครบทั้ง 3 ขั้นตอนหลักแล้ว',
    drawerDoneBody: 'นำขั้นตอนรับลีด แยกสิทธิ์เซลส์ และสรุปไทยนี้ไปใช้จริงในโชว์รูมได้ใน 15 นาที',
    continueExplore: 'ลองเล่นต่อ',
    navIntake: 'รับลีดเข้า', navTeam: 'ทีมขาย', navAudit: 'ประวัติ', navSettings: 'ตั้งค่า',
    salesLoadTitle: 'ภาระงานทีมขาย', sourceDistTitle: 'แหล่งที่มาลีด',
    searchPlaceholder: 'ค้นหาชื่อลูกค้าหรือรุ่นรถ', itemsUnit: 'รายการ',
    teamTitle: 'ทีมพนักงานขาย', teamColName: 'ชื่อ', teamColLeads: 'ลีดที่ดูแล', teamColStatus: 'สถานะ',
    teamActive: 'ใช้งานอยู่', teamPreview: 'ดูมุมมอง',
    intakeTitle: 'ศูนย์รับลีด', intakeIntro: 'รองรับรับลีดอัตโนมัติจาก LINE OA (แพ็กเกจ Pro) หรือวางแชตจาก LINE, Facebook และเว็บไซต์ให้ AI ช่วยกรอก',
    intakeOpenChat: 'รับลีดด้วยแชต AI', intakePro: 'แพ็กเกจ Pro', intakeManual: 'กรอกมือ / วางแชต', intakeReady: 'พร้อมทดลอง',
    auditTitle: 'ประวัติการทำงาน', auditEmpty: 'ยังไม่มีประวัติการทำงาน',
    auditSeedAssign: 'มอบหมายพิม ส. ให้มะลิแล้ว', auditSeedNote: 'บันทึกสอบถามผ่อน DEEPAL S05 แล้ว',
    auditSeedDrive: 'ยืนยันนัดลองขับวันเสาร์ 14:00 น.', auditAdded: 'เพิ่มจากแชต AI: {name} ({model})',
    auditAssigned: 'มอบหมาย {name} ให้ {rep}', auditAccepted: '{rep} รับงาน: {name}',
    auditNote: '{rep} บันทึกโน้ตให้ {name}', auditAdvanced: '{rep} อัปเดตสถานะของ {name}',
    settingsTitle: 'ตั้งค่าโชว์รูม', settingsStore: 'ชื่อโชว์รูม', settingsLine: 'LINE OA Webhook',
    settingsBackup: 'สำรองข้อมูลรายวัน', settingsPlan: 'แพ็กเกจ', settingsReady: 'เสริมในแพ็กเกจ Pro',
    settingsBackupVal: 'SQLite Snapshot อัตโนมัติ', settingsPlanVal: 'Starter / Pro (ทดลองฟรี 30 วัน)',
    salesNavWork: 'งาน', salesNavSchedule: 'นัดหมาย', salesNavIntake: 'เพิ่มลีด',
    noDrivesRep: 'ยังไม่มีนัดทดลองขับของเซลส์คนนี้',
    statusAll: 'ทั้งหมด', statusUnassigned: 'รอมอบหมาย', statusAwaiting: 'รอรับงาน', statusBooked: 'นัดลองขับ', statusDelivered: 'ส่งมอบแล้ว',
  },
} as const;

export const demoAreaCopy: Record<keyof typeof demoCopy, Record<string, string>> = {
  th: { Bangkok: 'กรุงเทพฯ', Nonthaburi: 'นนทบุรี', 'Samut Prakan': 'สมุทรปราการ', 'Pathum Thani': 'ปทุมธานี' },
  en: {},
  zh: { Bangkok: '曼谷', Nonthaburi: '暖武里', 'Samut Prakan': '北榄', 'Pathum Thani': '巴吞他尼' },
};

const thaiSalespeople: Record<DemoSalesperson, string> = { mali: 'มะลิ', arun: 'อรุณ', somchai: 'สมชาย' };
const thaiSampleNames = new Map([
  ['sample-1', { original: 'Narin P.', localized: 'นรินทร์ พ.' }],
  ['sample-2', { original: 'Pim S.', localized: 'พิม ส.' }],
  ['sample-3', { original: 'Kanya T.', localized: 'กัญญา ท.' }],
  ['sample-4', { original: 'Wichai K.', localized: 'วิชัย ก.' }],
  ['sample-5', { original: 'Suda R.', localized: 'สุดา ร.' }],
]);

export function demoSalespersonLabel(lang: Locale, id: DemoSalesperson) {
  return lang === 'th' ? thaiSalespeople[id] : demoSalespeople[id];
}

export function demoLeadName(lang: Locale, lead: Pick<DemoLead, 'id' | 'name'>) {
  const sample = thaiSampleNames.get(lead.id);
  return lang === 'th' && sample?.original === lead.name ? sample.localized : lead.name;
}

// Extra batches keep appointment times intact and distinguish aftercare from a sales pitch.
export const extraDrafts = {
  th: {
    reminder: ['คุณ[CUSTOMER] สำหรับนัดทดลองขับ {model} เวลา {time} ให้ส่งแผนที่โชว์รูมทาง LINE ไหม{p}', 'คุณ[CUSTOMER] ก่อนมาลอง {model} เวลา {time} แจ้งฟังก์ชันที่อยากลองเป็นพิเศษได้เลยนะ{p}'],
    care: ['คุณ[CUSTOMER] ใช้ {model} เป็นอย่างไรบ้าง{p} หากมีข้อสงสัยทักมาได้เลยนะ{p}', 'ขอบคุณคุณ[CUSTOMER] ที่รับรถ {model} หากต้องการให้แนะนำการใช้งานเพิ่มเติม ยินดีช่วย{p}'],
    service: ['คุณ[CUSTOMER] ให้ช่วยเช็กกำหนดเข้าศูนย์ครั้งแรกของ {model} ไหม{p}', 'คุณ[CUSTOMER] หากต้องการคู่มือ {model} แจ้งได้เลย ยินดีส่งให้ทาง LINE {p}'],
  },
  zh: {
    reminder: ['[CUSTOMER]，您约了 {time} 试驾 {model}，需要我发一下展厅定位吗？', '[CUSTOMER]，{time} 试驾 {model} 时想重点体验哪些功能？我可以提前准备。'],
    care: ['[CUSTOMER]，提车后开 {model} 感觉怎么样？有疑问随时联系我。', '[CUSTOMER]，感谢您提车！需要我再介绍一下 {model} 的常用功能吗？'],
    service: ['[CUSTOMER]，需要我帮您查一下 {model} 的首次保养时间吗？', '[CUSTOMER]，如果需要 {model} 的使用手册，我可以通过 LINE 发给您。'],
  },
  en: {
    reminder: ['Hi [CUSTOMER], would you like directions for your {model} test drive at {time}?', 'Hi [CUSTOMER], any features you’d like to try on the {model} at {time}? I can set them up for you.'],
    care: ['Hi [CUSTOMER], how is your new {model} working out? I’m here if you have questions.', 'Thanks for picking up your {model}, [CUSTOMER]. Would a quick tour of the controls help?'],
    service: ['Hi [CUSTOMER], shall I check when your {model} is due for its first service?', 'Hi [CUSTOMER], I can send the {model} manual here on LINE. Would that help?'],
  },
};

export const demoInsights = {
  zh: {
    line: ['已记录通过 LINE 首次联系客户的话术。', '客户意向和回复时间待确认。', '确认客户收到消息后，标记已联系并记录回复。'],
    finance: ['客户询问首付 15% 的方案，希望通过 LINE 收到 72 期月供表。', '客户还在等月供明细。', '核对首付和分期条件，将月供表发到 LINE。'],
    trade: ['客户确认了试驾，希望到店时评估旧车置换价。', '旧车估价待确认。', '安排评估人员在试驾时接待客户。'],
    assigned: ['已有首次沟通记录。', '尚未确认客户的回复。', '确认客户想先了解的配置，再约定回访时间。'],
    new: ['已收到客户咨询。', '尚未指定负责人。', '分配给熟悉这款车的销售。'],
    contacted: ['销售已联系客户。', '尚未确定试驾时间。', '提供两个可选试驾时段。'],
    test_drive: ['已记录试驾预约。', '尚未记录试驾反馈。', '核对到店时间，试驾后记录客户感受。'],
    delivered: ['车辆已交付。', '交车后的使用体验待确认。', '回访客户并解答用车问题。'],
  },
  en: {
    line: ['A first LINE message is in the notes.', 'The buyer’s preferences are still open.', 'Check that the message arrived, mark the lead contacted and log the reply.'],
    finance: ['The buyer asked for a 15% down payment and a 72-month schedule via LINE.', 'The payment breakdown is pending.', 'Check the terms and send the schedule on LINE.'],
    trade: ['The buyer confirmed a test drive and requested a trade-in appraisal on arrival.', 'The trade-in value is open.', 'Arrange an appraiser for the test drive.'],
    new: ['An enquiry was logged.', 'The lead needs an owner.', 'Assign a rep who knows this model.'],
    assigned: ['The first exchange was logged.', 'The buyer’s response is unclear.', 'Check which features matter and agree on a follow-up time.'],
    contacted: ['The rep contacted the buyer.', 'A test drive has yet to be scheduled.', 'Offer two test-drive times.'],
    test_drive: ['A test drive is booked.', 'Driving feedback is pending.', 'Check the arrival time and record feedback after the drive.'],
    delivered: ['Delivery is complete.', 'The first ownership experience is still unclear.', 'Check in and answer any questions about the car.'],
  },
  th: {
    line: ['บันทึกข้อความแรกสำหรับติดต่อทาง LINE แล้ว', 'รอยืนยันความต้องการของลูกค้า', 'ตรวจสอบว่าลูกค้าได้รับข้อความแล้ว อัปเดตสถานะการติดต่อและบันทึกคำตอบ'],
    finance: ['ลูกค้าสอบถามเงินดาวน์ 15% และขอตารางผ่อน 72 งวดทาง LINE', 'ลูกค้ารอรายละเอียดค่างวด', 'ตรวจสอบเงื่อนไขแล้วส่งตารางผ่อนทาง LINE'],
    trade: ['ลูกค้ายืนยันนัดทดลองขับและขอประเมินรถคันเก่าที่โชว์รูม', 'รอราคาประเมินรถเทิร์น', 'นัดผู้ประเมินให้ตรงกับเวลาทดลองขับ'],
    new: ['ได้รับคำถามจากลูกค้าแล้ว', 'รอผู้รับผิดชอบ', 'มอบหมายให้พนักงานที่รู้จักรถรุ่นนี้'],
    assigned: ['มีบันทึกการติดต่อครั้งแรกแล้ว', 'รอยืนยันคำตอบจากลูกค้า', 'สอบถามฟังก์ชันที่สนใจและนัดเวลาติดตาม'],
    contacted: ['ฝ่ายขายติดต่อลูกค้าแล้ว', 'รอเวลานัดทดลองขับ', 'เสนอเวลาทดลองขับสองช่วงให้เลือก'],
    test_drive: ['มีนัดทดลองขับแล้ว', 'รอความคิดเห็นหลังทดลองขับ', 'ยืนยันเวลาเข้าชมและบันทึกผลหลังทดลองขับ'],
    delivered: ['ส่งมอบรถแล้ว', 'รอความคิดเห็นหลังรับรถ', 'สอบถามการใช้งานและช่วยตอบคำถาม'],
  },
};
