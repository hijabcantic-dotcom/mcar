import type { Locale } from './types';

export const siteCopy={
 zh:{navProduct:'产品介绍',navFlow:'工作流程',navAccess:'角色权限',login:'登录',register:'注册',console:'进入工作台',
  eyebrow:'MCar Lead · 泰国汽车经销商 CRM',
  heroA:'汽车经销商线索管理，',
  heroB:'每一条商机都清楚推进。',
  intro:'粘贴 LINE 聊天自动建档，AI 筛出高意向客户并排好今日跟进，少填表、不漏单。',
  start:'立即试用',explore:'查看流程',preview:'界面预览（示例数据）',
  overview:'概览',leads:'线索',drives:'试驾',billing:'对账',leadTotal:'全部线索',unassigned:'待分配',booked:'已约试驾',today:'门店概览',customer:'客户',model:'意向车型',stage:'跟进阶段',owner:'负责人',contacted:'已联系',pending:'待接收',appointment:'已预约',assigned:'已分配',driveDone:'已试驾',statement:'本月对账',accepted:'已确认',disputed:'待核实',locked:'账单已锁',
  flowKicker:'全流程管理',
  flowTitle:'从首次咨询，',flowTitle2:'到试驾与交付。',
  flowBody:'销售打开手机即知今日重点，店长一屏掌握全店进展。',
  steps:['接收并分配','手机跟进与试驾','AI 复盘与团队激励'],
  stepBodies:[
   '集中管理来访与线上咨询，指派对应销售并实时查看接收状态。',
   '销售用手机浏览器记录沟通、预约试驾，并更新到店与交付进展。',
   'AI 自动提炼每条线索的沟通卡点与跟进摘要，一键起草泰/中/英 LINE 回复；配合每日待办闭环与本周 Top 3，店长不用逐单追问就能看清全店节奏。',
  ],
  accessTitle:'店长与销售，各自聚焦。',
  accessBody:'同一门店下按角色分权展示，销售只处理名下客户，店长统筹全店进度。',
  manager:'门店经理',managerBody:'分配线索、直接查看 AI 提炼的客户进展与卡点摘要，实时管理试驾日程与团队表现。',
  sales:'销售顾问',salesBody:'手机端只看本人名下客户，随时记录沟通、试驾与交车进度。',
  languages:'中文 · English · ไทย',languagesBody:'团队成员可自选界面语言，在同一门店内协同跟进。',
  faqTitle:'常见问题',
  faqQ:[
   '注册账号后就能看到门店数据吗？','团队需要下载 App 吗？','如何录入或导入现有客户咨询？','Google 登录会读取我的邮件吗？',
   'MCar Lead 是车辆库存或经销商管理系统（DMS）吗？',
   'MCar Lead 会读取个人 LINE 聊天吗？',
   '销售离职后如何交接？客户数据归谁所有？',
  ],
  faqA:[
   '注册仅建立个人账号；需由门店经理向同一邮箱发送邀请，受邀后登录即可进入门店。',
   '不需要。店长和销售直接用手机或电脑浏览器访问，数据实时同步。',
   '支持分享留资链接、手动录入、粘贴聊天文本及导入 CSV，核对后即可分配跟进。',
   '不会。系统仅读取您的 Google 姓名与已验证邮箱用于匹配门店邀请；也可随时改用邮箱验证码登录。',
   'MCar Lead 为泰国车行提供客户线索管理、销售分配、跟进记录和试驾预约。门店可沿用现有库存表或 DMS，并在浏览器中开始处理买家咨询。车架号库存台账、维修工单与财务账目仍由门店现有系统管理。',
   'MCar Lead 无权访问个人 LINE 账号或私聊记录。销售可以手动粘贴相关咨询内容，供门店核对和分配。店长也可以配置 LINE 官方账号（LINE OA）的 Webhook，接收连接后发给该官方账号的新消息。',
   '每家门店拥有独立工作区内的客户记录，店长可随时导出门店业务数据。销售只能查看分配给自己的客户线索。销售离职时，店长可以立即停用其门店访问权限，并把尚在跟进的线索重新分配给其他销售。',
  ],
  endTitle:'为您的门店开启',endTitle2:'30 天免费试用。',
  endBody:'邀请销售团队体验线索分配、手机跟进与试驾预约完整流程，无需信用卡。',
  operator:'MCar Lead 官网（mechanichead.com）',footer:'泰国新车与二手车经销商线索管理系统',privacy:'隐私政策',
  authTitle:'欢迎回来。',registerTitle:'创建您的账号。',authSub:'登录 MCar Lead，继续跟进门店线索。',registerSub:'使用邮箱创建账号，准备加入所属门店。',google:'使用 Google 继续',googleLoading:'正在加载登录方式',googleRetry:'重新加载登录方式',googlePending:'Google 登录待配置',or:'或使用邮箱验证码',email:'邮箱地址',name:'您的姓名',namePlaceholder:'选填',send:'发送验证码',sending:'正在发送',code:'6 位验证码',verify:'验证并登录',verifying:'正在验证',sent:'验证码已发送至',resend:'重新发送',change:'更换邮箱',noAccount:'还没有账号？',hasAccount:'已有账号？',inviteOnly:'注：新注册账号需经店长邀请后方可进入门店。',legacy:'原店长账号入口',home:'返回官网',magicTitle:'确认登录。',magicBody:'点击下方按钮验证邮件中的登录链接。',magicButton:'确认并进入',magicInvalid:'该登录链接已失效，请重新获取验证码。',switch:'切换账号',authSettings:'登录设置',enabled:'启用 Google 登录',save:'保存',saved:'已保存',googleId:'Google Client ID',googleSecret:'Google Client Secret',keepSecret:'留空则保留现有密钥',callback:'授权回调地址',callbackCopied:'已复制授权回调地址',callbackCopyFailed:'复制授权回调地址失败',
  errors:{NETWORK:'网络连接失败，请稍后重试。',BAD_INPUT:'请检查邮箱或输入内容。',AUTH_RATE_LIMIT:'操作过于频繁，请稍后再试。',AUTH_CODE_INVALID:'验证码无效或已过期，请重新获取。',AUTH_MAIL_FAILED:'邮件发送失败，请稍后重试。',MAIL_NOT_CONFIGURED:'邮件服务尚未配置，请联系店长。',GOOGLE_NOT_CONFIGURED:'Google 登录尚未配置，请先使用邮箱验证。',GOOGLE_AUTH_FAILED:'Google 登录未完成，请重试或改用邮箱。',GOOGLE_EMAIL_VERIFY:'请通过邮箱验证码完成地址验证。',SERVER_ERROR:'服务暂不可用，请稍后重试。'}},
 en:{navProduct:'Product',navFlow:'Workflow',navAccess:'Roles',login:'Sign in',register:'Create account',console:'Open CRM',
  eyebrow:'MCAR LEAD · CAR DEALERSHIP CRM',
  heroA:'Automotive lead management.',
  heroB:'Built for faster follow-up.',
  intro:'Paste a LINE chat to build a lead. AI flags ready buyers and ranks today’s follow-ups so your team closes faster.',
  start:'Get started',explore:'See how it works',preview:'Product preview · Sample data',
  overview:'Overview',leads:'Leads',drives:'Test drives',billing:'Statements',leadTotal:'Total leads',unassigned:'Unassigned',booked:'Test drives',today:'Store overview',customer:'Customer',model:'Vehicle',stage:'Stage',owner:'Owner',contacted:'Contacted',pending:'Awaiting reply',appointment:'Booked',assigned:'Assigned',driveDone:'Driven',statement:'Monthly statement',accepted:'Confirmed',disputed:'Pending review',locked:'Confirmed',
  flowKicker:'Clear workflow',
  flowTitle:'From first enquiry',flowTitle2:'to test drive and delivery.',
  flowBody:'Salespeople always see who to contact next; managers see store-wide progress at a glance.',
  steps:['Capture & assign','Follow up & test drive','AI summaries & team pace'],
  stepBodies:[
   'Collect enquiries from every channel, assign each lead to a salesperson and track acceptance.',
   'Log calls, schedule test drives and update showroom visits and deliveries straight from a phone browser.',
   'AI summarizes blockers and progress on every lead and drafts Thai, English, or Chinese LINE follow-ups—paired with daily completion rings, weekly Top 3, and CSV export.',
  ],
  accessTitle:'One CRM. Two focused views.',
  accessBody:'Managers oversee the whole store; salespeople work only with the leads assigned to them.',
  manager:'For managers',managerBody:'Assign leads, read AI summaries of buyer progress and blockers, manage test drives, and track team performance.',
  sales:'For sales teams',salesBody:'Open your phone browser to see your own leads, log follow-ups and book test drives.',
  languages:'English · 中文 · ไทย',languagesBody:'Each team member can use their preferred language in the same dealership.',
  faqTitle:'Frequently asked questions',
  faqQ:[
   'Does creating an account grant store access?','Do salespeople need to install an app?','How do we bring enquiries into MCar Lead?','What does Google sign-in access?',
   'Is MCar Lead a vehicle inventory or dealer management system (DMS)?',
   'Does MCar Lead read personal LINE chats?',
   'What happens when a salesperson leaves, and who owns the data?',
  ],
  faqA:[
   'No. Creating an account only sets up your profile. Your dealership manager must invite the same email before you can enter the store.',
   'No app is needed. Managers and sales use a mobile or desktop browser with live shared data.',
   'Share customer enquiry links, enter leads manually, paste chat messages or import a CSV file.',
   'Only your verified email and name to match your store invitation. We never read Gmail. Email verification codes are also supported.',
   'MCar Lead handles buyer enquiries, salesperson assignment, follow-ups and test drives for Thai dealerships. Teams can start handling enquiries in their browser alongside their existing stock list or dealer management system (DMS). Vehicle stock ledgers, workshop orders and accounting stay in the dealership’s existing systems.',
   'MCar Lead never accesses personal LINE accounts or private chat history. Salespeople can paste the relevant details from a customer enquiry for review and assignment. A store manager can also configure a LINE Official Account (LINE OA) webhook to receive new messages sent to that official account.',
   'Each dealership owns the customer records in its isolated workspace, and managers can export store records at any time. Salespeople can view only the leads assigned to them. When a salesperson leaves, a manager can immediately disable their store access and reassign active leads to other team members.',
  ],
  endTitle:'Start your dealership',endTitle2:'30-day free pilot.',
  endBody:'Try lead assignment, mobile follow-up and test-drive tracking with your team—no credit card required.',
  operator:'MCar Lead (mechanichead.com)',footer:'Lead management CRM for car dealerships in Thailand',privacy:'Privacy & data',
  authTitle:'Welcome back.',registerTitle:'Create your account.',authSub:'Sign in to MCar Lead to continue your work.',registerSub:'Start with your email to join your dealership team.',google:'Continue with Google',googleLoading:'Loading sign-in options',googleRetry:'Reload sign-in options',googlePending:'Google sign-in not configured',or:'Or use email code',email:'Email address',name:'Your name',namePlaceholder:'Optional',send:'Send code',sending:'Sending',code:'6-digit code',verify:'Verify & sign in',verifying:'Verifying',sent:'Code sent to',resend:'Resend',change:'Change email',noAccount:'No account yet?',hasAccount:'Already have an account?',inviteOnly:'Store access requires an invitation from your dealership manager.',legacy:'Legacy manager sign-in',home:'Back to website',magicTitle:'Confirm sign-in.',magicBody:'Continue to verify the sign-in link from your email.',magicButton:'Confirm & enter',magicInvalid:'This link is invalid or expired. Request a new code.',switch:'Switch account',authSettings:'Sign-in settings',enabled:'Enable Google sign-in',save:'Save',saved:'Saved',googleId:'Google Client ID',googleSecret:'Google Client Secret',keepSecret:'Leave blank to keep existing secret',callback:'Authorized redirect URI',callbackCopied:'Redirect URI copied',callbackCopyFailed:'Could not copy redirect URI',
  errors:{NETWORK:'Connection failed. Please try again.',BAD_INPUT:'Please check your email or input.',AUTH_RATE_LIMIT:'Too many attempts. Please try again later.',AUTH_CODE_INVALID:'Code is invalid or expired. Request a new one.',AUTH_MAIL_FAILED:'Email could not be sent. Please try again later.',MAIL_NOT_CONFIGURED:'Email is not configured. Contact your manager.',GOOGLE_NOT_CONFIGURED:'Google sign-in is not configured. Use email.',GOOGLE_AUTH_FAILED:'Google sign-in was not completed. Try again or use email.',GOOGLE_EMAIL_VERIFY:'Please verify this address using an email code.',SERVER_ERROR:'Unable to complete request. Try again later.'}},
 th:{navProduct:'ภาพรวมระบบ',navFlow:'ขั้นตอนใช้งาน',navAccess:'บทบาททีมงาน',login:'เข้าสู่ระบบ',register:'สร้างบัญชี',console:'เข้าใช้งานระบบ',
  eyebrow:'MCAR LEAD · ระบบ CRM โชว์รูมรถยนต์และเต็นท์รถมือสอง',
  heroA:'ระบบจัดการลีดรถยนต์',
  heroB:'ดูแลลูกค้าครบทุกขั้นตอน',
  intro:'วางแชต LINE สร้างข้อมูลลูกค้าทันที AI คัดคนพร้อมซื้อและจัดคิวติดตามวันนี้ ลดงานคีย์ ไม่พลาดลีดสำคัญ',
  start:'เริ่มต้นใช้งาน',explore:'ดูขั้นตอนใช้งาน',preview:'ตัวอย่างหน้าจอระบบ (ข้อมูลจำลอง)',
  overview:'ภาพรวม',leads:'ลีดลูกค้า',drives:'ทดลองขับ',billing:'สรุปยอด',leadTotal:'ลีดทั้งหมด',unassigned:'รอมอบหมาย',booked:'นัดทดลองขับ',today:'ภาพรวมโชว์รูม',customer:'ลูกค้า',model:'รุ่นรถ',stage:'สถานะ',owner:'ผู้ดูแล',contacted:'ติดต่อแล้ว',pending:'รอรับงาน',appointment:'นัดแล้ว',assigned:'มอบหมายแล้ว',driveDone:'ทดลองขับแล้ว',statement:'สรุปยอดเดือนนี้',accepted:'ยืนยันแล้ว',disputed:'รอตรวจสอบ',locked:'ยืนยันยอดแล้ว',
  flowKicker:'ขั้นตอนการทำงาน',
  flowTitle:'ตั้งแต่รับลีดลูกค้า',flowTitle2:'จนถึงวันส่งมอบรถ',
  flowBody:'ฝ่ายขายรู้ทันทีว่าต้องติดต่อใครต่อ ส่วนผู้จัดการเห็นความคืบหน้าทั้งโชว์รูมในหน้าเดียว',
  steps:['รับและมอบหมายงาน','ติดตามและนัดทดลองขับ','สรุป AI และผลงานทีม'],
  stepBodies:[
   'รวมลีดจากแชต เว็บไซต์ และไฟล์นำเข้าไว้ที่เดียว กดส่งต่อให้ฝ่ายขายพร้อมเห็นสถานะการรับงาน',
   'ฝ่ายขายเปิดมือถือบันทึกการคุย นัดทดลองขับ เช็กอินลูกค้ามาโชว์รูม และอัปเดตวันส่งมอบได้ทันที',
   'AI สรุปความคืบหน้าและข้อกังวลของลูกค้าแต่ละราย พร้อมร่างข้อความติดตาม LINE ภาษาไทย จีน หรืออังกฤษ ควบคู่วงแหวนงานประจำวันและ Top 3 ประจำสัปดาห์',
  ],
  accessTitle:'แบ่งหน้าที่ชัดเจน ทั้งผู้จัดการและฝ่ายขาย',
  accessBody:'ใช้ระบบเดียวร่วมกันทั้งโชว์รูม โดยฝ่ายขายเห็นเฉพาะลูกค้าของตนเอง ไม่ปะปนกัน',
  manager:'สำหรับผู้จัดการโชว์รูม',managerBody:'มอบหมายลีด อ่านสรุปความคืบหน้าและจุดติดขัดจาก AI จัดตารางทดลองขับ และติดตามผลงานทีมได้ในหน้าเดียว',
  sales:'สำหรับพนักงานฝ่ายขาย',salesBody:'เปิดมือถือเพื่อดูลีดของตนเอง บันทึกผลติดตาม และอัปเดตนัดทดลองขับได้ตลอดเวลา',
  languages:'ไทย · English · 中文',languagesBody:'พนักงานแต่ละคนเลือกภาษาที่ถนัดเพื่อทำงานร่วมกันในโชว์รูมเดียวได้',
  faqTitle:'คำถามที่พบบ่อย',
  faqQ:[
   'สมัครบัญชีแล้วเข้าดูข้อมูลโชว์รูมได้เลยหรือไม่?','ต้องดาวน์โหลดแอปลงมือถือหรือไม่?','นำรายชื่อลูกค้าเข้าสู่ระบบอย่างไร?','การเข้าสู่ระบบด้วย Google ใช้ข้อมูลอะไรบ้าง?',
   'MCar Lead เป็นระบบจัดการสต็อกรถหรือระบบ DMS หรือไม่?',
   'MCar Lead อ่านแชต LINE ส่วนตัวหรือไม่?',
   'เมื่อพนักงานขายลาออก จะส่งต่องานอย่างไร และใครเป็นเจ้าของข้อมูล?',
  ],
  faqA:[
   'ยังไม่ได้ครับ การสมัครเป็นเพียงการสร้างบัญชีส่วนตัว ต้องให้ผู้จัดการส่งคำเชิญไปยังอีเมลเดียวกันก่อนจึงจะเข้าโชว์รูมได้',
   'ไม่ต้องครับ ใช้งานผ่าน Safari หรือ Chrome บนมือถือและคอมพิวเตอร์ได้ทันที ข้อมูลซิงก์ตรงกัน',
   'แชร์ลิงก์รับข้อมูลให้ลูกค้ากรอก กรอกบันทึกเอง วางข้อความแชต หรือนำเข้าจากไฟล์ CSV แล้วแบ่งให้ฝ่ายขายได้ทันที',
   'ใช้เพียงชื่อและอีเมลจากบัญชี Google เพื่อยืนยันตัวตนและจับคู่คำเชิญของร้าน ไม่มีการอ่านอีเมลใน Gmail และเลือกเข้าด้วยรหัสอีเมลแทนได้',
   'MCar Lead ช่วยโชว์รูมรถในไทยรับข้อมูลผู้สนใจ มอบหมายงานขาย บันทึกการติดตาม และนัดทดลองขับ ทีมเริ่มจัดการลีดผ่านเบราว์เซอร์ได้ควบคู่กับรายการรถหรือ DMS เดิม ส่วนทะเบียนสต็อกตามเลขตัวถัง ใบสั่งซ่อม และบัญชียังคงจัดการในระบบเดิมของโชว์รูม',
   'MCar Lead ไม่เข้าถึงบัญชี LINE ส่วนตัวหรือประวัติแชตส่วนตัว พนักงานขายวางรายละเอียดจากข้อความที่ลูกค้าสอบถามให้ผู้จัดการตรวจสอบและมอบหมายได้ หากโชว์รูมใช้ LINE Official Account (LINE OA) ผู้จัดการสามารถตั้งค่า Webhook เพื่อรับข้อความใหม่ที่ส่งถึงบัญชีทางการหลังเชื่อมต่อ',
   'โชว์รูมเป็นเจ้าของข้อมูลลูกค้าในพื้นที่ทำงานที่แยกจากร้านอื่น และผู้จัดการส่งออกข้อมูลของร้านได้ทุกเมื่อ พนักงานขายเห็นเฉพาะลีดที่ได้รับมอบหมาย เมื่อพนักงานลาออก ผู้จัดการระงับสิทธิ์เข้าใช้งานได้ทันทีและมอบหมายลีดที่ยังติดตามอยู่ให้พนักงานคนอื่น',
  ],
  endTitle:'เริ่มใช้งาน MCar Lead',endTitle2:'ทดลองฟรี 30 วัน',
  endBody:'ทดสอบระบบรับลีด แบ่งงาน และนัดทดลองขับร่วมกับทีมขายของคุณ โดยไม่ต้องใช้บัตรเครดิต',
  operator:'เว็บไซต์ทางการ MCar Lead (mechanichead.com)',footer:'ระบบ CRM บริหารงานขายสำหรับโชว์รูมรถยนต์และเต็นท์รถมือสองในไทย',privacy:'นโยบายความเป็นส่วนตัว',
  authTitle:'ยินดีต้อนรับกลับ',registerTitle:'สร้างบัญชีของคุณ',authSub:'เข้าสู่ระบบ MCar Lead เพื่อทำงานต่อ',registerSub:'เริ่มต้นด้วยอีเมลเพื่อเตรียมเข้าร่วมทีมโชว์รูม',google:'ดำเนินการต่อด้วย Google',googleLoading:'กำลังโหลดตัวเลือกเข้าสู่ระบบ',googleRetry:'โหลดตัวเลือกอีกครั้ง',googlePending:'รอตั้งค่า Google Login',or:'หรือใช้อีเมลรับรหัส',email:'อีเมล',name:'ชื่อของคุณ',namePlaceholder:'ไม่บังคับ',send:'ส่งรหัสยืนยัน',sending:'กำลังส่ง',code:'รหัส 6 หลัก',verify:'ยืนยันและเข้าสู่ระบบ',verifying:'กำลังตรวจสอบ',sent:'ส่งรหัสแล้วไปยัง',resend:'ส่งอีกครั้ง',change:'เปลี่ยนอีเมล',noAccount:'ยังไม่มีบัญชี?',hasAccount:'มีบัญชีอยู่แล้ว?',inviteOnly:'หมายเหตุ: การเข้าโชว์รูมต้องได้รับคำเชิญจากผู้จัดการก่อน',legacy:'ทางเข้าผู้จัดการเดิม',home:'กลับหน้าเว็บไซต์',magicTitle:'ยืนยันการเข้าสู่ระบบ',magicBody:'กดปุ่มด้านล่างเพื่อยืนยันลิงก์จากอีเมลของคุณ',magicButton:'ยืนยันและเข้าสู่ระบบ',magicInvalid:'ลิงก์ไม่ถูกต้องหรือหมดอายุ โปรดขอรหัสใหม่',switch:'เปลี่ยนบัญชี',authSettings:'ตั้งค่าการเข้าสู่ระบบ',enabled:'เปิดใช้ Google Login',save:'บันทึก',saved:'บันทึกแล้ว',googleId:'Google Client ID',googleSecret:'Google Client Secret',keepSecret:'เว้นว่างเพื่อใช้รหัสเดิม',callback:'Authorized redirect URI',callbackCopied:'คัดลอกลิงก์แล้ว',callbackCopyFailed:'คัดลอกไม่สำเร็จ',
  errors:{NETWORK:'เชื่อมต่อไม่สำเร็จ โปรดลองอีกครั้ง',BAD_INPUT:'โปรดตรวจสอบอีเมลหรือข้อมูลที่กรอก',AUTH_RATE_LIMIT:'ลองบ่อยเกินไป โปรดรอสักครู่',AUTH_CODE_INVALID:'รหัสไม่ถูกต้องหรือหมดอายุ โปรดขอรหัสใหม่',AUTH_MAIL_FAILED:'ส่งอีเมลไม่สำเร็จ โปรดลองภายหลัง',MAIL_NOT_CONFIGURED:'ยังไม่ได้ตั้งค่าอีเมล โปรดติดต่อผู้จัดการ',GOOGLE_NOT_CONFIGURED:'ยังไม่ได้ตั้งค่า Google โปรดใช้อีเมลแทน',GOOGLE_AUTH_FAILED:'เข้าสู่ระบบ Google ไม่สำเร็จ โปรดลองใหม่',GOOGLE_EMAIL_VERIFY:'โปรดยืนยันอีเมลนี้ด้วยรหัสทางอีเมล',SERVER_ERROR:'ไม่สามารถดำเนินการได้ โปรดลองภายหลัง'}}
};
export type SiteCopy=typeof siteCopy.en;

export const homepageTrustCopy: Record<Locale, {
  heroTrust: readonly string[];
  momentsLabel: string;
  moments: readonly { src: string; caption: string; alt: string }[];
  roleAlts: { manager: string; sales: string };
  trustPillars: readonly [string, string][];
  endTrust: { pricing: string; migration: string; lineDemo: string };
  advisor: { title: string; body: string; alt: string };
}> = {
  th: {
    heroTrust: [
      'ทดลองฟรี 30 วัน ไม่ต้องใช้บัตร',
      'คืนเงินได้ภายใน 14 วัน (ชำระผ่าน Paddle)',
      'ส่งออกข้อมูล CSV ได้ทุกเมื่อ',
      'ไม่อ่านแชต LINE ส่วนตัว',
    ],
    momentsLabel: 'บรรยากาศการใช้งานจริงในโชว์รูมรถ',
    moments: [
      {
        src: '/images/home/moment-line-intake.jpg',
        caption: 'ตอบแชต LINE ข้างรถ แล้วบันทึกข้อมูลทันที',
        alt: 'พนักงานขายใช้มือถือข้างรถสีขาวในโชว์รูม',
      },
      {
        src: '/images/home/moment-test-drive.jpg',
        caption: 'ต้อนรับลูกค้าทดลองขับ ไม่พลาดนัดหมาย',
        alt: 'พนักงานขายพาลูกค้าสองคนเดินชมรถเอสยูวีสีเทา',
      },
      {
        src: '/images/home/moment-key-handover.jpg',
        caption: 'ติดตามครบตั้งแต่ทักครั้งแรกจนถึงวันส่งมอบ',
        alt: 'พนักงานขายส่งกุญแจให้ลูกค้าข้างรถสีขาว',
      },
    ],
    roleAlts: {
      manager: 'ผู้จัดการใช้แล็ปท็อปที่โต๊ะในโชว์รูม',
      sales: 'ที่ปรึกษาการขายถือมือถือในโชว์รูมรถ',
    },
    trustPillars: [
      ['ข้อมูลแยกเฉพาะโชว์รูม', 'แต่ละร้านมีพื้นที่ทำงานแยกอิสระ ข้อมูลลูกค้าเป็นของโชว์รูม 100% และส่งออก CSV ได้ทุกเมื่อ'],
      ['ไม่แตะแชต LINE ส่วนตัว', 'ไม่ต้องให้รหัส LINE ส่วนตัว รองรับทั้งการวางข้อความเองและเชื่อมต่อ LINE OA อย่างเป็นทางการ'],
      ['ส่งต่องานทันทีเมื่อเซลส์ออก', 'ระงับสิทธิ์พนักงานที่ลาออกได้ทันที พร้อมโอนลีดที่กำลังติดตามให้คนอื่นในทีมต่อได้ไม่สะดุด'],
    ],
    endTrust: {
      pricing: 'ราคาชัดเจน เริ่มต้น ฿1,490/เดือน',
      migration: 'ย้ายไฟล์ Excel ฟรีใน 24 ชม.',
      lineDemo: 'แอด LINE นัดดูเดโม 15 นาที',
    },
    advisor: {
      title: 'ทีมดูแลเริ่มต้นใช้งาน MCar Lead (ไทย / จีน / อังกฤษ)',
      body: 'ทีมงานตัวจริงช่วยตั้งค่าร้านให้ นัดดูเดโม 15 นาที และช่วยย้ายไฟล์ Excel ฟรีใน 24\u00A0ชม.',
      alt: 'ที่ปรึกษาการเริ่มต้นใช้งาน MCar Lead',
    },
  },
  en: {
    heroTrust: [
      '30-day free pilot, no card',
      '14-day refund via Paddle',
      'Export CSV anytime',
      'Never reads personal LINE',
    ],
    momentsLabel: 'Real showroom moments in Thailand',
    moments: [
      {
        src: '/images/home/moment-line-intake.jpg',
        caption: 'Reply on LINE beside the car and log in seconds',
        alt: 'Sales advisor using a phone beside a white car in the showroom',
      },
      {
        src: '/images/home/moment-test-drive.jpg',
        caption: 'Welcome test-drive visitors with zero missed bookings',
        alt: 'Sales advisor showing a couple a grey SUV',
      },
      {
        src: '/images/home/moment-key-handover.jpg',
        caption: 'Track every buyer from first chat to key handover',
        alt: 'Sales advisor handing a customer the keys beside a white car',
      },
    ],
    roleAlts: {
      manager: 'Manager using a laptop at a showroom desk',
      sales: 'Sales advisor holding a phone in the showroom',
    },
    trustPillars: [
      ['Isolated per showroom', 'Each dealership gets its own private workspace. You own 100% of your records and can export CSV anytime.'],
      ['Zero access to personal LINE', 'Never asks for personal LINE logins. Paste inquiries manually or connect an official LINE OA webhook.'],
      ['Instant staff handover', 'Disable access the moment a rep leaves and reassign active leads to another teammate without losing history.'],
    ],
    endTrust: {
      pricing: 'Transparent pricing from ฿1,490/mo',
      migration: 'Free 24-hour Excel migration',
      lineDemo: 'Book a 15-min demo on LINE',
    },
    advisor: {
      title: 'MCar Lead Human Onboarding Team (TH / EN / ZH)',
      body: 'Real human setup support—book a 15-min walkthrough and let us migrate your Excel leads free in 24 hours.',
      alt: 'MCar Lead onboarding advisor',
    },
  },
  zh: {
    heroTrust: [
      '30 天免费试用免绑卡',
      '14 天全额退款（Paddle 收单）',
      '数据随时导出 CSV',
      '不读取私人 LINE',
    ],
    momentsLabel: '泰国车行展厅真实工作场景',
    moments: [
      {
        src: '/images/home/moment-line-intake.jpg',
        caption: '车旁手机回复 LINE，顺手建档',
        alt: '销售顾问在展厅白色轿车旁使用手机',
      },
      {
        src: '/images/home/moment-test-drive.jpg',
        caption: '展厅接待试驾，排期不错漏',
        alt: '销售顾问陪同两位顾客参观灰色 SUV',
      },
      {
        src: '/images/home/moment-key-handover.jpg',
        caption: '从首次询价一路跟到顺利交车',
        alt: '销售顾问在白色轿车旁把车钥匙交给顾客',
      },
    ],
    roleAlts: {
      manager: '门店经理在展厅办公桌前使用笔记本电脑',
      sales: '销售顾问手持手机站在展厅内',
    },
    trustPillars: [
      ['单店独立隔离', '每家门店独立工作区，客户数据 100% 归门店所有，随时一键导出全量 CSV。'],
      ['不侵入私人聊天', '无需提供私人 LINE 账号或密码，支持手动粘贴消息或对接官方 LINE OA。'],
      ['离职秒级交接', '销售离职可立即停用权限，名下跟进中的线索无损转派给团队其他人。'],
    ],
    endTrust: {
      pricing: '透明定价 ฿1,490/月起',
      migration: '24 小时免费迁移 Excel',
      lineDemo: '加 LINE 约 15 分钟演示',
    },
    advisor: {
      title: 'MCar Lead 泰 / 中 / 英真人上手支持团队',
      body: '真人一对一协助门店开通，预约 15 分钟演示，24 小时内免费帮您迁入 Excel 客户表。',
      alt: 'MCar Lead 客户上手顾问',
    },
  },
};

export const publicGrowthCopy = {
  th: {
    workflowDemo: 'เปิดเดโมแบบโต้ตอบฉบับเต็ม', pilotDemo: 'เปิดเดโมแบบโต้ตอบ (ไม่ต้องสมัคร)',
    demoNav: 'ลองเดโม', demoCta: 'ลองใช้เดโมแบบโต้ตอบ',
    guidesLink: 'อ่านคู่มือธุรกิจโชว์รูมรถทั้งหมด',
    compareLink: 'เปรียบเทียบ MCar Lead กับ Excel, HubSpot, Zoho และ Kommo',
    title: 'ทดลองใช้ CRM โชว์รูมรถแบบโต้ตอบ',
    intro: 'ลองมอบหมายลีด สร้างข้อความติดตาม LINE ด้วย AI นัดทดลองขับ และดู Top 3 โชว์รูมด้วยข้อมูลตัวอย่าง ใช้ได้ทันทีไม่ต้องสมัคร',
    tools: 'เครื่องมือฟรีสำหรับโชว์รูมรถ', toolDescriptions: [
      'คำนวณค่างวดและดาวน์โหลดภาพใบเสนอราคาสำหรับส่งให้ลูกค้า',
      'ประเมินยอดขายที่อาจสูญเสียและดาวน์โหลดตารางติดตามลูกค้า',
      'ปรับข้อความแจ้งความเป็นส่วนตัวให้เหมาะกับโชว์รูมของคุณ',
    ],
  },
  en: {
    workflowDemo: 'Open the full interactive demo', pilotDemo: 'Open interactive demo (no signup required)',
    demoNav: 'Interactive demo', demoCta: 'Try the interactive demo',
    guidesLink: 'Read all Thailand dealership guides',
    compareLink: 'Compare MCar Lead vs Excel, HubSpot, Zoho & Kommo',
    title: 'Interactive Dealership CRM Demo',
    intro: 'Try lead assignment, AI LINE follow-up drafts, test-drive booking, and showroom Top 3 with sample data. No signup required.',
    tools: 'Free dealership tools', toolDescriptions: [
      'Estimate monthly payments and download a quote card to share with customers.',
      'Estimate the cost of missed leads and download a follow-up spreadsheet.',
      'Customize a privacy notice for your dealership’s customer enquiries.',
    ],
  },
  zh: {
    workflowDemo: '打开全功能互动演示', pilotDemo: '打开互动演示（无需注册）',
    demoNav: '互动演示', demoCta: '试用互动演示',
    guidesLink: '阅读泰国车行实战指南',
    compareLink: '对比 MCar Lead 与 Excel、HubSpot、Zoho、Kommo',
    title: '汽车经销商 CRM 互动演示',
    intro: '用门店示例数据体验线索分配、AI LINE 跟进话术、试驾预约与团队 Top 3，无需注册。',
    tools: '车行免费工具', toolDescriptions: [
      '测算分期月供，下载报价图片并发给客户。',
      '估算漏跟进带来的损失，下载客户跟进表。',
      '按门店情况定制收集客户咨询时使用的隐私告知。',
    ],
  },
} as const;
