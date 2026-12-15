import { createHmac, timingSafeEqual } from 'node:crypto';
import type { BillingInterval, BillingPlan, NormalizedBillingEvent, SubscriptionStatus } from './provider';

export function verifyPaddleSignature(rawBody: string | Buffer, signature: string | null, secret = process.env.PADDLE_WEBHOOK_SECRET, now = Date.now()): boolean {
  if (!secret || !signature) return false;
  const values = signature.split(';').map(value => value.trim());
  const ts = values.find(value => value.startsWith('ts='))?.slice(3);
  const hashes = values.filter(value => value.startsWith('h1=')).map(value => value.slice(3));
  if (!ts || !/^\d+$/.test(ts) || !hashes.length) return false;
  const timestamp = Number(ts); if (!Number.isSafeInteger(timestamp) || Math.abs(Math.floor(now / 1000) - timestamp) > 300) return false;
  const body = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(rawBody);
  const expected = createHmac('sha256', secret).update(`${ts}:`).update(body).digest();
  return hashes.some(hash => { if (!/^[a-f\d]{64}$/i.test(hash)) return false; const candidate = Buffer.from(hash, 'hex'); return candidate.length === expected.length && timingSafeEqual(candidate, expected); });
}

export function mapPaddlePrice(priceId: string | null | undefined, env = process.env): { plan: BillingPlan; interval: BillingInterval } | null {
  if (!priceId) return null;
  for (const plan of ['starter', 'pro'] as const) for (const interval of ['monthly', 'annual'] as const) {
    const suffix = interval === 'monthly' ? 'MONTHLY' : 'ANNUAL';
    if (env[`PADDLE_PRICE_${plan.toUpperCase()}_${suffix}`]?.trim() === priceId) return { plan, interval };
  }
  return null;
}

export function normalizePaddleEvent(input: unknown): NormalizedBillingEvent {
  if (!input || typeof input !== 'object') throw new Error('INVALID_PADDLE_EVENT');
  const raw = input as Record<string, any>, data = raw.data && typeof raw.data === 'object' ? raw.data : {};
  const type = raw.event_type as NormalizedBillingEvent['type'];
  if (!['subscription.created','subscription.activated','subscription.updated','subscription.past_due','subscription.canceled','transaction.completed'].includes(type)) throw new Error('UNSUPPORTED_PADDLE_EVENT');
  const priceId = data.items?.[0]?.price?.id ?? data.details?.line_items?.[0]?.price?.id;
  const mapped = mapPaddlePrice(priceId);
  const statusMap: Record<string, SubscriptionStatus> = { trialing:'trialing', active:'active', past_due:'past_due', canceled:'canceled', cancelled:'canceled', paused:'canceled' };
  const eventStatus = type === 'subscription.past_due' ? 'past_due'
    : type === 'subscription.canceled' ? 'canceled'
    : type === 'subscription.activated' ? 'active'
    : type === 'transaction.completed' ? (data.status === 'completed' || data.status === 'paid' || !data.status ? 'active' : statusMap[data.status])
    : statusMap[data.status];
  const custom = data.custom_data ?? data.customData ?? {};
  return { provider:'paddle', eventId:String(raw.event_id ?? ''), type, occurredAt:Date.parse(raw.occurred_at ?? '') || Date.now(),
    subscriptionId:data.id && String(data.id).startsWith('sub_') ? data.id : (data.subscription_id ?? null),
    customerEmail:data.customer?.email ?? data.billing_details?.email ?? data.customer_email ?? null,
    customData:custom && typeof custom === 'object' ? custom : {}, plan:mapped?.plan ?? null, interval:mapped?.interval ?? null,
    status:eventStatus ?? null, nextBilledAt:data.next_billed_at ?? data.current_billing_period?.ends_at ?? data.billing_period?.ends_at ?? null, raw };
}
