// Mirrors the MCar Lead web estimators, including their display rounding.
const DEFAULT_LOAN_INPUT = {
  carPriceThb: 550000,
  downPaymentPct: 10,
  termMonths: 72,
  annualFlatRatePct: 3.79,
  includeVat7: true,
};

const LOAN_LIMITS = {
  carPriceThb: { min: 50000, max: 10000000 },
  downPaymentPct: { min: 0, max: 80 },
  termMonths: { min: 12, max: 84 },
  annualFlatRatePct: { min: 0, max: 15 },
};

export function calculateThaiCarLoan(input = DEFAULT_LOAN_INPUT) {
  function clamp(field) {
    const { min, max } = LOAN_LIMITS[field];
    const value = input[field];
    return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : DEFAULT_LOAN_INPUT[field];
  }

  const clamped = {
    carPriceThb: clamp('carPriceThb'),
    downPaymentPct: clamp('downPaymentPct'),
    termMonths: Math.round(clamp('termMonths')),
    annualFlatRatePct: clamp('annualFlatRatePct'),
    includeVat7: input.includeVat7 ?? DEFAULT_LOAN_INPUT.includeVat7,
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

const DEFAULT_TRANSFER_FEE_INPUT = {
  appraisedValueThb: 450000,
  includeInspection: false,
  includePlateChange: false,
  serviceFeeThb: 0,
};

const TRANSFER_FEE_LIMITS = {
  appraisedValueThb: { min: 10000, max: 20000000 },
  serviceFeeThb: { min: 0, max: 20000000 },
};

export function calculateThaiTransferFee(input = {}) {
  function clamp(field) {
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
