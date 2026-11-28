import type {Locale} from './types';
type GuideCopy={title:string;intro:string;open:string;privacy:string;print:string;sections:{id:string;title:string;steps:[string,string][]}[]};
export const guideCopy:Record<Locale,GuideCopy>={
  "zh": {
    "title": "单店上手指引",
    "intro": "店长分配，销售跟进。先用合成客户练习，再由店长确认开启真实试用。",
    "open": "登录工作台",
    "privacy": "隐私与数据",
    "print": "打印 / 保存 PDF",
    "sections": [
      {
        "id": "signin",
        "title": "登录与入店",
        "steps": [
          [
            "使用受邀邮箱",
            "在 mechanichead.com/login 选择中文、English 或ไทย。使用店长邀请的同一个邮箱；可输入邮件中的验证码或确认登录链接，也可选择同邮箱的 Google 账号。"
          ],
          [
            "完成一次验证",
            "邮箱验证码和登录链接十分钟有效，只用一次。邀请七天有效。没有入店权限时，请店长核对邮箱、邀请有效期及成员状态，不要反复注册其他账号。"
          ],
          [
            "手机打开完整浏览器",
            "邮件或聊天软件内打开异常时，复制网站地址到 Safari 或 Chrome，继续用同一受邀邮箱。不要把验证码、密码或登录邮件转发给其他人。"
          ]
        ]
      },
      {
        "id": "manager",
        "title": "店长：设置与分配",
        "steps": [
          [
            "邀请真实销售",
            "团队 → 创建邀请，填写销售本人邮箱、姓名和语言。销售登录后自动匹配，无须再配置一遍站点权限。邮件显示已提交不代表已送达；先核对任务状态和收件箱再处理。"
          ],
          [
            "从模拟数据模式开启真实试点",
            "模拟数据模式只用于练习。正式启用前，确认门店、人员、价格和数据使用安排，下载业务备份；再进入系统设置 → 试点与备份，填写确认过的费用并输入 START。免费试用两项费用填 0。系统先备份并清空模拟业务，不自动收款。"
          ],
          [
            "创建正式留资入口",
            "线索入口 → 链接与活动 → 创建留资链接，选渠道、车型和泰语，分享链接或二维码。开启真实试点后需新建真实模式链接；旧模拟链接不能用于真实获客。"
          ],
          [
            "整理后明确分配",
            "待整理中核对姓名、车型、联系方式与联系授权依据。看到疑似重复，先核对已有记录；不要靠改写电话或姓名绕过去。资料齐全后转为线索，明确选择销售并保存；等待销售接单。"
          ],
          [
            "统一录入客户",
            "使用新增客户录入人工咨询，可直接保存客户并分配销售，也可保存待整理。默认填写一种联系方式，其他资料展开填写。外部聊天仍可粘贴后核对；CSV下载模板、预览映射后导入待整理，每次1—100条、不超过 256 KB（262,144 字节），支持UTF-8或泰语Windows-874。"
          ],
          [
            "每日收尾与对账",
            "处理未分配、待接单和超时线索；核对试驾及争议。门店自有来源不会默认计新增线索费。价格和账目确认后再锁定本期账单，锁定后不可直接改费用；锁定只生成对账记录，不会扣款或开票。每日创建并下载业务备份，安全保管。业务备份不含待整理咨询和独立保存的聊天原文；已复制到线索里的文字随线索保存，系统不提供定时异地备份。"
          ]
        ]
      },
      {
        "id": "sales",
        "title": "销售：接单与跟进",
        "steps": [
          [
            "先接单",
            "在待办找到分配给自己的客户，打开后点击接单。只跟进自己有权查看的线索；看不到客户时请店长核对归属，不借用别人的账号。"
          ],
          [
            "记事实，再定下一步",
            "实际联系后主动选择电话、邮件、LINE或到店沟通，并选择真实联系结果；结果不默认成功。记录沟通内容、下一步和泰国时间的下次跟进。保存不会自动拨号或发消息。客户资料填错可在详情编辑，修改有记录。"
          ],
          [
            "安排试驾与到店",
            "约定日期后创建试驾预约；改期、取消按实际发生更新。客户实际到店才签到，实际完成才记录试驾完成。签到报错先确认已有结果，再用原待确认操作处理，不能新建预约代替重试。 试驾完成、下订和交付需确认；点错后请店长说明原因，更正最近一次状态。"
          ],
          [
            "补录自己的咨询",
            "新增客户 → 核对联系方式、车型与授权 → 保存客户；资料不全时保存待整理。自己录入的客户归自己跟进，必要时先接单。不要把昵称当唯一身份，不能假填联系授权。"
          ]
        ]
      },
      {
        "id": "recovery",
        "title": "连接异常时",
        "steps": [
          [
            "先保留原操作",
            "按钮等待或报错不代表服务器没保存。不要反复连点、新建另一条预约或客户，也不要马上清除浏览器数据。"
          ],
          [
            "恢复同一身份",
            "恢复网络，在原浏览器、原账号重新打开。需要登录时仍用同一受邀邮箱；不是成员或已停用时联系店长。不要在待确认操作期间换账号。"
          ],
          [
            "使用页面的确认入口",
            "有操作待确认时查看明细，使用重试确认；系统使用原编号核对结果。出现数据冲突先查看最新记录，普通操作仅在核对后按界面重新提交。锁账、恢复和开启试点需重走正常确认。"
          ],
          [
            "了解草稿边界",
            "留资和未提交跟进的普通草稿在当前标签页保留，重新打开时满 24 小时清除。关闭标签页、清除站点数据或换设备不保证恢复。待确认业务操作有独立回执机制，但不承诺离线跨设备同步。仍失败时记录时间、地址和错误文字给店长，截图遮住客户信息。"
          ]
        ]
      }
    ]
  },
  "en": {
    "title": "Single-store getting started",
    "intro": "Managers assign. Sales follow up. Practise with synthetic customers before the manager starts a real pilot.",
    "open": "Sign in",
    "privacy": "Privacy & data",
    "print": "Print / Save PDF",
    "sections": [
      {
        "id": "signin",
        "title": "Sign in and join",
        "steps": [
          [
            "Use the invited email",
            "Open mechanichead.com/login and choose English, 中文 or ไทย. Use the exact email your manager invited. Verify the email code or confirmation link, or choose a Google account with the same email."
          ],
          [
            "Verify once",
            "Email codes and sign-in links expire after ten minutes and are single-use. Invitations last seven days. If access is missing, ask the manager to check the email, invitation and member status rather than registering other accounts."
          ],
          [
            "Use a full mobile browser",
            "If an in-app email or chat browser fails, copy the site address into Safari or Chrome and use the same invited email. Do not forward codes, passwords or sign-in emails."
          ]
        ]
      },
      {
        "id": "manager",
        "title": "Managers: set up and assign",
        "steps": [
          [
            "Invite your sales staff",
            "Team → Create invitation: enter the salesperson’s own email, name and language. Signing in matches the invitation automatically; a second site permission setup is unnecessary. Submitted email does not prove delivery. Check the mail status and inbox before taking further action."
          ],
          [
            "From sample data mode to a live pilot",
            "Practise in Sample data mode. Before a live pilot, agree the store, staff, fees and data handling, then download a business backup. In System settings → Pilot & backups, enter the agreed prices and START. Enter 0 for both fees for a free pilot. Sample leads, test drives and statements are backed up and cleared; no payment is collected automatically."
          ],
          [
            "Create a live inquiry link",
            "Lead intake → Links & campaigns → Create a link: choose the channel, vehicle and Thai, then share the link or QR code. Create new links after starting the live pilot; sample links cannot collect live inquiries."
          ],
          [
            "Review and explicitly assign",
            "Check customer name, vehicle, contact details and consent evidence in To review. Investigate possible duplicates before creating another lead. Do not alter contact details to bypass the warning. Create the lead, explicitly choose a salesperson and save; the salesperson must then accept it."
          ],
          [
            "Capture a customer",
            "Use New customer for manual inquiries. Save the customer and optionally assign sales, or save for review. Choose one preferred contact and expand other details if needed. Pasted conversations and CSV still enter review. Preview CSV mapping before importing: 1–100 rows, up to 256 KB (262,144 bytes), UTF-8 or Thai Windows-874."
          ],
          [
            "Close the day and reconcile",
            "Review unassigned, unaccepted and overdue leads, appointments and disputes. Dealership-owned sources are not automatically charged as supplied leads. Check the agreed prices before locking a statement; locked fees cannot be edited directly. Locking does not charge the dealership or issue a tax invoice. Create and download business backups daily and store them securely. Business backups exclude inquiries awaiting review and separately stored original chats. Text already copied into a lead is included. Scheduled off-site backups are not provided."
          ]
        ]
      },
      {
        "id": "sales",
        "title": "Sales: accept and follow up",
        "steps": [
          [
            "Accept the lead",
            "Open your assigned customer from Tasks and accept it. Work only with leads you can access. Ask the manager to check ownership if a lead is missing; never share accounts."
          ],
          [
            "Record facts and the next step",
            "After actual contact, choose phone, email, LINE or an in-store conversation and explicitly select the real outcome. No success result is preselected. Record notes, the next task and follow-up in Thailand time. Saving does not call or send a message. Correct customer details from the detail screen; edits keep a history."
          ],
          [
            "Schedule and check in",
            "Create the agreed test-drive appointment, and record real reschedules or cancellations. Check in only when the customer arrives and mark a drive complete only when it happens. If check-in fails, confirm its status and use the original pending operation; do not create another appointment as a retry. Drive completion, order and delivery require confirmation. Ask the manager to correct the most recent status with a reason if entered by mistake."
          ],
          [
            "Capture your own inquiries",
            "New customer → check contact, vehicle and permission → Save customer. Save for review when incomplete. Your captures belong to your sales profile; accept the lead if prompted. A display name is not a unique identity. Never invent permission."
          ]
        ]
      },
      {
        "id": "recovery",
        "title": "When the connection fails",
        "steps": [
          [
            "Keep the original operation",
            "A spinner or error does not prove that the server failed to save. Do not click repeatedly, create a replacement appointment or customer, or clear site data immediately."
          ],
          [
            "Return with the same identity",
            "Restore the network and return using the same browser and account. Sign in with the same invited email if asked. Ask the manager about missing or disabled membership; do not switch accounts while an operation is pending."
          ],
          [
            "Use the confirmation controls",
            "Open the pending-operation details and select Confirm again. The CRM checks the original operation ID. For a conflict, review current data before using the available resubmission action. Statement lock, restore and pilot start require their normal confirmation flow again."
          ],
          [
            "Know the draft limits",
            "Unsent inquiry and follow-up drafts stay in the current tab and expire when reopened after 24 hours. Closing the tab, clearing site data or changing devices may lose them. Unconfirmed business operations use separate receipts; offline cross-device sync is not promised. If the issue remains, send the manager the time, page and error text with customer details hidden."
          ]
        ]
      }
    ]
  },
  "th": {
    "title": "คู่มือเริ่มต้นสำหรับหนึ่งโชว์รูม",
    "intro": "ผู้จัดการมอบหมาย ฝ่ายขายติดตาม ทดลองด้วยข้อมูลสังเคราะห์ก่อนให้ผู้จัดการเริ่มใช้งานจริง",
    "open": "เข้าสู่ระบบ",
    "privacy": "ความเป็นส่วนตัวและข้อมูล",
    "print": "พิมพ์ / บันทึก PDF",
    "sections": [
      {
        "id": "signin",
        "title": "เข้าสู่ระบบและเข้าโชว์รูม",
        "steps": [
          [
            "ใช้อีเมลที่ได้รับเชิญ",
            "เปิด mechanichead.com/login แล้วเลือกไทย English หรือ中文 ใช้อีเมลเดียวกับที่ผู้จัดการเชิญ ยืนยันด้วยรหัสหรือลิงก์ในอีเมล หรือเลือกบัญชี Google ที่ใช้อีเมลเดียวกัน"
          ],
          [
            "ยืนยันเพียงครั้งเดียว",
            "รหัสและลิงก์เข้าสู่ระบบมีอายุสิบนาทีและใช้ได้ครั้งเดียว คำเชิญมีอายุเจ็ดวัน หากเข้าโชว์รูมไม่ได้ ให้ผู้จัดการตรวจอีเมล คำเชิญ และสถานะสมาชิก ไม่ต้องสมัครหลายบัญชี"
          ],
          [
            "ใช้เบราว์เซอร์บนมือถือ",
            "หากเปิดจากแอปอีเมลหรือแชทแล้วมีปัญหา ให้คัดลอกที่อยู่เว็บไซต์ไปเปิดใน Safari หรือ Chrome และใช้อีเมลเดิม อย่าส่งต่อรหัสผ่าน รหัสยืนยัน หรืออีเมลเข้าสู่ระบบ"
          ]
        ]
      },
      {
        "id": "manager",
        "title": "ผู้จัดการ: ตั้งค่าและมอบหมาย",
        "steps": [
          [
            "เชิญฝ่ายขาย",
            "ทีมงาน → สร้างคำเชิญ กรอกอีเมลของพนักงาน ชื่อ และภาษา เมื่อเข้าสู่ระบบจะจับคู่คำเชิญอัตโนมัติ ไม่ต้องตั้งสิทธิ์เว็บไซต์ซ้ำ สถานะส่งคำขอแล้วไม่ได้แปลว่าได้รับอีเมลแล้ว ตรวจสถานะและกล่องจดหมายก่อนดำเนินการต่อ"
          ],
          [
            "เปลี่ยนจากโหมดข้อมูลตัวอย่างเป็นโหมดทดลองใช้จริง",
            "ใช้โหมดข้อมูลตัวอย่างเพื่อฝึกใช้งาน ก่อนใช้งานจริง ตกลงโชว์รูม ทีม ราคา และการดูแลข้อมูล แล้วดาวน์โหลดข้อมูลสำรอง ไปที่ตั้งค่าระบบ → ทดลองใช้และสำรองข้อมูล กรอกราคาที่ตกลงและ START หากใช้ฟรีให้ใส่ 0 ทั้งสองช่อง ระบบสำรองและล้างข้อมูลธุรกิจตัวอย่าง ไม่มีการเรียกเก็บเงินอัตโนมัติ"
          ],
          [
            "สร้างลิงก์รับข้อมูลจริง",
            "ช่องทางรับลูกค้า → ลิงก์และแคมเปญ → สร้างลิงก์รับข้อมูล เลือกช่องทาง รุ่นรถ และภาษาไทย แล้วแชร์ลิงก์หรือคิวอาร์ หลังเริ่มทดลองใช้จริงต้องสร้างลิงก์ใหม่ ลิงก์ตัวอย่างใช้รับข้อมูลจริงไม่ได้"
          ],
          [
            "ตรวจสอบก่อนมอบหมาย",
            "ในข้อมูลลูกค้ารอจัดเตรียม ให้ตรวจชื่อ รุ่นรถ ข้อมูลติดต่อ และหลักฐานอนุญาตให้ติดต่อ หากอาจซ้ำ ให้ตรวจรายการเดิมก่อน อย่าเปลี่ยนเบอร์หรือชื่อเพื่อข้ามคำเตือน เมื่อข้อมูลครบจึงสร้างลูกค้า เลือกพนักงานขายให้ชัดเจนและบันทึก จากนั้นฝ่ายขายต้องรับงาน"
          ],
          [
            "บันทึกลูกค้า",
            "ใช้เพิ่มลูกค้าสำหรับคำสอบถามที่บันทึกเอง บันทึกลูกค้าและมอบหมายฝ่ายขายได้ หรือบันทึกไว้เพื่อกรอกข้อมูลให้ครบ เลือกช่องทางติดต่อหลักและขยายข้อมูลอื่นเมื่อจำเป็น ข้อความแชทและ CSV จะอยู่ในข้อมูลลูกค้ารอจัดเตรียม ตรวจคอลัมน์ก่อนนำเข้า ครั้งละ 1–100 รายการ ไม่เกิน 256 KB (262,144 ไบต์) รองรับ UTF-8 หรือ Windows-874"
          ],
          [
            "สรุปงานและตรวจยอด",
            "ตรวจงานที่ยังไม่มอบหมาย ยังไม่รับงาน เกินกำหนด นัดทดลองขับ และข้อโต้แย้ง ลูกค้าที่โชว์รูมหาเองไม่ถูกคิดค่าลีดใหม่โดยอัตโนมัติ ตรวจราคาและยอดก่อนล็อกรายการ เมื่อล็อกแล้วแก้ค่าบริการโดยตรงไม่ได้ รายการสรุปไม่ใช่การรับชำระหรือใบกำกับภาษี สร้างและดาวน์โหลดข้อมูลสำรองทุกวัน เก็บอย่างปลอดภัย ข้อมูลสำรองนี้ไม่รวมข้อมูลลูกค้าที่รอจัดเตรียมหรือข้อความแชทต้นฉบับที่เก็บแยก ข้อความที่คัดลอกไว้ในข้อมูลลูกค้าจะรวมอยู่ด้วย ระบบยังไม่มีการสำรองนอกระบบตามเวลา"
          ]
        ]
      },
      {
        "id": "sales",
        "title": "ฝ่ายขาย: รับงานและติดตาม",
        "steps": [
          [
            "รับงานก่อน",
            "เปิดลูกค้าที่มอบหมายให้คุณจากงานที่ต้องทำ แล้วกดรับงาน ทำงานเฉพาะลูกค้าที่มีสิทธิ์ดู หากหาไม่พบให้ผู้จัดการตรวจผู้รับผิดชอบ อย่าใช้บัญชีของผู้อื่น"
          ],
          [
            "บันทึกสิ่งที่เกิดขึ้นจริง",
            "หลังติดต่อจริง เลือกโทรศัพท์ อีเมล LINE หรือคุยที่โชว์รูม และเลือกผลจริง ระบบไม่เลือกติดต่อสำเร็จไว้ล่วงหน้า บันทึกเนื้อหา งานถัดไป และเวลาติดตามเป็นเวลาไทย การบันทึกไม่โทรหรือส่งข้อความ แก้ข้อมูลลูกค้าจากหน้ารายละเอียดได้โดยมีประวัติการแก้ไข"
          ],
          [
            "นัดทดลองขับและเช็กอิน",
            "สร้างนัดตามที่ตกลง เปลี่ยนวันหรือยกเลิกตามจริง เช็กอินเมื่อลูกค้ามาถึง และบันทึกทดลองขับเสร็จเมื่อทำแล้วเท่านั้น หากเช็กอินมีข้อผิดพลาด ให้ตรวจผลและใช้รายการรอยืนยันเดิม อย่าสร้างนัดใหม่เพื่อแทนการลองอีกครั้ง ต้องยืนยันก่อนบันทึกทดลองขับเสร็จ จอง หรือส่งมอบ หากผิดให้ผู้จัดการแก้สถานะล่าสุดพร้อมเหตุผล"
          ],
          [
            "บันทึกลูกค้าของตน",
            "เพิ่มลูกค้า → ตรวจช่องทางติดต่อ รุ่นรถและความยินยอม → บันทึกลูกค้า หากข้อมูลไม่ครบให้บันทึกไว้เพื่อกรอกข้อมูลให้ครบ ลูกค้าที่บันทึกเป็นงานของตน กดรับงานหากระบบขอ ชื่อแสดงผลไม่ใช่ตัวระบุเฉพาะ ห้ามสร้างหลักฐานความยินยอมขึ้นเอง"
          ]
        ]
      },
      {
        "id": "recovery",
        "title": "เมื่อการเชื่อมต่อมีปัญหา",
        "steps": [
          [
            "เก็บรายการเดิมไว้",
            "หน้ารอหรือข้อผิดพลาดไม่ได้แปลว่าเซิร์ฟเวอร์ยังไม่บันทึก อย่ากดซ้ำหลายครั้ง สร้างนัดหรือลูกค้าใหม่แทน หรือล้างข้อมูลเว็บไซต์ทันที"
          ],
          [
            "กลับด้วยบัญชีเดิม",
            "เชื่อมต่อเครือข่ายแล้วกลับมาในเบราว์เซอร์และบัญชีเดิม หากต้องเข้าสู่ระบบ ให้ใช้อีเมลที่ได้รับเชิญเดิม หากไม่มีสิทธิ์หรือถูกปิดใช้งาน ให้ติดต่อผู้จัดการ อย่าเปลี่ยนบัญชีระหว่างรอยืนยัน"
          ],
          [
            "ใช้ปุ่มตรวจสอบผล",
            "เปิดรายละเอียดรายการที่รอยืนยัน แล้วกดตรวจสอบอีกครั้ง ระบบใช้รหัสรายการเดิม หากข้อมูลขัดแย้ง ให้ตรวจข้อมูลล่าสุดก่อนใช้ปุ่มส่งใหม่ตามที่หน้าจออนุญาต การล็อกยอด กู้คืน และเริ่มทดลองใช้ต้องผ่านขั้นตอนยืนยันปกติอีกครั้ง"
          ],
          [
            "เข้าใจขอบเขตแบบร่าง",
            "แบบร่างรับข้อมูลและการติดตามที่ยังไม่ส่งอยู่ในแท็บนี้ และหมดอายุเมื่อเปิดใหม่หลัง 24 ชั่วโมง การปิดแท็บ ล้างข้อมูลเว็บไซต์ หรือเปลี่ยนอุปกรณ์อาจทำให้สูญหาย รายการธุรกิจรอยืนยันมีระบบใบรับรายการแยกต่างหาก แต่ไม่รับประกันการซิงก์ออฟไลน์ข้ามอุปกรณ์ หากยังผิดพลาด ให้แจ้งผู้จัดการพร้อมเวลา หน้าเว็บ และข้อความผิดพลาด โดยปิดบังข้อมูลลูกค้าในภาพ"
          ]
        ]
      }
    ]
  }
};
