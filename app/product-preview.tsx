import {CalendarDays, Check, ChevronRight, ContactRound, LayoutDashboard, ReceiptText, UsersRound} from 'lucide-react';
import Brand from './brand';
import type {SiteCopy} from '../lib/site-copy';

export function ProductScreen({c, step = 0, hero = false}: {c: SiteCopy; step?: number; hero?: boolean}) {
  const leads = [
    ['Narin', 'BYD ATTO 3', c.contacted, 'Mali'],
    ['Suda', 'BYD DOLPHIN', c.appointment, 'Mali'],
    ['Thanawat', 'DEEPAL S05', c.pending, 'Arun'],
    ['Ploy', 'BYD SEAL', c.assigned, 'Mali'],
  ];
  const appointments = [
    ['10:30', 'Suda', 'BYD DOLPHIN'],
    ['13:00', 'Ploy', 'BYD SEAL'],
    ['15:30', 'Narin', 'BYD ATTO 3'],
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
            <span className={step === 2 ? 'selected' : ''}><ReceiptText/>{c.billing}</span>
            <span><UsersRound/>{c.navAccess}</span>
          </div>
          <div className="product-store"><span className="product-avatar">M</span>MCar Motors</div>
        </aside>
        <div className="product-main">
          <div className="product-greeting">
            <span>{step === 0 ? c.today : step === 1 ? c.drives : c.statement}</span>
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
            <div className="product-ledger">
              <span>{c.statement}</span><strong>฿ 3,500</strong>
              <div><span>{c.accepted}</span><b>10</b></div>
              <div><span>{c.disputed}</span><b>1</b></div>
              <p><Check size={16}/>{c.locked}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ProductPhone({c}: {c: SiteCopy}) {
  return (
    <div className="product-phone">
      <div className="phone-island"/>
      <div className="product-phone-inner">
        <span className="phone-kicker">MCar Lead</span>
        <h3>{c.leads}</h3>
        <div className="phone-progress"><span>3</span><span>{c.pending}</span></div>
        {[
          ['Narin', 'BYD ATTO 3', c.contacted],
          ['Suda', 'BYD DOLPHIN', c.appointment],
        ].map(([name, model, status]) => (
          <div className="phone-preview-lead" key={name}>
            <div><strong>{name}</strong><span>{model}</span></div>
            <b>{status}</b>
            <div className="phone-note-lines"><i/><i/></div>
          </div>
        ))}
        <div className="phone-bottom-icons"><ContactRound/><CalendarDays/><UsersRound/></div>
      </div>
    </div>
  );
}
