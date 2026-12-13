'use client';

import { useId, useState } from 'react';
import { Check, ChevronDown, ChevronRight } from 'lucide-react';
import { computeSalesDailyRing, computeSpeedStreak } from '../lib/gamification';
import { fillGamificationCopy, gamificationCopy } from '../lib/gamification-copy';
import {
  buildDailyClearCardData, buildDailyClearCardFilename, buildTop3CardData, buildTop3CardFilename,
  recognitionMetricText, recognitionName, recognitionWeekLabel, renderDailyClearCardPng, renderTop3CardPng,
} from '../lib/recognition-card';
import type { BusinessState, Locale, RecognitionEntry, RecognitionMetric, ShowroomRecognition } from '../lib/types';

type RecognitionProps = {
  recognition?: ShowroomRecognition;
  lang: Locale;
  workspaceName: string;
  onExported: () => void;
};

const taskLinks = [
  ['accept', 'taskAccept', 'todo'],
  ['follow', 'taskFollow', 'todo'],
  ['drive', 'taskDrive', 'drive'],
] as const;

const metrics = [
  ['speed', 'tabSpeed'],
  ['drives', 'tabDrives'],
  ['deals', 'tabDeals'],
] as const;

function downloadCard(lang: Locale, filename: string, render: (canvas: HTMLCanvasElement, thaiFont?: string) => string) {
  const link = document.createElement('a');
  const thaiFont = lang === 'th' ? getComputedStyle(document.documentElement).getPropertyValue('--font-thai').trim() : undefined;
  link.href = render(document.createElement('canvas'), thaiFont);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function RecognitionRows({ rows, metric, lang, highlightSelf = false }: {
  rows: RecognitionEntry[];
  metric: RecognitionMetric;
  lang: Locale;
  highlightSelf?: boolean;
}) {
  const copy = gamificationCopy[lang];
  if (!rows.length) return <p className="top3-empty">{copy.top3Empty}</p>;

  return <ol className="top3-list" role="list">
    {rows.map((entry, index) => {
      const self = highlightSelf && entry.isSelf;
      const name = recognitionName(lang, entry);
      return <li key={entry.employeeId} className={self ? 'top3-self' : undefined}>
        <span className={`rank-badge rank-${index + 1}`}>{index + 1}</span>
        <span className="top3-name" title={name}>{name}</span>
        <span className="top3-value">{recognitionMetricText(lang, metric, entry)}</span>
        {self && <span className="top3-you">{copy.youBadge}</span>}
      </li>;
    })}
  </ol>;
}

export function SalesDailyRingBanner({
  data, employeeId, recognition, lang, salesName, onNavigateTab, onExported, now,
}: RecognitionProps & {
  data: BusinessState;
  employeeId: string | null;
  salesName: string;
  onNavigateTab: (tab: 'todo' | 'drive') => void;
  now: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  if (!employeeId) return null;

  const copy = gamificationCopy[lang];
  const ring = computeSalesDailyRing(data, employeeId, now);
  const streak = computeSpeedStreak(data, employeeId, now);
  const cleared = ring.status === 'cleared';
  const title = cleared ? copy.ringCleared : ring.status === 'idle' ? copy.ringIdle
    : `${copy.ringTitle} · ${fillGamificationCopy(copy.ringRemaining, { n: ring.totalPending })}`;
  const streakText = streak.streakDays ? fillGamificationCopy(copy.streakLabel, { n: streak.streakDays })
    : copy.ringHint;
  const live = streak.todayInProgress && fillGamificationCopy(copy.streakLive, {
    done: streak.todayFastCount, total: streak.todayAssignedCount,
  });

  function save() {
    downloadCard(lang, buildDailyClearCardFilename(ring.day),
      (canvas, thaiFont) => renderDailyClearCardPng(canvas, buildDailyClearCardData(lang, salesName, ring, streak), thaiFont));
    onExported();
  }

  return <section className={`ring-banner ring-${ring.status}`} lang={lang}>
    <div className="ring-banner-summary">
      <span className="ring-dial" role="img" aria-label={`${ring.ringPct}%`}>
        <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
          <circle className="ring-track" cx="22" cy="22" r="18" strokeWidth="4.5" fill="none"/>
          <circle className="ring-progress" cx="22" cy="22" r="18" strokeWidth="4.5" fill="none"
            pathLength="100" strokeDasharray="100" strokeDashoffset={100 - ring.ringPct}
            transform="rotate(-90 22 22)" strokeLinecap="round"/>
        </svg>
        <span aria-hidden="true">{cleared ? <Check size={17}/> : `${ring.ringPct}%`}</span>
      </span>
      <div className="ring-summary-text">
        <p className="ring-sales-name" title={salesName}>{salesName}</p>
        <h2 title={title}>{title}</h2>
      </div>
      <button type="button" className="ring-toggle" aria-label={expanded ? copy.collapseLabel : copy.expandLabel}
        aria-expanded={expanded} aria-controls={detailsId} onClick={() => setExpanded(!expanded)}>
        <ChevronDown size={18} aria-hidden="true"/>
      </button>
    </div>
    <div className="ring-details" id={detailsId} hidden={!expanded}>
      <div className="ring-streak-line">
        {live && <span className="ring-streak-pill">{live}</span>}
        {(streak.streakDays > 0 || !live) &&
          <span className={streak.streakDays ? 'ring-streak-pill' : 'ring-hint'}>{streakText}</span>}
      </div>
      <ul className="ring-tasks">
        {taskLinks.map(([key, label, tab]) => {
          const task = ring.tasks[key];
          return <li key={key}>
            <button type="button" className="ring-task" disabled={!task.pending} onClick={() => {
              onNavigateTab(tab);
              setExpanded(false);
            }}>
              <span className="ring-task-label">{copy[label]}</span>
              <span className="ring-task-done">{fillGamificationCopy(copy.taskDoneCount, { done: task.done })}</span>
              {task.pending ? <>
                <span>{fillGamificationCopy(copy.taskLeftCount, { left: task.pending })}</span>
                <ChevronRight size={14} aria-hidden="true"/>
              </> : <span className="ring-task-clear">{copy.taskClearBadge}</span>}
            </button>
          </li>;
        })}
      </ul>
      <div className="ring-top3">
        <h3>{copy.top3Short} · {copy.tabSpeed}</h3>
        <RecognitionRows rows={recognition?.boards.speed ?? []} metric="speed" lang={lang} highlightSelf/>
      </div>
      {cleared && <button type="button" className="btn small gamification-export" onClick={save}>{copy.exportDailyBtn}</button>}
    </div>
  </section>;
}

export function ShowroomTop3Card({ recognition, lang, workspaceName, onExported }: RecognitionProps) {
  const [metric, setMetric] = useState<RecognitionMetric>('speed');
  const copy = gamificationCopy[lang];
  const rows = recognition?.boards[metric] ?? [];

  function save() {
    if (!recognition || !rows.length) return;
    downloadCard(lang, buildTop3CardFilename(metric, recognition.weekStart),
      (canvas, thaiFont) => renderTop3CardPng(canvas, buildTop3CardData(lang, workspaceName, recognition, metric), thaiFont));
    onExported();
  }

  return <section className="card top3-card" lang={lang}>
    <div className="top3-head">
      <div>
        <h2>{copy.top3Title}</h2>
        {recognition && <p>{recognitionWeekLabel(lang, recognition.weekStart, recognition.weekEnd)}</p>}
      </div>
      {rows.length > 0 && <button type="button" className="btn small gamification-export" onClick={save}>
        {copy.exportTop3Btn}
      </button>}
    </div>
    <div className="top3-seg" role="group" aria-label={copy.top3Title}>
      {metrics.map(([key, label]) => <button key={key} type="button" aria-pressed={metric === key} onClick={() => setMetric(key)}>
        {copy[label]}
      </button>)}
    </div>
    <RecognitionRows rows={rows} metric={metric} lang={lang}/>
    <p className="top3-rule" title={copy.top3Rule}>{copy.top3Rule}</p>
  </section>;
}
