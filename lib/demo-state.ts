import { extractChat } from './intake-shared';

export const DEMO_STORAGE_KEY = 'mcar-interactive-demo-v1';
export const demoSalespeople = { mali: 'Mali', arun: 'Arun', somchai: 'Somchai' } as const;
export const demoStages = ['new', 'assigned', 'contacted', 'test_drive', 'delivered'] as const;
export const demoModels = ['BYD ATTO 3', 'BYD DOLPHIN', 'DEEPAL S05', 'Toyota Yaris ATIV', 'Isuzu D-Max'] as const;
export const DEMO_LEAD_FEE_THB = 200;

export type DemoSalesperson = keyof typeof demoSalespeople;
export type DemoStage = typeof demoStages[number];
export type DemoViewer = 'manager' | DemoSalesperson;
export type DemoLead = {
  id: string;
  name: string;
  model: string;
  area: string;
  salesperson: DemoSalesperson | null;
  stage: DemoStage;
  accepted: boolean;
  notes: string[];
  testDrive: string;
  period: string;
};
export type DemoState = { period: string; leads: DemoLead[] };

export function demoMonth(date: Date) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit',
  }).format(date);
}

export function createDemoState(period: string): DemoState {
  const samples: [string, string, DemoSalesperson | null, DemoStage][] = [
    ['Narin P.', 'Bangkok', null, 'new'],
    ['Pim S.', 'Nonthaburi', 'mali', 'assigned'],
    ['Kanya T.', 'Samut Prakan', 'arun', 'contacted'],
    ['Wichai K.', 'Pathum Thani', 'somchai', 'test_drive'],
    ['Suda R.', 'Bangkok', 'mali', 'delivered'],
  ];
  const notes: Record<number, string> = {
    2: 'ลูกค้าสนใจ DEEPAL S05 สอบถามเงินดาวน์ 15% และขอตารางผ่อน 72 งวดผ่าน LINE',
    3: 'ยืนยันนัดทดลองขับวันเสาร์ 14:00 และขอประเมินเทิร์นรถคันเก่าหน้าโชว์รูม',
  };
  return {
    period,
    leads: samples.map(([name, area, salesperson, stage], i) => ({
      id: `sample-${i + 1}`, name, model: demoModels[i], area, salesperson, stage, period,
      accepted: i >= 2, notes: notes[i] ? [notes[i]] : [], testDrive: i === 3 ? period + '-18T14:00' : '',
    })),
  };
}

export function parseDemoChat(text: string) {
  const { name, model } = extractChat(text);
  const sample = demoModels.find((candidate) => text.toLowerCase().includes(candidate.toLowerCase()));
  return { name, model: model || sample || '', note: text.trim() };
}

export function visibleDemoLeads(state: DemoState, viewer: DemoViewer) {
  return viewer === 'manager' ? state.leads : state.leads.filter((lead) => lead.salesperson === viewer);
}

export function managerDemoKpis(state: DemoState) {
  return {
    total: state.leads.length,
    unassigned: state.leads.filter((lead) => !lead.salesperson).length,
    booked: state.leads.filter((lead) => lead.stage === 'test_drive').length,
    delivered: state.leads.filter((lead) => lead.stage === 'delivered').length,
  };
}

export function demoMonthlyStatement(state: DemoState, period = state.period) {
  const leads = state.leads.filter((lead) => lead.period === period);
  const accepted = leads.filter((lead) => lead.accepted).length;
  return { period, accepted, pending: leads.length - accepted, totalThb: accepted * DEMO_LEAD_FEE_THB };
}

type DemoAction =
  | { type: 'restore'; state: DemoState }
  | { type: 'reset'; period: string }
  | { type: 'add'; id: string; name: string; model: string; chat?: string }
  | { type: 'assign'; id: string; salesperson: DemoSalesperson }
  | { type: 'accept' | 'advance'; id: string; salesperson: DemoSalesperson }
  | { type: 'note'; id: string; salesperson: DemoSalesperson; note: string }
  | { type: 'book'; id: string; salesperson: DemoSalesperson; time: string };

function isDemoDateTime(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return false;
  const date = new Date(value + 'Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 16) === value;
}
function updateLead(lead: DemoLead, action: Exclude<DemoAction, { type: 'restore' | 'reset' | 'add' }>): DemoLead {
  if (lead.id !== action.id) return lead;
  if (action.type === 'assign') {
    return lead.stage === 'new' && Object.hasOwn(demoSalespeople, action.salesperson)
      ? { ...lead, salesperson: action.salesperson, stage: 'assigned' } : lead;
  }
  if (!lead.salesperson || lead.salesperson !== action.salesperson) return lead;
  if (action.type === 'accept' && lead.stage === 'assigned') return { ...lead, accepted: true };
  if (!lead.accepted) return lead;
  if (action.type === 'note' && action.note.trim()) {
    return { ...lead, notes: [...lead.notes, action.note.trim().slice(0, 1000)] };
  }
  if (action.type === 'book' && (lead.stage === 'contacted' || lead.stage === 'test_drive')
    && isDemoDateTime(action.time)) {
    return { ...lead, testDrive: action.time, stage: 'test_drive' };
  }
  if (action.type === 'advance' && (lead.stage === 'assigned' || lead.stage === 'test_drive')) {
    return { ...lead, stage: demoStages[demoStages.indexOf(lead.stage) + 1] };
  }
  return lead;
}

export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  if (action.type === 'restore') return action.state;
  if (action.type === 'reset') return createDemoState(action.period);
  if (action.type === 'add') {
    const parsed = parseDemoChat(action.chat ?? '');
    const name = (action.name.trim() || parsed.name).slice(0, 80);
    const model = (action.model.trim() || parsed.model).slice(0, 80);
    if (!name || !model || state.leads.some((lead) => lead.id === action.id)) return state;
    const lead: DemoLead = {
      id: action.id, name, model, area: '', salesperson: null, accepted: false, stage: 'new',
      notes: parsed.note ? [parsed.note.slice(0, 1000)] : [], testDrive: '', period: state.period,
    };
    return { ...state, leads: [lead, ...state.leads] };
  }
  const leads = state.leads.map((lead) => updateLead(lead, action));
  return leads.some((lead, i) => lead !== state.leads[i]) ? { ...state, leads } : state;
}

function isDemoLead(value: unknown): value is DemoLead {
  if (!value || typeof value !== 'object') return false;
  const lead = value as DemoLead;
  return [lead.id, lead.name, lead.model, lead.area, lead.period, lead.testDrive].every((field) => typeof field === 'string')
    && demoStages.includes(lead.stage)
    && (lead.salesperson === null || Object.hasOwn(demoSalespeople, lead.salesperson))
    && typeof lead.accepted === 'boolean'
    && Array.isArray(lead.notes) && lead.notes.every((note) => typeof note === 'string')
    && (!lead.testDrive || isDemoDateTime(lead.testDrive));
}

export function restoreDemoState(raw: string | null): DemoState | null {
  try {
    const state = JSON.parse(raw ?? 'null') as DemoState | null;
    return state && typeof state.period === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(state.period)
      && Array.isArray(state.leads) && state.leads.every(isDemoLead) ? state : null;
  } catch {
    return null;
  }
}
