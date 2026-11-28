export type Locale='en'|'zh'|'th';
export type Role='manager'|'sales';
export type Stage='new'|'assigned'|'following'|'contacted'|'scheduled'|'visited'|'tested'|'ordered'|'delivered'|'lost';
export type Source='platform'|'facebook'|'line'|'website';
export type Billing='pending'|'accepted'|'disputed'|'rejected'|'na';
export interface Employee {id:string;name:string;thai:string;active:boolean;}
export interface Activity {changes?:{field:string;before:string;after:string}[];id:string;at:number;actor:string;key:string;values?:Record<string,string|number>;note?:string;leadId?:string;}
export interface FollowUpSnapshot {task:string;at:number|null;postDelivery:boolean;}
export interface Lead {postDeliveryFollowUp?:boolean;statusCorrection?:{activityId:string;from:Stage;to:Stage;appointments:{id:string;before:Appointment['status'];after:Appointment['status']}[];followUp?:{before:FollowUpSnapshot;after:FollowUpSnapshot}};contacts?:{kind:'phone'|'line'|'email'|'lineUser';value:string}[];acquisition?:'store'|'platform';intake?:{id:string;kind?:import('./intake-shared').IntakeItem['kind'];channel:string;campaign:string;adId:string;formId:string;raw:string;note:string;receivedAt:number};id:string;name:string;thai:string;model:string;source:Source;stage:Stage;owner:string|null;createdAt:number;assignedAt:number|null;acceptedAt:number|null;firstAttemptAt:number|null;contactedAt:number|null;quality:'valid'|'pending'|'invalid';billing:Billing;consent:boolean;duplicateOf:string|null;price:number;budget:string;purchaseWindow:string;contact:string;contactKind?:'phone'|'email'|'line'|'lineUser';consentEvidence?:string;consentAt?:number;consentBy?:string;nextTask:string;nextFollowUpAt?:number|null;disputeReason:string;frozenInvoice:string|null;period:string;activities:Activity[];}
export interface Appointment {id:string;leadId:string;at:string;status:'booked'|'arrived'|'completed'|'cancelled';note:string;}
export interface Invoice {id:string;period:string;at:number;subscription:number;lines:{id:string;name:string;model:string;price:number}[];leadTotal:number;total:number;}
export interface BusinessState {sampleMode:boolean;pricing?:{subscription:number;leadPrice:number;confirmed:boolean};employees:Employee[];leads:Lead[];appointments:Appointment[];invoices:Invoice[];audit:Activity[];}
export interface Actor {userId:string;name:string;role:Role;employeeId:string|null;realRole:Role;isTest:boolean;}
export interface SessionState {revision:number;workspace:{id:string;name:string};viewer:Actor&{locale:Locale;email:string};data:BusinessState;}
