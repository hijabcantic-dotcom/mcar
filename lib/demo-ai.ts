import { demoDraftText } from './ai-copy';
import { demoCopy, demoInsights, demoLeadName, extraDrafts } from './demo-copy';
import { demoSalespeople, type DemoLead, type DemoSalesperson, type DemoState } from './demo-state';
import type { Locale } from './types';

export function buildDemoLineDrafts(lead: DemoLead, lang: Locale, targetLang: Locale = lang,
  particle: 'ครับ' | 'ค่ะ' = 'ครับ', variant = 0) {
  const base = demoDraftText[targetLang];
  const extra = extraDrafts[targetLang];
  const alternate = variant % 2 !== 0;
  const templates = {
    new: alternate ? base.general_followup : base.first_contact,
    assigned: alternate ? base.general_followup : base.first_contact,
    contacted: alternate ? base.post_quote_nudge : base.general_followup,
    test_drive: alternate ? extra.reminder : base.drive_reminder,
    delivered: alternate ? extra.service : extra.care,
  }[lead.stage];
  const values: Record<string, string> = {
    '[CUSTOMER]': demoLeadName(targetLang, lead), '{model}': lead.model,
    '{time}': lead.testDrive.replace('T', ' '), '{p}': particle,
  };
  return templates.map(template => template.replace(/\[CUSTOMER\]|\{(?:model|time|p)\}/g, (token, offset) => {
    if (token === '{p}' && particle === 'ค่ะ' && /(?:นะ|ไหม|ไหนก่อน|อย่างไรบ้าง|นัดดูรถ)$/.test(template.slice(0, offset))) {
      return 'คะ';
    }
    return values[token];
  }));
}

export function buildDemoLeadSummary(lead: DemoLead, lang: Locale) {
  const last = lead.notes.at(-1);
  if (!last) return null;
  let topic: keyof typeof demoInsights.en = lead.stage;
  if (lead.stage === 'contacted' && /15%/.test(last) && /72/.test(last) && /LINE/i.test(last)) topic = 'finance';
  if (lead.stage === 'test_drive' && /เทิร์น|trade.in|置换/i.test(last)) topic = 'trade';
  if (topic === 'assigned' && lead.accepted && /LINE|โชว์รูม|展厅|showroom/i.test(last)) topic = 'line';
  const [progress, blocker, nextStep] = demoInsights[lang][topic];
  const stage = lead.stage === 'assigned' && !lead.accepted ? demoCopy[lang].awaitingAcceptance : demoCopy[lang].stages[lead.stage];
  const time = lead.stage === 'test_drive' ? ' · ' + lead.testDrive.replace('T', ' ') : '';
  return {
    summary: `${lead.model} · ${stage}${time} — ${progress}`, blocker, nextStep,
    thaiCoachingTip: `รบกวนช่วย${demoInsights.th[topic][2]} สำหรับ ${lead.model} ด้วยนะคะ ขอบคุณค่ะ`,
  };
}

export type DemoFilter = keyof typeof demoCopy.en.tasks;
export function matchesDemoFilter(lead: DemoLead, filter: DemoFilter) {
  switch (filter) {
    case 'total': return true;
    case 'unassigned': return !lead.salesperson;
    case 'waiting': return !!lead.salesperson && !lead.accepted;
    case 'active': return lead.accepted && (lead.stage === 'assigned' || lead.stage === 'contacted');
    case 'booked': return lead.stage === 'test_drive';
    case 'delivered': return lead.stage === 'delivered';
  }
}

export function buildDemoDailyBrief(state: DemoState, lang: Locale) {
  const copy = demoCopy[lang];
  const filters: DemoFilter[] = ['unassigned', 'waiting', 'booked', 'active', 'delivered', 'total'];
  const tasks = filters.map(filter => ({
    filter, count: state.leads.filter(lead => matchesDemoFilter(lead, filter)).length, label: copy.tasks[filter],
  }));
  const actions = tasks.slice(0, 4).filter(task => task.count);
  if (actions.length < 2) actions.push(...tasks.slice(4).filter(task => task.count));
  return actions.slice(0, 3).map((task, i) => ({ ...task, priority: copy.priority[i] }));
}

export function computeDemoSalesRing(leads: DemoLead[]) {
  const total = leads.length;
  const done = leads.filter(lead => lead.accepted && lead.stage !== 'new' && lead.stage !== 'assigned').length;
  return { total, done, remaining: total - done, percent: total ? Math.round(done / total * 100) : 0 };
}

export type DemoMetric = 'speed' | 'drives' | 'deals';
// Simulated minutes for the three seeded acceptances. New sandbox acceptances take one minute.
const sampleMinutes: Record<string, number> = { 'sample-3': 4, 'sample-4': 6, 'sample-5': 3 };

export function computeDemoTop3(state: DemoState, metric: DemoMetric) {
  return (Object.keys(demoSalespeople) as DemoSalesperson[]).map(salesperson => {
    const leads = state.leads.filter(lead => lead.salesperson === salesperson && lead.accepted);
    const minutes = leads.reduce((sum, lead) => sum + (sampleMinutes[lead.id] ?? 1), 0);
    const speed = leads.length ? Math.round(minutes * 10 / leads.length) / 10 : 0;
    const drives = leads.filter(lead => lead.testDrive).length;
    const deals = leads.filter(lead => lead.stage === 'delivered').length;
    return { salesperson, value: { speed, drives, deals }[metric] };
  }).sort((a, b) => metric === 'speed' ? a.value - b.value : b.value - a.value);
}
