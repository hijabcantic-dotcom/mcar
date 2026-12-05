import { loanCalculatorCopy } from './loan-calculator-copy';
import type { Locale } from './types';

export type LoanInput = {
  carPriceThb: number;
  downPaymentPct: number;
  termMonths: number;
  annualFlatRatePct: number;
  includeVat7: boolean;
};

export const DEFAULT_LOAN_INPUT: LoanInput = {
  carPriceThb: 550000,
  downPaymentPct: 10,
  termMonths: 72,
  annualFlatRatePct: 3.79,
  includeVat7: true,
};

export const LOAN_LIMITS = {
  carPriceThb: { min: 50000, max: 10000000 },
  downPaymentPct: { min: 0, max: 80 },
  termMonths: { min: 12, max: 84 },
  annualFlatRatePct: { min: 0, max: 15 },
} as const;

export function calculateThaiCarLoan(input: LoanInput) {
  function clamp(field: keyof typeof LOAN_LIMITS) {
    const { min, max } = LOAN_LIMITS[field];
    const value = input[field];
    return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : DEFAULT_LOAN_INPUT[field];
  }

  const clamped: LoanInput = {
    carPriceThb: clamp('carPriceThb'),
    downPaymentPct: clamp('downPaymentPct'),
    termMonths: Math.round(clamp('termMonths')),
    annualFlatRatePct: clamp('annualFlatRatePct'),
    includeVat7: input.includeVat7,
  };
  const { carPriceThb, downPaymentPct, termMonths, annualFlatRatePct, includeVat7 } = clamped;
  const downPaymentThb = Math.round(carPriceThb * (downPaymentPct / 100));
  const principalThb = Math.max(0, carPriceThb - downPaymentThb);
  const years = termMonths / 12;
  const totalInterestThb = Math.round(principalThb * (annualFlatRatePct / 100) * years);
  const subtotalRepaymentThb = principalThb + totalInterestThb;
  const monthlyBeforeVatThb = Math.round(subtotalRepaymentThb / termMonths);
  const monthlyVatThb = includeVat7 ? Math.round(monthlyBeforeVatThb * 0.07) : 0;
  const monthlyInstallmentThb = monthlyBeforeVatThb + monthlyVatThb;
  const totalPaymentWithVatThb = monthlyInstallmentThb * termMonths;

  return { input: clamped, downPaymentThb, principalThb, totalInterestThb, monthlyBeforeVatThb, monthlyVatThb, monthlyInstallmentThb, totalPaymentWithVatThb };
}

export const vatStatus = {
  th: { included: 'รวม VAT 7%', excluded: 'ไม่รวม VAT 7%' },
  zh: { included: '含 7% VAT', excluded: '不含 7% VAT' },
  en: { included: 'including 7% VAT', excluded: 'excluding 7% VAT' },
};

export type LoanQuoteMeta = { dealerName?: string; modelName?: string };

export function buildLoanQuoteText(lang: Locale, result: ReturnType<typeof calculateThaiCarLoan>, meta?: LoanQuoteMeta): string {
  const copy = loanCalculatorCopy[lang];
  const { carPriceThb, downPaymentPct, termMonths, annualFlatRatePct, includeVat7 } = result.input;
  const number = new Intl.NumberFormat(lang, { maximumFractionDigits: 20 });
  const money = new Intl.NumberFormat(lang, { style: 'currency', currency: 'THB', minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const status = includeVat7 ? vatStatus[lang].included : vatStatus[lang].excluded;

  return [
    ...[meta?.dealerName?.trim(), meta?.modelName?.trim()].filter(Boolean),
    copy.resultsTitle,
    `${copy.priceLabel}: ${number.format(carPriceThb)}`,
    `${copy.downAmountLabel}: ${money.format(result.downPaymentThb)} (${number.format(downPaymentPct)}%)`,
    `${copy.principalLabel}: ${money.format(result.principalThb)}`,
    `${copy.termLabel}: ${number.format(termMonths)}`,
    `${copy.rateLabel}: ${number.format(annualFlatRatePct)}%`,
    `${copy.monthlyLabel}: ${number.format(result.monthlyInstallmentThb)} ${copy.monthlyUnit} (${status})`,
  ].join('\n');
}
