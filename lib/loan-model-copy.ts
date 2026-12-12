import { calculateThaiCarLoan, type LoanInput } from './loan-calculator-math';
import type { ThaiCarModel } from './thai-car-models';
import type { Locale } from './types';

export function loanInputForModel(model: ThaiCarModel): LoanInput {
  const { priceThb, downPaymentPct, termMonths, annualFlatRatePct, includeVat7 } = model;
  return { carPriceThb: priceThb, downPaymentPct, termMonths, annualFlatRatePct, includeVat7 };
}

export const loanModelDirectoryCopy = {
  th: {
    popular: 'รุ่นรถยอดนิยมในไทย',
    related: 'เปรียบเทียบรถรุ่นใกล้เคียง',
    back: 'ดูรถทั้ง 30 รุ่นในเครื่องมือคำนวณค่างวด',
    more: (count: number) => `ดูรุ่นรถทั้งหมดอีก ${count} รุ่น`,
  },
  en: {
    popular: 'Popular Thailand Car Models',
    related: 'Compare Related Models',
    back: 'See all 30 models in the Loan Calculator',
    more: (count: number) => `Show all ${count} more models`,
  },
  zh: {
    popular: '泰国热门车型',
    related: '对比同类车型',
    back: '在车贷计算器中查看全部 30 款车型',
    more: (count: number) => `展开其余 ${count} 款热门车型`,
  },
};

export function getLoanModelCopy(model: ThaiCarModel, lang: Locale) {
  const { name, priceThb, downPaymentPct, termMonths, annualFlatRatePct, includeVat7 } = model;
  const { monthlyInstallmentThb } = calculateThaiCarLoan(loanInputForModel(model));
  const number = new Intl.NumberFormat(lang);
  const price = number.format(priceThb);
  const payment = number.format(monthlyInstallmentThb);
  const rate = number.format(annualFlatRatePct);

  return {
    th: {
      title: `คำนวณค่างวด ${name} ในไทย`,
      intro: `ลองคำนวณค่างวด ${name} จากราคาตัวอย่าง ฿${price} แล้วปรับเงินดาวน์ ระยะผ่อน และดอกเบี้ยตามใบเสนอราคาจริง`,
      faqQ: [`${name} ผ่อนเดือนละเท่าไรในตัวอย่างนี้?`, `ควรเช็กอะไรในใบเสนอราคา ${name}?`],
      faqA: [`ประมาณ ฿${payment} ต่อเดือน เมื่อดาวน์ ${downPaymentPct}% ผ่อน ${termMonths} เดือน ดอกเบี้ยคงที่ ${rate}% ต่อปี (${includeVat7 ? 'รวม' : 'ไม่รวม'} VAT 7%)`, model.note.th],
    },
    en: {
      title: `${name} Loan Calculator Thailand`,
      intro: `Estimate a ${name} installment using the ฿${price} example price, then enter the down payment, term and flat rate from your dealer quote.`,
      faqQ: [`What is the example monthly payment for the ${name}?`, `What should I check in a ${name} quote?`],
      faqA: [`About ฿${payment} per month with ${downPaymentPct}% down over ${termMonths} months at a ${rate}% annual flat rate (${includeVat7 ? 'including' : 'excluding'} 7% VAT).`, model.note.en],
    },
    zh: {
      title: `${name} 泰国车贷计算器`,
      intro: `以 ฿${price} 的示例车价估算 ${name} 月供，再按经销商报价调整首付、期限和固定利率。`,
      faqQ: [`${name} 按示例条件每月还款多少？`, `拿到 ${name} 报价时应该核对什么？`],
      faqA: [`首付 ${downPaymentPct}%，分 ${termMonths} 期，年固定利率 ${rate}%，月供约 ฿${payment}（${includeVat7 ? '含' : '不含'} 7% 增值税）。`, model.note.zh],
    },
  }[lang];
}
