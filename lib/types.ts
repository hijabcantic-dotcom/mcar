export type Locale='en'|'zh'|'th';
export type Role='manager'|'sales';
export type Stage='new'|'assigned'|'following'|'contacted'|'scheduled'|'visited'|'tested'|'ordered'|'delivered'|'lost';
export type Source='platform'|'facebook'|'line'|'website';
export type Billing='pending'|'accepted'|'disputed'|'rejected'|'na';
export interface Employee {id:string;name:string;thai:string;active:boolean;}
export interface Activity {changes?:{field:string;before:string;after:string}[];id:string;at:number;actor:string;key:string;values?:Record<string,string|number>;note?:string;leadId?:string;}
export interface FollowUpSnapshot {task:string;at:number|null;postDelivery:boolean;}
export interface Lead {
  buyingSignals?:{cues:import('./intake-shared').DeskCue[]; monthly:string; at:number};
  postDeliveryFollowUp?:boolean;statusCorrection?:{activityId:string;from:Stage;to:Stage;appointments:{id:string;before:Appointment['status'];after:Appointment['status']}[];followUp?:{before:FollowUpSnapshot;after:FollowUpSnapshot}};contacts?:{kind:'phone'|'line'|'email'|'lineUser';value:string}[];acquisition?:'store'|'platform';intake?:{id:string;kind?:import('./intake-shared').IntakeItem['kind'];channel:string;campaign:string;adId:string;formId:string;raw:string;note:string;receivedAt:number};id:string;name:string;thai:string;model:string;source:Source;stage:Stage;owner:string|null;createdAt:number;assignedAt:number|null;acceptedAt:number|null;firstAttemptAt:number|null;contactedAt:number|null;quality:'valid'|'pending'|'invalid';billing:Billing;consent:boolean;duplicateOf:string|null;price:number;budget:string;purchaseWindow:string;contact:string;contactKind?:'phone'|'email'|'line'|'lineUser';consentEvidence?:string;consentAt?:number;consentBy?:string;nextTask:string;nextFollowUpAt?:number|null;disputeReason:string;frozenInvoice:string|null;period:string;activities:Activity[];}
export interface Appointment {id:string;leadId:string;at:string;status:'booked'|'arrived'|'completed'|'cancelled';note:string;}
export interface Invoice {id:string;period:string;at:number;subscription:number;lines:{id:string;name:string;model:string;price:number}[];leadTotal:number;total:number;}
export interface BusinessState {sampleMode:boolean;pricing?:{subscription:number;leadPrice:number;confirmed:boolean};features?:{cplBilling?:boolean};employees:Employee[];leads:Lead[];appointments:Appointment[];invoices:Invoice[];audit:Activity[];}
export interface Actor {userId:string;name:string;role:Role;employeeId:string|null;realRole:Role;isTest:boolean;}
export type RecognitionMetric = 'speed' | 'drives' | 'deals';

export interface RecognitionEntry {
  employeeId: string;
  name: string;
  thai: string;
  count: number;
  medianResponseMin?: number;
  isSelf: boolean;
}

export interface ShowroomRecognition {
  weekStart: string;
  weekEnd: string;
  boards: Record<RecognitionMetric, RecognitionEntry[]>;
}

export type DailyRingStatus = 'idle' | 'in_progress' | 'cleared';

export interface DailyRingTask {
  done: number;
  pending: number;
}

export interface SalesDailyRing {
  day: string;
  tasks: Record<'accept' | 'follow' | 'drive', DailyRingTask>;
  totalDone: number;
  totalPending: number;
  ringPct: number;
  status: DailyRingStatus;
}

export interface SpeedStreak {
  streakDays: number;
  todayFastCount: number;
  todayAssignedCount: number;
  todayInProgress: boolean;
}

import type { WorkspaceSubscriptionSummary } from './billing/provider';
export interface SessionState {revision:number;workspace:{id:string;name:string};viewer:Actor&{locale:Locale;email:string;isPlatformAdmin?:boolean};data:BusinessState;aiEnabled:boolean;recognition?: ShowroomRecognition;subscription?:WorkspaceSubscriptionSummary|null;}

export type AiPoliteParticle = 'khrap' | 'kha';
export type FollowScenario = 'drive_reminder' | 'post_drive_close' | 'first_contact' | 'post_quote_nudge' | 'general_followup';

export interface FollowDraftRequest {
  leadId: string;
  targetLang?: Locale;
  politeParticle?: AiPoliteParticle;
  refresh?: boolean;
}

export interface LeadSummaryRequest {
  leadId: string;
  locale?: Locale;
  refresh?: boolean;
}

export interface DailyBriefRequest {
  locale?: Locale;
  refresh?: boolean;
}

interface AiResult {
  cached: boolean;
  demoPreview?: boolean;
  remainingToday: number;
}

export interface FollowDraftOption {
  angle: 'gentle' | 'next_step';
  label: string;
  message: string;
}

export interface FollowDraftResponse extends AiResult {
  leadId: string;
  scenario: FollowScenario;
  drafts: [FollowDraftOption, FollowDraftOption];
}

export interface LeadSummaryResponse extends AiResult {
  leadId: string;
  locale: Locale;
  summary: string;
  blocker: string;
  suggestedAction: string;
  coachingTh: string;
}

export type DailyBriefCategory = 'speed' | 'post_drive' | 'overdue' | 'unassigned';

export interface DailyBriefItem {
  priority: 'high' | 'medium';
  category: DailyBriefCategory;
  title: string;
  action: string;
  leadIds: string[];
}

export interface DailyBriefResponse extends AiResult {
  day: string;
  generatedAt: number;
  healthy: boolean;
  headline: string;
  items: DailyBriefItem[];
}
