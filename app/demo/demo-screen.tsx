'use client';

import SiteFooter from '../site-footer';
import { useEffect, useReducer, useRef, useState, type Dispatch } from 'react';
import { ArrowRight, LayoutDashboard, RotateCcw, ShieldCheck, Smartphone } from 'lucide-react';
import { captureAttribution, trackEvent } from '../../lib/analytics';
import ReferralCard from '../referral-card';
import { demoAreaCopy, demoCopy } from '../../lib/demo-copy';
import {
  DEMO_STORAGE_KEY, createDemoState, demoMonth, demoMonthlyStatement, demoReducer, demoSalespeople,
  managerDemoKpis, parseDemoChat, restoreDemoState, visibleDemoLeads,
  type DemoLead, type DemoSalesperson,
} from '../../lib/demo-state';
import type { Locale } from '../../lib/types';
import QuickInquiryWidget from '../quick-inquiry-widget';
import { SiteHeader, useSiteLanguage } from '../site-shared';
import '../public.css';
import './demo.css';

type Copy = typeof demoCopy[Locale];
type Send = Dispatch<Parameters<typeof demoReducer>[1]>;
const people = Object.entries(demoSalespeople) as [DemoSalesperson, string][];

function AddLead({ copy, send }: { copy: Copy; send: Send }) {
  const [name, setName] = useState('');
  const [model, setModel] = useState('');
  const [chat, setChat] = useState('');
  const parsed = parseDemoChat(chat);

  return (
    <section className="demo-panel" aria-labelledby="demo-add">
      <h2 id="demo-add">{copy.add}</h2>
      <form className="demo-form" onSubmit={(event) => {
        event.preventDefault();
        send({ type: 'add', id: crypto.randomUUID(), name, model, chat });
        setName('');
        setModel('');
        setChat('');
      }}>
        <label>{copy.name}<input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required={!parsed.name} /></label>
        <label>{copy.model}<input value={model} onChange={(event) => setModel(event.target.value)} maxLength={80} required={!parsed.model} /></label>
        <label>{copy.paste}<textarea rows={3} maxLength={1000} value={chat} onChange={(event) => setChat(event.target.value)} placeholder={copy.pasteHint} /></label>
        <div className="demo-actions">
          {(parsed.name || parsed.model) && <button className="site-button site-button-secondary" type="button" onClick={() => {
            if (parsed.name) setName(parsed.name.slice(0, 80));
            if (parsed.model) setModel(parsed.model.slice(0, 80));
          }}>{copy.importChat}</button>}
          <button className="site-button" type="submit" disabled={!(name.trim() || parsed.name) || !(model.trim() || parsed.model)}>{copy.addButton}</button>
        </div>
      </form>
    </section>
  );
}

function SalesActions({ lead, copy, salesperson, send }: { lead: DemoLead; copy: Copy; salesperson: DemoSalesperson; send: Send }) {
  const [note, setNote] = useState('');
  const action = { id: lead.id, salesperson };
  if (!lead.accepted) {
    return <button className="site-button" type="button" onClick={() => send({ ...action, type: 'accept' })}>{copy.accept}</button>;
  }

  return (
    <div className="demo-form">
      {lead.stage === 'assigned' && <button className="site-button" type="button" onClick={() => send({ ...action, type: 'advance' })}>{copy.contacted}</button>}
      <form className="demo-inline" onSubmit={(event) => {
        event.preventDefault();
        send({ ...action, type: 'note', note });
        setNote('');
      }}>
        <label>{copy.note}<input value={note} onChange={(event) => setNote(event.target.value)} maxLength={1000} required /></label>
        <button className="site-button site-button-secondary" type="submit" disabled={!note.trim()}>{copy.saveNote}</button>
      </form>
      {(lead.stage === 'contacted' || lead.stage === 'test_drive') && (
        <form className="demo-inline" onSubmit={(event) => {
          event.preventDefault();
          const time = new FormData(event.currentTarget).get('testDrive');
          if (typeof time === 'string') send({ ...action, type: 'book', time });
        }}>
          <label>{copy.driveTime}<input type="datetime-local" name="testDrive" defaultValue={lead.testDrive} required /></label>
          <button className="site-button site-button-secondary" type="submit">{copy.book}</button>
        </form>
      )}
      {lead.stage === 'test_drive' && <button className="site-button" type="button" onClick={() => send({ ...action, type: 'advance' })}>{copy.deliver}</button>}
    </div>
  );
}

const bangkokTime = 'Asia/Bangkok';

export default function DemoScreen({ initialLang, period }: { initialLang: Locale; period: string }) {
  const { lang, change } = useSiteLanguage(initialLang, { syncMetadata: true });
  const copy = demoCopy[lang];
  const [role, setRole] = useState<'manager' | 'sales'>('manager');
  const [salesperson, setSalesperson] = useState<DemoSalesperson>('mali');
  const [formVersion, setFormVersion] = useState(0);
  const [saved, send] = useReducer((state: ReturnType<typeof createDemoState> | null, action: Parameters<Send>[0]) => {
    return demoReducer(state ?? createDemoState(period), action);
  }, null);
  const state = saved ?? createDemoState(period);
  const manager = role === 'manager';
  const viewed = useRef(false);

  useEffect(() => {
    if (viewed.current) return;
    viewed.current = true;
    captureAttribution();
    trackEvent('demo_view', { lang });
  }, [lang]);

  useEffect(() => {
    let restored = null;
    try { restored = restoreDemoState(localStorage.getItem(DEMO_STORAGE_KEY)); } catch {}
    send({ type: 'restore', state: restored ?? createDemoState(period) });
  }, [period]);

  useEffect(() => {
    if (saved) {
      try { localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(saved)); } catch {}
    }
  }, [saved]);

  const leads = visibleDemoLeads(state, manager ? 'manager' : salesperson);
  const kpis = managerDemoKpis(state);
  const statement = demoMonthlyStatement(state);
  const dateLocale = { th: 'th-TH', en: 'en-TH', zh: 'zh-CN' }[lang];
  const month = new Intl.DateTimeFormat(dateLocale, { year: 'numeric', month: 'long', timeZone: bangkokTime });
  const dateTime = new Intl.DateTimeFormat(dateLocale, { dateStyle: 'medium', timeStyle: 'short', timeZone: bangkokTime });
  const money = new Intl.NumberFormat(lang, { style: 'currency', currency: 'THB', maximumFractionDigits: 0 });
  const pilotUrl = '/pilot?utm_source=interactive_demo&utm_medium=sandbox&utm_campaign=plg&lang=' + lang;

  return (
    <div className="mcar-site demo-site" lang={lang}>
      <a className="site-skip" href="#demo-main">{copy.title}</a>
      <SiteHeader lang={lang} onChange={change} compact />
      <main className="demo-shell" id="demo-main">
        <header className="demo-intro">
          <div><h1>{copy.title}</h1><p>{copy.intro}</p></div>
          <button className="site-button site-button-secondary" type="button" onClick={() => {
            send({ type: 'reset', period: demoMonth(new Date()) });
            setFormVersion((version) => version + 1);
            setRole('manager');
            setSalesperson('mali');
          }}><RotateCcw size={16} aria-hidden="true" />{copy.reset}</button>
        </header>
        <div className="demo-controls">
          <div className="demo-switch" role="group" aria-label={copy.role}>
            <button type="button" aria-pressed={manager} onClick={() => setRole('manager')}><LayoutDashboard size={17} aria-hidden="true" />{copy.manager}</button>
            <button type="button" aria-pressed={!manager} onClick={() => setRole('sales')}><Smartphone size={17} aria-hidden="true" />{copy.sales}</button>
          </div>
          <p>{copy.sampleOnly}</p>
        </div>
        {manager && <dl className="demo-kpis" aria-live="polite">
          {Object.entries(kpis).map(([key, value]) => <div key={key}><dt>{copy[key as keyof typeof kpis]}</dt><dd>{value}</dd></div>)}
        </dl>}
        <div className={manager ? 'demo-workspace' : 'demo-workspace demo-sales'} key={formVersion}>
          <section className="demo-panel demo-leads" aria-labelledby="demo-leads">
            {!manager && (
              <>
                <label className="demo-sales-choice">{copy.salesperson}
                  <select value={salesperson} onChange={(event) => setSalesperson(event.target.value as DemoSalesperson)}>
                    {people.map(([id, name]) => <option value={id} key={id}>{name}</option>)}
                  </select>
                </label>
                <div className="demo-isolation"><ShieldCheck size={20} aria-hidden="true" />{copy.isolation}</div>
              </>
            )}
            <h2 id="demo-leads">{manager ? copy.leads : copy.myLeads}</h2>
            {leads.length === 0 && <p>{copy.empty}</p>}
            {leads.map((lead) => (
              <article className="demo-lead" key={lead.id}>
                <div className="demo-lead-head">
                  <div><h3>{lead.name}</h3><p>{[lead.model, demoAreaCopy[lang][lead.area] ?? lead.area].filter(Boolean).join(' · ')}</p></div>
                  <span className="demo-stage" data-stage={lead.stage}>{copy.stages[lead.stage]}</span>
                </div>
                {lead.testDrive && <p className="demo-time">{copy.booked} · <time dateTime={lead.testDrive + '+07:00'}>{dateTime.format(new Date(lead.testDrive + '+07:00'))}</time></p>}
                {lead.notes.length > 0 && <details className="demo-notes"><summary>{copy.note} ({lead.notes.length})</summary><ul>{lead.notes.map((note, i) => <li key={i}>{note}</li>)}</ul></details>}
                {manager ? (lead.salesperson
                  ? <p className="demo-owner">{demoSalespeople[lead.salesperson]} · {lead.accepted ? copy.accepted : copy.pending}</p>
                  : <label className="demo-assign">{copy.assign}
                    <select value="" onChange={(event) => send({ type: 'assign', id: lead.id, salesperson: event.target.value as DemoSalesperson })}>
                      <option value="" disabled>{copy.selectSales}</option>
                      {people.map(([id, name]) => <option value={id} key={id}>{name}</option>)}
                    </select>
                  </label>
                ) : <SalesActions lead={lead} salesperson={salesperson} copy={copy} send={send} />}
              </article>
            ))}
          </section>
          {manager && <aside className="demo-sidebar">
            <AddLead copy={copy} send={send} />
            <section className="demo-panel demo-statement" aria-labelledby="demo-statement">
              <h2 id="demo-statement">{copy.statement}</h2>
              <p>{month.format(new Date(statement.period + '-01T00:00:00+07:00'))}</p>
              <dl aria-live="polite">
                <div><dt>{copy.accepted}</dt><dd>{statement.accepted}</dd></div>
                <div><dt>{copy.pending}</dt><dd>{statement.pending}</dd></div>
                <div><dt>{copy.totalThb}</dt><dd>{money.format(statement.totalThb)}</dd></div>
              </dl>
              <p>{copy.statementNote}</p>
            </section>
          </aside>}
        </div>
        <div className="demo-conversion">
          <a className="site-button" href={pilotUrl}>{copy.pilot}<ArrowRight size={18} aria-hidden="true" /></a>
          <a className="site-text-link" href={`/?lang=${lang}`}>{copy.home}</a>
        </div>
        <ReferralCard lang={lang} />
      </main>
      <SiteFooter lang={lang} currentPath="/demo" />
      <QuickInquiryWidget lang={lang} />
    </div>
  );
}
