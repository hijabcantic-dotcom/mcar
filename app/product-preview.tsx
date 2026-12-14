import {CalendarDays, ChartNoAxesColumn, ChevronRight, ContactRound, LayoutDashboard, UsersRound} from 'lucide-react';
import Brand from './brand';
import type {SiteCopy} from '../lib/site-copy';
import type {Locale} from '../lib/types';

const names = {
  latin: ['Narin', 'Suda', 'Thanawat', 'Ploy', 'Mali', 'Arun', 'Somchai'],
  th: ['นรินทร์', 'สุดา', 'ธนวัฒน์', 'พลอย', 'มะลิ', 'อรุณ', 'สมชาย'],
};

const previewCopy = {
  zh: {
    insights: '团队成效', brief: 'AI 今日简报 · 2 条待分配 · 3 场今日试驾',
    top: '本周门店 Top 3', summary: 'AI 进度摘要', note: '客户关注首付比例。建议通过 LINE 发送分期方案，再确认试驾时间。',
    ring: '今日闭环', ready: 'AI LINE 草稿已就绪',
  },
  en: {
    insights: 'Insights', brief: 'AI brief · 2 unassigned · 3 drives today',
    top: 'Weekly Top 3', summary: 'AI progress summary', note: 'The buyer asked about the down payment. Send a payment plan on LINE and confirm a test drive.',
    ring: 'Ring', ready: 'AI LINE draft ready',
  },
  th: {
    insights: 'ผลงานทีม', brief: 'สรุป AI · รอมอบหมาย 2 · ทดลองขับวันนี้ 3',
    top: 'Top 3 สัปดาห์นี้', summary: 'สรุปความคืบหน้าด้วย AI', note: 'ลูกค้าสอบถามเงินดาวน์ แนะนำให้ส่งตารางผ่อนทาง LINE แล้วนัดเวลาทดลองขับ',
    ring: 'งานวันนี้', ready: 'ร่าง AI สำหรับ LINE พร้อมแล้ว',
  },
};

type PreviewProps = {c: SiteCopy; lang?: Locale};

export function ProductScreen({c, lang = 'en', step = 0, hero = false}: PreviewProps & {step?: number; hero?: boolean}) {
  const copy = previewCopy[lang];
  const [narin, suda, thanawat, ploy, mali, arun, somchai] = names[lang === 'th' ? 'th' : 'latin'];
  const leads = [
    [narin, 'BYD ATTO 3', c.contacted, mali],
    [suda, 'BYD DOLPHIN', c.appointment, mali],
    [thanawat, 'DEEPAL S05', c.pending, arun],
    [ploy, 'BYD SEAL', c.assigned, somchai],
  ];
  const appointments = [
    ['10:30', suda, 'BYD DOLPHIN'],
    ['13:00', ploy, 'BYD SEAL'],
    ['15:30', narin, 'BYD ATTO 3'],
  ];

  return (
    <div className={'product-device ' + (hero ? 'product-hero' : '')}>
      <div className="product-window-bar"><span/><span/><span/><span className="product-window-title">MCar Lead</span></div>
      <div className="product-screen">
        <aside>
          <Brand/>
          <div className="product-screen-nav">
            <span className={step === 0 ? 'selected' : ''}><LayoutDashboard/>{c.overview}</span>
            <span><ContactRound/>{c.leads}</span>
            <span className={step === 1 ? 'selected' : ''}><CalendarDays/>{c.drives}</span>
            <span className={step === 2 ? 'selected' : ''}><ChartNoAxesColumn/>{copy.insights}</span>
            <span><UsersRound/>{c.navAccess}</span>
          </div>
          <div className="product-store"><span className="product-avatar">M</span>MCar Motors</div>
        </aside>
        <div className="product-main">
          <div className="product-greeting">
            <span>{step === 0 ? c.today : step === 1 ? c.drives : copy.insights}</span>
            <span className="product-manager">MCar Motors <ChevronRight size={14}/></span>
          </div>
          {step < 2 ? (
            <>
              <div className="product-stats">
                {[c.leadTotal, c.unassigned, c.booked].map((label, i) => (
                  <div key={label}>
                    <span>{label}</span><strong>{[12, 2, 3][i]}</strong><i className={'product-chart chart-' + i}/>
                  </div>
                ))}
              </div>
              {step === 0 && <div className="product-brief">{copy.brief}</div>}
              {step === 0 ? (
                <div className="product-table">
                  <div className="product-table-row product-table-head">
                    {[c.customer, c.model, c.stage, c.owner].map(label => <span key={label}>{label}</span>)}
                  </div>
                  {leads.map(([name, model, status, owner], i) => (
                    <div className="product-table-row" key={name}>
                      <span><i className={'product-contact-avatar avatar-' + i}>{name[0]}</i>{name}</span>
                      <span>{model}</span>
                      <span><b className={'product-status status-' + i}>{status}</b></span>
                      <span>{owner}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="product-appointments">
                  {appointments.map(([time, name, model]) => (
                    <div key={time}>
                      <strong>{time}</strong>
                      <div><b>{name}</b><span>{model}</span></div>
                      <span className="product-status">{c.appointment}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="product-insights">
              <section>
                <strong>{copy.top}</strong>
                <p>{c.booked}</p>
                {[mali, arun, somchai].map((rep, i) => (
                  <div key={rep}><span>{i + 1}</span>{rep}<b>{[3, 2, 1][i]}</b></div>
                ))}
              </section>
              <section>
                <strong>{copy.summary}</strong>
                <p>{narin} · BYD ATTO 3</p>
                <p>{copy.note}</p>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ProductPhone({c, lang = 'en'}: PreviewProps) {
  const copy = previewCopy[lang];
  const [narin, suda] = names[lang === 'th' ? 'th' : 'latin'];
  return (
    <div className="product-phone">
      <div className="phone-island"/>
      <div className="product-phone-inner">
        <h3>{c.leads}</h3>
        <div className="phone-progress">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" strokeWidth="2.5" aria-hidden="true">
            <circle cx="9" cy="9" r="7" stroke="#c7def7"/>
            <circle cx="9" cy="9" r="7" stroke="currentColor" pathLength="3" strokeDasharray="2 1" transform="rotate(-90 9 9)"/>
          </svg>
          {copy.ring} 2/3
        </div>
        <div className="phone-preview-lead">
          <strong>{narin}</strong><span>BYD ATTO 3</span>
          <b>{c.contacted}</b><div className="phone-draft">{copy.ready}</div>
        </div>
        <div className="phone-preview-lead">
          <strong>{suda}</strong><span>BYD DOLPHIN</span>
          <b>{c.appointment} · 10:30</b>
        </div>
        <div className="phone-bottom-icons"><ContactRound/><CalendarDays/><UsersRound/></div>
      </div>
    </div>
  );
}
