'use client';

import SiteFooter from '../site-footer';
import { useEffect, useReducer, useRef, useState, type Dispatch } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronRight, LayoutDashboard, RotateCcw, ShieldCheck, Smartphone, X } from 'lucide-react';
import { aiCopy } from '../../lib/ai-copy';
import {
  buildDemoDailyBrief, buildDemoLeadSummary, buildDemoLineDrafts, computeDemoSalesRing, computeDemoTop3,
  matchesDemoFilter, type DemoFilter, type DemoMetric,
} from '../../lib/demo-ai';
import { captureAttribution, trackEvent } from '../../lib/analytics';
import { demoAhaCopy, demoAreaCopy, demoCopy, demoLeadName, demoSalespersonLabel, type DemoAhaStep } from '../../lib/demo-copy';
import {
  DEMO_STORAGE_KEY, createDemoState, demoMonth, demoReducer, demoSalespeople,
  managerDemoKpis, parseDemoChat, restoreDemoState, visibleDemoLeads,
  type DemoState, type DemoLead, type DemoSalesperson,
} from '../../lib/demo-state';
import { advice, readChat } from '../../lib/sales-desk';
import { deskCopy, sampleChat } from '../../lib/sales-desk-copy';
import type { Locale } from '../../lib/types';
import QuickInquiryWidget from '../quick-inquiry-widget';
import { SiteHeader, useSiteLanguage } from '../site-shared';
import '../public.css';
import './demo.css';

type Copy = typeof demoCopy[Locale];
type Send = Dispatch<Parameters<typeof demoReducer>[1]>;
const people = Object.keys(demoSalespeople) as DemoSalesperson[];
const milestones: DemoAhaStep[] = ['chat', 'sales', 'manager'];
const salesTabs = [['todo', 'tabTodo'], ['active', 'tabActive'], ['all', 'tabAll']] as const;
type SalesTab = typeof salesTabs[number][0];

function interpolate(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
}

function money(value: string) {
  return value ? '฿' + Number(value).toLocaleString('en-US') : '';
}

function AddLead({ copy, lang, send, onAdd, onChat, request }: {
  copy: Copy; lang: Locale; send: Send; onAdd: () => void; onChat: () => void; request: number;
}) {
  const [name, setName] = useState('');
  const [model, setModel] = useState('');
  const [chat, setChat] = useState('');
  const section = useRef<HTMLElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const parsed = parseDemoChat(chat);
  const { identity, review } = readChat(chat);
  const hint = advice(review.cues);
  const aha = demoAhaCopy[lang];
  const desk = deskCopy[lang];
  const detectedName = parsed.name || identity.name;
  const detectedModel = parsed.model || identity.model;
  const canAdd = Boolean((name.trim() || parsed.name) && (model.trim() || parsed.model));
  const chatLabel = chat.trim() && canAdd && !name.trim() && !model.trim() ? aha.addFromChat : copy.addButton;

  useEffect(() => {
    if (!request) return;
    setChat(sampleChat.th);
    requestAnimationFrame(() => {
      section.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      textarea.current?.focus({ preventScroll: true });
    });
  }, [request]);

  function usePreset(value: string) {
    setChat(value);
    onChat();
    requestAnimationFrame(() => textarea.current?.focus());
  }

  return (
    <section className="demo-panel demo-extractor demo-stack" aria-labelledby="demo-add" ref={section}>
      <div className="demo-row"><h2 id="demo-add">{copy.add}</h2><small>{aiCopy[lang].demoPreview}</small></div>
      <div className="demo-preset-row" aria-label={aha.presetLabel}>
        <span>{aha.presetLabel}</span>
        <button type="button" onClick={() => usePreset(sampleChat.th)}>{aha.presetThai}</button>
        <button type="button" onClick={() => usePreset(aha.presetNamedText)}>{aha.presetNamed}</button>
      </div>
      <form className="demo-form" onSubmit={(event) => {
        event.preventDefault();
        send({ type: 'add', id: crypto.randomUUID(), name, model, chat });
        onChat();
        onAdd();
        setName('');
        setModel('');
        setChat('');
      }}>
        <label>{copy.paste}<textarea ref={textarea} rows={4} maxLength={1000} value={chat}
          onChange={(event) => setChat(event.target.value)} placeholder={copy.pasteHint}/></label>
        {chat.trim() && <div className="demo-extract-preview" aria-live="polite">
          <div className="demo-row">
            <strong>{aha.extractTitle}</strong>
            <span className="demo-intent" data-intent={hint.intent}>{desk.local} · {desk[hint.intent]}</span>
          </div>
          <dl className="demo-extract-grid">
            {detectedModel && <div><dt>{aha.detectedModel}</dt><dd>{detectedModel}</dd></div>}
            {review.budget && <div><dt>{aha.budget}</dt><dd>{money(review.budget)}</dd></div>}
            {review.monthly && <div><dt>{aha.monthly}</dt><dd>{money(review.monthly)}</dd></div>}
            {detectedName && <div><dt>{aha.detectedName}</dt><dd>{detectedName}</dd></div>}
          </dl>
          {review.cues.length > 0 && <div className="demo-cues">
            {review.cues.map(cue => <span key={cue}>{desk.cues[cue]}</span>)}
          </div>}
          {hint.focus && <p><b>{aha.nextStep}</b>{desk.action[hint.focus]}</p>}
        </div>}
        <div className="demo-lead-fields">
          <label>{copy.name}<input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required={!parsed.name}/></label>
          <label>{copy.model}<input value={model} onChange={(event) => setModel(event.target.value)} maxLength={80} required={!parsed.model}/></label>
        </div>
        <div className="demo-actions">
          {(parsed.name || parsed.model) && <button className="site-button site-button-secondary" type="button" onClick={() => {
            if (parsed.name) setName(parsed.name.slice(0, 80));
            if (parsed.model) setModel(parsed.model.slice(0, 80));
            onChat();
          }}>{copy.importChat}</button>}
          <button className="site-button" type="submit" disabled={!canAdd}>{chatLabel}</button>
        </div>
      </form>
    </section>
  );
}

export default function DemoScreen({ initialLang, period }: { initialLang: Locale; period: string }) {
  const { lang, change } = useSiteLanguage(initialLang, { syncMetadata: true });
  const copy = demoCopy[lang];
  const aha = demoAhaCopy[lang];
  const [role, setRole] = useState<'manager' | 'sales'>('manager');
  const [salesperson, setSalesperson] = useState<DemoSalesperson>('mali');
  const [briefOpen, setBriefOpen] = useState(true);
  const [formVersion, setFormVersion] = useState(0);
  const [completed, setCompleted] = useState<Set<DemoAhaStep>>(() => new Set());
  const [chatRequest, setChatRequest] = useState(0);
  const [salesRequest, setSalesRequest] = useState(0);
  const [managerRequest, setManagerRequest] = useState(0);
  const [salesLeadId, setSalesLeadId] = useState('');
  const [managerLeadId, setManagerLeadId] = useState('');
  const [saved, send] = useReducer((state: DemoState | null, action: Parameters<Send>[0]) => {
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
    const samples = createDemoState(restored?.period ?? period);
    if (restored) {
      for (const lead of restored.leads) {
        const seed = samples.leads.find(sample => sample.id === lead.id && sample.name === lead.name);
        if (!lead.notes.length && seed?.notes.length) lead.notes = seed.notes;
      }
    }
    send({ type: 'restore', state: restored ?? samples });
  }, [period]);

  useEffect(() => {
    if (saved) {
      try { localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(saved)); } catch {}
    }
  }, [saved]);

  function complete(step: DemoAhaStep) {
    setCompleted(previous => previous.has(step) ? previous : new Set([...previous, step]));
  }

  function tryMilestone(step: DemoAhaStep) {
    complete(step);
    if (step === 'chat') {
      setRole('manager');
      setChatRequest(value => value + 1);
      return;
    }
    if (step === 'sales') {
      const pim = state.leads.find(lead => lead.id === 'sample-2' && lead.salesperson);
      const owner = pim?.salesperson ?? salesperson;
      const target = pim ?? visibleDemoLeads(state, owner)[0];
      setSalesperson(owner);
      setSalesLeadId(target?.id ?? '');
      setSalesRequest(value => value + 1);
      setRole('sales');
      return;
    }
    setManagerLeadId(state.leads.find(lead => lead.id === 'sample-3')?.id ?? '');
    setManagerRequest(value => value + 1);
    setRole('manager');
  }

  const completedCount = completed.size;
  const pilotUrl = '/pilot?utm_source=interactive_demo&utm_medium=sandbox&utm_campaign=plg&lang=' + lang;

  return (
    <div className="mcar-site demo-site" lang={lang}>
      <a className="site-skip" href="#demo-main">{copy.title}</a>
      <SiteHeader lang={lang} onChange={change} contentNav="demo"/>
      <main className="demo-shell" id="demo-main">
        <header className="demo-intro">
          <h1>{copy.title}</h1>
          <p>{copy.intro}</p>
          <button className="demo-reset" type="button" onClick={() => {
            send({ type: 'reset', period: demoMonth(new Date()) });
            setCompleted(new Set());
            setBriefOpen(true);
            setFormVersion(version => version + 1);
            setRole('manager');
            setSalesperson('mali');
            setChatRequest(0);
            setSalesRequest(0);
            setManagerRequest(0);
            setSalesLeadId('');
            setManagerLeadId('');
          }}><RotateCcw size={16} aria-hidden="true"/>{copy.reset}</button>
        </header>

        <section className="demo-journey" aria-labelledby="demo-journey-title">
          <div className="demo-role-control">
            <div className="demo-switch" role="group" aria-label={copy.role}>
              <button type="button" aria-pressed={manager} onClick={() => setRole('manager')}><LayoutDashboard size={17} aria-hidden="true"/>{copy.manager}</button>
              <button type="button" aria-pressed={!manager} onClick={() => setRole('sales')}><Smartphone size={17} aria-hidden="true"/>{copy.sales}</button>
            </div>
            <p>{copy.sampleOnly}</p>
          </div>
          <div className="demo-journey-steps">
            <strong id="demo-journey-title">{aha.journeyTitle}</strong>
            <div>
              {milestones.map((step, index) => <button key={step} type="button" aria-pressed={completed.has(step)}
                data-done={completed.has(step)} onClick={() => tryMilestone(step)}>
                <span>{completed.has(step) ? <Check size={15} aria-hidden="true"/> : index + 1}</span>{aha.steps[step]}
              </button>)}
            </div>
          </div>
        </section>

        {manager ? <section className="demo-desktop-frame" aria-label={copy.manager}>
          <header className="demo-window-bar">
            <span className="demo-window-dots" aria-hidden="true"><i/><i/><i/></span>
            <strong>{aha.windowTitle}</strong>
            <span>{interpolate(aha.windowCount, { n: state.leads.length })}</span>
          </header>
          <div className="demo-desktop-surface">
            <Manager key={formVersion} briefOpen={briefOpen} setBriefOpen={setBriefOpen} state={state} lang={lang} send={send}
              chatRequest={chatRequest} managerLeadId={managerLeadId} managerRequest={managerRequest}
              onChat={() => complete('chat')} onManager={() => complete('manager')}/>
          </div>
        </section> : <Sales key={formVersion} state={state} lang={lang} send={send} salesperson={salesperson}
          setSalesperson={setSalesperson} selectedLeadId={salesLeadId} selectionRequest={salesRequest}
          onAction={() => complete('sales')} onBackToManager={() => setRole('manager')}/>}

        <section className="demo-aha-cta" data-active={completedCount > 0}>
          <div>
            {completedCount > 0 && <div className="demo-cta-progress"><Check size={15} aria-hidden="true"/>
              {interpolate(aha.ctaProgress, { done: completedCount })}
              <span>{milestones.filter(step => completed.has(step)).map(step => aha.steps[step]).join(' · ')}</span>
            </div>}
            <h2>{completedCount ? aha.ctaAhaTitle : aha.ctaIdleTitle}</h2>
            <p>{completedCount ? aha.ctaAhaBody : aha.ctaIdleBody}</p>
          </div>
          <div className="demo-cta-actions">
            <a className="site-button" href={pilotUrl} onClick={() => trackEvent('demo_pilot_click', { lang, milestones: completedCount })}>
              {copy.pilot}<ArrowRight size={18} aria-hidden="true"/>
            </a>
            <a className="site-text-link" href={`/pricing?lang=${lang}`}>{aha.viewPricing}<ChevronRight size={17} aria-hidden="true"/></a>
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} currentPath="/demo"/>
      <QuickInquiryWidget lang={lang}/>
    </div>
  );
}

type Workspace = { state: DemoState; lang: Locale; send: Send };
type LeadProps = { lead: DemoLead; lang: Locale };

function People({ lang }: { lang: Locale }) {
  return people.map(id => <option value={id} key={id}>{demoSalespersonLabel(lang, id)}</option>);
}

function Stage({ lead, lang }: LeadProps) {
  const copy = demoCopy[lang];
  const awaiting = lead.stage === 'assigned' && !lead.accepted;
  return <span className="demo-stage" data-stage={awaiting ? 'awaiting' : lead.stage}>
    {awaiting ? copy.awaitingAcceptance : copy.stages[lead.stage]}
  </span>;
}

function DriveTime({ lead, lang }: LeadProps) {
  if (!lead.testDrive) return null;
  const time = lead.testDrive + '+07:00';
  const [day, clock] = lead.testDrive.split('T');
  const [year, month, date] = day.split('-');
  const label = lang === 'zh' ? day : lang === 'th' ? date + '/' + month + '/' + (Number(year) + 543)
    : date + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(month) - 1] + ' ' + year;
  return <time className="demo-stage" dateTime={time}>{label} · {clock.slice(0, 5)}</time>;
}

function modelArea({ lead, lang }: LeadProps) {
  return [lead.model, demoAreaCopy[lang][lead.area] ?? lead.area].filter(Boolean).join(' · ');
}

function Owner({ lead, lang, send, detail }: LeadProps & { send: Send; detail?: boolean }) {
  const copy = demoCopy[lang];
  if (lead.salesperson) return <span>{demoSalespersonLabel(lang, lead.salesperson)}
    {detail && ' · ' + (lead.accepted ? copy.ownerAccepted : copy.awaitingAcceptance)}
  </span>;
  return <label className="demo-assign">{copy.assign}
    <select value="" onChange={event => send({ type: 'assign', id: lead.id, salesperson: event.target.value as DemoSalesperson })}>
      <option value="" disabled>{copy.selectSales}</option><People lang={lang}/>
    </select>
  </label>;
}

function History({ lead, lang }: LeadProps) {
  const copy = demoCopy[lang];
  return <section className="demo-panel">
    <h3>{copy.history} ({lead.notes.length})</h3>
    {lead.notes.length ? <ol className="demo-history">
      {lead.notes.slice().reverse().map((note, index) => <li key={lead.notes.length - index} dir="auto"
        lang={/[ก-๛]/.test(note) ? 'th' : undefined}>{note}</li>)}
    </ol> : <p>{copy.noNotes}</p>}
  </section>;
}

function CopyButton({ text, lang, coaching, onAction }: { text: string; lang: Locale; coaching?: boolean; onAction?: () => void }) {
  const [feedback, setFeedback] = useState('');
  const copy = aiCopy[lang];
  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(''), 2400);
    return () => window.clearTimeout(timer);
  }, [feedback]);
  return <button className="demo-link" type="button" aria-live="polite" onClick={async () => {
    onAction?.();
    try {
      await navigator.clipboard.writeText(text);
      setFeedback(coaching ? copy.coachingCopied : copy.copied);
    } catch { setFeedback(demoCopy[lang].copyFailed); }
  }}>{feedback || copy.copyBtn}</button>;
}

function AiHeading({ title, lang }: { title: string; lang: Locale }) {
  return <div className="demo-row"><h3>{title}</h3><small>{aiCopy[lang].demoPreview}</small></div>;
}

function ManagerDrawer({ lead, lang, send, close }: LeadProps & { send: Send; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(lead.notes.length > 0);
  const copy = demoCopy[lang];
  const ai = aiCopy[lang];
  const result = expanded ? buildDemoLeadSummary(lead, lang) : null;
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog className="demo-drawer" aria-labelledby="demo-customer" ref={ref}
    onClose={event => { if (!event.currentTarget.open) close(); }}
    onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
    <div className="demo-stack">
      <header className="demo-row">
        <h2 id="demo-customer">{demoLeadName(lang, lead)}</h2>
        <button type="button" className="demo-close" aria-label={copy.close} onClick={() => ref.current?.close()}><X size={19}/></button>
      </header>
      <div className="demo-row"><span>{modelArea({ lead, lang })}</span><Stage lead={lead} lang={lang}/></div>
      <div className="demo-row"><Owner lead={lead} lang={lang} send={send} detail/><DriveTime lead={lead} lang={lang}/></div>
      <section className="demo-panel demo-stack">
        <AiHeading title={ai.summaryTitle} lang={lang}/>
        {!lead.notes.length ? <><p>{ai.summaryEmpty}</p><small>{copy.tryNotes}</small></>
          : !result ? <button className="site-button" onClick={() => setExpanded(true)}>{ai.summaryBtn}</button>
          : <div className="demo-summary" aria-live="polite">
            <h4>{copy.overview}</h4><p>{result.summary}</p>
            <h4>{ai.blockerLabel}</h4><p>{result.blocker}</p>
            <h4>{ai.actionLabel}</h4><p>{result.nextStep}</p>
            <h4>{ai.coachingLabel}</h4><p lang="th">{result.thaiCoachingTip}</p>
            <CopyButton text={result.thaiCoachingTip} lang={lang} coaching/>
          </div>}
        <small>{copy.local} {ai.privacyHint}</small>
      </section>
      <History lead={lead} lang={lang}/>
    </div>
  </dialog>;
}

function Top3({ state, lang }: Pick<Workspace, 'state' | 'lang'>) {
  const [metric, setMetric] = useState<DemoMetric>('speed');
  const copy = demoCopy[lang];
  return <section className="demo-panel demo-stack">
    <h3>{copy.top}</h3>
    <div className="demo-switch" role="group" aria-label={copy.top}>
      {(['speed', 'drives', 'deals'] as const).map(key =>
        <button type="button" key={key} aria-pressed={metric === key} onClick={() => setMetric(key)}>{copy[key]}</button>)}
    </div>
    <ol className="demo-ranks" aria-live="polite">
      {computeDemoTop3(state, metric).map(({ salesperson, value }, index) => <li key={salesperson}>
        <span>{index + 1}</span>{demoSalespersonLabel(lang, salesperson)}
        <strong>{value}{metric === 'speed' && ' ' + copy.minute}</strong>
      </li>)}
    </ol>
    {metric === 'speed' && <small>{copy.speedHint}</small>}
  </section>;
}

function Manager({ state, lang, send, briefOpen, setBriefOpen, chatRequest, managerLeadId, managerRequest, onChat, onManager }: Workspace & {
  briefOpen: boolean; setBriefOpen: (open: boolean) => void; chatRequest: number; managerLeadId: string;
  managerRequest: number; onChat: () => void; onManager: () => void;
}) {
  const [filter, setFilter] = useState<DemoFilter>('total');
  const [selected, setSelected] = useState('');
  const list = useRef<HTMLElement>(null);
  const copy = demoCopy[lang];
  const ai = aiCopy[lang];
  const kpis = managerDemoKpis(state);
  const visible = state.leads.filter(lead => matchesDemoFilter(lead, filter));
  const current = state.leads.find(lead => lead.id === selected);
  const tasks = briefOpen ? buildDemoDailyBrief(state, lang) : null;

  useEffect(() => {
    if (managerRequest && managerLeadId) setSelected(managerLeadId);
  }, [managerLeadId, managerRequest]);

  function locate(key: DemoFilter, milestone = false) {
    setFilter(key);
    if (milestone) onManager();
    list.current?.focus({ preventScroll: true });
    list.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  function openLead(lead: DemoLead) {
    setSelected(lead.id);
    if (lead.notes.length) onManager();
  }

  return <>
    <div className="demo-kpis" role="group" aria-label={copy.leads}>
      {(Object.keys(kpis) as (keyof typeof kpis)[]).map(key =>
        <button key={key} type="button" aria-pressed={key === filter} onClick={() => setFilter(key === filter ? 'total' : key)}>
          {copy[key]}<strong>{kpis[key]}</strong>
        </button>)}
    </div>
    <div className="demo-workspace">
      <section className="demo-panel demo-leads" ref={list} tabIndex={-1} aria-labelledby="demo-leads">
        <div className="demo-row">
          <h2 id="demo-leads">{copy.leads}</h2>
          {filter !== 'total' && <button className="demo-link" type="button" onClick={() => setFilter('total')}>
            {copy.tasks[filter]} · {visible.length}<X size={14} aria-label={copy.close}/>
          </button>}
        </div>
        {!visible.length && <p>{copy.empty}</p>}
        {visible.map((lead, index) => {
          const latest = lead.notes.at(-1) ?? '';
          const signal = latest ? advice(readChat(latest).review.cues) : null;
          const intent = signal?.intent === 'high' ? 'high' : signal?.focus && signal.intent !== 'hold' ? 'warm' : null;
          return <article className="demo-lead" key={lead.id} onClick={event => {
            if (event.target instanceof Element && event.target.closest('label, select, button')) return;
            event.currentTarget.querySelector('button')?.focus({ preventScroll: true });
            openLead(lead);
          }}>
            <span className="demo-lead-avatar" data-tone={index % 4} aria-hidden="true">{demoLeadName(lang, lead).trim().charAt(0)}</span>
            <div>
              <h3>{demoLeadName(lang, lead)}{intent && <span className="demo-intent" data-intent={intent}>{deskCopy[lang][intent]}</span>}</h3>
              <p>{modelArea({ lead, lang })}</p>
              {latest && <p className="demo-excerpt" lang={/[ก-๛]/.test(latest) ? 'th' : undefined}>{latest}</p>}
              <DriveTime lead={lead} lang={lang}/>
            </div>
            <div className="demo-owner">
              <div className="demo-row"><Stage lead={lead} lang={lang}/><Owner lead={lead} lang={lang} send={send}/></div>
              <button type="button" className="demo-link" aria-haspopup="dialog" aria-label={copy.details + ' · ' + demoLeadName(lang, lead)} onClick={() => openLead(lead)}>
                {copy.details}<ChevronRight size={16}/>
              </button>
            </div>
          </article>;
        })}
      </section>
      <aside className="demo-stack">
        <AddLead copy={copy} lang={lang} send={send} request={chatRequest} onChat={onChat} onAdd={() => locate('total')}/>
        <section className="demo-panel demo-stack demo-brief">
          <AiHeading title={ai.briefTitle} lang={lang}/>
          {!tasks ? <p>{ai.briefIdle}</p> : <div className="demo-tasks" aria-live="polite">
            {tasks.map(({ filter: key, priority, count, label }) =>
              <button type="button" key={key} aria-pressed={key === filter} onClick={() => locate(key, true)}>
                <small>{priority}</small>{label}<strong>{count}</strong><ChevronRight size={16}/>
              </button>)}
          </div>}
          <button type="button" className="site-button site-button-secondary" onClick={() => setBriefOpen(true)}>{briefOpen ? ai.refresh : ai.briefBtn}</button>
        </section>
        <Top3 state={state} lang={lang}/>
      </aside>
    </div>
    {current && <ManagerDrawer key={current.id} lead={current} lang={lang} send={send} close={() => setSelected('')}/>}
  </>;
}

function Drafts({ lead, lang, fill, onAction }: LeadProps & { fill: (text: string) => void; onAction: () => void }) {
  const ai = aiCopy[lang];
  const [target, setTarget] = useState<Locale>('th');
  const [particle, setParticle] = useState<'ครับ' | 'ค่ะ'>('ครับ');
  const [variant, setVariant] = useState(0);
  const drafts = buildDemoLineDrafts(lead, lang, target, particle, variant);
  return <section className="demo-panel demo-stack">
    <AiHeading title={ai.draftTitle} lang={lang}/>
    <div className="demo-row demo-draft-controls">
      <label>{ai.replyLangLabel}
        <select value={target} onChange={event => { setTarget(event.target.value as Locale); onAction(); }}>
          {Object.entries(ai.targetLangs).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
        </select>
      </label>
      {target === 'th' && <div><span>{ai.particleLabel}</span>
        <div className="demo-switch" role="group" aria-label={ai.particleLabel} lang="th">
          {(['ครับ', 'ค่ะ'] as const).map(particleOption => <button key={particleOption} aria-pressed={particle === particleOption}
            onClick={() => { setParticle(particleOption); onAction(); }}>{particleOption}</button>)}
        </div>
      </div>}
    </div>
    <button className="site-button site-button-secondary" onClick={() => { setVariant(value => value + 1); onAction(); }}>{ai.draftRefresh}</button>
    <div aria-live="polite">
      {drafts.map(text => <div key={text} className="demo-draft">
        <p lang={target}>{text}</p>
        <div className="demo-actions">
          <CopyButton text={text} lang={lang} onAction={onAction}/>
          <button className="demo-link" disabled={!lead.accepted} onClick={() => { fill(text); onAction(); }}>{ai.useAsFollow}</button>
        </div>
      </div>)}
    </div>
    {!lead.accepted && <small>{ai.acceptToFillHint}</small>}
    <small>{demoCopy[lang].local} {ai.privacyHint}</small>
  </section>;
}

function SalesDetail({ lead, lang, send, salesperson, onAction }: LeadProps & {
  send: Send; salesperson: DemoSalesperson; onAction: () => void;
}) {
  const [note, setNote] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const copy = demoCopy[lang];
  const action = { id: lead.id, salesperson };
  const booking = <form className="demo-inline" onSubmit={event => {
    event.preventDefault();
    const time = new FormData(event.currentTarget).get('testDrive');
    if (typeof time === 'string') { send({ ...action, type: 'book', time }); onAction(); }
    event.currentTarget.closest('details')?.removeAttribute('open');
  }}>
    <label>{copy.driveTime}<input type="datetime-local" name="testDrive" defaultValue={lead.testDrive} required/></label>
    <button className="site-button" type="submit">{copy.book}</button>
  </form>;
  return <div className="demo-detail">
    <div className="demo-stack">
      <section className="demo-panel demo-stack">
        <div className="demo-row"><h2>{demoLeadName(lang, lead)}</h2><Stage lead={lead} lang={lang}/></div>
        <p>{modelArea({ lead, lang })}</p>
        {!lead.accepted ? <button className="site-button" onClick={() => { send({ ...action, type: 'accept' }); onAction(); }}>{copy.accept}</button>
          : <>
            {lead.stage === 'assigned' && <button className="site-button" onClick={() => { send({ ...action, type: 'advance' }); onAction(); }}>{copy.contacted}</button>}
            {lead.stage === 'contacted' && booking}
            {lead.stage === 'test_drive' && <>
              <button className="site-button" onClick={() => { send({ ...action, type: 'advance' }); onAction(); }}>{copy.deliver}</button>
              <details><summary>{copy.changeTime}</summary>{booking}</details>
            </>}
            <form className="demo-form" onSubmit={event => {
              event.preventDefault();
              send({ ...action, type: 'note', note });
              onAction();
              setNote('');
              setNoteSaved(true);
            }}>
              <label>{copy.note}<textarea ref={input} rows={2} value={note} maxLength={1000} required
                onChange={event => { setNote(event.target.value); setNoteSaved(false); }}/></label>
              <div className="demo-actions">
                <button className="site-button site-button-secondary" disabled={!note.trim()}>{copy.saveNote}</button>
                <span role="status">{noteSaved && copy.saved}</span>
              </div>
            </form>
          </>}
      </section>
      <Drafts lead={lead} lang={lang} onAction={onAction} fill={text => {
        setNote(text);
        setNoteSaved(false);
        input.current?.focus();
      }}/>
    </div>
    <div className="demo-stack">
      <section className="demo-panel">
        <h3>{copy.info}</h3>
        <dl className="demo-facts">
          <dt>{copy.model}</dt><dd>{lead.model}</dd>
          <dt>{copy.area}</dt><dd>{demoAreaCopy[lang][lead.area] ?? (lead.area || '—')}</dd>
          <dt>{copy.stage}</dt><dd><Stage lead={lead} lang={lang}/></dd>
          <dt>{copy.driveTime}</dt><dd>{lead.testDrive ? <DriveTime lead={lead} lang={lang}/> : '—'}</dd>
        </dl>
      </section>
      <History lead={lead} lang={lang}/>
    </div>
  </div>;
}

function SalesRing({ leads, salesperson, lang }: { leads: DemoLead[]; salesperson: DemoSalesperson; lang: Locale }) {
  const { percent, remaining } = computeDemoSalesRing(leads);
  const copy = demoCopy[lang];
  return <div className="demo-panel demo-ring" aria-live="polite">
    <span role="img" aria-label={percent + '%'} data-clear={!remaining}>
      <svg width="44" height="44" viewBox="0 0 44 44" fill="none" strokeWidth="4">
        <circle cx="22" cy="22" r="19" stroke="var(--apple-surface-subtle)"/>
        <circle cx="22" cy="22" r="19" stroke="currentColor" pathLength="100" strokeDasharray="100"
          strokeDashoffset={100 - percent} transform="rotate(-90 22 22)" strokeLinecap="round"/>
      </svg>
      {remaining ? percent + '%' : <Check size={18}/>}
    </span>
    <div><p>{demoSalespersonLabel(lang, salesperson)}</p>
      <h2>{remaining ? copy.ring + ' · ' + copy.remaining.replace('{n}', String(remaining)) : copy.cleared}</h2>
    </div>
  </div>;
}

function Sales({ state, lang, send, salesperson, setSalesperson, selectedLeadId, selectionRequest, onAction, onBackToManager }: Workspace & {
  salesperson: DemoSalesperson; setSalesperson: (id: DemoSalesperson) => void; selectedLeadId: string;
  selectionRequest: number; onAction: () => void; onBackToManager: () => void;
}) {
  const copy = demoCopy[lang];
  const aha = demoAhaCopy[lang];
  const [tab, setTab] = useState<SalesTab>('todo');
  const [selected, setSelected] = useState(selectedLeadId);
  const leads = visibleDemoLeads(state, salesperson);
  const groups = {
    todo: leads.filter(lead => !lead.accepted || lead.stage === 'assigned'),
    active: leads.filter(lead => lead.accepted && lead.stage !== 'delivered'),
    all: leads,
  };
  const current = leads.find(lead => lead.id === selected);
  const back = useRef<HTMLButtonElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const next = { new: copy.accept, assigned: copy.contacted, contacted: copy.book, test_drive: copy.deliver, delivered: copy.history };
  const ring = computeDemoSalesRing(leads);
  const accepted = leads.filter(lead => lead.accepted).length;
  const hidden = Math.max(0, state.leads.length - leads.length);

  useEffect(() => {
    if (selectionRequest) setSelected(selectedLeadId);
  }, [selectedLeadId, selectionRequest]);

  function open(id: string) {
    setSelected(id);
    requestAnimationFrame(() => {
      const target = id ? back.current : tabs.current?.querySelector('button[aria-pressed="true"]');
      if (target instanceof HTMLElement) target.focus();
      target?.scrollIntoView({ block: 'nearest' });
    });
  }

  return <section className="demo-sales-stage" aria-label={copy.sales}>
    <div className="demo-phone-device">
      <header className="demo-phone-bar"><span className="demo-dynamic-island" aria-hidden="true"/><strong>{aha.phoneBar}</strong></header>
      <div className="demo-phone-screen demo-stack">
        <div className="demo-row">
          <label className="demo-sales-choice">{copy.salesperson}
            <select value={salesperson} onChange={event => {
              setSalesperson(event.target.value as DemoSalesperson);
              setSelected('');
              setTab('todo');
            }}><People lang={lang}/></select>
          </label>
          <small className="demo-isolation"><ShieldCheck size={16}/>{copy.isolation}</small>
        </div>
        <SalesRing leads={leads} salesperson={salesperson} lang={lang}/>
        {current ? <>
          <button type="button" className="demo-link" ref={back} onClick={() => open('')}><ArrowLeft size={16}/>{copy.back}</button>
          <SalesDetail key={current.id} lead={current} lang={lang} send={send} salesperson={salesperson} onAction={onAction}/>
        </> : <>
          <div className="demo-switch" role="group" aria-label={copy.myLeads} ref={tabs}>
            {salesTabs.map(([key, label]) => <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>
              {copy[label]} <span>{groups[key].length}</span>
            </button>)}
          </div>
          {!groups[tab].length && <div className="demo-panel">
            <p>{tab === 'todo' ? copy.cleared : copy.empty}</p>
            {tab === 'todo' && groups.active.length > 0 && <button className="demo-link" onClick={() => setTab('active')}>
              {copy.seeActive.replace('{n}', String(groups.active.length))}<ChevronRight size={16}/>
            </button>}
          </div>}
          {groups[tab].map(lead => <button className="demo-panel demo-lead-card" key={lead.id} onClick={() => open(lead.id)}>
            <span className="demo-row"><strong>{demoLeadName(lang, lead)}</strong><Stage lead={lead} lang={lang}/></span>
            <span>{modelArea({ lead, lang })}</span>
            <span className="demo-row">{lead.stage === 'test_drive' ? <DriveTime lead={lead} lang={lang}/>
              : !lead.accepted ? copy.accept : next[lead.stage]}<ChevronRight size={17}/></span>
          </button>)}
        </>}
      </div>
    </div>
    <aside className="demo-sales-companion demo-stack">
      <div><ShieldCheck size={22} aria-hidden="true"/><h2>{aha.companionTitle}</h2></div>
      <strong className="demo-isolation-stat">{interpolate(aha.isolationStat, { shown: leads.length, total: state.leads.length })}</strong>
      <p>{interpolate(aha.isolationDetail, { hidden })}</p>
      <dl>
        <div><dt>{aha.syncRing}</dt><dd>{ring.percent}%</dd></div>
        <div><dt>{aha.syncAccepted}</dt><dd>{accepted}</dd></div>
      </dl>
      <button type="button" className="demo-link" onClick={onBackToManager}>{aha.backToManager}<ArrowRight size={17}/></button>
    </aside>
  </section>;
}
