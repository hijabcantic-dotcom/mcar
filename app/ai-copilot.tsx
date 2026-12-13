'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Copy, Loader2, Sparkles } from 'lucide-react';
import { aiCopy } from '../lib/ai-copy';
import { validLeadEvents } from '../lib/ai-brief';
import { restoreCustomerName } from '../lib/ai-redact';
import { ApiError, request } from '../lib/mutation-client';
import type {
  AiPoliteParticle, DailyBriefResponse, FollowDraftResponse, Lead, LeadSummaryResponse, Locale,
} from '../lib/types';

type AiCopy = typeof aiCopy[Locale];
type Notify = (message: string) => void;
const particleKey = 'mcar-ai-polite-particle';

function useGeneration<T>(kind: string, lang: Locale) {
  const [result, setResult] = useState<T | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const running = useRef(false);
  const copy = aiCopy[lang];

  async function generate(payload: object) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError('');
    try {
      setResult(await request<T>('/api/ai/' + kind, {
        method: 'POST', headers: { 'Accept-Language': lang }, body: JSON.stringify(payload),
      }, 30_000));
    } catch (error) {
      setError(error instanceof ApiError && error.code === 'AI_QUOTA_EXCEEDED' ? copy.quotaExceeded : copy.unavailable);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return { result, setResult, busy, error, generate };
}

function GenerateButton({ copy, busy, disabled, onClick, children }: {
  copy: AiCopy; busy: boolean; disabled?: boolean; onClick: () => void; children: ReactNode;
}) {
  return <button type="button" className="btn soft small" disabled={busy || disabled} onClick={onClick}>
    {busy ? <Loader2 size={15} className="spin" aria-hidden="true"/> : <Sparkles size={15} aria-hidden="true"/>}
    {busy ? copy.draftLoading : children}
  </button>;
}

function CopyButton({ copy, text, onCopied, onError }: {
  copy: AiCopy; text: string; onCopied: () => void; onError: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
      onCopied();
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      onError();
    }
  }
  return <button type="button" className="btn small" onClick={copyText}>
    {copied ? <Check size={15} aria-hidden="true"/> : <Copy size={15} aria-hidden="true"/>}
    {copied ? copy.copied : copy.copyBtn}
  </button>;
}

export function LeadDraftPanel({ lead, lang, followDisabled, onUse, unacceptedHint, onToast }: {
  lead: Lead; lang: Locale; followDisabled: boolean; onUse?: (note: string) => void;
  unacceptedHint?: string; onToast: Notify;
}) {
  const copy = aiCopy[lang];
  const [targetLang, setTargetLang] = useState<Locale>('th');
  const [particle, setParticle] = useState<AiPoliteParticle>(() => {
    try { return window.localStorage.getItem(particleKey) === 'kha' ? 'kha' : 'khrap'; }
    catch { return 'khrap'; }
  });
  const { result, setResult, busy, error, generate } = useGeneration<FollowDraftResponse>('follow-draft', lang);
  function chooseParticle(value: AiPoliteParticle) {
    if (value === particle) return;
    setParticle(value);
    setResult(null);
    try { localStorage.setItem(particleKey, value); } catch { /* Optional preference. */ }
  }

  return <section className="ai-card" lang={lang} aria-label={copy.draftTitle}>
    <div className="ai-head">
      <h3>{copy.draftTitle}</h3>
      {result?.demoPreview && <span className="ai-meta">{copy.demoPreview}</span>}
    </div>
    <div className="ai-controls">
      <label className="ai-lang-field">
        <span>{copy.replyLangLabel}</span>
        <select value={targetLang} disabled={busy} onChange={event => {
          setTargetLang(event.target.value as Locale);
          setResult(null);
        }}>
          <option value="th">{copy.targetLangs.th}</option>
          <option value="zh">{copy.targetLangs.zh}</option>
          <option value="en">{copy.targetLangs.en}</option>
        </select>
      </label>
      {targetLang === 'th' && <div className="ai-particle-field">
        <span>{copy.particleLabel}</span>
        <div className="ai-segment" role="group" aria-label={copy.particle} lang="th">
          {([['khrap', 'ครับ'], ['kha', 'ค่ะ']] as const).map(([value, label]) => <button type="button" key={value}
            disabled={busy} aria-pressed={particle === value} onClick={() => chooseParticle(value)}>{label}</button>)}
        </div>
      </div>}
      <GenerateButton copy={copy} busy={busy} onClick={() => generate({
        leadId: lead.id, targetLang, ...(targetLang === 'th' ? { politeParticle: particle } : {}), refresh: Boolean(result),
      })}>{result ? copy.draftRefresh : copy.draftBtn}</GenerateButton>
    </div>
    {result?.drafts.map(draft => {
      const message = restoreCustomerName(draft.message, lead, targetLang);
      return <article className="ai-surface" key={draft.angle}>
        <strong>{draft.label}</strong>
        <p lang={targetLang}>{message}</p>
        <div className="ai-controls">
          <CopyButton key={message} copy={copy} text={message} onCopied={() => onToast(copy.copyToast)}
            onError={() => onToast('error.copyFailed')}/>
          {onUse && <button type="button" className="btn small" disabled={followDisabled} onClick={() => onUse(message)}>
            {copy.useAsFollow}
          </button>}
        </div>
      </article>;
    })}
    {unacceptedHint && !!result?.drafts.length && <p className="ai-meta">{unacceptedHint}</p>}
    {error && <p className="ai-meta" role="status">{error}</p>}
    <p className="ai-meta">{copy.privacyHint}</p>
  </section>;
}

export function ManagerLeadSummary({ lead, lang, onToast }: { lead: Lead; lang: Locale; onToast: Notify }) {
  const copy = aiCopy[lang];
  const { result, busy, error, generate } = useGeneration<LeadSummaryResponse>('lead-summary', lang);
  const hasNotes = lead.intake?.note?.trim() || validLeadEvents(lead).some(event => event.key === 'follow' && event.note?.trim());

  return <section className="ai-card" lang={lang} aria-label={copy.summaryTitle}>
    <div className="ai-head">
      <h3>{copy.summaryTitle}</h3>
      {hasNotes && <GenerateButton copy={copy} busy={busy}
        onClick={() => generate({ leadId: lead.id, locale: lang, refresh: Boolean(result) })}>
        {result ? copy.refresh : copy.summaryBtn}
      </GenerateButton>}
    </div>
    {!hasNotes ? <p className="ai-meta">{copy.summaryEmpty}</p> : result && <>
      {result.demoPreview && <p className="ai-meta">{copy.demoPreview}</p>}
      <p>{result.summary}</p>
      {result.blocker && <dl className="ai-summary-details">
        <dt>{copy.blockerLabel}</dt><dd>{result.blocker}</dd>
        <dt>{copy.actionLabel}</dt><dd>{result.suggestedAction}</dd>
      </dl>}
      {result.coachingTh && <div className="ai-surface">
        <strong>{copy.coachingLabel}</strong>
        <p lang="th">{result.coachingTh}</p>
        <CopyButton key={result.coachingTh} copy={copy} text={result.coachingTh}
          onCopied={() => onToast(copy.coachingCopied)} onError={() => onToast('error.copyFailed')}/>
      </div>}
    </>}
    {error && <p className="ai-meta" role="status">{error}</p>}
  </section>;
}

export function ManagerDailyBriefCard({ lang, leads, onSelect }: {
  lang: Locale; leads: Lead[]; onSelect: (leadId: string) => void;
}) {
  const copy = aiCopy[lang];
  const { result, setResult, busy, error, generate } = useGeneration<DailyBriefResponse>('daily-brief', lang);
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    let live = true;
    request<DailyBriefResponse | null>('/api/ai/daily-brief?locale=' + lang)
      .then(cached => { if (live) setResult(current => current ?? cached); })
      .catch(() => { /* A failed lookup leaves the manual generation action available. */ })
      .finally(() => { if (live) setChecking(false); });
    return () => { live = false; };
  }, [lang, setResult]);
  const languageTag = { th: 'th-TH', zh: 'zh-CN', en: 'en-GB' }[lang];
  const updated = result && new Intl.DateTimeFormat(languageTag, {
    timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(result.generatedAt);
  const leadsById = new Map(leads.map(lead => [lead.id, lead]));

  return <section className="ai-card" lang={lang} aria-label={copy.briefTitle}>
    <div className="ai-head">
      <h2>{copy.briefTitle}</h2>
      <GenerateButton copy={copy} busy={busy} disabled={checking}
        onClick={() => generate({ locale: lang, refresh: Boolean(result) })}>
        {result ? copy.refresh : copy.briefBtn}
      </GenerateButton>
    </div>
    {result ? <>
      <p className="ai-meta">
        {copy.updated} <time dateTime={new Date(result.generatedAt).toISOString()}>{updated}{lang === 'en' ? ' ICT' : ''}</time>
        {result.demoPreview && <> · {copy.demoPreview}</>}
      </p>
      <p role="status">{result.healthy ? copy.briefHealthy : result.headline}</p>
      {!!result.items.length && <ol className="ai-brief-items">
        {result.items.map((item, index) => <li key={index} className="ai-surface">
          <strong>{item.title}</strong>
          <p>{item.action}</p>
          <div className="ai-controls">{item.leadIds.map(id => {
            const lead = leadsById.get(id);
            if (!lead) return null;
            const name = lang === 'th' ? lead.thai || lead.name : lead.name;
            return <button type="button" key={id} className="btn small ai-lead-chip" onClick={() => onSelect(id)}>
              {lead.model ? `${name} · ${lead.model}` : name}
            </button>;
          })}</div>
        </li>)}
      </ol>}
    </> : <p className="ai-meta">{copy.briefIdle}</p>}
    {error && <p className="ai-meta" role="status">{error}</p>}
  </section>;
}
