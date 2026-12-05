import { loanCalculatorCopy } from './loan-calculator-copy';
import { vatStatus, type calculateThaiCarLoan, type LoanQuoteMeta } from './loan-calculator-math';
import type { Locale } from './types';

export function buildLoanQuoteCardData(lang: Locale, result: ReturnType<typeof calculateThaiCarLoan>, meta?: LoanQuoteMeta) {
  const copy = loanCalculatorCopy[lang];
  const { carPriceThb, downPaymentPct, termMonths, annualFlatRatePct, includeVat7 } = result.input;
  const number = new Intl.NumberFormat(lang, { maximumFractionDigits: 20 });
  const money = new Intl.NumberFormat(lang, {
    style: 'currency', currency: 'THB', minimumFractionDigits: 0, maximumFractionDigits: 2,
  });
  return {
    lang,
    dealerName: meta?.dealerName?.trim() || 'MCar Lead',
    modelName: meta?.modelName?.trim() || '',
    cardLabel: copy.cardLabel,
    monthlyLabel: copy.monthlyLabel,
    monthlyAmount: number.format(result.monthlyInstallmentThb),
    monthlyUnit: copy.monthlyUnit,
    vatBadge: includeVat7 ? vatStatus[lang].included : vatStatus[lang].excluded,
    breakdown: [
      { label: copy.priceLabel, value: money.format(carPriceThb) },
      { label: copy.downAmountLabel, value: `${money.format(result.downPaymentThb)} · ${number.format(downPaymentPct)}%` },
      { label: copy.principalLabel, value: money.format(result.principalThb) },
      { label: copy.termLabel, value: number.format(termMonths) },
      { label: copy.rateLabel, value: `${number.format(annualFlatRatePct)}%` },
      { label: copy.vatPerMonthLabel, value: money.format(result.monthlyVatThb) },
    ],
    watermark: `${copy.watermark} · MCar Lead · mechanichead.com/loan-calculator`,
  };
}

export function buildLoanQuoteCardFilename(modelName?: string) {
  const slug = (modelName ?? '').normalize('NFC').toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, '-').replace(/^-+|-+$/g, '');
  const model = Array.from(slug).slice(0, 48).join('').replace(/-+$/, '');
  return model ? `mcar-lead-quote-${model}.png` : 'mcar-lead-quote.png';
}

export function renderLoanQuoteCardPng(canvas: HTMLCanvasElement, data: ReturnType<typeof buildLoanQuoteCardData>) {
  canvas.width = 1080;
  canvas.height = 1350;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D context is unavailable');
  const ctx = context;
  const font = '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", "Noto Sans Thai", Tahoma, sans-serif';
  const blue = '#005dc1';
  const ink = '#1d1d1f';
  const muted = '#515154';

  function print(value: string, x: number, y: number, size: number, weight: number, color: string, max: number) {
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, max);
  }

  function box(x: number, y: number, width: number, height: number, radius: number, fill: string | CanvasGradient) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  ctx.fillStyle = '#f5f5f7';
  ctx.fillRect(0, 0, 1080, 1350);
  box(64, 60, 952, 1228, 38, '#ffffff');
  box(112, 116, 42, 8, 4, blue);
  print(data.cardLabel, 172, 130, 26, 700, blue, 796);
  print(data.dealerName, 112, 212, 54, 700, ink, 856);
  if (data.modelName) print(data.modelName, 112, 268, 36, 500, muted, 856);

  const gradient = ctx.createLinearGradient(112, 304, 968, 610);
  gradient.addColorStop(0, '#0a3162');
  gradient.addColorStop(1, '#084c99');
  box(112, 304, 856, 306, 28, gradient);
  print(data.monthlyLabel, 148, 371, 31, 500, '#e1efff', 784);
  print(data.monthlyAmount, 148, 480, 94, 700, '#ffffff', 784);
  print(data.monthlyUnit, 151, 552, 30, 500, '#e1efff', 320);
  box(540, 509, 392, 62, 30, '#e1efff');
  ctx.textAlign = 'center';
  print(data.vatBadge, 736, 549, 26, 700, '#103e73', 352);
  ctx.textAlign = 'left';

  data.breakdown.forEach(({ label, value }, i) => {
    const x = 112 + (i % 2) * 434;
    const y = 652 + Math.floor(i / 2) * 163;
    box(x, y, 422, 143, 20, '#f5f5f7');
    print(label, x + 24, y + 53, 24, 500, muted, 374);
    print(value, x + 24, y + 106, 37, 700, ink, 374);
  });

  ctx.fillStyle = '#e5e5ea';
  ctx.fillRect(112, 1163, 856, 2);
  print(data.watermark, 112, 1227, 24, 500, muted, 856);
  return canvas.toDataURL('image/png');
}
