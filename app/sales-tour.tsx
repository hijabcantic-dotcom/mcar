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
    body: 'วางแชต LINE เพื่อแยกงบและสัญญาณทดลองขับ เซลส์ตรวจแล้วบันทึก ผู้จัดการเห็นลูกค้าพร้อมซื้อทันที',
    apply: 'ทดลองใช้ฟรี 30 วัน',
    channel: 'LINE · ข้อความลูกค้า',
    budget: 'งบประมาณ', monthly: 'ผ่อนต่อเดือน', unit: '/เดือน',
    next: 'AI แนะนำขั้นถัดไป',
    plan: (monthly: string) => `เตรียมแผนผ่อน ${monthly}/เดือน และยืนยันเวลาลองขับวันเสาร์`,
  },
  zh: {
    title: '少填表，少翻聊天，',
    subtitle: 'AI 帮团队先跟最想买的人。',
    body: '粘贴 LINE 消息即可提取预算与试驾意向，销售核对建档，店长先看高意向。',
    apply: '申请 30 天免费试用',
    channel: 'LINE · 客户消息',
    budget: '购车预算', monthly: '期望月供', unit: '/月',
    next: 'AI 建议下一步',
    plan: (monthly: string) => `准备 ${monthly} 分期方案，联系确认周六试驾时间`,
  },
  en: {
    title: 'Less typing, less guesswork.',
    subtitle: 'AI puts ready buyers first.',
    body: 'Paste a LINE chat to pull out budget and visit signals so reps skip form entry and managers spot ready buyers.',
    apply: 'Start 30-day free pilot',
    channel: 'LINE · Customer chat',
    budget: 'Budget', monthly: 'Monthly target', unit: '/mo',
    next: 'AI next step',
    plan: (monthly: string) => `Prepare a ${monthly}/mo financing plan and confirm Saturday’s test drive`,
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
    </div>
  </section>;
}
