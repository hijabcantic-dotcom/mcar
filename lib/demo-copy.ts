import { publicGrowthCopy } from './site-copy';
import { demoSalespeople, type DemoLead, type DemoSalesperson } from './demo-state';
import type { Locale } from './types';

export const demoCopy = {
  th: {
    ...publicGrowthCopy.th,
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
    home: '首页', reset: '重置演示', role: '演示视图',
    manager: '店长桌面视图', sales: '销售手机视图', salesperson: '销售顾问',
    isolation: '销售顾问只能查看分配给自己的线索。',
    sampleOnly: '请仅使用虚构资料。操作进度会保存在当前浏览器。',
    total: '全部线索', unassigned: '待分配', booked: '已预约试驾', delivered: '已交车',
    statement: '月度对账', accepted: '已接收线索', pending: '待接收线索', totalThb: '示例线索费用',
    statementNote: '示例按销售顾问每接收一条线索计费 200 泰铢。',
    add: '添加示例线索', name: '客户姓名', model: '意向车型', paste: '粘贴示例聊天（选填）',
    pasteHint: '例如，分两行输入「姓名：小丽」和「车型：BYD ATTO 3」。',
    importChat: '从聊天填入资料', addButton: '添加线索', leads: '门店线索', myLeads: '我的线索',
    empty: '此视图暂无线索。', assign: '分配给', accept: '确认接单', contacted: '标记已联系',
    note: '跟进备注', saveNote: '保存备注', driveTime: '试驾日期与时间（泰国时间）',
    book: '保存试驾预约', deliver: '标记已交车', selectSales: '选择销售顾问',
    pilot: '申请 30 天免费试用',
    tabTodo: '待处理', tabActive: '进行中', tabAll: '全部', awaitingAcceptance: '待接单',
    stages: { new: '新线索', assigned: '跟进中', contacted: '已联系', test_drive: '已约试驾', delivered: '已交车' },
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
