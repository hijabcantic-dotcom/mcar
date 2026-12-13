'use client';

import SiteFooter from '../site-footer';
import { useEffect, useReducer, useRef, useState, type Dispatch } from 'react';
import { ArrowRight, LayoutDashboard, RotateCcw, ShieldCheck, Smartphone } from 'lucide-react';
import { captureAttribution, trackEvent } from '../../lib/analytics';
import ReferralCard from '../referral-card';
import { demoAreaCopy, demoCopy, demoLeadName, demoSalespersonLabel } from '../../lib/demo-copy';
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
const people = Object.keys(demoSalespeople) as DemoSalesperson[];
const salesTabs = [['todo', 'tabTodo'], ['active', 'tabActive'], ['all', 'tabAll']] as const;
type SalesTab = typeof salesTabs[number][0];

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
    return <button className="site-button demo-primary-action" type="button" onClick={() => send({ ...action, type: 'accept' })}>{copy.accept}</button>;
  }

  const bookingForm = (primary: boolean) => (
    <form className="demo-inline" onSubmit={(event) => {
      event.preventDefault();
      const time = new FormData(event.currentTarget).get('testDrive');
      if (typeof time === 'string') send({ ...action, type: 'book', time });
    }}>
      <label>{copy.driveTime}<input type="datetime-local" name="testDrive" defaultValue={lead.testDrive} required /></label>
      <button className={primary ? 'site-button' : 'site-button site-button-secondary'} type="submit">{copy.book}</button>
    </form>
  );

  return (
    <div className="demo-sales-actions">
      {lead.stage === 'assigned' && <button className="site-button demo-primary-action" type="button" onClick={() => send({ ...action, type: 'advance' })}>{copy.contacted}</button>}
      {lead.stage === 'contacted' && bookingForm(true)}
      {lead.stage === 'test_drive' && <button className="site-button demo-primary-action" type="button" onClick={() => send({ ...action, type: 'advance' })}>{copy.deliver}</button>}
      <details className="demo-action-form">
        <summary>{copy.note}</summary>
        <form className="demo-inline" onSubmit={(event) => {
          event.preventDefault();
          send({ ...action, type: 'note', note });
          setNote('');
        }}>
          <label>{copy.note}<input value={note} onChange={(event) => setNote(event.target.value)} maxLength={1000} required /></label>
          <button className="site-button site-button-secondary" type="submit" disabled={!note.trim()}>{copy.saveNote}</button>
        </form>
      </details>
      {lead.stage === 'test_drive' && (
        <details className="demo-action-form"><summary>{copy.book}</summary>{bookingForm(false)}</details>
      )}
    </div>
  );
}

const bangkokTime = 'Asia/Bangkok';

export default function DemoScreen({ initialLang, period }: { initialLang: Locale; period: string }) {
  const { lang, change } = useSiteLanguage(initialLang, { syncMetadata: true });
  const copy = demoCopy[lang];
  const [role, setRole] = useState<'manager' | 'sales'>('manager');
  const [salesperson, setSalesperson] = useState<DemoSalesperson>('mali');
  const [salesTab, setSalesTab] = useState<SalesTab>('todo');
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
  const salesLeads = {
    todo: leads.filter(lead => !lead.accepted || lead.stage === 'assigned'),
    active: leads.filter(lead => lead.accepted && lead.stage !== 'delivered'),
    all: leads,
  };
  const visibleLeads = manager ? leads : salesLeads[salesTab];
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
            setSalesTab('todo');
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
          <section className={manager ? 'demo-panel demo-leads' : 'demo-leads'} aria-labelledby="demo-leads">
            <h2 id="demo-leads">{manager ? copy.leads : copy.myLeads}</h2>
            {!manager && (
              <>
                <label className="demo-sales-choice">{copy.salesperson}
                  <select value={salesperson} onChange={(event) => setSalesperson(event.target.value as DemoSalesperson)}>
                    {people.map(id => <option value={id} key={id}>{demoSalespersonLabel(lang, id)}</option>)}
                  </select>
                </label>
                <div className="demo-isolation"><ShieldCheck size={20} aria-hidden="true" />{copy.isolation}</div>
                <div className="demo-sales-tabs" role="group" aria-label={copy.myLeads}>
                  {salesTabs.map(([tab, label]) => <button key={tab} type="button" aria-pressed={salesTab === tab} onClick={() => setSalesTab(tab)}>
                    {copy[label]}<span>{salesLeads[tab].length}</span>
                  </button>)}
                </div>
              </>
            )}
            {visibleLeads.length === 0 && <p className={manager ? undefined : 'demo-empty'}>{copy.empty}</p>}
            {visibleLeads.map((lead) => {
              const awaiting = lead.stage === 'assigned' && !lead.accepted;
              return <article className={manager ? 'demo-lead' : 'demo-lead-card'} key={lead.id}>
                <div className="demo-lead-head">
                  <div><h3>{demoLeadName(lang, lead)}</h3><p>{[lead.model, demoAreaCopy[lang][lead.area] ?? lead.area].filter(Boolean).join(' · ')}</p></div>
                  <span className="demo-stage" data-stage={awaiting ? 'awaiting' : lead.stage}>{awaiting ? copy.awaitingAcceptance : copy.stages[lead.stage]}</span>
                </div>
                {!manager && <SalesActions lead={lead} salesperson={salesperson} copy={copy} send={send} />}
                {lead.testDrive && <p className="demo-time">{copy.booked} · <time dateTime={lead.testDrive + '+07:00'}>{dateTime.format(new Date(lead.testDrive + '+07:00'))}</time></p>}
                {lead.notes.length > 0 && <details className="demo-notes"><summary>{copy.note} ({lead.notes.length})</summary><ul>{lead.notes.map((note, i) => <li key={i}>{note}</li>)}</ul></details>}
                {manager && (lead.salesperson
                  ? <p className="demo-owner">{demoSalespersonLabel(lang, lead.salesperson)} · {lead.accepted ? copy.accepted : copy.pending}</p>
                  : <label className="demo-assign">{copy.assign}
                    <select value="" onChange={(event) => send({ type: 'assign', id: lead.id, salesperson: event.target.value as DemoSalesperson })}>
                      <option value="" disabled>{copy.selectSales}</option>
                      {people.map(id => <option value={id} key={id}>{demoSalespersonLabel(lang, id)}</option>)}
                    </select>
                  </label>
                )}
              </article>;
            })}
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
