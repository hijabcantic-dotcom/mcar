export const inquiryCopy = {
  th: {
    open: 'สอบถามเรา', title: 'ติดต่อ MCar Lead', intro: 'ฝากคำถามหรือขอให้เราติดต่อกลับทางอีเมลหรือ LINE',
    close: 'ปิด', name: 'ชื่อของคุณ', email: 'อีเมล', dealership: 'ชื่อโชว์รูม (ไม่บังคับ)',
    phone: 'เบอร์โทรหรือ LINE ID (ไม่บังคับ)', message: 'ข้อความ', website: 'เว็บไซต์',
    consent: 'ฉันยินยอมให้ใช้ข้อมูลนี้เพื่อตอบกลับตาม', privacy: 'นโยบายความเป็นส่วนตัว',
    send: 'ส่งข้อความ', sending: 'กำลังส่ง…', sent: 'ได้รับข้อความแล้ว เราจะติดต่อกลับตามข้อมูลที่คุณให้ไว้',
    error: 'ส่งข้อความไม่ได้ โปรดตรวจสอบข้อมูลแล้วลองอีกครั้ง', limited: 'ส่งข้อความถี่เกินไป โปรดลองอีกครั้งภายหลัง',
    demo: 'ดูหน้าจอระบบและสมัครทดลองใช้ฟรี 30 วัน',
  },
  en: {
    open: 'Quick inquiry', title: 'Contact MCar Lead', intro: 'Ask a question or request a reply by email or LINE.',
    close: 'Close', name: 'Your name', email: 'Email address', dealership: 'Dealership (optional)',
    phone: 'Phone or LINE ID (optional)', message: 'Message', website: 'Website',
    consent: 'I agree to the use of these details to reply to me under the', privacy: 'Privacy Policy',
    send: 'Send message', sending: 'Sending…', sent: 'Message received. We’ll reply using the details you provided.',
    error: 'We couldn’t send your message. Check your details and try again.', limited: 'Too many submissions. Please try again later.',
    demo: 'View live screens & free 30-day pilot',
  },
  zh: {
    open: '快速咨询', title: '联系 MCar Lead', intro: '留下您的问题，或请我们通过电子邮件或 LINE 联系您。',
    close: '关闭', name: '您的姓名', email: '电子邮箱', dealership: '门店名称（选填）',
    phone: '电话或 LINE ID（选填）', message: '留言', website: '网站',
    consent: '我同意按以下政策使用这些信息来回复我。', privacy: '隐私政策',
    send: '发送留言', sending: '发送中…', sent: '留言已收到。我们会通过您提供的联系方式回复。',
    error: '留言发送失败，请检查所填资料后重试。', limited: '提交过于频繁，请稍后再试。',
    demo: '查看真实界面与 30 天免费试用',
  },
} as const;
