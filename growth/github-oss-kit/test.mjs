import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculateThaiCarLoan, calculateThaiTransferFee } from './index.mjs';

test('BYD ATTO 3 illustration with no separate monthly VAT', () => {
  assert.deepEqual(calculateThaiCarLoan({
    carPriceThb: 699900, downPaymentPct: 20, termMonths: 72, annualFlatRatePct: 2.79, includeVat7: false,
  }), {
    input: { carPriceThb: 699900, downPaymentPct: 20, termMonths: 72, annualFlatRatePct: 2.79, includeVat7: false },
    downPaymentThb: 139980, principalThb: 559920, totalInterestThb: 93731,
    monthlyBeforeVatThb: 9078, monthlyVatThb: 0, monthlyInstallmentThb: 9078, totalPaymentWithVatThb: 653616,
  });
});

test('Toyota Yaris flat-rate finance with separately calculated monthly VAT', () => {
  assert.deepEqual(calculateThaiCarLoan({
    carPriceThb: 359000, downPaymentPct: 15, termMonths: 60, annualFlatRatePct: 4.5, includeVat7: true,
  }), {
    input: { carPriceThb: 359000, downPaymentPct: 15, termMonths: 60, annualFlatRatePct: 4.5, includeVat7: true },
    downPaymentThb: 53850, principalThb: 305150, totalInterestThb: 68659,
    monthlyBeforeVatThb: 6230, monthlyVatThb: 436, monthlyInstallmentThb: 6666, totalPaymentWithVatThb: 399960,
  });
});

test('transfer uses appraised value, upward estimate rounding and optional fees', () => {
  assert.equal(calculateThaiTransferFee().totalThb, 2355);
  assert.deepEqual(calculateThaiTransferFee({
    appraisedValueThb: 450001, includeInspection: true, includePlateChange: true, serviceFeeThb: 300.456,
  }), {
    input: { appraisedValueThb: 450001, includeInspection: true, includePlateChange: true, serviceFeeThb: 300.46 },
    applicationFeeThb: 5, transferFeeThb: 100, stampDutyThb: 2255,
    inspectionFeeThb: 50, plateFeeThb: 200, serviceFeeThb: 300.46, totalThb: 2910.46,
  });
});

test('inputs clamp to the web estimator ranges', () => {
  assert.deepEqual(calculateThaiCarLoan({
    carPriceThb: Infinity, downPaymentPct: 100, termMonths: 11.5, annualFlatRatePct: -1, includeVat7: false,
  }).input, { carPriceThb: 550000, downPaymentPct: 80, termMonths: 12, annualFlatRatePct: 0, includeVat7: false });
  assert.deepEqual(calculateThaiTransferFee({ appraisedValueThb: 1000, serviceFeeThb: -1 }).input, {
    appraisedValueThb: 10000, includeInspection: false, includePlateChange: false, serviceFeeThb: 0,
  });
});
