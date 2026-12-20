'use client';

import {ArrowRight, ChevronRight} from 'lucide-react';
import {trackEvent} from '../lib/analytics';
import {advice, readChat} from '../lib/sales-desk';
import {deskCopy, sampleChat} from '../lib/sales-desk-copy';
import type {Locale} from '../lib/types';
import './sales-tour.css';

const copy = {
  th: {
    title: 'ลดงานกรอกฟอร์มและไล่เช็กแชต',
    subtitle: 'AI ช่วยคัดลูกค้าที่พร้อมซื้อให้ก่อน',
    body: 'แค่วางแชต LINE ระบบช่วยแยกงบและสัญญาณทดลองขับ จัดลำดับความสำคัญ และแนะนำขั้นถัดไป เซลส์ไม่ต้องคีย์ข้อมูลเอง และผู้จัดการเห็นภาพรวมทันที',
    apply: 'ทดลองใช้ฟรี 30 วัน',
    channel: 'LINE · ข้อความลูกค้า',
    budget: 'งบประมาณ', monthly: 'ผ่อนต่อเดือน', unit: '/เดือน',
    next: 'AI แนะนำขั้นถัดไป',
    plan: (monthly: string) => `เตรียมแผนผ่อน ${monthly}/เดือน และยืนยันเวลาลองขับวันเสาร์`,
    benefits: [
      ['สร้างลีดไม่ต้องคีย์เอง', 'วางแชตจาก LINE หรือ Facebook ระบบแยกรุ่นรถ งบ ค่างวด และสัญญาณทดลองขับให้เซลส์ตรวจแล้วบันทึกทันที'],
      ['จัดลำดับงานวันนี้ให้อัตโนมัติ', 'AI เรียงคิวติดตามตามงบ สัญญาณทดลองขับ และงานค้าง เปิดมือถือแล้วติดต่อลูกค้าที่ใกล้ปิดการขายก่อน'],
      ['ร่างข้อความและสรุปความคืบหน้า', 'ร่างข้อความติดตามทาง LINE ได้ทั้งไทย จีน อังกฤษ พร้อมสรุปจุดติดขัดให้ผู้จัดการดูในหน้าเดียว'],
    ],
  },
  zh: {
    title: '少填表，少翻聊天，',
    subtitle: 'AI 帮团队先跟最想买的人。',
    body: '粘贴一条 LINE 咨询，自动拆出预算与试驾意向、判定优先级并生成下一步动作，销售不用手填表单，店长也不用逐个追问进展。',
    apply: '申请 30 天免费试用',
    channel: 'LINE · 客户消息',
    budget: '购车预算', monthly: '期望月供', unit: '/月',
    next: 'AI 建议下一步',
    plan: (monthly: string) => `准备 ${monthly} 分期方案，联系确认周六试驾时间`,
    benefits: [
      ['免手填建档', '粘贴 LINE 或 Facebook 聊天，自动提取车型、预算、月供与试驾意向，销售核对即可保存。'],
      ['自动排今日优先', 'AI 按购车预算、试驾信号与逾期状态排出今日跟进顺序，打开手机先联系高意向客户。'],
      ['一键话术与进展摘要', '一键起草泰/中/英 LINE 跟进回复；店长直接看 AI 汇总的客户卡点，不必翻记录追问销售。'],
    ],
  },
  en: {
    title: 'Less typing, less guesswork.',
    subtitle: 'AI puts ready buyers first.',
    body: 'Paste a LINE inquiry to pull out budget and visit signals, rank follow-up priority, and prepare the next action—so reps skip form entry and managers skip status chasing.',
    apply: 'Start 30-day free pilot',
    channel: 'LINE · Customer chat',
    budget: 'Budget', monthly: 'Monthly target', unit: '/mo',
    next: 'AI next step',
    plan: (monthly: string) => `Prepare a ${monthly}/mo financing plan and confirm Saturday’s test drive`,
    benefits: [
      ['Skip manual entry', 'Paste a LINE or Facebook chat to pull out model, budget, monthly target, and visit intent—ready to save after a quick check.'],
      ['Prioritize today’s calls', 'AI orders daily follow-ups by buying signals, test-drive intent, and overdue tasks so reps reach hot leads first.'],
      ['Instant drafts & briefs', 'Generate Thai, English, or Chinese LINE follow-up drafts in one tap, while managers read clear progress summaries without chasing updates.'],
    ],
  },
};

function baht(value: string) {
  return '฿' + Number(value).toLocaleString('en-US');
}

export default function SalesTour({lang, placement = 'home'}: {lang: Locale; placement?: 'home' | 'demo'}) {
  const c = copy[lang];
  const chat = sampleChat[lang];
  const {identity, review} = readChat(chat);
  const hint = advice(review.cues);
  const monthly = baht(review.monthly);

  return <section id="sales-ai" lang={lang} className={`sales-tour is-${placement}`} aria-labelledby="tour-title">
    <div className="sales-tour-inner">
      <div className="tour-intro">
        <h2 id="tour-title">
          {lang === 'th' ? <>ลดงานกรอกฟอร์ม<wbr/>และไล่เช็กแชต</> : c.title}
          <br/><span>{lang === 'th' ? <>AI ช่วยคัดลูกค้า<wbr/>ที่พร้อมซื้อให้ก่อน</> : c.subtitle}</span>
        </h2>
        <p>{c.body}</p>
        <a className="site-text-link" href={`/pilot?lang=${lang}`}
          onClick={() => trackEvent('sales_tour_apply', {lang, placement, step: 1})}>
          {c.apply}<ChevronRight size={18} aria-hidden="true"/>
        </a>
      </div>
      <div className="tour-frame">
        <div className="tour-chat">
          <span>{c.channel}</span>
          <p>{chat}</p>
        </div>
        <div className="tour-result">
          <span className="tour-arrow" aria-hidden="true"><ArrowRight size={15}/></span>
          <div className="tour-summary">
            <strong>{identity.model}</strong>
            <span className="tour-status">{deskCopy[lang][hint.intent]}</span>
          </div>
          <dl className="tour-fields">
            <div><dt>{c.budget}</dt><dd>{baht(review.budget)}</dd></div>
            <div><dt>{c.monthly}</dt><dd>{monthly}<small>{c.unit}</small></dd></div>
          </dl>
          <div className="tour-next">
            <span>{c.next}</span>
            <p>{c.plan(monthly)}</p>
          </div>
        </div>
      </div>
      {placement === 'home' && <div className="tour-benefits">
        {c.benefits.map(([heading, detail]) => (
          <div key={heading}>
            <h3>{heading}</h3>
            <p>{detail}</p>
          </div>
        ))}
      </div>}
    </div>
  </section>;
}
