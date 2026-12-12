import { PILOT_DAYS, REFUND_WINDOW_DAYS } from './pricing-config';
import type { Locale } from './types';

export const REFUND_EFFECTIVE_DATE = '2026-12-12';

type RefundCopy = {
  title: string;
  effective: string;
  intro: string;
  sections: [title: string, body: string][];
  links: { terms: string; privacy: string; pricing: string };
};

export const refundCopy: Record<Locale, RefundCopy> = {
  th: {
    title: 'นโยบายการคืนเงิน',
    effective: 'อัปเดต 12 ธันวาคม 2026',
    intro: 'MCar Lead เป็นผู้ให้บริการระบบ CRM สำหรับโชว์รูมรถยนต์บน mechanichead.com นโยบายนี้ครอบคลุมการทดลองใช้ การคืนเงิน และการยกเลิกสมาชิก',
    sections: [
      [
        `ทดลองใช้ฟรี ${PILOT_DAYS} วัน`,
        'ช่วงทดลองใช้ไม่มีค่าใช้จ่ายและไม่ต้องใช้บัตรเครดิต เมื่อครบกำหนด ระบบจะไม่ต่ออายุหรือเรียกเก็บเงินอัตโนมัติ โชว์รูมที่ต้องการใช้ต่อสามารถเลือกสมัครแพ็กเกจแบบชำระเงินได้',
      ],
      [
        `คืนเงินเต็มจำนวนภายใน ${REFUND_WINDOW_DAYS} วันหลังชำระครั้งแรก`,
        `หากต้องการขอคืนเงินเต็มจำนวนสำหรับการชำระค่าสมาชิกครั้งแรกของแพ็กเกจรายเดือนหรือรายปี โปรดส่งอีเมลถึง {supportEmail} ภายใน ${REFUND_WINDOW_DAYS} วันปฏิทินนับจากวันที่เรียกเก็บเงิน พร้อมระบุชื่อโชว์รูมและเลขอ้างอิงคำสั่งซื้อหรือใบเสร็จ`,
      ],
      [
        'การยกเลิกสมาชิก',
        'ติดต่อ {supportEmail} เพื่อยกเลิกได้ทุกเมื่อก่อนวันต่ออายุครั้งถัดไป เมื่อยกเลิกแล้วจะไม่มีการเรียกเก็บเงินในรอบถัดไป และยังใช้พื้นที่ทำงานได้จนสิ้นสุดรอบที่ชำระเงินแล้ว',
      ],
      [
        'การต่ออายุและข้อผิดพลาดในการเรียกเก็บเงิน',
        'โดยทั่วไป ค่าต่ออายุจะไม่คืนหลังจากเริ่มรอบใหม่แล้ว ยกเว้นการเรียกเก็บเงินซ้ำ การเรียกเก็บเงินผิดพลาด หรือกรณีที่กฎหมายให้สิทธิ์ขอคืนเงิน',
      ],
      [
        'การชำระเงินและระยะเวลาคืนเงิน',
        'Paddle เป็นผู้ขายที่รับผิดชอบธุรกรรม (Merchant of Record) และประมวลผลการชำระค่าสมาชิกด้วยบัตรออนไลน์อย่างปลอดภัย พร้อมออกใบแจ้งหนี้และใบเสร็จอิเล็กทรอนิกส์ เมื่ออนุมัติการคืนเงินแล้ว เงินจะถูกส่งกลับไปยังวิธีชำระเงินเดิม โดยทั่วไปใช้เวลา 5–10 วันทำการ',
      ],
      [
        'กรรมสิทธิ์ข้อมูลและการส่งออกก่อนปิดพื้นที่ทำงาน',
        'ข้อมูลลูกค้าและลีดเป็นของโชว์รูม ผู้จัดการสามารถส่งออกข้อมูลขณะที่พื้นที่ทำงานยังเปิดใช้งาน หรือขอสำเนาข้อมูลก่อนปิดพื้นที่ได้ ดูรายละเอียดในข้อกำหนดการให้บริการ นโยบายความเป็นส่วนตัว และหน้าราคา',
      ],
    ],
    links: { terms: 'ข้อกำหนดการให้บริการ', privacy: 'นโยบายความเป็นส่วนตัว', pricing: 'ราคาและแพ็กเกจ' },
  },
  en: {
    title: 'Refund Policy',
    effective: 'Effective 12 December 2026',
    intro: 'MCar Lead operates the dealership CRM at mechanichead.com. This policy covers free pilots, subscription refunds, and cancellation.',
    sections: [
      [
        `${PILOT_DAYS}-day free pilot`,
        'The pilot is free and requires no credit card. It ends without automatic renewal or a charge. To continue using MCar Lead, the showroom can choose a paid subscription.',
      ],
      [
        `${REFUND_WINDOW_DAYS}-day full refund on your first paid subscription`,
        `To request a full refund for your first monthly or annual subscription charge, email {supportEmail} within ${REFUND_WINDOW_DAYS} calendar days of the charge. Include your showroom name and the order or receipt reference.`,
      ],
      [
        'Subscription cancellation',
        'Email {supportEmail} to cancel anytime before your next renewal date. Cancellation stops future charges and your workspace remains active through the end of the current paid period.',
      ],
      [
        'Renewals and billing errors',
        'Renewal charges are generally non-refundable once the renewal period begins. Exceptions include duplicate or erroneous charges and refunds required by your statutory rights.',
      ],
      [
        'Payment processing and refund timeline',
        'Paddle securely processes online card payments for subscriptions as Merchant of Record and issues electronic invoices and receipts. Approved refunds return to the original payment method, typically within 5–10 business days.',
      ],
      [
        'Data ownership and export before closure',
        'Your showroom owns its customer records and leads. Managers can export records while the workspace is active or request a copy before closure. See our Terms of Service, Privacy Policy, and Pricing for more details.',
      ],
    ],
    links: { terms: 'Terms of Service', privacy: 'Privacy Policy', pricing: 'Pricing' },
  },
  zh: {
    title: '退款政策',
    effective: '生效日期：2026 年 12 月 12 日',
    intro: 'MCar Lead 是 mechanichead.com 汽车门店 CRM 服务的运营方。本政策适用于免费试用、订阅退款与取消。',
    sections: [
      [
        `${PILOT_DAYS} 天免费试用`,
        '试用免费，无需信用卡。试用到期后不会自动续订或扣款。门店如需继续使用，可主动选择付费订阅。',
      ],
      [
        `首次付费后 ${REFUND_WINDOW_DAYS} 天内可申请全额退款`,
        `月付和年付订阅均可在首次扣款后 ${REFUND_WINDOW_DAYS} 个自然日内，发邮件至 {supportEmail} 申请全额退款。请在邮件中注明门店名称及订单编号或收据编号。`,
      ],
      [
        '取消订阅',
        '在下次续费日前，可随时发邮件至 {supportEmail} 取消订阅。取消后不会再扣款，工作区仍可使用至当前已付费周期结束。',
      ],
      [
        '续费与账单错误',
        '新计费周期开始后，续费款项通常不予退还。重复扣款、错误扣款或依法应退款的情况除外。',
      ],
      [
        '付款处理与退款到账时间',
        'Paddle 作为名义商户（Merchant of Record），安全处理订阅的在线银行卡付款，并提供电子发票和收据。退款获批后将原路退回，通常在 5 至 10 个工作日内到账。',
      ],
      [
        '数据归属与工作区关闭前的导出',
        '客户资料和购车线索归门店所有。店长可在工作区开放期间导出数据，也可以在关闭前申请取得副本。详情见服务条款、隐私政策与定价页。',
      ],
    ],
    links: { terms: '服务条款', privacy: '隐私政策', pricing: '方案与定价' },
  },
};
