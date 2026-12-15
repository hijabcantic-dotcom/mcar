export type BillingPlan = 'starter' | 'pro';
export type BillingInterval = 'monthly' | 'annual';
export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'canceled';
export type BillingEventType = 'subscription.created' | 'subscription.activated' | 'subscription.updated' | 'subscription.past_due' | 'subscription.canceled' | 'transaction.completed';
export interface NormalizedBillingEvent {
  provider: 'paddle'; eventId: string; type: BillingEventType; occurredAt: number;
  subscriptionId: string | null; customerEmail: string | null; customData: Record<string, unknown>;
  plan: BillingPlan | null; interval: BillingInterval | null; status: SubscriptionStatus | null;
  nextBilledAt: string | null; raw: Record<string, unknown>;
}
export interface WorkspaceSubscriptionSummary {
  plan: BillingPlan; interval: BillingInterval; status: SubscriptionStatus;
  nextBilledAt: string | null; graceUntil: number | null; readOnly: boolean;
  aiDailyLimit: number; maxSalesStaff: number | null;
}
