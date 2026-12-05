import { transferFeeCopy } from './transfer-fee-copy';
import type { Locale } from './types';

export type TransferFeeInput = {
  appraisedValueThb: number;
  includeInspection: boolean;
  includePlateChange: boolean;
  serviceFeeThb: number;
};

export const DEFAULT_TRANSFER_FEE_INPUT: TransferFeeInput = {
  appraisedValueThb: 450000,
  includeInspection: false,
  includePlateChange: false,
  serviceFeeThb: 0,
};

export const TRANSFER_FEE_LIMITS = {
  appraisedValueThb: { min: 10000, max: 20000000 },
  serviceFeeThb: { min: 0, max: 20000000 },
};

export const transferFeeMetrics = [
  'totalThb', 'applicationFeeThb', 'transferFeeThb', 'stampDutyThb', 'inspectionFeeThb', 'plateFeeThb', 'serviceFeeThb',
] as const;

export function calculateTransferFee(input: Partial<TransferFeeInput> = {}) {
  function clamp(field: keyof typeof TRANSFER_FEE_LIMITS) {
    const { min, max } = TRANSFER_FEE_LIMITS[field];
    const value = input[field];
    return typeof value === 'number' && Number.isFinite(value)
      ? Math.min(max, Math.max(min, value))
      : DEFAULT_TRANSFER_FEE_INPUT[field];
  }

  const appraisedValueThb = clamp('appraisedValueThb');
  const serviceFeeThb = Math.round(clamp('serviceFeeThb') * 100) / 100;
  const includeInspection = input.includeInspection ?? DEFAULT_TRANSFER_FEE_INPUT.includeInspection;
  const includePlateChange = input.includePlateChange ?? DEFAULT_TRANSFER_FEE_INPUT.includePlateChange;

  const applicationFeeThb = 5;
  const transferFeeThb = 100;
  const stampDutyThb = Math.ceil(appraisedValueThb / 1000) * 5;
  const inspectionFeeThb = includeInspection ? 50 : 0;
  const plateFeeThb = includePlateChange ? 200 : 0;
  const totalThb = applicationFeeThb + transferFeeThb + stampDutyThb + inspectionFeeThb + plateFeeThb + serviceFeeThb;

  return {
    input: { appraisedValueThb, serviceFeeThb, includeInspection, includePlateChange },
    applicationFeeThb, transferFeeThb, stampDutyThb, inspectionFeeThb, plateFeeThb, serviceFeeThb, totalThb,
  };
}

export function buildTransferFeeQuoteText(lang: Locale, result: ReturnType<typeof calculateTransferFee>) {
  const copy = transferFeeCopy[lang];
  const money = new Intl.NumberFormat(lang, { style: 'currency', currency: 'THB' });
  return [
    copy.resultsTitle,
    `${copy.appraisedValueThb} — ${money.format(result.input.appraisedValueThb)}`,
    ...transferFeeMetrics.map((field) => `${copy[field]} — ${money.format(result[field])}`),
  ].join('\n');
}
