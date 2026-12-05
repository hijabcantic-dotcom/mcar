import { marginCalculatorCopy } from './margin-calculator-copy';
import type { Locale } from './types';

export type MarginInput = {
  acquisitionPriceThb: number;
  reconditioningThb: number;
  detailingThb: number;
  transferAndMarketingThb: number;
  holdingDays: number;
  annualFloorplanRatePct: number;
  targetSalePriceThb: number;
};

export const DEFAULT_MARGIN_INPUT: MarginInput = {
  acquisitionPriceThb: 400000,
  reconditioningThb: 12000,
  detailingThb: 3000,
  transferAndMarketingThb: 5000,
  holdingDays: 45,
  annualFloorplanRatePct: 8,
  targetSalePriceThb: 480000,
};

export const MARGIN_LIMITS: Record<keyof MarginInput, number> = {
  acquisitionPriceThb: 20000000,
  reconditioningThb: 20000000,
  detailingThb: 20000000,
  transferAndMarketingThb: 20000000,
  holdingDays: 3650,
  annualFloorplanRatePct: 100,
  targetSalePriceThb: 20000000,
};

function roundToCents(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateDealershipMargin(input: Partial<MarginInput> = {}) {
  function clamp(field: keyof MarginInput) {
    const value = input[field];
    return typeof value === 'number' && Number.isFinite(value)
      ? roundToCents(Math.min(MARGIN_LIMITS[field], Math.max(0, value)))
      : DEFAULT_MARGIN_INPUT[field];
  }

  const clamped: MarginInput = {
    acquisitionPriceThb: clamp('acquisitionPriceThb'),
    reconditioningThb: clamp('reconditioningThb'),
    detailingThb: clamp('detailingThb'),
    transferAndMarketingThb: clamp('transferAndMarketingThb'),
    holdingDays: Math.round(clamp('holdingDays')),
    annualFloorplanRatePct: clamp('annualFloorplanRatePct'),
    targetSalePriceThb: clamp('targetSalePriceThb'),
  };

  const { acquisitionPriceThb, reconditioningThb, detailingThb, transferAndMarketingThb, holdingDays,
    annualFloorplanRatePct, targetSalePriceThb } = clamped;
  const holdingCostThb = roundToCents(acquisitionPriceThb * (annualFloorplanRatePct / 100) * (holdingDays / 365));
  const totalCostThb = roundToCents(acquisitionPriceThb + reconditioningThb + detailingThb + transferAndMarketingThb + holdingCostThb);
  const netProfitThb = roundToCents(targetSalePriceThb - totalCostThb);

  return {
    input: clamped, holdingCostThb, totalCostThb, netProfitThb,
    grossMarginPct: targetSalePriceThb ? roundToCents(netProfitThb / targetSalePriceThb * 100) : 0,
    roiPct: totalCostThb ? roundToCents(netProfitThb / totalCostThb * 100) : 0,
    breakEvenPriceThb: totalCostThb,
  };
}

export const marginMetrics = [
  'netProfitThb', 'holdingCostThb', 'totalCostThb', 'grossMarginPct', 'roiPct', 'breakEvenPriceThb',
] as const;

export function formatMarginMetric(lang: Locale, field: typeof marginMetrics[number], value: number) {
  return field.endsWith('Pct')
    ? new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 2 }).format(value / 100)
    : new Intl.NumberFormat(lang, { style: 'currency', currency: 'THB' }).format(value);
}

export function buildMarginQuoteText(lang: Locale, result: ReturnType<typeof calculateDealershipMargin>) {
  const copy = marginCalculatorCopy[lang];
  const money = new Intl.NumberFormat(lang, { style: 'currency', currency: 'THB' });
  return [
    copy.resultsTitle,
    `${copy.acquisitionPriceThb} — ${money.format(result.input.acquisitionPriceThb)}`,
    `${copy.targetSalePriceThb} — ${money.format(result.input.targetSalePriceThb)}`,
    ...marginMetrics.map((field) => `${copy[field]} — ${formatMarginMetric(lang, field, result[field])}`),
  ].join('\n');
}
