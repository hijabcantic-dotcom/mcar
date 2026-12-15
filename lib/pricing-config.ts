export const PILOT_DAYS = 30;
export const REFUND_WINDOW_DAYS = 14;
export const STARTER_AI_DAILY_LIMIT = 30;
export const PRO_AI_DAILY_LIMIT = 120;
export const ANNUAL_MONTHS_CHARGED = 10;
export const ANNUAL_MONTHS_FREE = 2;
export const PRICING_CURRENCY = 'THB';
export const PRICING_CURRENCY_SYMBOL = '฿';

export type PublicPlan<StaffLimit extends number | null = number | null> = {
  monthlyPrice: number;
  annualPrice: number;
  annualMonthlyEquivalent: number;
  annualSavings: number;
  maxSalesStaff: StaffLimit;
};

function monthlyPrice(value: string | undefined, fallback: number) {
  const input = value?.trim() ?? '';
  const amount = Number(input);
  return /^\d+$/.test(input) && amount > 0 && Number.isSafeInteger(amount * ANNUAL_MONTHS_CHARGED)
    ? amount
    : fallback;
}

function plan<StaffLimit extends number | null>(monthlyPrice: number, maxSalesStaff: StaffLimit, monthlyId?: string, annualId?: string) {
  const annualPrice = monthlyPrice * ANNUAL_MONTHS_CHARGED;
  return {
    monthlyPrice,
    annualPrice,
    annualMonthlyEquivalent: Math.round(annualPrice / (ANNUAL_MONTHS_CHARGED + ANNUAL_MONTHS_FREE)),
    annualSavings: monthlyPrice * ANNUAL_MONTHS_FREE,
    maxSalesStaff,
    paddlePriceIdMonthly: monthlyId?.trim() ?? '',
    paddlePriceIdAnnual: annualId?.trim() ?? '',
  };
}

export function getPricingConfig(env = process.env) {
  return {
    currency: PRICING_CURRENCY,
    pilotDays: PILOT_DAYS,
    refundWindowDays: REFUND_WINDOW_DAYS,
    plans: {
      starter: plan(monthlyPrice(env.CRM_PLAN_STARTER_MONTHLY_THB, 1490), 5,
        env.PADDLE_PRICE_STARTER_MONTHLY, env.PADDLE_PRICE_STARTER_ANNUAL),
      pro: plan(monthlyPrice(env.CRM_PLAN_PRO_MONTHLY_THB, 2990), null,
        env.PADDLE_PRICE_PRO_MONTHLY, env.PADDLE_PRICE_PRO_ANNUAL),
    },
  };
}

export function formatThb(amount: number): string {
  return PRICING_CURRENCY_SYMBOL + amount.toLocaleString('en-US');
}
