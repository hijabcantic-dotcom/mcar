import { openLead, statusHistory } from './dealer-workflow';
import type {
  Activity, Actor, Appointment, BusinessState, Lead, RecognitionEntry,
  SalesDailyRing, ShowroomRecognition, SpeedStreak,
} from './types';

const dayMs = 24 * 60 * 60 * 1000;
const minuteMs = 60 * 1000;
const fastWindow = 15 * minuteMs;

// Asia/Bangkok uses ICT (UTC+7) year-round.
export function thaiDay(ms: number): string {
  return new Date(ms + 7 * 60 * minuteMs).toISOString().slice(0, 10);
}

function thaiMidnight(day: string) {
  return Date.parse(day + 'T00:00:00+07:00');
}

export function thaiWeekBounds(ms: number) {
  const day = thaiDay(ms);
  const daysSinceMonday = (new Date(day).getUTCDay() + 6) % 7;
  const weekStartMs = thaiMidnight(day) - daysSinceMonday * dayMs;
  const weekEndMs = weekStartMs + 7 * dayMs - 1;
  return { weekStart: thaiDay(weekStartMs), weekEnd: thaiDay(weekEndMs), weekStartMs, weekEndMs };
}

function inWindow(at: number | null, from: number, to: number) {
  return at != null && at >= from && at <= to;
}

function leadHistory(lead: Lead) {
  const { corrected } = statusHistory(lead.activities);
  const events = lead.activities.filter(event => !corrected.has(event.id));
  const reverted = lead.activities.filter(event => corrected.has(event.id));
  const effectiveTime = (at: number | null, key: string) =>
    reverted.some(event => event.key === key && event.at === at) &&
    !events.some(event => event.key === key && event.at === at) ? null : at;
  return {
    events,
    assignedAt: effectiveTime(lead.assignedAt, 'assigned'),
    acceptedAt: effectiveTime(lead.acceptedAt, 'accepted'),
    firstAttemptAt: effectiveTime(lead.firstAttemptAt, 'follow'),
  };
}

function fastResponse({ assignedAt, acceptedAt, firstAttemptAt }: ReturnType<typeof leadHistory>, now: number) {
  if (assignedAt == null || acceptedAt == null || acceptedAt > now || firstAttemptAt == null ||
      firstAttemptAt > now || firstAttemptAt < assignedAt || firstAttemptAt - assignedAt > fastWindow) return null;
  return firstAttemptAt - assignedAt;
}

function appointmentsByLead(appointments: Appointment[]) {
  const groups = new Map<string, Appointment[]>();
  for (const appointment of appointments) {
    const group = groups.get(appointment.leadId);
    if (group) group.push(appointment);
    else groups.set(appointment.leadId, [appointment]);
  }
  return groups;
}

function driveHistory(appointments: Appointment[], activities: Activity[], events: Activity[]) {
  // Appointments are appended in booking order. The workflow allows only one open
  // appointment per lead, and older activity records have no appointment ID.
  let next = Math.max(0, appointments.length - activities.filter(event => event.key === 'booked').length);
  let current: Appointment | undefined = appointments[next - 1];
  const valid = new Set(events);
  const revertedOrders = new Set(activities.filter(event => event.key === 'ordered' && !valid.has(event)).map(event => event.at));
  const byAppointment = new Map<Appointment, Activity[]>();
  for (const event of [...activities].reverse()) {
    if (event.key === 'booked') current = appointments[next++];
    if (!current || !valid.has(event) || (event.key === 'cancelledByOrder' && revertedOrders.has(event.at))) continue;
    if (!['booked', 'arrived', 'tested', 'cancelled', 'lost', 'cancelledByOrder'].includes(event.key)) continue;
    const history = byAppointment.get(current);
    if (history) history.push(event);
    else byAppointment.set(current, [event]);
    if (['tested', 'cancelled', 'lost', 'cancelledByOrder'].includes(event.key)) current = undefined;
  }
  return byAppointment;
}

function followedToday(events: Activity[], start: number, now: number, assignedAt: number | null) {
  // Look back across midnight so a repeat within 15 minutes can't earn credit
  // on both days. Today's ring counts distinct leads even across longer gaps.
  const follows = events.filter(event =>
    event.key === 'follow' && event.note?.trim() && inWindow(event.at, assignedAt ?? -Infinity, now))
    .sort((a, b) => a.at - b.at);
  let lastCounted = -Infinity;
  for (const event of follows) {
    if (event.at - lastCounted <= fastWindow) continue;
    if (event.at >= start) return true;
    lastCounted = event.at;
  }
  return false;
}

export function computeSalesDailyRing(data: BusinessState, employeeId: string, now: number): SalesDailyRing {
  const day = thaiDay(now);
  const start = thaiMidnight(day);
  const tasks = { accept: { done: 0, pending: 0 }, follow: { done: 0, pending: 0 }, drive: { done: 0, pending: 0 } };
  const groups = appointmentsByLead(data.appointments);
  for (const lead of data.leads) {
    if (lead.owner !== employeeId) continue;
    const { events, assignedAt, acceptedAt, firstAttemptAt } = leadHistory(lead);
    if (inWindow(acceptedAt, start, now)) tasks.accept.done++;
    if (openLead(lead)) {
      if (acceptedAt == null) tasks.accept.pending++;
      else if (firstAttemptAt == null || inWindow(lead.nextFollowUpAt ?? null, -Infinity, start + dayMs - 1)) {
        tasks.follow.pending++;
      }
    }
    if (followedToday(events, start, now, assignedAt)) tasks.follow.done++;

    const appointments = groups.get(lead.id) ?? [];
    const today = appointments.filter(appointment => inWindow(Date.parse(appointment.at), start, start + dayMs - 1));
    const history = today.some(appointment => appointment.status === 'cancelled')
      ? driveHistory(appointments, lead.activities, events) : undefined;
    for (const appointment of today) {
      if (appointment.status === 'booked') tasks.drive.pending++;
      if (appointment.status === 'arrived' || appointment.status === 'completed') tasks.drive.done++;
      if (appointment.status === 'cancelled') {
        const last = history?.get(appointment)?.at(-1);
        const reason = last?.key === 'cancelled' ? last.note :
          last?.key === 'lost' || last?.key === 'cancelledByOrder' ? undefined : appointment.note;
        if (reason?.trim()) tasks.drive.done++;
      }
    }
  }

  const totalDone = tasks.accept.done + tasks.follow.done + tasks.drive.done;
  const totalPending = tasks.accept.pending + tasks.follow.pending + tasks.drive.pending;
  const total = totalDone + totalPending;
  return {
    day, tasks, totalDone, totalPending,
    ringPct: total ? Math.round(100 * totalDone / total) : 0,
    status: totalPending ? 'in_progress' : totalDone ? 'cleared' : 'idle',
  };
}

export function computeSpeedStreak(data: BusinessState, employeeId: string, now: number): SpeedStreak {
  const today = thaiDay(now);
  const from = thaiMidnight(today) - 29 * dayMs;
  const days = new Map<string, { assigned: number; fast: number; waiting: number }>();
  for (const lead of data.leads) {
    if (lead.owner !== employeeId || lead.assignedAt == null || !inWindow(lead.assignedAt, from, now)) continue;
    const history = leadHistory(lead);
    if (history.assignedAt == null) continue;
    const day = thaiDay(history.assignedAt);
    const counts = days.get(day) ?? { assigned: 0, fast: 0, waiting: 0 };
    counts.assigned++;
    if (fastResponse(history, now) != null) counts.fast++;
    else if (day === today && history.firstAttemptAt == null && now - history.assignedAt <= fastWindow) counts.waiting++;
    days.set(day, counts);
  }

  let streakDays = 0;
  for (const day of [...days.keys()].sort().reverse()) {
    const { assigned, fast, waiting } = days.get(day)!;
    if (fast + waiting !== assigned) break;
    if (waiting === 0) streakDays++;
  }
  const current = days.get(today);
  return {
    streakDays,
    todayFastCount: current?.fast ?? 0,
    todayAssignedCount: current?.assigned ?? 0,
    todayInProgress: (current?.waiting ?? 0) > 0,
  };
}

function medianMinutes(responses: number[]) {
  responses.sort((a, b) => a - b);
  const middle = Math.floor(responses.length / 2);
  return (responses[middle] + responses[Math.floor((responses.length - 1) / 2)]) / (2 * minuteMs);
}

export function buildShowroomRecognition(fullState: BusinessState, actor: Actor, now: number): ShowroomRecognition {
  const { weekStart, weekEnd, weekStartMs } = thaiWeekBounds(now);
  const boards: ShowroomRecognition['boards'] = { speed: [], drives: [], deals: [] };
  const active = fullState.employees.filter(employee => employee.active === true);
  const totals = new Map(active.map(employee => [employee.id, {
    responses: [] as number[], drives: new Set<string>(), deals: new Set<string>(),
  }]));
  const groups = appointmentsByLead(fullState.appointments);
  for (const lead of fullState.leads) {
    const tally = lead.owner == null ? undefined : totals.get(lead.owner);
    if (!tally) continue;
    const history = leadHistory(lead);
    const response = fastResponse(history, now);
    if (response != null && inWindow(history.firstAttemptAt, weekStartMs, now)) tally.responses.push(response);
    if (history.events.some(event => (event.key === 'ordered' || event.key === 'delivered') && inWindow(event.at, weekStartMs, now))) {
      tally.deals.add(lead.id);
    }
    const appointments = groups.get(lead.id);
    if (!appointments?.some(appointment => appointment.status !== 'cancelled')) continue;
    for (const [appointment, events] of driveHistory(appointments, lead.activities, history.events)) {
      if (appointment.status === 'cancelled') continue;
      if (events.some(event => ['booked', 'arrived', 'tested'].includes(event.key) && inWindow(event.at, weekStartMs, now))) {
        tally.drives.add(appointment.id);
      }
    }
  }

  for (const { id, name, thai } of active) {
    const { responses, drives, deals } = totals.get(id)!;
    const employee: Omit<RecognitionEntry, 'count'> = { employeeId: id, name, thai, isSelf: id === actor.employeeId };
    if (responses.length) boards.speed.push({ ...employee, count: responses.length, medianResponseMin: medianMinutes(responses) });
    if (drives.size) boards.drives.push({ ...employee, count: drives.size });
    if (deals.size) boards.deals.push({ ...employee, count: deals.size });
  }
  boards.speed = boards.speed.sort((a, b) => b.count - a.count || a.medianResponseMin! - b.medianResponseMin!).slice(0, 3);
  boards.drives = boards.drives.sort((a, b) => b.count - a.count).slice(0, 3);
  boards.deals = boards.deals.sort((a, b) => b.count - a.count).slice(0, 3);
  return { weekStart, weekEnd, boards };
}
