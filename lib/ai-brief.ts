import { pauseOutreach } from './intake-shared';
import { openLead, statusHistory, verifiedLead } from './dealer-workflow';
import { thaiDay } from './form-draft';
import type { Activity, Appointment, BusinessState, DailyBriefCategory, DailyBriefItem, Lead } from './types';

const minute = 60_000;
const hour = 60 * minute;

export function validLeadEvents(lead: Lead) {
  const { corrected } = statusHistory(lead.activities);
  return lead.activities.filter(event => event.key !== 'statusCorrected' && !corrected.has(event.id));
}

export function appointmentTime(at: string) {
  // CRM times normally include the ICT offset. Interpret older wall times in ICT.
  return Date.parse(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(at) ? at + '+07:00' : at);
}

function driveTime(appointments: Appointment[], history: Activity[], events: Activity[]) {
  // Bookings are appended to the appointment array. Older activity entries have
  // no appointment ID, so align their booking events in the same order.
  let booking = Math.max(0, appointments.length - history.filter(event => event.key === 'booked').length) - 1;
  const valid = new Set(events);
  const drives = new Map<Appointment, Activity>();
  const reversed = new Set<Appointment>();
  for (const event of [...history].reverse()) {
    if (event.key === 'booked') booking++;
    const appointment = appointments[booking];
    if (!appointment || (event.key !== 'tested' && event.key !== 'arrived')) continue;
    if (valid.has(event)) drives.set(appointment, event);
    else reversed.add(appointment);
  }
  return Math.max(-Infinity, ...appointments
    .filter(appointment => appointment.status === 'arrived' || appointment.status === 'completed')
    .map(appointment => drives.get(appointment)?.at ?? (reversed.has(appointment) ? -Infinity : appointmentTime(appointment.at)))
    .filter(Number.isFinite));
}

type AnomalyReason = 'awaiting_acceptance' | 'awaiting_first_followup' | 'post_drive_silent' |
  'followup_due' | 'stalled' | 'awaiting_assignment';
type Anomaly = { leadId: string; owner: string | null; since: number; reason: AnomalyReason };

export const ictTime = (time: number) =>
  new Date(time + 7 * hour).toISOString().slice(0, 16).replace('T', ' ') + ' ICT';
type BriefPool = {
  day: string;
  unacceptedOverdue: Anomaly[];
  postDriveSilent: Anomaly[];
  overdueFollowup: Anomaly[];
  unassignedPending: number;
  unassignedLeads: Anomaly[];
};

const candidate = (lead: Lead, since: number, reason: AnomalyReason): Anomaly =>
  ({ leadId: lead.id, owner: lead.owner, since, reason });
const mostUrgent = (leads: Anomaly[]) => leads.sort((a, b) => a.since - b.since || a.leadId.localeCompare(b.leadId, 'en')).slice(0, 5);
const progression = new Set(['assigned', 'accepted', 'follow', 'booked', 'rescheduled', 'arrived', 'tested', 'ordered']);

export function scanDailyAnomalies(data: BusinessState, now: number): BriefPool {
  const speed: Anomaly[] = [], postDrive: Anomaly[] = [], overdue: Anomaly[] = [], unassigned: Anomaly[] = [];
  const appointments = new Map<string, Appointment[]>();
  for (const appointment of data.appointments) {
    const list = appointments.get(appointment.leadId) ?? [];
    list.push(appointment);
    appointments.set(appointment.leadId, list);
  }

  for (const lead of data.leads) {
    if (!openLead(lead) || pauseOutreach(lead)) continue;
    if (!lead.owner && lead.stage === 'new' && verifiedLead(lead)) unassigned.push(candidate(lead, lead.createdAt, 'awaiting_assignment'));

    const events = validLeadEvents(lead).filter(event => event.at <= now);
    const effectiveTime = (time: number | null, key: string) =>
      time != null && time <= now && (!lead.activities.some(event => event.key === key && event.at === time) ||
        events.some(event => event.key === key && event.at === time)) ? time : null;
    const assignedAt = effectiveTime(lead.assignedAt, 'assigned');
    const acceptedAt = effectiveTime(lead.acceptedAt, 'accepted');
    const firstAttemptAt = effectiveTime(lead.firstAttemptAt, 'follow');
    const contactedAt = effectiveTime(lead.contactedAt, 'follow');
    if (lead.owner && assignedAt != null && acceptedAt == null && now - assignedAt > 15 * minute) {
      speed.push(candidate(lead, assignedAt, 'awaiting_acceptance'));
    } else if (lead.owner && acceptedAt != null && now - acceptedAt > 15 * minute &&
      (firstAttemptAt ?? -Infinity) < acceptedAt && (contactedAt ?? -Infinity) < acceptedAt &&
      !events.some(event => event.key === 'follow' && event.at >= acceptedAt)) {
      speed.push(candidate(lead, acceptedAt, 'awaiting_first_followup'));
    }

    const driveAt = driveTime(appointments.get(lead.id) ?? [], lead.activities, events);
    if (lead.stage !== 'ordered' && Number.isFinite(driveAt) && now - driveAt > 48 * hour &&
      !events.some(event => event.at > driveAt && progression.has(event.key)) &&
      Math.max(firstAttemptAt ?? -Infinity, contactedAt ?? -Infinity) <= driveAt) {
      postDrive.push(candidate(lead, driveAt, 'post_drive_silent'));
    }

    const lastProgress = Math.max(lead.createdAt, assignedAt ?? 0, acceptedAt ?? 0, firstAttemptAt ?? 0,
      contactedAt ?? 0, driveAt <= now ? driveAt : 0,
      ...events.filter(event => progression.has(event.key)).map(event => event.at));
    const dueAt = lead.nextFollowUpAt;
    if (dueAt != null && dueAt <= now) overdue.push(candidate(lead, dueAt, 'followup_due'));
    else if (lead.owner && now - lastProgress > 5 * 24 * hour) overdue.push(candidate(lead, lastProgress, 'stalled'));
  }

  return {
    day: thaiDay(now),
    unacceptedOverdue: mostUrgent(speed),
    postDriveSilent: mostUrgent(postDrive),
    overdueFollowup: mostUrgent(overdue),
    unassignedPending: unassigned.length,
    unassignedLeads: mostUrgent(unassigned),
  };
}

export const briefCategories = ['speed', 'post_drive', 'overdue', 'unassigned'] as const;

export function anonymizeBrief(pool: BriefPool) {
  const leadRefs = new Map<string, string>(), repRefs = new Map<string, string>();
  function ref(refs: Map<string, string>, id: string, prefix: string) {
    if (!refs.has(id)) refs.set(id, prefix + (refs.size + 1));
    return refs.get(id)!;
  }
  const rows = (leads: Anomaly[]) => leads.map(lead => ({
    leadRef: ref(leadRefs, lead.leadId, 'L'),
    repRef: lead.owner ? ref(repRefs, lead.owner, 'R') : null,
    sinceIct: ictTime(lead.since),
    reason: lead.reason,
  }));
  const candidates = {
    speed: rows(pool.unacceptedOverdue),
    post_drive: rows(pool.postDriveSilent),
    overdue: rows(pool.overdueFollowup),
    unassigned: rows(pool.unassignedLeads),
  };
  return {
    context: { day: pool.day, candidates, unassignedPending: pool.unassignedPending },
    leadIds: new Map([...leadRefs].map(([id, label]) => [label, id])),
  };
}

export type ModelBriefItem = Omit<DailyBriefItem, 'leadIds'> & { leadRefs: string[] };

export function filterBriefItems(items: ModelBriefItem[], refs: ReturnType<typeof anonymizeBrief>): DailyBriefItem[] {
  const allowed = new Map<DailyBriefCategory, Set<string>>(briefCategories.map(category =>
    [category, new Set(refs.context.candidates[category].map(row => row.leadRef))]));
  return items.flatMap(({ leadRefs, ...item }) => {
    const leadIds = [...new Set(leadRefs)].filter(ref => allowed.get(item.category)?.has(ref))
      .map(ref => refs.leadIds.get(ref)!);
    // Prose is displayed verbatim. Keep references in the clickable list only.
    return leadIds.length && !/\b[LR]\d+\b/i.test(item.title + ' ' + item.action) ? [{ ...item, leadIds }] : [];
  }).slice(0, 3);
}
