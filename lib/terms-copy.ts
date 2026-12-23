import { REFUND_WINDOW_DAYS } from './pricing-config';
import type { Locale } from './types';

type TermsCopy = {
  title: string;
  updated: string;
  intro: string;
  sections: [string, string][];
  contact: string;
  privacyLink: string;
  pricingLink: string;
  refundLink: string;
};

export const termsCopy: Record<Locale, TermsCopy> = {
  th: {
    title: 'ข้อกำหนดการให้บริการของ MCar Lead',
    updated: 'อัปเดต 23 ธันวาคม 2026',
    intro:
      'ข้อกำหนดฉบับนี้ใช้บังคับกับการเข้าใช้งานเว็บไซต์ mechanichead.com และการทดลองใช้หรือใช้งานระบบ MCar Lead โดยโชว์รูมรถยนต์ เต็นท์รถมือสอง ผู้จัดการ และพนักงานขาย หากมีข้อสงสัยโปรดติดต่อทีมงานที่ {supportEmail}',
    contact: 'ติดต่อทีมงาน MCar Lead',
    privacyLink: 'นโยบายความเป็นส่วนตัว',
    pricingLink: 'ราคาและแพ็กเกจ',
    refundLink: 'นโยบายการคืนเงิน',
    sections: [
      [
        'ขอบเขตบริการ',
        'MCar Lead เป็นระบบ CRM ผ่านเบราว์เซอร์สำหรับโชว์รูมและเต็นท์รถ เพื่อรับและจัดระเบียบลีด มอบหมายงานให้ฝ่ายขาย ติดตามนัดทดลองขับ และตรวจสอบรายการลีดประจำเดือน เราอาจปรับปรุงฟีเจอร์หรือส่วนแสดงผลเป็นระยะโดยไม่กระทบสิทธิ์การเข้าถึงข้อมูลเดิมของโชว์รูม',
      ],
      [
        'เงื่อนไขโครงการทดลองใช้ฟรี 30 วัน',
        'โชว์รูมที่ได้รับอนุมัติเข้าร่วมโครงการนำร่องจะได้รับพื้นที่ใช้งานแยกเฉพาะร้านฟรี 30 วัน พร้อมการแนะนำการใช้งานเบื้องต้น ไม่ต้องผูกบัตรเครดิต และไม่มีการตัดเงินอัตโนมัติเมื่อครบกำหนด หลังสิ้นสุดช่วงทดลองใช้ โชว์รูมสามารถเลือกสมัครแพ็กเกจแบบชำระเงิน หรือยุติการใช้งานได้ทันที',
      ],
      [
        'แพ็กเกจสมาชิกแบบชำระเงิน การเรียกเก็บเงิน และการคืนเงิน',
        `แพ็กเกจ Starter และ Pro คิดค่าบริการต่อโชว์รูมแบบรายเดือนหรือรายปีตามหน้าราคา โดยไม่มีค่าติดตั้ง ราคายังไม่รวมภาษีที่เกี่ยวข้อง (เช่น VAT 7% ในประเทศไทย) ซึ่ง Paddle จะคำนวณตามประเทศผู้ซื้อตอนชำระเงิน ชำระค่าสมาชิกด้วยบัตรออนไลน์อย่างปลอดภัยผ่าน Paddle ซึ่งเป็นผู้ขายที่รับผิดชอบธุรกรรม (Merchant of Record) และออกใบแจ้งหนี้กับใบเสร็จอิเล็กทรอนิกส์ โชว์รูมขอคืนเงินเต็มจำนวนได้ภายใน ${REFUND_WINDOW_DAYS} วันปฏิทินนับจากการชำระครั้งแรกตามนโยบายการคืนเงิน และยกเลิกได้ทุกเมื่อก่อนวันต่ออายุเพื่อหยุดการเรียกเก็บครั้งถัดไป โดยยังใช้งานได้จนสิ้นสุดรอบที่ชำระแล้ว`,
      ],
      [
        'บัญชีผู้ใช้และสิทธิ์การเข้าถึง',
        'การเข้าใช้งานพื้นที่ของโชว์รูมต้องได้รับคำเชิญจากผู้จัดการร้าน ผู้จัดการมีหน้าที่ดูแลรายชื่อพนักงาน เปิดหรือปิดสิทธิ์เมื่อพนักงานลาออก และรักษาความปลอดภัยของบัญชีและอุปกรณ์ ผู้ใช้งานต้องไม่แบ่งปันบัญชีหรือพยายามเข้าถึงข้อมูลของโชว์รูมอื่นโดยไม่ได้รับอนุญาต',
      ],
      [
        'กรรมสิทธิ์ข้อมูลและความรับผิดชอบด้าน PDPA',
        'ข้อมูลลูกค้า รายการลีด บันทึกการติดตาม และรายการทดลองขับทั้งหมดที่นำเข้าสู่ระบบเป็นกรรมสิทธิ์ของโชว์รูม โชว์รูมรับรองว่าได้รับความยินยอมหรือมีฐานทางกฎหมายตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล (PDPA) ในการเก็บ นำเข้า และติดต่อลูกค้าผ่านระบบ และไม่ใช้ระบบเพื่อส่งข้อความสแปมหรือกระทำการที่ขัดต่อกฎหมาย',
      ],
      [
        'การเชื่อมต่อ LINE Official Account และบริการภายนอก',
        'หากผู้จัดการเลือกเชื่อมต่อ LINE Official Account หรือบริการของบุคคลที่สาม โชว์รูมต้องเป็นผู้มีสิทธิ์ตามกฎหมายในบัญชีดังกล่าว และปฏิบัติตามข้อกำหนดของแพลตฟอร์มปลายทาง หากเปิดใช้ webhook ระบบจะรับเฉพาะข้อความใหม่ที่ส่งถึง LINE OA ที่เชื่อมต่อ ระบบไม่อ่านข้อความ LINE ส่วนตัว MCar Lead ไม่รับผิดชอบต่อการหยุดชะงักหรือการเปลี่ยนแปลงนโยบายจากผู้ให้บริการภายนอก',
      ],
      [
        'ความพร้อมใช้งานของบริการและการสำรองข้อมูล',
        'เราดูแลระบบให้ทำงานอย่างต่อเนื่องและมีระบบสำรองข้อมูลประจำวัน แต่ไม่รับประกันว่าระบบจะปราศจากเหตุขัดข้องทางเทคนิคหรือการบำรุงรักษาชั่วคราว ผู้จัดการสามารถส่งออกสำเนาข้อมูลของร้านเก็บไว้ได้ตามความเหมาะสม',
      ],
      [
        'การยุติการใช้งานและการส่งออกข้อมูล',
        'โชว์รูมสามารถแจ้งยุติการใช้งานได้ทุกเมื่อโดยติดต่อ {supportEmail} ก่อนปิดพื้นที่ใช้งาน ผู้จัดการสามารถขอส่งออกข้อมูลของร้านและแจ้งขอลบข้อมูลตามขั้นตอนที่ระบุไว้ในนโยบายความเป็นส่วนตัว เราขอสงวนสิทธิ์ระงับบัญชีหากพบการใช้งานผิดวัตถุประสงค์ การละเมิดความปลอดภัย หรือการกระทำที่ผิดกฎหมาย',
      ],
      [
        'การเปลี่ยนแปลงข้อกำหนดและการติดต่อ',
        'เราอาจปรับปรุงข้อกำหนดฉบับนี้ให้สอดคล้องกับการพัฒนาบริการและกฎหมายที่เกี่ยวข้อง โดยจะเผยแพร่วันที่อัปเดตล่าสุดไว้ที่หน้านี้ หากมีคำถามหรือข้อเสนอแนะ โปรดติดต่อ {supportEmail}',
      ],
    ],
  },
  en: {
    title: 'MCar Lead Terms of Service',
    updated: 'Updated 23 December 2026',
    intro:
      'These terms govern access to mechanichead.com and use of MCar Lead by car dealerships, managers and invited sales staff. For questions about these terms, contact {supportEmail}.',
    contact: 'Contact MCar Lead',
    privacyLink: 'Privacy Policy',
    pricingLink: 'Pricing',
    refundLink: 'Refund Policy',
    sections: [
      [
        'Service scope',
        'MCar Lead provides a browser-based CRM for car dealerships to capture inquiries, assign leads to salespeople, track follow-ups and test drives, and reconcile monthly lead statements. We may improve features over time without reducing a dealership’s access to its existing records.',
      ],
      [
        '30-day free pilot terms',
        'Approved dealerships receive an isolated workspace for a free 30-day pilot with onboarding assistance. No credit card is required and no automatic charge occurs when the pilot ends. After 30 days, the dealership may choose a paid plan or stop using the service.',
      ],
      [
        'Paid subscriptions, billing, and refunds',
        `MCar Lead offers Starter and Pro subscriptions billed monthly or annually per showroom at the rates on the Pricing page. There is no setup fee. Listed prices exclude applicable taxes (such as 7% VAT in Thailand), which Paddle calculates and adds at checkout based on the buyer’s country. Paddle securely processes online card payments as Merchant of Record and issues electronic invoices and receipts. Showrooms may request a full refund within ${REFUND_WINDOW_DAYS} calendar days of the first paid charge under our Refund Policy. Cancel anytime before renewal to stop future charges and keep workspace access through the current paid period.`,
      ],
      [
        'Accounts and workspace access',
        'Access to a dealership workspace requires a manager invitation. Managers are responsible for maintaining their active staff roster, revoking access when staff leave, and safeguarding login credentials. Users must not share accounts or attempt unauthorized access to another dealership’s data.',
      ],
      [
        'Data ownership and PDPA compliance',
        'All customer records, leads, follow-up notes and test-drive entries belong to the dealership. The dealership is responsible for ensuring it has valid customer consent or another lawful basis under Thailand’s PDPA and applicable law before entering or contacting customers, and must not use the service for spam or unlawful activity.',
      ],
      [
        'LINE Official Account and third-party services',
        'Where a manager connects a LINE Official Account or other third-party service, the dealership represents that it is authorized to connect that account and will comply with the provider’s terms. The optional LINE OA webhook receives new messages sent to the connected account. MCar Lead never reads personal LINE chats. MCar Lead is not responsible for third-party outages or policy changes.',
      ],
      [
        'Availability and backups',
        'We operate the service with routine daily backups and reasonable security practices, but do not guarantee uninterrupted or error-free availability during maintenance or external outages. Managers may export dealership records for their own archives.',
      ],
      [
        'Termination and data export',
        'A dealership may end use at any time by contacting {supportEmail}. Before workspace closure, managers may request an export and subsequent deletion of store data in line with our Privacy Policy. We may suspend access in cases of abuse, security threats or unlawful use.',
      ],
      [
        'Updates and contact',
        'We may update these terms as the service evolves and will post the effective date on this page. Questions about these terms can be sent to {supportEmail}.',
      ],
    ],
  },
  zh: {
    title: 'MCar Lead 服务条款',
    updated: '更新于 2026 年 12 月 23 日',
    intro:
      '本条款适用于汽车经销商、门店经理及受邀销售人员访问 mechanichead.com 以及试用或使用 MCar Lead 服务。如对本条款有疑问，请联系 {supportEmail}。',
    contact: '联系 MCar Lead 团队',
    privacyLink: '隐私政策',
    pricingLink: '方案与定价',
    refundLink: '退款政策',
    sections: [
      [
        '服务范围',
        'MCar Lead 为汽车经销商提供浏览器端线索管理 CRM，涵盖购车线索汇总、销售分配、手机端跟进、试驾预约管理与月度线索对账。我们可能持续优化产品功能，并保障门店对既有业务数据的正常访问。',
      ],
      [
        '30 天免费试用说明',
        '审核通过的经销商将获得独立门店空间，免费试用 30 天并包含基础上手协助。试用期间无需绑定信用卡，到期不自动扣费；30 天结束后，门店可选择付费方案继续使用，也可以停止使用。',
      ],
      [
        '付费订阅、账单与退款',
        `MCar Lead 的 Starter 和 Pro 方案按门店月付或年付，价格见定价页，免开通费。页面标价不含适用税费（泰国为 7% VAT），结账时由 Paddle 按买家所在国家自动计算并外加。Paddle 作为名义商户（Merchant of Record），安全处理在线银行卡付款，并提供电子发票和收据。首次扣款后 ${REFUND_WINDOW_DAYS} 个自然日内可按退款政策申请全额退款。在续费日前可随时取消订阅，取消后仍可使用工作区至当前已付费周期结束。`,
      ],
      [
        '账号与权限管理',
        '进入门店工作区须经店长邀请。店长负责管理本店成员名单、在人员离职时及时停用访问权限，并妥善保管账号登录安全。用户不得共享账号，亦不得尝试越权访问其他门店的数据。',
      ],
      [
        '数据归属与合规责任',
        '门店录入的客户资料、购车线索、跟进记录及试驾安排归该门店所有。门店须确保已依照泰国《个人数据保护法》（PDPA）及相关适用法律取得客户同意或合法依据后再录入及联系客户，不得将本系统用于垃圾营销或违法用途。',
      ],
      [
        'LINE 官方账号与第三方服务',
        '若店长选择接入 LINE Official Account 或其他第三方服务，门店须确认对该账号拥有合法管理权限，并遵守相应平台规则。可选的 LINE OA Webhook 仅接收发送到已连接官方账号的新消息。MCar Lead 不会读取个人 LINE 聊天。MCar Lead 不对第三方平台的服务中断或政策变更承担责任。',
      ],
      [
        '服务可用性与备份',
        '我们提供日常运行维护与每日定时备份，但不保证服务在系统维护或外部网络故障期间完全不中断。店长可按需导出门店业务记录自行留存。',
      ],
      [
        '终止服务与数据导出',
        '门店可随时联系 {supportEmail} 申请终止使用。在关闭门店工作区前，店长可依隐私政策申请导出并删除门店数据。如存在恶意滥用、安全攻击或违法行为，我们保留暂停或终止访问权限的权利。',
      ],
      [
        '条款更新与联系',
        '我们可能随业务发展或法规要求更新本条款，并在本页标注最新更新日期。如有任何问题，请联系 {supportEmail}。',
      ],
    ],
  },
};
