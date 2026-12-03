import type { Locale } from './types';

export type CalculatorInput = {
  monthlyLeads: number;
  missedPct: number;
  closePct: number;
  profitPerCarThb: number;
};

export const DEFAULT_CALCULATOR_INPUT: CalculatorInput = {
  monthlyLeads: 120,
  missedPct: 20,
  closePct: 8,
  profitPerCarThb: 35000,
};

export const CALCULATOR_LIMITS = {
  monthlyLeads: { min: 1, max: 5000 },
  missedPct: { min: 1, max: 80 },
  closePct: { min: 1, max: 50 },
  profitPerCarThb: { min: 5000, max: 500000 },
} satisfies Record<keyof CalculatorInput, { min: number; max: number }>;

function clamp(input: CalculatorInput, field: keyof CalculatorInput) {
  const value = input[field];
  const { min, max } = CALCULATOR_LIMITS[field];
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : DEFAULT_CALCULATOR_INPUT[field];
}

export function calculateLeadLoss(input: CalculatorInput) {
  const clamped = {
    monthlyLeads: clamp(input, 'monthlyLeads'),
    missedPct: clamp(input, 'missedPct'),
    closePct: clamp(input, 'closePct'),
    profitPerCarThb: clamp(input, 'profitPerCarThb'),
  };

  const missedLeadsPerMonth = Math.round(clamped.monthlyLeads * (clamped.missedPct / 100));
  const lostDeals = missedLeadsPerMonth * (clamped.closePct / 100);
  const lostDealsPerMonth = Number(lostDeals.toFixed(1));
  const monthlyProfitLossThb = Math.round(lostDeals * clamped.profitPerCarThb);
  const annualProfitLossThb = monthlyProfitLossThb * 12;

  return { input: clamped, missedLeadsPerMonth, lostDealsPerMonth, monthlyProfitLossThb, annualProfitLossThb };
}

const trackerRows: Record<Locale, string[][]> = {
  th: [
    ['วันที่รับลีด','ชื่อลูกค้า','เบอร์โทร / LINE','ช่องทางที่มา','รุ่นรถที่สนใจ','ฝ่ายขายผู้รับผิดชอบ','สถานะการติดตาม','วันนัดทดลองขับ','หมายเหตุ'],
    ['2026-12-01','คุณสมชาย ใจดี','081-234-5678','Facebook','Toyota Fortuner 2022','น้องพลอย','นัดทดลองขับ','2026-12-04 14:00','สนใจจัดไฟแนนซ์ ฟรีดาวน์'],
    ['2026-12-02','คุณวิภา สุขสันต์','LINE: wipa88','LINE OA','BYD Dolphin Extended','คุณต้น','รอติดตามผล','','เปรียบเทียบเงื่อนไขประกันชั้น 1'],
  ],
  zh: [
    ['获客日期','客户姓名','电话 / LINE','线索来源','意向车型','跟进销售','当前状态','预约试驾时间','备注'],
    ['2026-12-01','Somchai Jaidee','081-234-5678','Facebook','Toyota Fortuner 2022','Ploy','已预约试驾','2026-12-04 14:00','意向分期，需准备贷款方案'],
    ['2026-12-02','Wipa Suksan','LINE: wipa88','LINE OA','BYD Dolphin Extended','Ton','持续跟进中','','正在对比首年保险权益'],
  ],
  en: [
    ['Lead Date','Customer Name','Phone / LINE','Lead Source','Vehicle of Interest','Assigned Salesperson','Follow-Up Status','Test Drive Date','Notes'],
    ['2026-12-01','Somchai Jaidee','081-234-5678','Facebook','Toyota Fortuner 2022','Ploy','Test drive booked','2026-12-04 14:00','Interested in financing options'],
    ['2026-12-02','Wipa Suksan','LINE: wipa88','LINE OA','BYD Dolphin Extended','Ton','Following up','','Comparing 1st-class insurance packages'],
  ],
};

function escapeCsvCell(cell: string) {
  return /[",\r\n]/.test(cell) ? '"' + cell.replace(/"/g, '""') + '"' : cell;
}

export function buildLeadTrackerCsv(lang: Locale): string {
  return '\uFEFF' + trackerRows[lang].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n') + '\r\n';
}
