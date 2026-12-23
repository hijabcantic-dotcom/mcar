'use client';

import { useEffect, useReducer, useRef, useState, type Dispatch } from 'react';
import {
  ArrowLeft, ArrowRight, CalendarDays, Check, ChevronRight, Clock3,
  ContactRound, History, Inbox, LayoutDashboard, Plus, RotateCcw,
  Search, Settings, ShieldCheck, Smartphone, Sparkles, UsersRound, X,
} from 'lucide-react';
import Brand from '../brand';
import SiteFooter from '../site-footer';
import QuickInquiryWidget from '../quick-inquiry-widget';
import { SiteHeader, useSiteLanguage } from '../site-shared';
import { aiCopy } from '../../lib/ai-copy';
import { captureAttribution, trackEvent } from '../../lib/analytics';
import {
  buildDemoDailyBrief, buildDemoLeadSummary, buildDemoLineDrafts, computeDemoSalesRing,
  computeDemoTop3, matchesDemoFilter, type DemoFilter, type DemoMetric,
} from '../../lib/demo-ai';
import {
  demoAhaCopy, demoAreaCopy, demoCopy, demoGuidedCopy, demoLeadName, demoSalespersonLabel,
  type DemoAhaStep,
} from '../../lib/demo-copy';
import {
  DEMO_STORAGE_KEY, createDemoState, demoMonth, demoReducer, demoSalespeople,
  managerDemoKpis, parseDemoChat, restoreDemoState, visibleDemoLeads,
  type DemoLead, type DemoSalesperson, type DemoState,
} from '../../lib/demo-state';
import { advice, readChat } from '../../lib/sales-desk';
import { deskCopy, sampleChat } from '../../lib/sales-desk-copy';
import type { Locale } from '../../lib/types';
import '../public.css';
import './demo.css';

type Send = Dispatch<Parameters<typeof demoReducer>[1]>;
type ManagerNav = 'overview' | 'leads' | 'intake' | 'drives' | 'team' | 'audit' | 'settings';
type SalesMode = 'work' | 'schedule';
type SalesTab = 'todo' | 'active' | 'all';
type LeadListTab = 'total' | 'unassigned' | 'waiting' | 'booked' | 'delivered';
type GuideTarget = 'add' | 'extract' | 'save' | 'accept' | 'copy' | 'detail' | null;
type AuditEntry = { id: string; time: string; actor: string; text: string };

const people = Object.keys(demoSalespeople) as DemoSalesperson[];
const milestones: DemoAhaStep[] = ['chat', 'sales', 'manager'];
const salesTabs = [['todo', 'tabTodo'], ['active', 'tabActive'], ['all', 'tabAll']] as const;
const sourceKeys = ['line', 'facebook', 'website', 'platform'] as const;
const thaiRepNames: Record<DemoSalesperson, string> = { mali: 'มะลิ', arun: 'อรุณ', somchai: 'สมชาย' };

function fill(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
}
function money(value: string) {
  return value ? '฿' + Number(value).toLocaleString('en-US') : '';
}
function clockNow() {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
}
function leadSource(lead: DemoLead, lang: Locale) {
  const g = demoGuidedCopy[lang];
  if (lead.id === 'sample-2') return { kind: 'facebook' as const, label: g.sourceFacebook };
  if (lead.id === 'sample-4') return { kind: 'website' as const, label: g.sourceWebsite };
  if (lead.id === 'sample-1') return { kind: 'platform' as const, label: g.sourcePlatform };
  return { kind: 'line' as const, label: g.sourceLine };
}
function leadIntent(lead: DemoLead) {
  const latest = lead.notes.at(-1) ?? '';
  if (!latest) return null;
  const result = advice(readChat(latest).review.cues);
  if (result.intent === 'high') return 'high' as const;
  if (result.focus && result.intent !== 'hold') return 'warm' as const;
  return null;
}
function seedAudit(lang: Locale): AuditEntry[] {
  const g = demoGuidedCopy[lang];
  return [
    { id: 'seed-1', time: '10:42', actor: 'Somchai', text: g.auditSeedDrive },
    { id: 'seed-2', time: '09:55', actor: 'Arun', text: g.auditSeedNote },
    { id: 'seed-3', time: '09:18', actor: 'MCar Motors', text: g.auditSeedAssign },
  ];
}
function Spot({ active, label }: { active: boolean; label: string }) {
  return active ? <span className="demo-spot-tag" aria-hidden="true">{label}</span> : null;
}
function People({ lang }: { lang: Locale }) {
  return people.map(id => <option value={id} key={id}>{demoSalespersonLabel(lang, id)}</option>);
}
function StagePill({ lead, lang }: { lead: DemoLead; lang: Locale }) {
  const copy = demoCopy[lang];
  const awaiting = lead.stage === 'assigned' && !lead.accepted;
  const tone = lead.stage === 'delivered' ? 'green' : awaiting || lead.stage === 'new' ? 'orange' : 'blue';
  return <span className={`demo-pill is-${tone}`}>{awaiting ? copy.awaitingAcceptance : copy.stages[lead.stage]}</span>;
}
function DriveTime({ lead, lang }: { lead: DemoLead; lang: Locale }) {
  if (!lead.testDrive) return null;
  const [day, clock] = lead.testDrive.split('T');
  const [year, month, date] = day.split('-');
  const label = lang === 'zh' ? day : lang === 'th' ? `${date}/${month}/${Number(year) + 543}`
    : `${date} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(month) - 1]} ${year}`;
  return <time className="demo-time" dateTime={lead.testDrive + '+07:00'}>{label} · {clock.slice(0, 5)}</time>;
}
function modelArea(lead: DemoLead, lang: Locale) {
  return [lead.model, demoAreaCopy[lang][lead.area] ?? lead.area].filter(Boolean).join(' · ');
}
function CopyButton({ text, lang, coaching, spotlight, onCopied }: {
  text: string; lang: Locale; coaching?: boolean; spotlight?: boolean; onCopied?: () => void;
}) {
  const [feedback, setFeedback] = useState('');
  const copy = aiCopy[lang];
  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(''), 2200);
    return () => window.clearTimeout(timer);
  }, [feedback]);
  return (
    <span className="demo-spot-wrap">
      <button type="button" className={'demo-btn-soft demo-btn-sm' + (spotlight ? ' is-spotlight' : '')}
        aria-live="polite" onClick={async () => {
          try { await navigator.clipboard.writeText(text); setFeedback(coaching ? copy.coachingCopied : copy.copied); }
          catch { setFeedback(demoCopy[lang].copyFailed); }
          onCopied?.();
        }}>{feedback || copy.copyBtn}</button>
      <Spot active={Boolean(spotlight)} label={demoGuidedCopy[lang].spotlightHere}/>
    </span>
  );
}
function HistoryTimeline({ lead, lang }: { lead: DemoLead; lang: Locale }) {
  const copy = demoCopy[lang];
  return (
    <section className="demo-info-card">
      <h3>{copy.history} ({lead.notes.length})</h3>
      {lead.notes.length ? (
        <ol className="demo-timeline">
          {lead.notes.slice().reverse().map((note, index) => (
            <li key={lead.notes.length - index} dir="auto" lang={/[ก-๛]/.test(note) ? 'th' : undefined}>
              <span className="demo-timeline-dot" aria-hidden="true"/><p>{note}</p>
            </li>
          ))}
        </ol>
      ) : <p className="demo-muted">{copy.noNotes}</p>}
    </section>
  );
}
function CaptureModal({ lang, open, spotlight, onClose, onCreate, onExtracted, autoExtractSignal }: {
  lang: Locale; open: boolean; spotlight: GuideTarget; onClose: () => void;
  onCreate: (payload: { id: string; name: string; model: string; chat: string; owner: DemoSalesperson | '' }) => void;
  onExtracted: () => void; autoExtractSignal: number;
}) {
  const copy = demoCopy[lang], aha = demoAhaCopy[lang], g = demoGuidedCopy[lang], desk = deskCopy[lang];
  const ref = useRef<HTMLDialogElement>(null);
  const [chat, setChat] = useState(sampleChat.th);
  const [name, setName] = useState('');
  const [model, setModel] = useState('');
  const [owner, setOwner] = useState<DemoSalesperson | ''>('mali');
  const [extracted, setExtracted] = useState(false);

  const parsed = parseDemoChat(chat);
  const { identity, review } = readChat(chat);
  const hint = advice(review.cues);
  const effectiveModel = model.trim() || parsed.model || identity.model;
  const effectiveName = name.trim() || parsed.name || identity.name;
  const canSubmit = Boolean(effectiveName && effectiveModel);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      setChat(sampleChat.th); setName(''); setModel(''); setOwner('mali'); setExtracted(false);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) dialog.close();
  }, [open]);

  function runExtract(sourceText = chat) {
    const p = parseDemoChat(sourceText), { identity: idInfo } = readChat(sourceText);
    setName(prev => prev.trim() ? prev : (p.name || idInfo.name || g.modalDefaultCustomer).slice(0, 80));
    setModel(prev => prev.trim() ? prev : (p.model || idInfo.model).slice(0, 80));
    setExtracted(true); onExtracted();
  }
  useEffect(() => {
    if (open && autoExtractSignal > 0 && !extracted) runExtract(chat);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoExtractSignal, open]);

  return (
    <dialog ref={ref} className="demo-modal" aria-labelledby="demo-modal-title"
      onClose={event => { if (!event.currentTarget.open) onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="demo-modal-head">
        <h2 id="demo-modal-title">{g.addCustomer}</h2>
        <button type="button" className="demo-icon-btn" aria-label={copy.close} onClick={() => ref.current?.close()}><X size={18}/></button>
      </div>
      <form className="demo-modal-body" onSubmit={event => {
        event.preventDefault();
        if (!canSubmit) return;
        onCreate({ id: crypto.randomUUID(), name: effectiveName.slice(0, 80), model: effectiveModel.slice(0, 80), chat, owner });
      }}>
        <div className="demo-desk-import">
          <div className="demo-desk-import-head">
            <span><Sparkles size={15} aria-hidden="true"/>AI · {desk.paste}</span>
            <small>{aiCopy[lang].demoPreview}</small>
          </div>
          <div className="demo-preset-chips">
            <button type="button" onClick={() => { setChat(sampleChat.th); setName(''); setModel(''); setExtracted(false); }}>{aha.presetThai}</button>
            <button type="button" onClick={() => { setChat(aha.presetNamedText); setName(''); setModel(''); setExtracted(false); }}>{aha.presetNamed}</button>
          </div>
          <label className="demo-field">
            <span>{g.modalHint}</span>
            <textarea rows={3} maxLength={1000} value={chat} lang={/[ก-๛]/.test(chat) ? 'th' : undefined}
              onChange={event => { setChat(event.target.value); setExtracted(false); }}/>
          </label>
          <span className="demo-spot-wrap">
            <button type="button" className={'demo-btn-soft' + (spotlight === 'extract' ? ' is-spotlight' : '')}
              disabled={!chat.trim()} onClick={() => runExtract()}>
              <Sparkles size={15} aria-hidden="true"/>{g.modalExtractBtn}
            </button>
            <Spot active={spotlight === 'extract'} label={g.spotlightHere}/>
          </span>
          {extracted && (
            <div className="demo-extract-card" aria-live="polite">
              <div className="demo-row-between">
                <strong>{aha.extractTitle}</strong>
                <span className={`demo-desk-tag is-${hint.intent}`}>{desk[hint.intent]}</span>
              </div>
              <dl>
                {effectiveModel && <div><dt>{aha.detectedModel}</dt><dd>{effectiveModel}</dd></div>}
                {review.budget && <div><dt>{aha.budget}</dt><dd>{money(review.budget)}</dd></div>}
                {review.monthly && <div><dt>{aha.monthly}</dt><dd>{money(review.monthly)}</dd></div>}
                {effectiveName && <div><dt>{aha.detectedName}</dt><dd>{effectiveName}</dd></div>}
              </dl>
              {hint.focus && <p className="demo-extract-next"><b>{aha.nextStep}</b>：{desk.action[hint.focus]}</p>}
            </div>
          )}
        </div>
        <div className="demo-modal-grid">
          <label className="demo-field"><span>{copy.name}</span>
            <input value={name} maxLength={80} placeholder={g.modalDefaultCustomer} onChange={e => setName(e.target.value)} required={!parsed.name && !identity.name}/>
          </label>
          <label className="demo-field"><span>{copy.model}</span>
            <input value={model} maxLength={80} placeholder="BYD Dolphin" onChange={e => setModel(e.target.value)} required={!parsed.model && !identity.model}/>
          </label>
        </div>
        <label className="demo-field"><span>{g.modalAssignTo}</span>
          <select value={owner} onChange={e => setOwner(e.target.value as DemoSalesperson | '')}>
            <option value="">{g.modalUnassigned}</option><People lang={lang}/>
          </select>
        </label>
        <div className="demo-modal-foot">
          <button type="button" className="demo-btn" onClick={() => ref.current?.close()}>{copy.close}</button>
          <span className="demo-spot-wrap">
            <button type="submit" disabled={!canSubmit} className={'demo-btn-primary' + (spotlight === 'save' ? ' is-spotlight' : '')}>
              {owner ? g.modalSubmitAssign : g.modalSubmitNew}<ArrowRight size={16} aria-hidden="true"/>
            </button>
            <Spot active={spotlight === 'save'} label={g.spotlightHere}/>
          </span>
        </div>
      </form>
    </dialog>
  );
}
function ManagerDrawer({ lead, lang, send, tourDone, pilotUrl, onPreviewSales, onClose }: {
  lead: DemoLead; lang: Locale; send: Send; tourDone: boolean; pilotUrl: string;
  onPreviewSales: (owner: DemoSalesperson, id: string) => void; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const copy = demoCopy[lang], ai = aiCopy[lang], g = demoGuidedCopy[lang];
  const summary = lead.notes.length ? buildDemoLeadSummary(lead, lang) : null;
  useEffect(() => { const dialog = ref.current!; dialog.showModal(); return () => dialog.close(); }, []);
  return (
    <dialog className="demo-drawer" aria-labelledby="demo-drawer-title" ref={ref}
      onClose={event => { if (!event.currentTarget.open) onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="demo-drawer-head">
        <div><h2 id="demo-drawer-title">{demoLeadName(lang, lead)}</h2><span className="demo-muted demo-record-id">{modelArea(lead, lang)}</span></div>
        <button type="button" className="demo-icon-btn" aria-label={copy.close} onClick={() => ref.current?.close()}><X size={19}/></button>
      </div>
      <div className="demo-drawer-body">
        <div className="demo-row-between">
          <StagePill lead={lead} lang={lang}/>
          {lead.salesperson ? (
            <div className="demo-drawer-owner">
              <span>{demoSalespersonLabel(lang, lead.salesperson)}</span>
              <button type="button" className="demo-btn-soft demo-btn-sm" onClick={() => onPreviewSales(lead.salesperson!, lead.id)}>{g.previewAsSales}</button>
            </div>
          ) : (
            <select className="demo-inline-select" value="" aria-label={copy.assign}
              onChange={event => send({ type: 'assign', id: lead.id, salesperson: event.target.value as DemoSalesperson })}>
              <option value="" disabled>{copy.selectSales}</option><People lang={lang}/>
            </select>
          )}
        </div>
        <section className="demo-ai-card" aria-label={ai.summaryTitle}>
          <div className="demo-row-between"><h3><Sparkles size={15} aria-hidden="true"/>{ai.summaryTitle}</h3><small>{ai.demoPreview}</small></div>
          {!summary ? <p className="demo-muted">{ai.summaryEmpty}</p> : (
            <div className="demo-ai-summary" aria-live="polite">
              <p>{summary.summary}</p>
              <dl><dt>{ai.blockerLabel}</dt><dd>{summary.blocker}</dd><dt>{ai.actionLabel}</dt><dd>{summary.nextStep}</dd></dl>
              <div className="demo-ai-surface">
                <strong>{ai.coachingLabel}</strong><p lang="th">{summary.thaiCoachingTip}</p>
                <CopyButton text={summary.thaiCoachingTip} lang={lang} coaching/>
              </div>
            </div>
          )}
          <small className="demo-muted">{ai.privacyHint}</small>
        </section>
        {tourDone && (
          <section className="demo-drawer-complete">
            <span className="demo-cta-progress"><Check size={14} aria-hidden="true"/>{g.drawerDoneTitle}</span>
            <p>{g.drawerDoneBody}</p>
            <div className="demo-row-start">
              <a className="demo-btn-primary" href={pilotUrl}
                onClick={() => trackEvent('demo_pilot_click', { lang, milestones: 3, source: 'drawer' })}>
                {copy.pilot}<ArrowRight size={15} aria-hidden="true"/>
              </a>
              <button type="button" className="demo-btn" onClick={() => ref.current?.close()}>{g.continueExplore}</button>
            </div>
          </section>
        )}
        <HistoryTimeline lead={lead} lang={lang}/>
      </div>
    </dialog>
  );
}
function DraftsCard({ lead, lang, spotlightCopy, onFill, onCopied }: {
  lead: DemoLead; lang: Locale; spotlightCopy: boolean; onFill: (text: string) => void; onCopied: () => void;
}) {
  const ai = aiCopy[lang];
  const [target, setTarget] = useState<Locale>('th');
  const [particle, setParticle] = useState<'ครับ' | 'ค่ะ'>('ครับ');
  const [variant, setVariant] = useState(0);
  const drafts = buildDemoLineDrafts(lead, lang, target, particle, variant);
  return (
    <section className="demo-ai-card">
      <div className="demo-row-between"><h3><Sparkles size={15} aria-hidden="true"/>{ai.draftTitle}</h3><small>{ai.demoPreview}</small></div>
      <div className="demo-draft-controls">
        <label className="demo-field"><span>{ai.replyLangLabel}</span>
          <select value={target} onChange={event => setTarget(event.target.value as Locale)}>
            {Object.entries(ai.targetLangs).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select>
        </label>
        {target === 'th' && (
          <div className="demo-field"><span>{ai.particleLabel}</span>
            <div className="demo-segment" role="group" aria-label={ai.particleLabel} lang="th">
              {(['ครับ', 'ค่ะ'] as const).map(opt => (
                <button key={opt} type="button" aria-pressed={particle === opt} onClick={() => setParticle(opt)}>{opt}</button>
              ))}
            </div>
          </div>
        )}
      </div>
      {drafts.map((text, index) => (
        <article className="demo-ai-surface" key={text}>
          <p lang={target}>{text}</p>
          <div className="demo-row-start">
            <CopyButton text={text} lang={lang} spotlight={spotlightCopy && index === 0} onCopied={onCopied}/>
            <button type="button" className="demo-btn demo-btn-sm" disabled={!lead.accepted} onClick={() => onFill(text)}>{ai.useAsFollow}</button>
          </div>
        </article>
      ))}
      <button type="button" className="demo-btn demo-btn-sm" onClick={() => setVariant(value => value + 1)}>{ai.draftRefresh}</button>
      {!lead.accepted && <small className="demo-muted">{ai.acceptToFillHint}</small>}
    </section>
  );
}
export default function DemoScreen({ initialLang, period }: { initialLang: Locale; period: string }) {
  const { lang, change } = useSiteLanguage(initialLang, { syncMetadata: true });
  const copy = demoCopy[lang], aha = demoAhaCopy[lang], g = demoGuidedCopy[lang], ai = aiCopy[lang];

  const [role, setRole] = useState<'manager' | 'sales'>('manager');
  const [nav, setNav] = useState<ManagerNav>('overview');
  const [filter, setFilter] = useState<DemoFilter>('total');
  const [leadQuery, setLeadQuery] = useState('');
  const [salesperson, setSalesperson] = useState<DemoSalesperson>('mali');
  const [salesMode, setSalesMode] = useState<SalesMode>('work');
  const [salesTab, setSalesTab] = useState<SalesTab>('todo');
  const [salesLeadId, setSalesLeadId] = useState('');
  const [drawerLeadId, setDrawerLeadId] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalExtracted, setModalExtracted] = useState(false);
  const [autoExtractSignal, setAutoExtractSignal] = useState(0);
  const [topMetric, setTopMetric] = useState<DemoMetric>('speed');
  const [noteDraft, setNoteDraft] = useState('');
  const [toast, setToast] = useState('');
  const [freeMode, setFreeMode] = useState(false);
  const [completed, setCompleted] = useState<Set<DemoAhaStep>>(() => new Set());
  const [salesCopied, setSalesCopied] = useState(false);
  const [customAudit, setCustomAudit] = useState<AuditEntry[]>([]);
  const [saved, send] = useReducer((state: DemoState | null, action: Parameters<Send>[0]) => demoReducer(state ?? createDemoState(period), action), null);

  const state = saved ?? createDemoState(period);
  const noteInput = useRef<HTMLTextAreaElement>(null);
  const toastTimer = useRef<number | null>(null);
  const viewed = useRef(false);

  useEffect(() => { if (viewed.current) return; viewed.current = true; captureAttribution(); trackEvent('demo_view', { lang }); }, [lang]);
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
  useEffect(() => { if (saved) { try { localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(saved)); } catch {} } }, [saved]);
  useEffect(() => () => { if (toastTimer.current) window.clearTimeout(toastTimer.current); }, []);

  function notify(message: string) {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2800);
  }
  function logAction(actor: string, text: string) {
    setCustomAudit(prev => [{ id: crypto.randomUUID(), time: clockNow(), actor, text }, ...prev]);
  }
  function complete(step: DemoAhaStep) {
    setCompleted(prev => prev.has(step) ? prev : new Set([...prev, step]));
  }

  const activeStep: DemoAhaStep | 'done' = !completed.has('chat') ? 'chat'
    : !completed.has('sales') ? 'sales' : !completed.has('manager') ? 'manager' : 'done';
  const currentStepNumber = activeStep === 'chat' ? 1 : activeStep === 'sales' ? 2 : 3;
  const completedCount = completed.size;
  const pilotUrl = '/pilot?utm_source=interactive_demo&utm_medium=sandbox&utm_campaign=plg&lang=' + lang;

  const salesLeads = visibleDemoLeads(state, salesperson);
  const activeSalesLead = salesLeads.find(lead => lead.id === salesLeadId) ?? null;
  const salesDrives = salesLeads.filter(lead => lead.stage === 'test_drive');
  const spotlight: GuideTarget = freeMode || activeStep === 'done' ? null
    : activeStep === 'chat' ? (!modalOpen ? 'add' : !modalExtracted ? 'extract' : 'save')
      : activeStep === 'sales' ? (activeSalesLead && !activeSalesLead.accepted ? 'accept' : activeSalesLead && !salesCopied ? 'copy' : null)
        : (drawerLeadId ? null : 'detail');

  const kpis = managerDemoKpis(state);
  const tasks = buildDemoDailyBrief(state, lang);
  const drives = state.leads.filter(lead => lead.stage === 'test_drive');
  const managerVisible = state.leads.filter(lead => matchesDemoFilter(lead, filter) && (
    !leadQuery.trim() || [demoLeadName(lang, lead), lead.name, lead.model].some(v => v.toLowerCase().includes(leadQuery.trim().toLowerCase()))
  ));
  const drawerLead = state.leads.find(lead => lead.id === drawerLeadId) ?? null;
  const salesGroups = {
    todo: salesLeads.filter(lead => !lead.accepted || lead.stage === 'assigned'),
    active: salesLeads.filter(lead => lead.accepted && lead.stage !== 'delivered'),
    all: salesLeads,
  };
  const ring = computeDemoSalesRing(salesLeads);
  const hiddenCount = Math.max(0, state.leads.length - salesLeads.length);
  const auditItems = [...customAudit, ...seedAudit(lang)];

  const navItems: [ManagerNav, React.ElementType, string, number?][] = [
    ['overview', LayoutDashboard, g.navOverview],
    ['leads', ContactRound, g.navLeads, state.leads.length],
    ['intake', Inbox, g.navIntake],
    ['drives', CalendarDays, g.navDrives, drives.length],
    ['team', UsersRound, g.navTeam],
    ['audit', History, g.navAudit],
    ['settings', Settings, g.navSettings],
  ];
  const pageHeading = navItems.find(([id]) => id === nav)?.[2] ?? g.navOverview;

  function resetDemo() {
    send({ type: 'reset', period: demoMonth(new Date()) });
    setRole('manager'); setNav('overview'); setFilter('total'); setLeadQuery('');
    setSalesperson('mali'); setSalesMode('work'); setSalesTab('todo'); setSalesLeadId('');
    setDrawerLeadId(''); setModalOpen(false); setModalExtracted(false);
    setCompleted(new Set()); setFreeMode(false); setSalesCopied(false); setNoteDraft(''); setCustomAudit([]);
  }
  function handleStepAction() {
    if (activeStep === 'done') { resetDemo(); return; }
    setFreeMode(false);
    if (activeStep === 'chat') {
      setRole('manager'); setNav('overview');
      if (!modalOpen) setModalOpen(true); else if (!modalExtracted) setAutoExtractSignal(v => v + 1);
      return;
    }
    if (activeStep === 'sales') {
      setModalOpen(false); setDrawerLeadId(''); setRole('sales'); setSalesMode('work');
      const target = salesLeadId && salesLeads.some(l => l.id === salesLeadId) ? salesLeadId : salesLeads.find(l => !l.accepted)?.id ?? salesLeads[0]?.id ?? '';
      setSalesLeadId(target); return;
    }
    setModalOpen(false); setRole('manager'); setNav('overview'); setFilter('total');
    const sample3 = state.leads.find(lead => lead.id === 'sample-3') ?? state.leads.find(lead => lead.notes.length > 0);
    if (sample3) { setDrawerLeadId(sample3.id); complete('manager'); }
  }
  function openManagerDrawer(lead: DemoLead) { setDrawerLeadId(lead.id); if (lead.notes.length) complete('manager'); }
  function guideText() {
    if (activeStep === 'chat') return !modalOpen ? g.guideChat : modalExtracted ? g.guideChatSave : g.guideChatModal;
    if (activeStep === 'sales') return activeSalesLead && !activeSalesLead.accepted ? g.guideSalesAccept : g.guideSalesDraft;
    return activeStep === 'manager' ? g.guideManager : g.guideDone;
  }

  const leadTable = (rows: DemoLead[]) => (
    <div className="demo-lead-table-wrap">
      <table className="demo-lead-table">
        <thead><tr><th>{g.colCustomer}</th><th>{g.colModel}</th><th>{g.colStage}</th><th>{g.colOwner}</th><th>{g.colActions}</th></tr></thead>
        <tbody>
          {rows.map(lead => {
            const source = leadSource(lead, lang), intent = leadIntent(lead), displayName = demoLeadName(lang, lead);
            const spotDetail = spotlight === 'detail' && lead.id === 'sample-3';
            return (
              <tr key={lead.id} onClick={e => { if (!(e.target instanceof Element && e.target.closest('select, button'))) openManagerDrawer(lead); }}>
                <td data-label={g.colCustomer}>
                  <button type="button" className="demo-customer-cell" onClick={() => openManagerDrawer(lead)}>
                    <span className="demo-avatar" aria-hidden="true">{displayName.trim().charAt(0)}</span>
                    <span><b>{displayName}</b>{intent && <span className={`demo-desk-tag is-${intent}`}>{deskCopy[lang][intent]}</span>}</span>
                  </button>
                </td>
                <td data-label={g.colModel}><div className="demo-model-cell">{lead.model}</div><span className={`demo-source is-${source.kind}`}><i aria-hidden="true"/>{source.label}</span></td>
                <td data-label={g.colStage}><StagePill lead={lead} lang={lang}/><DriveTime lead={lead} lang={lang}/></td>
                <td data-label={g.colOwner}>
                  {lead.salesperson ? demoSalespersonLabel(lang, lead.salesperson) : (
                    <select className="demo-inline-select" value="" aria-label={`${copy.assign} ${displayName}`}
                      onChange={event => {
                        const rep = event.target.value as DemoSalesperson;
                        send({ type: 'assign', id: lead.id, salesperson: rep });
                        logAction('MCar Motors', fill(g.auditAssigned, { name: displayName, rep: demoSalespersonLabel(lang, rep) }));
                      }}>
                      <option value="" disabled>{g.noOwner}</option><People lang={lang}/>
                    </select>
                  )}
                </td>
                <td data-label={g.colActions}>
                  <span className="demo-spot-wrap">
                    <button type="button" className={'demo-btn-text' + (spotDetail ? ' is-spotlight' : '')} onClick={() => openManagerDrawer(lead)}>{g.actionDetail}</button>
                    <Spot active={spotDetail} label={g.spotlightHere}/>
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!rows.length && <p className="demo-empty">{copy.empty}</p>}
    </div>
  );

  const sourceCounts = sourceKeys.map(key => ({
    key, label: { line: g.sourceLine, facebook: g.sourceFacebook, website: g.sourceWebsite, platform: g.sourcePlatform }[key],
    count: state.leads.filter(l => leadSource(l, lang).kind === key).length,
  }));

  return (
    <div className="mcar-site demo-site" lang={lang}>
      <a className="site-skip" href="#demo-main">{copy.title}</a>
      <SiteHeader lang={lang} onChange={change} contentNav="demo"/>
      <main className="demo-shell" id="demo-main">
        <header className="demo-intro">
          <div><h1>{copy.title}</h1><p>{copy.intro}</p></div>
          <button type="button" className="demo-reset" onClick={resetDemo}><RotateCcw size={15} aria-hidden="true"/>{copy.reset}</button>
        </header>

        <section className="demo-guide-bar" aria-label={aha.journeyTitle}>
          <div className="demo-guide-main">
            <span className={'demo-guide-badge' + (activeStep === 'done' ? ' is-done' : '')}>
              {activeStep === 'done' ? <><Check size={14} aria-hidden="true"/>{g.doneLabel}</> : fill(g.stepLabel, { step: currentStepNumber })}
            </span>
            <p>{guideText()}</p>
          </div>
          <div className="demo-guide-actions">
            {activeStep === 'done' ? (
              <>
                <button type="button" className="demo-btn-text" onClick={resetDemo}>{g.guideRestart}</button>
                <a className="demo-btn-primary" href={pilotUrl}
                  onClick={() => trackEvent('demo_pilot_click', { lang, milestones: completedCount, source: 'guide_bar' })}>
                  {copy.pilot}<ArrowRight size={15} aria-hidden="true"/>
                </a>
              </>
            ) : (
              <>
                <button type="button" className="demo-btn-text" onClick={() => setFreeMode(v => !v)}>{freeMode ? g.guideResume : g.guideFree}</button>
                <button type="button" className="demo-btn-soft demo-btn-sm" onClick={handleStepAction}>{g.guideAuto}</button>
              </>
            )}
          </div>
        </section>

        {role === 'manager' ? (
          <section className="demo-crm-shell" aria-label={copy.manager}>
            <aside className="demo-sidebar">
              <div className="demo-sidebar-brand"><Brand/></div>
              <nav className="demo-sidebar-nav" aria-label={g.navOverview}>
                {navItems.map(([id, Icon, label, count]) => (
                  <button key={id} type="button" className={nav === id ? 'active' : ''}
                    onClick={() => { setNav(id); if (id === 'overview') setFilter('total'); }}>
                    <Icon size={16} aria-hidden="true"/><span>{label}</span>
                    {Boolean(count) && <span className="demo-nav-count">{count}</span>}
                  </button>
                ))}
              </nav>
              <div className="demo-sidebar-profile">
                <span className="demo-avatar is-manager" aria-hidden="true">M</span>
                <div><b>MCar Motors</b><small>{g.navManagerRole}</small></div>
              </div>
            </aside>

            <div className="demo-crm-workspace">
              <header className="demo-crm-topbar">
                <div className="demo-topbar-left"><Brand/><b>{pageHeading}</b><span className="demo-pill is-orange">{g.sampleBadge}</span></div>
                <div className="demo-role-switch" role="group" aria-label={copy.role}>
                  <button type="button" aria-pressed="true" onClick={() => setRole('manager')}><LayoutDashboard size={15} aria-hidden="true"/><span>{copy.manager}</span></button>
                  <button type="button" aria-pressed="false" onClick={() => { setRole('sales'); setSalesMode('work'); const first = salesLeads.find(l => !l.accepted) ?? salesLeads[0]; if (first) setSalesLeadId(first.id); }}>
                    <Smartphone size={15} aria-hidden="true"/><span>{copy.sales}</span>
                  </button>
                </div>
              </header>

              <div className="demo-crm-mobile-tabs">
                {navItems.map(([id, , label]) => (
                  <button key={id} type="button" className={nav === id ? 'active' : ''} onClick={() => setNav(id)}>{label}</button>
                ))}
              </div>

              <div className="demo-crm-main">
                <div className="demo-page-heading">
                  <h2>{pageHeading}</h2>
                  <span className="demo-spot-wrap">
                    <button type="button" className={'demo-btn-primary' + (spotlight === 'add' ? ' is-spotlight' : '')}
                      onClick={() => { setModalExtracted(false); setModalOpen(true); }}>
                      <Plus size={16} aria-hidden="true"/>{g.addCustomer}
                    </button>
                    <Spot active={spotlight === 'add'} label={g.spotlightHere}/>
                  </span>
                </div>

                {nav === 'overview' && (
                  <>
                    <div className="demo-stats" role="group" aria-label={copy.leads}>
                      {([['total', kpis.total, ContactRound, false], ['unassigned', kpis.unassigned, UsersRound, kpis.unassigned > 0], ['booked', kpis.booked, CalendarDays, false], ['delivered', kpis.delivered, Clock3, false]] as const).map(([key, value, Icon, warn]) => (
                        <button key={key} type="button" className={'demo-stat' + (warn ? ' is-warn' : '') + (filter === key ? ' is-active' : '')}
                          onClick={() => setFilter(filter === key ? 'total' : key)}>
                          <div className="demo-stat-top"><span>{copy[key]}</span><span className="demo-stat-icon" aria-hidden="true"><Icon size={15}/></span></div>
                          <strong>{value}</strong>
                        </button>
                      ))}
                    </div>
                    <div className="demo-grid-main">
                      <section className="demo-card">
                        <div className="demo-card-head">
                          <h3>{copy.leads}{filter !== 'total' && <small> · {copy.tasks[filter]} ({managerVisible.length})</small>}</h3>
                          {filter !== 'total'
                            ? <button type="button" className="demo-btn-text" onClick={() => setFilter('total')}>{g.statusAll}</button>
                            : <button type="button" className="demo-btn-text" onClick={() => setNav('leads')}>{g.viewAll}<ArrowRight size={14}/></button>}
                        </div>
                        {leadTable(managerVisible)}
                      </section>
                      <div className="demo-side-stack">
                        <section className="demo-ai-card">
                          <div className="demo-row-between"><h3><Sparkles size={15} aria-hidden="true"/>{ai.briefTitle}</h3><small>{ai.demoPreview}</small></div>
                          <div className="demo-tasks" aria-live="polite">
                            {tasks.map(({ filter: key, priority, count, label }) => (
                              <button type="button" key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>
                                <small>{priority}</small><span>{label}</span><strong>{count}</strong>
                              </button>
                            ))}
                          </div>
                        </section>
                        <section className="demo-card demo-top3-card">
                          <div className="demo-card-head"><h3>{copy.top}</h3></div>
                          <div className="demo-top3-body">
                            <div className="demo-segment" role="group" aria-label={copy.top}>
                              {(['speed', 'drives', 'deals'] as const).map(metric => (
                                <button key={metric} type="button" aria-pressed={topMetric === metric} onClick={() => setTopMetric(metric)}>{copy[metric]}</button>
                              ))}
                            </div>
                            <ol className="demo-ranks">
                              {computeDemoTop3(state, topMetric).map(({ salesperson: rep, value }, index) => (
                                <li key={rep}><span className={`demo-rank rank-${index + 1}`}>{index + 1}</span><b>{demoSalespersonLabel(lang, rep)}</b><strong>{value}{topMetric === 'speed' ? ' ' + copy.minute : ''}</strong></li>
                              ))}
                            </ol>
                          </div>
                        </section>
                        <section className="demo-card">
                          <div className="demo-card-head"><h3>{g.salesLoadTitle}</h3></div>
                          <div className="demo-sellers">
                            {people.map(rep => {
                              const n = state.leads.filter(l => l.salesperson === rep && l.stage !== 'delivered').length;
                              return (
                                <div className="demo-seller-row" key={rep}>
                                  <span className="demo-avatar" aria-hidden="true">{demoSalespersonLabel(lang, rep).charAt(0)}</span>
                                  <div className="demo-seller-info"><b>{demoSalespersonLabel(lang, rep)}</b><div className="demo-bar-track"><i style={{ width: Math.min(100, n * 28) + '%' }}/></div></div>
                                  <span className="demo-seller-num">{n} {g.itemsUnit}</span>
                                </div>
                              );
                            })}
                          </div>
                        </section>
                        <section className="demo-card">
                          <div className="demo-card-head"><h3>{g.sourceDistTitle}</h3></div>
                          <div className="demo-source-bars">
                            {sourceCounts.map(({ key, label, count }) => (
                              <div className="demo-bar-row" key={key}>
                                <span>{label}</span>
                                <div className="demo-bar-track"><i style={{ width: (100 * count / Math.max(1, state.leads.length)) + '%' }}/></div>
                                <b>{count}</b>
                              </div>
                            ))}
                          </div>
                        </section>
                      </div>
                    </div>
                  </>
                )}

                {nav === 'leads' && (
                  <section className="demo-card">
                    <div className="demo-searchbar">
                      <div className="demo-search-input">
                        <Search size={15} aria-hidden="true"/>
                        <input value={leadQuery} placeholder={g.searchPlaceholder} aria-label={g.searchPlaceholder} onChange={e => setLeadQuery(e.target.value)}/>
                      </div>
                    </div>
                    <div className="demo-list-tabs" role="group" aria-label={copy.leads}>
                      {([['total', g.statusAll], ['unassigned', g.statusUnassigned], ['waiting', g.statusAwaiting], ['booked', g.statusBooked], ['delivered', g.statusDelivered]] as [LeadListTab, string][]).map(([key, label]) => (
                        <button key={key} type="button" className={filter === key ? 'active' : ''} onClick={() => setFilter(key)}>
                          {label}<span>{state.leads.filter(l => matchesDemoFilter(l, key)).length}</span>
                        </button>
                      ))}
                    </div>
                    {leadTable(managerVisible)}
                  </section>
                )}

                {nav === 'intake' && (
                  <section className="demo-card demo-subpanel">
                    <div className="demo-card-head"><h3>{g.intakeTitle}</h3><button type="button" className="demo-btn-primary" onClick={() => { setModalExtracted(false); setModalOpen(true); }}><Sparkles size={15}/>{g.intakeOpenChat}</button></div>
                    <div className="demo-subpanel-body">
                      <p className="demo-muted">{g.intakeIntro}</p>
                      <div className="demo-channel-grid">
                        {[[g.sourceLine, g.intakeConnected, 'green'], [g.sourceFacebook, g.intakeConnected, 'blue'], [g.sourceWebsite, g.intakeConnected, 'blue'], [g.intakeOpenChat, g.intakeReady, 'orange']].map(([title, status, tone]) => (
                          <div className="demo-channel-card" key={title}><strong>{title}</strong><span className={`demo-pill is-${tone}`}>{status}</span></div>
                        ))}
                      </div>
                    </div>
                  </section>
                )}

                {nav === 'drives' && (
                  <section className="demo-card demo-drives-view">
                    <div className="demo-card-head"><h3>{g.drivesTitle} · {drives.length}</h3></div>
                    {drives.length ? (
                      <div className="demo-drive-grid">
                        {drives.map(lead => (
                          <article key={lead.id} className="demo-drive-card">
                            <div className="demo-row-between"><DriveTime lead={lead} lang={lang}/><StagePill lead={lead} lang={lang}/></div>
                            <h3>{demoLeadName(lang, lead)}</h3><p>{modelArea(lead, lang)}</p>
                            <button type="button" className="demo-btn-text" onClick={() => openManagerDrawer(lead)}>{g.actionDetail}<ChevronRight size={15}/></button>
                          </article>
                        ))}
                      </div>
                    ) : <p className="demo-empty">{g.drivesEmpty}</p>}
                  </section>
                )}

                {nav === 'team' && (
                  <section className="demo-card">
                    <div className="demo-card-head"><h3>{g.teamTitle}</h3></div>
                    <div className="demo-lead-table-wrap">
                      <table className="demo-lead-table">
                        <thead><tr><th>{g.teamColName}</th><th>{g.teamColLeads}</th><th>{g.teamColStatus}</th><th>{g.colActions}</th></tr></thead>
                        <tbody>
                          {people.map(rep => {
                            const openCount = state.leads.filter(l => l.salesperson === rep && l.stage !== 'delivered').length;
                            return (
                              <tr key={rep}>
                                <td data-label={g.teamColName}><strong>{demoSalespeople[rep]}</strong><div className="demo-muted">{thaiRepNames[rep]}</div></td>
                                <td data-label={g.teamColLeads}>{openCount}</td>
                                <td data-label={g.teamColStatus}><span className="demo-pill is-green">{g.teamActive}</span></td>
                                <td data-label={g.colActions}>
                                  <button type="button" className="demo-btn-soft demo-btn-sm" onClick={() => {
                                    setSalesperson(rep); setSalesMode('work'); setSalesLeadId(''); setRole('sales');
                                  }}>{g.teamPreview}</button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                {nav === 'audit' && (
                  <section className="demo-card">
                    <div className="demo-card-head"><h3>{g.auditTitle}</h3></div>
                    <div className="demo-audit-list">
                      {auditItems.map(item => (
                        <div className="demo-audit-row" key={item.id}><span className="demo-muted">{item.time}</span><b>{item.actor}</b><span>{item.text}</span></div>
                      ))}
                    </div>
                  </section>
                )}

                {nav === 'settings' && (
                  <section className="demo-card demo-subpanel">
                    <div className="demo-card-head"><h3>{g.settingsTitle}</h3></div>
                    <dl className="demo-settings-list">
                      <div><dt>{g.settingsStore}</dt><dd>MCar Motors</dd></div>
                      <div><dt>{g.settingsLine}</dt><dd><span className="demo-pill is-green">{g.settingsReady}</span></dd></div>
                      <div><dt>{g.settingsBackup}</dt><dd>{g.settingsBackupVal}</dd></div>
                      <div><dt>{g.settingsPlan}</dt><dd>{g.settingsPlanVal}</dd></div>
                    </dl>
                    <div className="demo-subpanel-foot"><a className="demo-btn-soft" href={`/pricing?lang=${lang}`}>{aha.viewPricing}<ArrowRight size={15}/></a></div>
                  </section>
                )}

                <p className="demo-scope-note">{g.scopeNote}</p>
              </div>
            </div>
          </section>
        ) : (
          <section className="demo-sales-stage" aria-label={copy.sales}>
            <div className="demo-phone-shell">
              <header className="demo-phone-top">
                <Brand/>
                <div className="demo-phone-top-right">
                  <select className="demo-inline-select" value={salesperson} aria-label={copy.salesperson}
                    onChange={event => { setSalesperson(event.target.value as DemoSalesperson); setSalesLeadId(''); setSalesTab('todo'); setSalesMode('work'); }}>
                    <People lang={lang}/>
                  </select>
                  <button type="button" className="demo-btn-text demo-phone-back-btn" onClick={() => setRole('manager')}>{g.backToManagerShort}</button>
                </div>
              </header>

              <div className="demo-isolation-bar" role="status">
                <ShieldCheck size={15} aria-hidden="true"/>
                <span>{fill(g.isolationStrip, { rep: demoSalespersonLabel(lang, salesperson), shown: salesLeads.length, total: state.leads.length, hidden: hiddenCount })}</span>
              </div>

              <div className="demo-phone-body">
                {!activeSalesLead && (
                  <nav className="demo-sales-main-nav" aria-label={g.salesNavWork}>
                    <button type="button" className={salesMode === 'work' ? 'active' : ''} onClick={() => setSalesMode('work')}>{g.salesNavWork}</button>
                    <button type="button" className={salesMode === 'schedule' ? 'active' : ''} onClick={() => setSalesMode('schedule')}>
                      {g.salesNavSchedule}{salesDrives.length > 0 && <span className="demo-nav-count">{salesDrives.length}</span>}
                    </button>
                    <button type="button" onClick={() => { setModalExtracted(false); setModalOpen(true); }}>{g.salesNavIntake}</button>
                  </nav>
                )}

                {activeSalesLead ? (
                  <div className="demo-phone-detail">
                    <div className="demo-phone-detail-head">
                      <button type="button" className="demo-btn-text" onClick={() => setSalesLeadId('')}><ArrowLeft size={16}/>{copy.back}</button>
                      <StagePill lead={activeSalesLead} lang={lang}/>
                    </div>
                    <div className="demo-phone-detail-title"><h2>{demoLeadName(lang, activeSalesLead)}</h2><p>{modelArea(activeSalesLead, lang)}</p></div>
                    <section className="demo-sales-action-card">
                      {!activeSalesLead.accepted ? (
                        <span className="demo-spot-wrap is-full">
                          <button type="button" className={'demo-btn-primary is-full' + (spotlight === 'accept' ? ' is-spotlight' : '')}
                            onClick={() => {
                              send({ type: 'accept', id: activeSalesLead.id, salesperson });
                              logAction(demoSalespersonLabel(lang, salesperson), fill(g.auditAccepted, { rep: demoSalespersonLabel(lang, salesperson), name: demoLeadName(lang, activeSalesLead) }));
                              notify(g.toastAccepted);
                            }}>
                            <Check size={16} aria-hidden="true"/>{copy.accept}
                          </button>
                          <Spot active={spotlight === 'accept'} label={g.spotlightHere}/>
                        </span>
                      ) : (
                        <>
                          {activeSalesLead.stage === 'assigned' && (
                            <button type="button" className="demo-btn-primary is-full" onClick={() => {
                              send({ type: 'advance', id: activeSalesLead.id, salesperson });
                              logAction(demoSalespersonLabel(lang, salesperson), fill(g.auditAdvanced, { rep: demoSalespersonLabel(lang, salesperson), name: demoLeadName(lang, activeSalesLead) }));
                            }}>{copy.contacted}</button>
                          )}
                          <form className="demo-note-form" onSubmit={event => {
                            event.preventDefault();
                            if (!noteDraft.trim()) return;
                            send({ type: 'note', id: activeSalesLead.id, salesperson, note: noteDraft });
                            logAction(demoSalespersonLabel(lang, salesperson), fill(g.auditNote, { rep: demoSalespersonLabel(lang, salesperson), name: demoLeadName(lang, activeSalesLead) }));
                            setNoteDraft(''); complete('sales'); notify(g.toastNoteSaved);
                          }}>
                            <textarea ref={noteInput} rows={2} maxLength={1000} value={noteDraft} placeholder={copy.note} onChange={e => setNoteDraft(e.target.value)}/>
                            <button type="submit" className="demo-btn-soft" disabled={!noteDraft.trim()}>{copy.saveNote}</button>
                          </form>
                        </>
                      )}
                      {activeSalesLead.accepted && (
                        <button type="button" className="demo-btn-step3" onClick={() => { complete('sales'); setRole('manager'); setNav('overview'); setFilter('total'); setDrawerLeadId(''); }}>
                          {g.goStep3}<ArrowRight size={16} aria-hidden="true"/>
                        </button>
                      )}
                    </section>
                    <DraftsCard lead={activeSalesLead} lang={lang} spotlightCopy={spotlight === 'copy'}
                      onCopied={() => { setSalesCopied(true); complete('sales'); }}
                      onFill={text => { setNoteDraft(text); noteInput.current?.focus(); }}/>
                    <HistoryTimeline lead={activeSalesLead} lang={lang}/>
                  </div>
                ) : salesMode === 'schedule' ? (
                  <div className="demo-phone-list">
                    {salesDrives.map(lead => (
                      <button key={lead.id} type="button" className="demo-phone-lead" onClick={() => setSalesLeadId(lead.id)}>
                        <div className="demo-row-between"><DriveTime lead={lead} lang={lang}/><StagePill lead={lead} lang={lang}/></div>
                        <strong>{demoLeadName(lang, lead)}</strong><span>{modelArea(lead, lang)}</span>
                      </button>
                    ))}
                    {!salesDrives.length && <p className="demo-empty">{g.noDrivesRep}</p>}
                  </div>
                ) : (
                  <>
                    <div className="demo-ring-banner">
                      <span className="demo-ring-dial" data-clear={!ring.remaining}>
                        <svg width="42" height="42" viewBox="0 0 44 44" fill="none" strokeWidth="4.5" aria-hidden="true">
                          <circle cx="22" cy="22" r="18" stroke="rgba(15,23,42,0.08)"/>
                          <circle cx="22" cy="22" r="18" stroke="currentColor" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - ring.percent} transform="rotate(-90 22 22)" strokeLinecap="round"/>
                        </svg>
                        <span>{ring.remaining ? `${ring.percent}%` : <Check size={16}/>}</span>
                      </span>
                      <div><small>{demoSalespersonLabel(lang, salesperson)}</small><strong>{ring.remaining ? `${copy.ring} · ${copy.remaining.replace('{n}', String(ring.remaining))}` : copy.cleared}</strong></div>
                    </div>
                    <div className="demo-phone-tabs" role="group" aria-label={copy.myLeads}>
                      {salesTabs.map(([key, label]) => (
                        <button key={key} type="button" className={salesTab === key ? 'active' : ''} aria-pressed={salesTab === key} onClick={() => setSalesTab(key)}>
                          {copy[label]}<span>{salesGroups[key].length}</span>
                        </button>
                      ))}
                    </div>
                    <div className="demo-phone-list">
                      {salesGroups[salesTab].map(lead => (
                        <button key={lead.id} type="button" className="demo-phone-lead" onClick={() => setSalesLeadId(lead.id)}>
                          <div className="demo-row-between"><strong>{demoLeadName(lang, lead)}</strong><StagePill lead={lead} lang={lang}/></div>
                          <span>{modelArea(lead, lang)}</span>
                          <div className="demo-row-between demo-phone-lead-foot">
                            <small>{lead.stage === 'test_drive' ? <DriveTime lead={lead} lang={lang}/> : !lead.accepted ? copy.accept : g.actionDetail}</small><ChevronRight size={15}/>
                          </div>
                        </button>
                      ))}
                      {!salesGroups[salesTab].length && <p className="demo-empty">{salesTab === 'todo' ? copy.cleared : copy.empty}</p>}
                    </div>
                  </>
                )}
                <p className="demo-scope-note">{g.scopeNote}</p>
              </div>
            </div>
          </section>
        )}

        <section className="demo-aha-cta" data-active={completedCount > 0}>
          <div>
            {completedCount > 0 && (
              <div className="demo-cta-progress">
                <Check size={14} aria-hidden="true"/>{fill(aha.ctaProgress, { done: completedCount })}
                <span>{milestones.filter(step => completed.has(step)).map(step => aha.steps[step]).join(' · ')}</span>
              </div>
            )}
            <h2>{completedCount ? aha.ctaAhaTitle : aha.ctaIdleTitle}</h2>
            <p>{completedCount ? aha.ctaAhaBody : aha.ctaIdleBody}</p>
          </div>
          <div className="demo-cta-actions">
            <a className="site-button" href={pilotUrl} onClick={() => trackEvent('demo_pilot_click', { lang, milestones: completedCount, source: 'footer_cta' })}>
              {copy.pilot}<ArrowRight size={18} aria-hidden="true"/>
            </a>
            <a className="site-text-link" href={`/pricing?lang=${lang}`}>{aha.viewPricing}<ChevronRight size={16} aria-hidden="true"/></a>
          </div>
        </section>
      </main>

      <CaptureModal lang={lang} open={modalOpen} spotlight={spotlight} autoExtractSignal={autoExtractSignal}
        onClose={() => setModalOpen(false)} onExtracted={() => setModalExtracted(true)}
        onCreate={({ id, name, model, chat, owner }) => {
          send({ type: 'add', id, name, model, chat });
          logAction('MCar Motors', fill(g.auditAdded, { name, model }));
          if (owner) {
            send({ type: 'assign', id, salesperson: owner });
            logAction('MCar Motors', fill(g.auditAssigned, { name, rep: demoSalespersonLabel(lang, owner) }));
          }
          setModalOpen(false); setModalExtracted(false); complete('chat');
          if (owner) {
            notify(fill(g.toastAdded, { rep: demoSalespersonLabel(lang, owner) }));
            if (!freeMode) { setSalesperson(owner); setSalesMode('work'); setSalesTab('todo'); setSalesLeadId(id); setRole('sales'); }
          }
        }}/>

      {drawerLead && (
        <ManagerDrawer key={drawerLead.id} lead={drawerLead} lang={lang} send={send} tourDone={activeStep === 'done'} pilotUrl={pilotUrl}
          onClose={() => setDrawerLeadId('')}
          onPreviewSales={(owner, id) => { setDrawerLeadId(''); setSalesperson(owner); setSalesMode('work'); setSalesLeadId(id); setRole('sales'); }}/>
      )}

      {toast && <div className="demo-toast" role="status" aria-live="polite">{toast}</div>}
      <SiteFooter lang={lang} currentPath="/demo"/>
      <QuickInquiryWidget lang={lang}/>
    </div>
  );
}
