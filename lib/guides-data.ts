import { calculateThaiCarLoan, vatStatus } from './loan-calculator-math';
import { loanInputForModel } from './loan-model-copy';
import { calculateDealershipMargin } from './margin-calculator-math';
import { getThaiCarModel } from './thai-car-models';
import type { Locale } from './types';

type Localized = Record<Locale, string>;
type GuideLink = { href: string; label: Localized };
type GuideCell = Localized | string | number | GuideLink;
export type GuideBlock =
  | { type: 'paragraph'; text: Localized }
  | { type: 'steps' | 'bullets'; items: Localized[]; heading?: Localized }
  | { type: 'table'; caption: Localized; columns: Localized[]; rows: GuideCell[][] };

export type GuideEntry = {
  slug: string;
  coverImage: string;
  updatedAt: string;
  title: Localized;
  summary: Localized;
  category: Localized;
  cardSummary: Localized;
  sections: { heading: Localized; blocks: GuideBlock[] }[];
  references?: GuideLink[];
  relatedTools: GuideLink[];
  relatedGuides: string[];
  faqs: { q: Localized; a: Localized }[];
};

const updatedAt = '2026-12-12';
const l = (th: string, en: string, zh: string): Localized => ({ th, en, zh });
const link = (href: string, th: string, en: string, zh: string): GuideLink => ({ href, label: l(th, en, zh) });
const paragraph = (text: Localized): GuideBlock => ({ type: 'paragraph', text });
const steps = (...items: Localized[]): GuideBlock => ({ type: 'steps', items });
const bullets = (heading: Localized, ...items: Localized[]): GuideBlock => ({ type: 'bullets', heading, items });
const table = (caption: Localized, columns: Localized[], rows: GuideCell[][]): GuideBlock => ({
  type: 'table', caption, columns, rows,
});

export const loanSlug = 'thai-used-car-loan-flat-rate-vat-7';
export const transferSlug = 'thailand-dlt-used-car-transfer-fee-stamp-duty';
export const pdpaSlug = 'thai-car-dealership-pdpa-compliance-checklist';
export const leadsSlug = 'stop-losing-line-car-buyer-leads-bilingual-showroom';
export const marginSlug = 'used-car-dealership-gross-margin-breakeven-thailand';
export const evSlug = 'thailand-chinese-ev-installment-comparison-2026';

const loanTool = link('/loan-calculator', 'เครื่องคำนวณค่างวดรถ', 'Car loan calculator', '汽车分期计算器');
const attoTool = link('/loan-calculator/byd-atto-3', 'คำนวณค่างวด BYD ATTO 3', 'BYD ATTO 3 loan calculator', 'BYD ATTO 3 分期计算器');
const vatReference = link('https://www.rd.go.th/english/6043.html', 'กรมสรรพากร — ภาษีมูลค่าเพิ่ม', 'Thai Revenue Department — Value Added Tax', '泰国税务局增值税说明');

function modelLoan(slug: string, includeVat7?: boolean) {
  const model = getThaiCarModel(slug);
  if (!model) throw new Error(`Unknown guide model: ${slug}`);
  const quote = calculateThaiCarLoan({
    ...loanInputForModel(model),
    includeVat7: includeVat7 ?? model.includeVat7,
  });
  return { model, quote };
}

const loanExamples = [
  modelLoan('byd-atto-3', false).quote,
  modelLoan('byd-atto-3', true).quote,
  modelLoan('toyota-yaris', false).quote,
  modelLoan('toyota-yaris', true).quote,
];

const evModels = [
  'byd-atto-3', 'byd-dolphin', 'deepal-s07', 'gwm-ora-good-cat', 'mg4-electric', 'aion-y-plus',
].map((slug) => modelLoan(slug));

const marginExample = {
  targetSalePriceThb: 359000,
  acquisitionPriceThb: 300000,
  reconditioningThb: 12000,
  marketingThb: 3000,
  commissionThb: 5000,
  annualFloorplanRatePct: 8,
};
const { marketingThb, commissionThb, ...marginInputs } = marginExample;
const marginQuotes = [30, 60].map((holdingDays) => calculateDealershipMargin({
  ...marginInputs,
  holdingDays,
  detailingThb: 0,
  transferAndMarketingThb: marketingThb + commissionThb,
}));
const satang = new Intl.NumberFormat('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const guideEntries: readonly GuideEntry[] = [
  {
    slug: loanSlug,
    coverImage: '/images/visuals/ev-finance-glass.jpg',
    category: l('สินเชื่อและภาษี', 'Financing & Tax', '车贷与税费'),
    cardSummary: l(
      'คำนวณค่างวดจากดอกเบี้ยคงที่และดูว่า VAT 7% มีผลอย่างไร',
      'Work through flat-rate interest and see how 7% VAT affects a car installment.',
      '用实际算例了解平息与 7% 增值税如何影响车贷月供。',
    ),
    updatedAt,
    title: l('คำนวณค่างวดรถมือสองแบบ Flat Rate และ VAT 7%', 'Thai Used-Car Loans: Flat Rate and 7% VAT', '泰国二手车分期怎么算：Flat Rate 平息与 7% VAT'),
    summary: l(
      'ค่างวดรถแบบ Flat Rate คิดจากยอดจัดบวกดอกเบี้ยตลอดสัญญา แล้วหารด้วยจำนวนงวด ถ้าใบเสนอราคาระบุให้บวก VAT 7% ให้คิดภาษีจากค่างวดก่อนภาษี ตัวอย่าง Toyota Yaris ราคา 359,000 บาท ดาวน์ 15% ผ่อน 60 งวด ดอกเบี้ย 4.50% ได้ 6,230 บาทก่อนภาษี หรือ 6,666 บาทเมื่อบวก VAT',
      'To calculate a Thai flat-rate car installment, add total interest to the financed principal and divide by the number of months. If the quote adds 7% VAT, apply it to the pre-tax installment. A ฿359,000 Toyota Yaris with 15% down over 60 months at 4.50% comes to ฿6,230 before VAT or ฿6,666 with VAT.',
      '泰国车贷的平息月供 =（融资本金 + 总利息）÷ 期数。若需另加 7% VAT，按税前月供计算。Toyota Yaris 车价 359,000 泰铢，首付 15%、60 期、年平息 4.50%，税前月供 6,230 泰铢，加税后 6,666 泰铢。',
    ),
    sections: [
      {
        heading: l('สูตรและลำดับการปัดเศษ', 'Formula and rounding order', '计算公式与取整顺序'),
        blocks: [
          paragraph(l('Flat Rate คิดดอกเบี้ยจากยอดจัดเดิมตลอดสัญญา ขออัตราดอกเบี้ยที่แท้จริงและตารางผ่อนจากไฟแนนซ์เพื่อเทียบต้นทุนระหว่างสัญญา', 'A flat rate charges interest on the original principal throughout the term. Ask the lender for the effective annual rate and payment schedule when comparing contracts.', '平息始终按原始融资本金计息。比较不同时长的合同，请向金融机构索取实际年利率和完整还款表。')),
          steps(
            l('เงินดาวน์ = ราคารถ × สัดส่วนดาวน์ ปัดเป็นบาทเต็ม ยอดจัด = ราคารถ − เงินดาวน์', 'Round price × down-payment percentage to the nearest baht, then subtract the down payment from the price to get the principal.', '首付 = 车价 × 首付比例，四舍五入到整泰铢。融资本金 = 车价 − 首付。'),
            l('ดอกเบี้ยรวม = ยอดจัด × อัตราดอกเบี้ยต่อปี × (จำนวนงวด ÷ 12) ปัดเป็นบาทเต็ม ใช้ 0.045 แทน 4.50%', 'Round principal × annual flat rate × (months ÷ 12) to the nearest baht. Enter 4.50% as 0.045 in the formula.', '总利息 = 本金 × 年平息 ×（期数 ÷ 12），四舍五入到整泰铢。4.50% 以 0.045 代入。'),
            l('ค่างวดก่อน VAT = (ยอดจัด + ดอกเบี้ยรวม) ÷ จำนวนงวด ปัดเป็นบาทเต็ม', 'Round (principal + total interest) ÷ months to the nearest baht for the pre-VAT installment.', '税前月供 =（本金 + 总利息）÷ 期数，四舍五入到整泰铢。'),
            l('ถ้าต้องบวก VAT ให้คูณค่างวดที่ปัดแล้วด้วย 0.07 ปัดภาษีเป็นบาทเต็ม แล้วบวกกลับเข้าค่างวด', 'When the quote adds VAT, multiply the rounded pre-VAT installment by 0.07. Round the tax to the nearest baht and add it to the installment.', '若需另加 VAT，用已取整的税前月供乘以 0.07。税额四舍五入到整泰铢，再加回月供。'),
          ),
        ],
      },
      {
        heading: l('เทียบ BYD ATTO 3 กับ Toyota Yaris มือสอง', 'Worked example: ATTO 3 and used Yaris', '算例：ATTO 3 与二手 Yaris'),
        blocks: [
          table(l('ตัวอย่างใบเสนอราคา (ยอดเงินเป็นบาท)', 'Illustrative quotes (money in baht)', '示算报价（金额单位为泰铢）'), [
            l('รายการ', 'Item', '项目'),
            l('ATTO 3 ไม่บวก VAT', 'ATTO 3 without added VAT', 'ATTO 3 不另加税'),
            l('ATTO 3 บวก VAT', 'ATTO 3 with added VAT', 'ATTO 3 另加税'),
            l('Yaris ไม่บวก VAT', 'Yaris without added VAT', 'Yaris 不另加税'),
            l('Yaris บวก VAT', 'Yaris with added VAT', 'Yaris 另加税'),
          ], [
            [l('ราคารถ', 'Vehicle price', '车价'), ...loanExamples.map(({ input }) => input.carPriceThb)],
            [l('สัดส่วนดาวน์', 'Down payment rate', '首付比例'), ...loanExamples.map(({ input }) => `${input.downPaymentPct}%`)],
            [l('เงินดาวน์', 'Down payment', '首付金额'), ...loanExamples.map(({ downPaymentThb }) => downPaymentThb)],
            [l('ยอดจัด', 'Principal', '融资本金'), ...loanExamples.map(({ principalThb }) => principalThb)],
            [l('Flat Rate ต่อปี', 'Annual flat rate', '年平息'), ...loanExamples.map(({ input }) => `${input.annualFlatRatePct.toFixed(2)}%`)],
            [l('จำนวนงวด (เดือน)', 'Term (months)', '期数（月）'), ...loanExamples.map(({ input }) => input.termMonths)],
            [l('ดอกเบี้ยรวม', 'Total interest', '总利息'), ...loanExamples.map(({ totalInterestThb }) => totalInterestThb)],
            [l('ค่างวดก่อน VAT', 'Monthly before VAT', '税前月供'), ...loanExamples.map(({ monthlyBeforeVatThb }) => monthlyBeforeVatThb)],
            [l('VAT ที่บวกต่องวด', 'VAT added per month', '每期另加 VAT'), ...loanExamples.map(({ monthlyVatThb }) => monthlyVatThb)],
            [l('ค่างวดที่แสดง', 'Shown monthly payment', '展示月供'), ...loanExamples.map(({ monthlyInstallmentThb }) => monthlyInstallmentThb)],
            [l('ยอดผ่อนรวม', 'Total installments', '分期总额'), ...loanExamples.map(({ totalPaymentWithVatThb }) => totalPaymentWithVatThb)],
            [l('เงินดาวน์ + ยอดผ่อนรวม', 'Down payment plus installments', '首付加分期总额'), ...loanExamples.map(({ downPaymentThb, totalPaymentWithVatThb }) => downPaymentThb + totalPaymentWithVatThb)],
          ]),
          paragraph(l('ยอดผ่อนรวมในตารางใช้ค่างวดที่แสดงคูณจำนวนงวด ไฟแนนซ์อาจใช้ทศนิยมหรือปรับยอดงวดสุดท้าย ให้ขอรายการภาษี ประกัน ค่าทะเบียน และค่าโอนเป็นลายลักษณ์อักษรก่อนส่งใบเสนอราคา', 'The table multiplies the rounded monthly amount by the term. A lender may keep decimals or adjust the last payment. Before sending a quote, request written amounts for tax, insurance, registration and transfer fees.', '表中分期总额以取整后的月供乘以期数。金融机构可能保留小数或调整最后一期金额。发送报价前，请核对书面明细中的税额、保险、登记费和过户费。')),
        ],
      },
    ],
    references: [vatReference],
    relatedTools: [loanTool, attoTool],
    relatedGuides: [evSlug, transferSlug],
    faqs: [
      { q: l('ต้องเปิดตัวเลือก VAT 7% ตอนไหน?', 'When should I enable 7% VAT?', '什么时候开启 7% VAT？'),
        a: l('เปิดเมื่อใบเสนอราคาของไฟแนนซ์ให้บวก VAT จากค่างวดก่อนภาษี ถ้ารวม VAT ไว้แล้ว ให้ใช้ยอดตามใบเสนอราคาเพื่อเลี่ยงการคิดซ้ำ', 'Enable it when the lender quotes a pre-tax installment and specifies that VAT is added. If VAT is already included in the quote, use that figure to avoid counting it twice.', '金融机构明确按税前月供另行计税时才开启。若报价已含税，沿用书面报价金额以免重复计算。') },
      { q: l('เทียบใบเสนอราคาที่ระยะผ่อนต่างกันอย่างไร?', 'How can I compare offers with different terms?', '期数不同的报价怎么比？'),
        a: l('รวมเงินดาวน์ ค่างวดทั้งหมด และค่าใช้จ่ายบังคับของแต่ละใบเสนอราคา แล้วขออัตราดอกเบี้ยที่แท้จริงไว้เทียบด้วย', 'Add the down payment, all installments and required charges for each offer. Request the effective annual rate as a second comparison.', '分别加总首付、全部分期和必付费用，再向金融机构索取实际年利率作对照。') },
    ],
  },
  {
    slug: transferSlug,
    coverImage: '/images/visuals/guide-dlt-transfer.jpg',
    category: l('การโอนรถและกรมการขนส่ง', 'DLT & Transfer', '车辆过户'),
    cardSummary: l(
      'คำนวณค่าโอนรถมือสองและอากรแสตมป์ก่อนโอนที่กรมการขนส่ง',
      'Estimate used-car transfer fees and stamp duty before visiting the DLT.',
      '到泰国陆路交通厅办理过户前，先估算过户费与印花税。',
    ),
    updatedAt,
    title: l('ค่าโอนรถมือสองที่กรมการขนส่งทางบกและอากรแสตมป์', 'Thailand DLT Used-Car Transfer Fees and Stamp Duty', '泰国二手车过户费与 DLT 印花税计算'),
    summary: l(
      'โอนรถมือสองมีค่าคำขอ 5 บาท ค่าโอนทะเบียน 100 บาท ถ้าต้องเสียอากรแสตมป์ ให้คิด 1 บาทต่อทุก 200 บาทหรือเศษของ 200 บาท ฐานอากร 450,000 บาทเสียอากร 2,250 บาท รวม 2,355 บาท ยืนยันฐานอากรกับสำนักงานขนส่งก่อนนัด',
      'A Thai DLT used-car transfer costs ฿5 for the application and ฿100 for registration. When stamp duty applies, budget ฿1 per ฿200 or part thereof. A ฿450,000 dutiable value gives ฿2,250 in duty and a ฿2,355 base total. Confirm the dutiable value and any additional charges with the transport office before the appointment.',
      '泰国 DLT 二手车过户申请费 5 泰铢，登记费 100 泰铢。适用印花税时，每满 200 泰铢或零头计 1 泰铢。以 450,000 泰铢计税，印花税为 2,250 泰铢，合计 2,355 泰铢。预约前向窗口确认计税基础。',
    ),
    sections: [
      {
        heading: l('คำนวณยอดพื้นฐานก่อนตกลงว่าใครจ่าย', 'Calculate the base fee before agreeing who pays', '先算基础费用，再约定由谁支付'),
        blocks: [
          table(l('ตัวอย่างเมื่อฐานอากรเท่ากับ 450,000 บาท', 'Example with a ฿450,000 dutiable value', '计税价值 450,000 泰铢的算例'), [
            l('รายการ', 'Charge', '收费项'), l('วิธีคิด', 'Calculation', '算法'), l('จำนวน (บาท)', 'Amount (฿)', '金额（泰铢）'),
          ], [
            [l('ค่าคำขอ', 'Application', '申请费'), l('ต่อฉบับ', 'Per application', '按份'), 5],
            [l('ค่าโอนทะเบียน', 'Transfer registration', '登记过户费'), l('ต่อครั้ง', 'Per transfer', '按次'), 100],
            [l('อากรแสตมป์', 'Stamp duty', '印花税'), '450,000 ÷ 200 × 1', 2250],
            [l('ยอดพื้นฐาน', 'Base total', '基础合计'), '5 + 100 + 2,250', 2355],
          ]),
          paragraph(l('เมื่อเข้าเกณฑ์ข้อ 28 ของบัญชีอัตราอากรแสตมป์ ให้หารฐานอากรด้วย 200 แล้วปัดขึ้นเป็นจำนวนเต็ม คิดเทียบได้ประมาณ 0.5% คู่มือโอนรถระบุอากรในกรณีไม่มีใบกำกับภาษี หากมีใบกำกับภาษี ให้ยื่นเพื่อให้เจ้าหน้าที่ตรวจเงื่อนไขยกเว้น', 'When item 28 of the stamp-duty schedule applies, divide the dutiable value by 200 and round up to a whole baht, equivalent to about 0.5%. The DLT procedure lists duty for transfers without a tax invoice. Present a tax invoice if you have one so the officer can check the exemption.', '印花税表第 28 项适用时，将计税价值除以 200 后向上取整，约合 0.5%。DLT 指南列明无税务发票时按税法处理印花税。如有税务发票，提交给窗口核对豁免条件。')),
        ],
      },
      {
        heading: l('เช็กลิสต์เอกสารผู้ซื้อและผู้ขาย', 'Buyer and seller document checklist', '买方与卖方材料清单'),
        blocks: [
          bullets(
            l('เอกสารที่ต้องเตรียมก่อนวันโอน', 'Documents to prepare before the appointment', '预约过户前备齐的材料'),
            l('ผู้ขายเตรียมสมุดคู่มือจดทะเบียนรถฉบับจริง บัตรประจำตัว หลักฐานการซื้อขาย และลายเซ็นในแบบคำขอโอนและรับโอน ตรวจชื่อเจ้าของและเลขตัวถังให้ตรงกับรถ', 'Seller: bring the original registration book, ID and proof of sale, and sign the DLT transfer form. Match the registered owner and chassis number to the vehicle.', '卖方准备车辆登记簿原件、身份证件和买卖凭证，并在 DLT 过户表上签字。核对登记车主及车架号。'),
            l('ผู้ซื้อเตรียมบัตรประจำตัวและลงนามในแบบคำขอโอนและรับโอน ถ้าเป็นนิติบุคคล ให้เตรียมหนังสือรับรองและเอกสารผู้มีอำนาจลงนามตามที่สำนักงานขนส่งกำหนด', 'Buyer: bring ID and sign the same form. A company should bring its registration certificate and the signatory evidence required by the transport office.', '买方准备身份证件并在同一表格上签字。公司办理时，准备企业登记证明及窗口要求的签字授权材料。'),
            l('ถ้าส่งตัวแทน ให้เตรียมหนังสือมอบอำนาจและสำเนาบัตรที่ลงนามรับรอง ถ้าปิดสัญญาเช่าซื้อ ให้ขอเอกสารจากไฟแนนซ์ตามรายการที่สำนักงานขนส่งกำหนด', 'If someone attends on your behalf, bring the power of attorney and signed certified ID copies. For a hire-purchase payoff, obtain the lender documents specified by the transport office.', '委托代办时，带上授权委托书及签字确认的证件副本。租购结清后的过户，按窗口清单向金融机构索取文件。'),
          ),
          paragraph(l('ตรวจภาษีรถค้างชำระและการอายัดทะเบียน แจ้งโอนภายใน 15 วันนับจากวันโอน และเตรียมนำรถไปตรวจตามขั้นตอน เว้นแต่เข้าข้อยกเว้นกรณีโอนตามสัญญาเช่าซื้อ', 'Check for unpaid vehicle tax and registration holds. Notify the registrar within 15 days of the transfer and bring the vehicle for inspection unless the hire-purchase transfer exception applies.', '先核对是否欠缴车辆税或存在登记限制，自转让之日起 15 天内申报。按流程带车查验，符合租购过户例外的情形除外。')),
        ],
      },
    ],
    references: [
      link('https://info.go.th/procedure/94e56d1b-8245-45b8-a30a-cde0ed8fbc00/view', 'ศูนย์รวมข้อมูลติดต่อราชการ — การโอนรถ', 'Thai government service portal — Vehicle transfer procedure', '泰国政府服务门户车辆过户指南'),
      link('https://rd.go.th/english/37773.html', 'กรมสรรพากร — บัญชีอัตราอากรแสตมป์ ข้อ 28', 'Thai Revenue Department — Stamp Duty Schedule, item 28', '泰国税务局印花税表第 28 项'),
      link('https://elms.dlt.go.th/news/view/49', 'กรมการขนส่งทางบก — หลักฐานที่ผู้ซื้อและผู้ขายต้องเตรียม', 'DLT — Used-car transfer documents for buyers and sellers', '泰国陆路运输厅公布的买卖双方过户材料'),
    ],
    relatedTools: [link('/transfer-fee-calculator', 'เครื่องคำนวณค่าโอนรถ', 'Used-car transfer fee calculator', '二手车过户费计算器')],
    relatedGuides: [loanSlug, pdpaSlug],
    faqs: [
      { q: l('ทำไมเครื่องคำนวณอาจแสดงอากรต่างจากสำนักงานขนส่ง?', 'Why can the calculator differ from the DLT amount?', '为什么计算器金额可能与窗口不同？'),
        a: l('เครื่องมือเผื่องบ 5 บาทต่อทุก 1,000 บาทหรือเศษของ 1,000 บาท จึงอาจสูงกว่าวิธีทุก 200 บาทได้สูงสุด 4 บาทเมื่อใช้ฐานเดียวกัน', 'The tool budgets ฿5 per started ฿1,000. For the same dutiable value, this can be up to ฿4 above the ฿200-increment method.', '计算器按每开始 1,000 泰铢计 5 泰铢作预算。同一计税基础下，最多比按 200 泰铢分档的金额高 4 泰铢。') },
      { q: l('ยอด 2,355 บาทรวมค่าเปลี่ยนป้ายไหม?', 'Does the ฿2,355 include a plate change?', '2,355 泰铢包含换牌吗？'),
        a: l('ยอดนี้รวมค่าคำขอ ค่าโอนทะเบียน และอากรในตัวอย่าง ให้ขอราคาแยกสำหรับการเปลี่ยนป้าย การตรวจรถ หรือบริการดำเนินการที่เกี่ยวข้อง', 'The example covers the application, registration and stamp duty. Ask for an itemized amount for any applicable plate change, inspection or handling service.', '该算例合计申请费、登记过户费和印花税。如涉及换牌、查验或代办，请分别确认费用。') },
    ],
  },
  {
    slug: pdpaSlug,
    coverImage: '/images/visuals/guide-pdpa-shield.jpg',
    category: l('การปฏิบัติตาม PDPA', 'PDPA Compliance', 'PDPA 合规'),
    cardSummary: l(
      'เช็กลิสต์ PDPA สำหรับการเก็บข้อมูลลูกค้าและติดตามการขาย',
      'Use a PDPA checklist for collecting and handling showroom lead data.',
      '用清单核对展厅收集、使用和管理客户线索的流程。',
    ),
    updatedAt,
    title: l('เช็กลิสต์ PDPA สำหรับโชว์รูมรถในไทย', 'Thailand PDPA Checklist for Car Dealerships', '泰国车行 PDPA 合规实务清单'),
    summary: l(
      'ตอนสอบถามหรือนัดทดลองขับ ให้แจ้งวัตถุประสงค์และเก็บข้อมูลเท่าที่จำเป็น หากใช้ความยินยอมเพื่อส่งโปรโมชัน ให้ขอแยกและถอนง่าย ขอเอกสารเมื่อเริ่มยื่นสินเชื่อหรือโอนรถ จำกัดผู้เข้าถึง และหยุดใช้ข้อมูลเพื่อการตลาดทางตรงเมื่อลูกค้าคัดค้าน',
      'Give a privacy notice and collect only what you need for a quote or test drive. If marketing relies on consent, ask separately and provide an easy way to withdraw it. Collect loan or transfer documents when processing begins, restrict access, and stop using the data for direct marketing if the customer objects.',
      '处理询价或试驾时，先告知数据用途，只收集必要信息。若促销依赖同意，单独征求，并提供便捷的撤回方式。启动贷款或过户后，再收取所需的身份材料并限制访问。客户反对直接营销后，停止为该目的处理其数据。',
    ),
    sections: [
      {
        heading: l('แต่ละขั้นต้องเก็บอะไรและใช้ฐานใด', 'What to collect and check at each stage', '各阶段收集哪些资料、核对什么依据'),
        blocks: [
          table(l('ข้อมูลลูกค้าและการดำเนินการตาม PDPA', 'Customer data and PDPA actions by stage', '各阶段的客户数据与 PDPA 操作'), [
            l('ขั้นตอน', 'Stage', '阶段'), l('ข้อมูลที่ต้องพิจารณา', 'Data to consider', '所需数据'), l('สิ่งที่ต้องตรวจ', 'Action or basis to check', '操作或所需依据'),
          ], [
            [l('สอบถามและทดลองขับ', 'Inquiry and test drive', '询价与试驾'),
              l('ชื่อเรียก ช่องทางติดต่อ รุ่นรถ และเวลาที่ต้องการ ตรวจใบขับขี่เมื่อจำเป็นสำหรับการทดลองขับ', 'Name, contact channel, model and requested time. Check the driving licence when required for the drive.', '称呼、联系方式、车型及意向时间。试驾确有需要时核验驾照。'),
              l('ให้ประกาศตามมาตรา 23 ก่อนหรือขณะเก็บ ประเมินมาตรา 24(3) สำหรับข้อมูลที่จำเป็นต่อการดำเนินการก่อนทำสัญญาตามคำขอของลูกค้า', 'Give the Section 23 notice before or at collection. Check Section 24(3) for data necessary to take a pre-contract step at the customer’s request.', '在收集前或收集时提供第 23 条告知。针对应客户请求采取的必要订约前步骤，核对第 24(3) 条。')],
            [l('ความยินยอมเพื่อการตลาด', 'Marketing consent', '营销同意'),
              l('ช่องทางที่ลูกค้าเลือก สถานะความยินยอม วันที่ และเวอร์ชันข้อความ', 'Selected channel, consent status, date and wording version.', '客户选择的渠道、同意状态、日期及告知版本。'),
              l('ถ้าอาศัยความยินยอม ขอแบบแยกชัดเจนและถอนง่ายตามมาตรา 19 รับคำคัดค้านการตลาดทางตรงตามมาตรา 32', 'If relying on consent, keep the request distinct and withdrawal easy under Section 19. Honor direct-marketing objections under Section 32.', '若以同意为依据，按第 19 条单独征求并方便撤回。按第 32 条处理直接营销异议。')],
            [l('ยืนยันตัวตนเพื่อสินเชื่อหรือโอนรถ', 'Loan or transfer identity checks', '贷款或过户身份核验'),
              l('เอกสารยืนยันตัวตน รายได้ หรือลายเซ็น เฉพาะรายการที่จำเป็นต่อขั้นตอนนั้น', 'Identity, income or signed documents necessary for the specific process.', '只收集当前流程所需的身份证明、收入证明或签署文件。'),
              l('ระบุผู้รับข้อมูลและตรวจฐานที่เกี่ยวข้อง เช่น การดำเนินการตามสัญญาหรือหน้าที่ตามกฎหมายตามมาตรา 24(3) หรือ 24(6)', 'Identify recipients and confirm the applicable basis, such as contract necessity or a legal obligation under Section 24(3) or 24(6).', '明确接收方并核对处理依据，例如第 24(3) 条的履约必要性或第 24(6) 条的法定义务。')],
          ]),
        ],
      },
      {
        heading: l('ตั้งขั้นตอนให้พนักงานทำตามได้', 'Put the checklist into the showroom workflow', '把清单落实到门店流程'),
        blocks: [
          steps(
            l('ใส่ประกาศในฟอร์มและแชต ระบุผู้ควบคุมข้อมูลและช่องทางติดต่อ ข้อมูลและวัตถุประสงค์ ผู้รับข้อมูล ระยะเวลาเก็บ สิทธิ และผลหากไม่ให้ข้อมูลที่จำเป็น', 'Put the notice in forms and chat. Identify the controller and contact details, data and purposes, recipient categories, retention, customer rights and consequences of withholding required data.', '在表单和聊天中放置隐私告知，写明控制者及联系方式、收集的数据与用途、接收方类别、保留期限、客户权利及不提供必要信息的后果。'),
            l('ถ้าลูกค้าจองทดลองขับวันเสาร์ ให้บันทึกรถ เวลา และช่องทางตอบกลับ ส่งข้อความยืนยันนัด และบันทึกการเลือกโปรโมชันแยกต่างหาก', 'For a Saturday test drive, record the car, time and reply channel. Send the booking confirmation and record any marketing choice separately.', '客户预约周六试驾时，记录车型、时间及回复渠道，发送预约确认。另行记录客户是否选择接收促销。'),
            l('เมื่อยื่นสินเชื่อหรือโอนรถ ให้จำกัดสิทธิ์ดูไฟล์แก่ผู้รับผิดชอบ ใช้ช่องทางส่งเอกสารที่กำหนด และบันทึกกำหนดทบทวนหรือลบเอกสาร ในกลุ่มส่งต่องานใช้เลขลีดกับสถานะ', 'When financing or transfer starts, limit file access to assigned staff, use the designated document channel, and set a review or deletion date. Share the lead ID and status in shift chat.', '进入贷款或过户后，仅让负责人员访问文件，通过指定渠道传输，并记录复查或删除日期。交班群只写线索编号和办理状态。'),
            l('เมื่อลูกค้าคัดค้านโปรโมชัน ให้บันทึกคำขอและงดใช้ข้อมูลเพื่อการตลาดทางตรงทุกช่องทางที่เกี่ยวข้อง ตรวจงานบริการที่ยังต้องดำเนินการตามฐานของงานนั้น', 'When a customer objects to promotions, log the request and stop direct-marketing use across the relevant channels. Check the separate basis for any pending service messages.', '客户提出营销异议时，记录请求并在相关渠道停用其数据做直接营销。仍需发送的服务消息，按各自用途核对处理依据。'),
          ),
        ],
      },
    ],
    references: [link('https://mdes.go.th/law/detail/3577-Personal-Data-Protection-Act-B-E--2562--2019', 'กระทรวงดิจิทัลเพื่อเศรษฐกิจและสังคม — พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล มาตรา 19, 23, 24 และ 32', 'MDES — Personal Data Protection Act, Sections 19, 23, 24 and 32 (English translation)', '泰国数字经济与社会部《个人数据保护法》第 19、23、24、32 条（英译本）')],
    relatedTools: [link('/pdpa-template', 'แม่แบบประกาศความเป็นส่วนตัว PDPA', 'PDPA privacy notice template', 'PDPA 隐私告知模板')],
    relatedGuides: [leadsSlug, transferSlug],
    faqs: [
      { q: l('ต้องขอความยินยอมก่อนตอบใบเสนอราคาทุกครั้งไหม?', 'Does every quote reply require consent?', '每次回复报价都要先征得同意吗？'),
        a: l('ตรวจฐานของการใช้ข้อมูลนั้น มาตรา 24(3) อาจใช้ได้เมื่อข้อมูลจำเป็นต่อการดำเนินการก่อนทำสัญญาตามที่ลูกค้าขอ ให้ประกาศตามมาตรา 23 และประเมินการส่งโปรโมชันตามวัตถุประสงค์ของการตลาด', 'Check the basis for the specific use. Section 24(3) may apply to data necessary for a customer-requested pre-contract step. Give the Section 23 notice and assess promotional messages under their own purpose.', '按具体用途核对处理依据。客户请求采取订约前步骤时，必要数据可能适用第 24(3) 条。按第 23 条提供告知，并另行评估营销用途。') },
      { q: l('ควรเก็บเอกสารยืนยันตัวตนไว้นานเท่าไร?', 'How long should a dealership keep identity documents?', '车行应保留身份材料多久？'),
        a: l('กำหนดตามวัตถุประสงค์และข้อกำหนดที่ใช้กับเอกสารแต่ละประเภท ระบุระยะเวลาหรือระยะเวลาที่คาดไว้ในประกาศ และทบทวนเมื่อสิ้นสุดงานหรือครบกำหนด', 'Set retention by purpose and any requirements for the document type. State the period or expected period in the notice and review the file when the process ends or the period expires.', '按用途及该类文件适用的要求确定期限，在告知中写明期限或预计保留时间，并在业务结束或到期时复查。') },
    ],
  },
  {
    slug: leadsSlug,
    coverImage: '/images/visuals/showroom-glass.jpg',
    category: l('ขั้นตอนงานขาย', 'Sales Workflow', '销售流程'),
    cardSummary: l(
      'วางขั้นตอนรับลีดจาก LINE มอบหมายผู้ดูแล และติดตามลูกค้า',
      'Set up a LINE lead handoff with a clear owner and follow-up.',
      '建立 LINE 线索交接流程，明确负责人和下一次跟进。',
    ),
    updatedAt,
    title: l('วิธีลดลีดซื้อรถตกหล่นใน LINE สำหรับโชว์รูมหลายภาษา', 'How Bilingual Showrooms Can Stop Losing LINE Leads', '泰国双语展厅如何减少 LINE 购车线索漏跟'),
    summary: l(
      'ฝ่ายขายไทยบันทึกลีด LINE ในรายการกลาง ระบุผู้รับผิดชอบ งานถัดไป และกำหนดเวลา ผู้จัดการตรวจสถานะเป็นภาษาจีนหรืออังกฤษ หากลีดตกหล่น 8 จาก 40 รายต่อสัปดาห์ อัตราปิด 10% และกำไรคันละ 25,000 บาท กำไรที่อาจพลาดคือ 20,000 บาทต่อสัปดาห์',
      'Give each LINE inquiry one shared record, one owner, a next action and a deadline. Thai sales staff update it, and the manager reviews the same status in Chinese or English. If 8 of 40 weekly leads miss follow-up, a 10% close rate and ฿25,000 margin imply ฿20,000 in potential weekly gross profit.',
      '每条 LINE 询盘共用一条记录，注明负责人、下一步和截止时间。泰语销售更新，经理用中文或英语查看。若一周 40 条线索中漏跟 8 条，按 10% 成交率和 25,000 泰铢单车毛利估算，每周少了 20,000 泰铢的毛利机会。',
    ),
    sections: [
      {
        heading: l('ส่งต่องานด้วยข้อมูลสี่ช่อง', 'Use four columns for each handoff', '用四栏完成交接'),
        blocks: [
          paragraph(l('บันทึกเลขลีด ช่องทาง รถที่สนใจ ภาษาที่ลูกค้าสะดวก และคำถามที่ยังค้าง ใช้สถานะชุดเดียว เช่น ใหม่ มอบหมายแล้ว นัดแล้ว และปิดงาน', 'Record the lead ID, channel, vehicle, preferred language and open question. Use one set of statuses, such as new, assigned, booked and closed.', '记录线索编号、渠道、意向车型、客户偏好语言和尚未解决的问题。全店共用新建、已分配、已预约、已关闭等状态。')),
          table(l('ตัวอย่างงานส่งต่อในโชว์รูม', 'Example showroom handoffs', '门店交接示例'), [
            l('เหตุการณ์', 'Trigger', '触发事件'), l('ฝ่ายขายไทยบันทึก', 'Thai sales records', '泰语销售记录'), l('ผู้จัดการตรวจ (จีนหรืออังกฤษ)', 'Manager checks (Chinese or English)', '经理检查（中文或英语）'), l('เจ้าของงานถัดไปและกำหนด', 'Next owner and deadline', '下一负责人及截止时间'),
          ], [
            [l('สอบถามใหม่ใน LINE', 'New LINE inquiry', 'LINE 新询盘'), l('รหัสลีด รุ่นรถ ภาษาที่สะดวก และคำถามเรื่องรถพร้อมส่ง', 'Lead ID, vehicle, preferred language and stock question.', '编号、车型、沟通语言和现车问题。'), l('เช็กว่ามีฝ่ายขายรับงานและเห็นคำถาม', 'Check that a salesperson accepted the lead and saw the question.', '确认销售接单并看到问题。'), l('ฝ่ายขายตอบก่อนสิ้นกะ', 'Assigned salesperson replies before shift end.', '负责销售在本班结束前回复。')],
            [l('ขอแก้ใบเสนอราคา', 'Quote revision', '报价修改'), l('ระบุเงินดาวน์ที่ลูกค้าขอและแนบใบเสนอราคาฉบับล่าสุด', 'Record the requested down payment and attach the latest quote.', '记录首付要求，附最新报价。'), l('ตรวจยอดดาวน์ ค่างวด และเงื่อนไข VAT ให้ตรงกันทุกภาษา', 'Check that down payment, term and VAT treatment match across languages.', '核对各语言版本的首付、期数和 VAT 口径。'), l('ฝ่ายขายส่งฉบับแก้ไขตามเวลาที่รับปาก', 'Sales sends the revision by the promised time.', '销售在承诺时间前发送更新版。')],
            [l('นัดทดลองขับข้ามกะ', 'Test drive across shifts', '跨班试驾'), l('บันทึกวัน เวลา รุ่นรถ และสถานะยืนยันนัด', 'Log the date, time, model and confirmation status.', '记录日期、时间、车型及确认状态。'), l('เช็กว่ารถและพนักงานกะถัดไปพร้อม', 'Check vehicle and incoming-shift availability.', '确认车辆和接班销售有空。'), l('ฝ่ายขายกะถัดไปรับงานและยืนยันก่อนนัด', 'Incoming salesperson accepts and confirms before the visit.', '接班销售接单并在到店前确认。')],
          ]),
        ],
      },
      {
        heading: l('เช็กลิสต์ปิดร้านสามชุด', 'Three daily closing checklists', '每日闭店的三份检查清单'),
        blocks: [
          bullets(
            l('แชตใหม่', 'New inquiries', '新询盘'),
            l('เทียบแชต LINE กับรายการกลางและรวมลีดซ้ำ', 'Reconcile LINE with the shared list and merge duplicates.', '逐条核对 LINE 和共享清单，合并重复记录。'),
            l('กำหนดผู้รับผิดชอบและเวลาตอบให้ทุกรายการที่ยังเปิดอยู่', 'Give every open inquiry an owner and a reply deadline.', '给每条未结询盘指定负责人和回复截止时间。'),
          ),
          bullets(
            l('งานติดตามค้าง', 'Overdue follow-ups', '逾期跟进'),
            l('ให้ผู้รับผิดชอบปิดงานที่เลยกำหนดหรือนัดเวลาใหม่กับลูกค้า', 'Have the owner complete the overdue action or agree on a new time with the customer.', '让负责人完成逾期任务，或与客户约定新的时间。'),
            l('ให้หัวหน้ากะโอนงานเมื่อเจ้าของงานไม่อยู่ และให้ผู้รับช่วงกดรับงาน', 'Have the shift lead reassign work when the owner is absent and confirm that the incoming salesperson accepted it.', '负责人不在时，由值班主管重新分配并确认接班销售已接单。'),
          ),
          bullets(
            l('นัดวันพรุ่งนี้', 'Tomorrow’s appointments', '次日预约'),
            l('เช็กเวลานัด รถที่พร้อม และพนักงานรับช่วง', 'Check appointment times, vehicle availability and the assigned salesperson.', '核对预约时间、车辆是否可用及接待销售。'),
            l('เช็กว่าส่งข้อความยืนยันแล้ว และบันทึกนัดที่ยังรอลูกค้าตอบ', 'Check that confirmations were sent and flag visits still awaiting a reply.', '确认已发送预约消息，并标记仍待客户回复的安排。'),
          ),
        ],
      },
      {
        heading: l('คำนวณกำไรที่อาจพลาดจากลีดตกหล่น', 'Estimate potential gross profit missed', '估算漏跟对应的毛利机会'),
        blocks: [
          paragraph(l('ตัวอย่างสมมติ 40 ลีดต่อสัปดาห์ ตกหล่น 8 ลีด คิดเป็น 20% ถ้าลีดลักษณะเดียวกันปิดได้ 10% และกำไรขั้นต้นคันละ 25,000 บาท กำไรที่อาจพลาด = 8 × 10% × 25,000 = 20,000 บาทต่อสัปดาห์', 'Example: 8 missed out of 40 leads is 20%. At a 10% close rate for similar leads and ฿25,000 gross profit per sale, the estimate is 8 × 10% × ฿25,000 = ฿20,000 per week.', '假设每周 40 条线索中漏跟 8 条，漏跟率为 20%。用类似线索的 10% 成交率和 25,000 泰铢单车毛利估算，8 × 10% × 25,000 = 每周 20,000 泰铢的毛利机会。')),
          paragraph(l('นับเฉพาะลีดไม่ซ้ำที่เลยกำหนดติดตาม ใช้อัตราปิดจากลีดช่องทางเดียวกัน เครื่องคำนวณใช้จำนวนลีดรายเดือนและสัดส่วนที่ตกหล่นในเดือนนั้น', 'Count unique leads whose follow-up deadline passed. Use the close rate from the same channel. The calculator takes monthly lead volume and that month’s missed-lead share.', '只统计已过跟进截止时间的不重复线索，成交率采用同渠道数据。在线计算器填写月度线索量及当月漏跟比例。')),
        ],
      },
    ],
    relatedTools: [
      link('/calculator', 'เครื่องคำนวณผลกระทบจากลีดตกหล่น', 'Missed-lead calculator', '漏跟损失计算器'),
      link('/script-templates', 'ตัวอย่างข้อความติดตามลูกค้าทาง LINE', 'LINE follow-up scripts', 'LINE 跟进话术模板'),
      link('/compare/excel-line-vs-mcar-lead', 'เทียบ Excel และ LINE กับ MCar Lead', 'Excel and LINE vs MCar Lead', 'Excel 与 LINE 对比 MCar Lead'),
      link('/pilot#preview', 'ดูตัวอย่างระบบโชว์รูม', 'Showroom pilot preview', '查看车行试用预览'),
    ],
    relatedGuides: [pdpaSlug, marginSlug],
    faqs: [
      { q: l('ลูกค้าทักทั้ง LINE และ Facebook ต้องบันทึกกี่ลีด?', 'What if a buyer messages on LINE and Facebook?', '客户同时发 LINE 和 Facebook 消息怎么办？'),
        a: l('เมื่อยืนยันได้ว่าเป็นลูกค้าและดีลเดียวกัน ให้เก็บลีดเดียว บันทึกทั้งสองช่องทาง และระบุช่องทางที่ลูกค้าต้องการให้ติดต่อกลับ', 'Once you confirm the messages concern the same buyer and purchase, keep one record, log both channels and note the preferred reply channel.', '确认是同一买家、同一购车需求后，合并为一条记录，保留两个渠道并标记客户偏好的回复渠道。') },
      { q: l('คุยจบแล้วต้องบันทึกอะไรเพื่อส่งต่อ?', 'What should sales record after a conversation?', '销售沟通结束后，交接记录要写什么？'),
        a: l('บันทึกสิ่งที่ตกลงกับลูกค้า งานถัดไป ผู้รับผิดชอบ และกำหนดเวลา ใช้สถานะที่ทีมเข้าใจตรงกันทั้งสามภาษา', 'Record what was agreed, the next action, its owner and the deadline. Use status labels the team understands in each language.', '记录与客户达成的约定、下一步动作、负责人及截止时间。状态标签采用三种语言中含义一致的选项。') },
    ],
  },
  {
    slug: marginSlug,
    coverImage: '/images/visuals/guide-margin-bars.jpg',
    category: l('กำไรของเต็นท์รถ', 'Dealership Margin', '车行毛利'),
    cardSummary: l(
      'คำนวณกำไรขั้นต้นและจุดคุ้มทุนของรถมือสองจากต้นทุนจริง',
      'Calculate gross margin and break-even for a used car using its costs.',
      '根据实际成本计算二手车毛利和盈亏平衡点。',
    ),
    updatedAt,
    title: l('คำนวณกำไรต่อคันและราคาคุ้มทุนของเต็นท์รถมือสอง', 'Thai Used-Car Dealership Margin and Break-Even', '泰国二手车行单车毛利与保本价'),
    summary: l(
      'กำไรต่อคันเท่ากับราคาขายหักราคาซื้อ ค่าปรับสภาพ ค่าลงประกาศ ค่านายหน้า และดอกเบี้ยสต็อก ต้นทุนรวมคือราคาคุ้มทุน ตัวอย่างจัดเงิน 300,000 บาทที่ดอกเบี้ย 8% ต่อปี เมื่อถือรถ 60 วันแทน 30 วัน กำไรลดลง 1,972.61 บาท',
      'To find per-car profit, subtract acquisition, reconditioning, listings, commission and inventory interest from the sale price. The total of those costs is the per-car break-even price. With ฿300,000 financed at 8% annually, holding the car for 60 days instead of 30 reduces the example profit by ฿1,972.61 at the same sale price.',
      '用售价减去收车成本、整备、广告刊登、销售佣金和库存融资利息，即得单车利润。上述成本合计就是单车保本价。示例以 300,000 泰铢融资，年息 8%。在售价相同的情况下，库存从 30 天延长至 60 天，单车利润减少 1,972.61 泰铢。',
    ),
    sections: [
      {
        heading: l('คิดต้นทุนก่อนกำหนดราคาขาย', 'Calculate costs before setting the asking price', '挂牌前算清成本'),
        blocks: [
          steps(
            l('เริ่มจากราคาซื้อจริง บวกค่าซ่อมและปรับสภาพ รวมค่าทำความสะอาดถ้าคิดเป็นต้นทุนต่อคัน', 'Start with the actual acquisition cost. Add repairs and reconditioning, including detailing if you allocate it to the unit.', '以实际收车价为起点，加上维修和整备费用。若精洗费用分摊到单车，也一并计入。'),
            l('บวกค่าลงประกาศหรือโฆษณาที่จัดสรรให้รถคันนั้น ค่านายหน้าตอนขาย และค่าโอนที่ร้านรับผิดชอบ', 'Add allocated listing or ad spend, the sales commission, and any transfer costs the dealership pays.', '加入分摊到该车的刊登费或广告费、销售佣金，以及门店承担的过户费用。'),
            l('ดอกเบี้ยสต็อกโดยประมาณ = ยอดเงินที่จัด × อัตราดอกเบี้ยต่อปี × วันถือครอง ÷ 365 ใช้ยอดเงินจัดจริงและเงื่อนไขในสัญญาเมื่อทำบันทึกต้นทุน', 'Estimate floorplan interest as financed balance × annual rate × days held ÷ 365. Use the actual funded balance and the financing contract when recording costs.', '库存融资利息估算 = 融资本金 × 年利率 × 持有天数 ÷ 365。入账时采用实际融资余额和合同条款。'),
          ),
          paragraph(l('กำไรต่อคัน = ราคาขาย − ต้นทุนรวม อัตรากำไร = กำไรต่อคัน ÷ ราคาขาย × 100 หากค่านายหน้าเป็นสัดส่วนของราคาขาย ให้หารต้นทุนก่อนค่านายหน้าด้วย (1 − อัตราค่านายหน้า) เพื่อหาราคาคุ้มทุน', 'Per-car profit equals sale price minus total unit cost. Divide profit by the sale price for the margin percentage. If commission is a share of sale price, break-even is pre-commission cost ÷ (1 − commission rate).', '单车利润 = 售价 − 单车总成本。利润率 = 单车利润 ÷ 售价 × 100%。若佣金按售价比例计提，则保本价 = 不含佣金的成本 ÷（1 − 佣金比例）。')),
        ],
      },
      {
        heading: l('ตัวอย่างถือสต็อก 30 วันเทียบ 60 วัน', 'Worked example: 30 vs 60 days in stock', '算例：持有 30 天与 60 天'),
        blocks: [
          table(l('ตัวอย่างขายที่ 359,000 บาท ดอกเบี้ยสต็อก 8% ต่อปี', 'Illustrative ฿359,000 sale at an 8% annual floorplan rate', '示例售价 359,000 泰铢，库存融资年息 8%'), [
            l('รายการ (บาท ยกเว้น %)', 'Item (฿ except %)', '项目（百分比除外，单位为泰铢）'), l('30 วัน', '30 days', '30 天'), l('60 วัน', '60 days', '60 天'),
          ], [
            [l('ราคาซื้อ (จัดเงินเต็มจำนวน)', 'Acquisition (fully financed)', '收车成本（全额融资）'), ...marginQuotes.map(({ input }) => input.acquisitionPriceThb)],
            [l('ค่าปรับสภาพ', 'Reconditioning', '整备费用'), ...marginQuotes.map(({ input }) => input.reconditioningThb)],
            [l('ค่าลงประกาศและโฆษณา', 'Listings and ads', '刊登与广告'), marketingThb, marketingThb],
            [l('ค่านายหน้าคงที่', 'Fixed sales commission', '固定销售佣金'), commissionThb, commissionThb],
            [l('ดอกเบี้ยสต็อก', 'Floorplan interest', '库存融资利息'), ...marginQuotes.map(({ holdingCostThb }) => satang.format(holdingCostThb))],
            [l('ต้นทุนรวม / ราคาคุ้มทุน', 'Total cost / break-even price', '总成本／保本价'), ...marginQuotes.map(({ breakEvenPriceThb }) => satang.format(breakEvenPriceThb))],
            [l('กำไรต่อคัน', 'Per-car profit', '单车利润'), ...marginQuotes.map(({ netProfitThb }) => satang.format(netProfitThb))],
            [l('อัตรากำไรต่อราคาขาย', 'Margin on sale price', '按售价计算的利润率'), ...marginQuotes.map(({ grossMarginPct }) => `${grossMarginPct.toFixed(2)}%`)],
          ]),
          paragraph(l('เมื่อจอดเพิ่ม 30 วัน กำไรลดจาก 37,027.40 เหลือ 35,054.79 บาท ก่อนค่าใช้จ่ายส่วนกลาง ในเครื่องคำนวณ ให้บวกค่านายหน้าคงที่เข้าในช่องค่าโอนและการตลาด คิดค่าใช้จ่ายแต่ละรายการเพียงครั้งเดียว', 'The extra 30 days cut per-car profit from ฿37,027.40 to ฿35,054.79 before dealership overhead. In the calculator, include the fixed commission in the transfer and marketing cost field. Count each expense once.', '多持有 30 天，扣除门店固定开支前的单车利润从 37,027.40 降至 35,054.79 泰铢。用计算器复算时，将固定佣金加到过户与营销费用一栏。每项费用只计一次。')),
        ],
      },
    ],
    relatedTools: [link('/margin-calculator', 'เครื่องคำนวณกำไรรถมือสอง', 'Used-car margin calculator', '二手车毛利计算器')],
    relatedGuides: [transferSlug, leadsSlug],
    faqs: [
      { q: l('ราคาคุ้มทุนต่อคันรวมค่าเช่าโชว์รูมหรือไม่?', 'Does per-car break-even include showroom rent?', '单车保本价包含展厅租金吗？'),
        a: l('ตัวอย่างนี้รวมต้นทุนที่ผูกกับรถคันนั้น หากต้องการให้ราคาขายช่วยจ่ายค่าเช่าหรือเงินเดือนประจำ ให้บวกส่วนที่จัดสรรต่อคันก่อนตั้งราคา', 'The example covers costs attributable to the vehicle. Add an allocated share of rent or salaries if the selling price also needs to cover those expenses.', '算例计入可归属于该车的成本。若售价还需覆盖租金或固定工资，定价前加上分摊到该车的金额。') },
      { q: l('ถ้าจัดเงินทุนแค่บางส่วน ให้คิดดอกเบี้ยจากยอดไหน?', 'What if only part of the acquisition is financed?', '只融资了部分收车款，怎样算利息？'),
        a: l('ในสูตรให้ใช้ยอดเงินทุนที่จ่ายดอกเบี้ยจริง เครื่องคำนวณค่างวดสต็อกคิดจากราคาซื้อทั้งหมด จึงควรคำนวณดอกเบี้ยแยกหากสองยอดนี้ต่างกัน', 'Apply the rate to the actual interest-bearing balance. The margin calculator applies it to the full acquisition cost, so calculate interest separately if those amounts differ.', '按实际计息的融资余额计算。毛利计算器按完整收车成本计息，两者不同时应单独计算实际利息。') },
    ],
  },
  {
    slug: evSlug,
    coverImage: '/images/visuals/guide-ev-lineup.jpg',
    category: l('ตลาดรถไฟฟ้า', 'EV Market', '电动车市场'),
    cardSummary: l(
      'เทียบค่างวดรถไฟฟ้าแบรนด์จีนหกรุ่นภายใต้เงื่อนไขเดียวกัน',
      'Compare monthly installments for six Chinese-brand EVs on the same terms.',
      '在相同贷款条件下，对比六款中国品牌电动车的月供。',
    ),
    updatedAt,
    title: l('เปรียบเทียบค่างวดรถ EV จีน 6 รุ่นในไทย ปี 2026', '2026 Thailand Chinese EV Installment Comparison', '2026 泰国六款中国品牌电动车月供对比'),
    summary: l(
      'เทียบรถ EV จีน 6 รุ่นในไทยด้วยราคาอ้างอิงในเครื่องคำนวณ ดาวน์ 20% ผ่อน 72 เดือน ดอกเบี้ย Flat Rate 2.79% ต่อปี ไม่บวก VAT เพิ่มในค่างวด BYD ATTO 3 ราคา 699,900 บาท ผ่อนประมาณ 9,078 บาทต่อเดือน',
      'Compare six Chinese EVs in Thailand using the same reference prices and loan assumptions as the model calculators. The examples use 20% down, 72 months and a 2.79% annual flat rate, with no additional VAT on the installment. At ฿699,900, the BYD ATTO 3 comes to about ฿9,078 per month.',
      '按车型计算器的参考价对比泰国六款中国品牌电动车。预设首付 20%、72 期、年平息 2.79%，月供不另加 VAT。BYD ATTO 3 参考价 699,900 泰铢，月供约 9,078 泰铢。点击车型可按书面报价重算。',
    ),
    sections: [
      {
        heading: l('ค่างวดตามเงื่อนไขตั้งต้นของแต่ละรุ่น', 'Monthly payments at the model presets', '各车型预设条件下的月供'),
        blocks: [
          table(l('ราคาอ้างอิงและค่างวดโดยประมาณในไทย', 'Thailand reference prices and estimated installments', '泰国参考价与估算月供'), [
            l('รุ่นรถ', 'Model', '车型'),
            l('ราคาอ้างอิง (บาท)', 'Reference price (฿)', '参考价（泰铢）'),
            l('เงินดาวน์ (บาท)', 'Down payment (฿)', '首付（泰铢）'),
            l('ดาวน์', 'Down', '首付比例'),
            l('งวด (เดือน)', 'Term (months)', '期数（月）'),
            l('Flat Rate ต่อปี', 'Annual flat rate', '年平息'),
            l('การคิด VAT', 'VAT setting', 'VAT 设置'),
            l('ค่างวด (บาท)', 'Monthly payment (฿)', '月供（泰铢）'),
          ], evModels.map(({ model, quote }) => {
            const status = quote.input.includeVat7 ? 'included' : 'excluded';
            return [
              link(`/loan-calculator/${model.slug}`, model.name, model.name, model.name),
              quote.input.carPriceThb,
              quote.downPaymentThb,
              `${quote.input.downPaymentPct}%`,
              quote.input.termMonths,
              `${quote.input.annualFlatRatePct.toFixed(2)}%`,
              l(vatStatus.th[status], vatStatus.en[status], vatStatus.zh[status]),
              quote.monthlyInstallmentThb,
            ];
          })),
          paragraph(l('ตัวอย่าง ATTO 3 ดาวน์ 139,980 บาท เหลือยอดจัด 559,920 บาท ดอกเบี้ยรวม 93,731 บาท เมื่อแบ่งยอด 653,651 บาทเป็น 72 งวดและปัดเป็นบาทเต็ม จะได้ 9,078 บาทต่องวด', 'For the ATTO 3, ฿139,980 down leaves ฿559,920 financed. Add ฿93,731 in flat interest, divide the ฿653,651 subtotal by 72 and round to get ฿9,078 per month.', '以 ATTO 3 为例，首付 139,980 泰铢，融资本金为 559,920 泰铢。加上 93,731 泰铢平息，总额 653,651 泰铢除以 72 后取整，月供为 9,078 泰铢。')),
        ],
      },
      {
        heading: l('เทียบใบเสนอราคาจริงด้วยเงื่อนไขเดียวกัน', 'Compare written offers on equivalent terms', '按相同口径比较书面报价'),
        blocks: [
          steps(
            l('เปิดเครื่องคำนวณจากชื่อรุ่น เปลี่ยนราคารถตามรุ่นย่อยและส่วนลดที่อยู่ในใบเสนอราคา ราคาในตารางเป็นราคาอ้างอิงเพื่อคำนวณ', 'Open the calculator from the model name. Enter the quoted trim price after any discount. The table uses reference prices for the estimates.', '点击车型打开计算器，填入书面报价中对应配置的折后价。表内金额为估算所用的参考价。'),
            l('ใช้เงินดาวน์และจำนวนงวดเดียวกันเมื่อต้องการเทียบผลของราคาและดอกเบี้ย ยืนยันกับไฟแนนซ์ว่า VAT รวมอยู่แล้วหรือต้องบวกจากค่างวด', 'Use the same down payment and term when comparing effects from price and interest. Confirm whether VAT is already included or added to each installment.', '比较价格与利率的影响时，统一首付和期数。向金融机构确认报价已含 VAT，还是需在每期另加。'),
            l('บวกเงินดาวน์ ยอดผ่อนทั้งหมด และค่าใช้จ่ายบังคับ เช่น ค่าจดทะเบียนหรือประกันที่ไม่ได้รวมในยอดผ่อน เพื่อเทียบเงินจ่ายทั้งสัญญา', 'Add the down payment, all installments and required extras such as registration or insurance billed separately to compare total cash outlay.', '将首付、全部分期以及另计的登记费或保险等必付项目相加，比较整个合同的现金支出。'),
          ),
        ],
      },
    ],
    references: [vatReference],
    relatedTools: [loanTool],
    relatedGuides: [loanSlug, marginSlug],
    faqs: [
      { q: l('ทำไมค่างวดในใบเสนอราคาจริงอาจต่างจากตาราง?', 'Why might a written quote differ from this table?', '为什么实际报价可能与表格不同？'),
        a: l('รุ่นย่อย ส่วนลด เงินดาวน์ จำนวนงวด ดอกเบี้ย และวิธีคิด VAT อาจต่างกัน ให้กรอกตามใบเสนอราคาและขอตารางชำระเงินจริงจากไฟแนนซ์', 'Trim, discounts, deposit, term, rate and VAT treatment can differ. Enter the written terms and request the lender’s actual payment schedule.', '配置、折扣、首付、期数、利率和 VAT 处理方式都可能不同。按书面条款重新输入，并向金融机构索取实际还款表。') },
      { q: l('เปรียบเทียบแค่ค่างวดพอไหม?', 'Is the monthly installment enough to compare deals?', '只比较月供够吗？'),
        a: l('ให้เทียบยอดจ่ายรวมและขออัตราดอกเบี้ยที่แท้จริงด้วย การยืดจำนวนงวดอาจลดค่างวดแต่เพิ่มดอกเบี้ยรวมเมื่อยอดจัดและ Flat Rate คงเดิม', 'Compare total outlay and ask for the effective annual rate. A longer term can lower the installment while increasing total interest at the same principal and flat rate.', '还要比较总支出，并索取实际年利率。在本金和年平息相同的情况下，延长期数可能降低月供，却增加总利息。') },
    ],
  },
];

export function getGuideEntry(slug: string) {
  return guideEntries.find((entry) => entry.slug === slug);
}

export const guidesHubCopy = {
  th: {
    title: 'คู่มือธุรกิจโชว์รูมรถในไทย',
    description: 'คู่มือคำนวณค่างวดและค่าโอนรถ ทำตาม PDPA จัดการลีด LINE และวางราคาขายรถมือสอง พร้อมตัวอย่างและเครื่องมือคำนวณ',
    eyebrow: 'คู่มือธุรกิจโชว์รูมรถ',
    readGuide: 'อ่านคู่มือ',
    otherLangTitle: 'คู่มือภาษาอื่น',
    otherLangIntro: 'คู่มือเหล่านี้ยังไม่มีฉบับภาษาไทย ดูภาษาของบทความฉบับเต็มได้จากป้ายบนภาพ',
    originalLanguage: { th: 'ต้นฉบับภาษาไทย', en: 'ภาษาอังกฤษ · English', zh: 'ภาษาจีน · 简体中文' },
    backToHub: 'คู่มือทั้งหมด',
    breadcrumb: 'เส้นทางหน้า',
    summary: 'สรุปสั้น',
    updated: 'ปรับปรุงล่าสุด',
    sources: 'แหล่งข้อมูลทางการ',
    tools: 'เครื่องมือและหน้าที่เกี่ยวข้อง',
    related: 'คู่มือที่เกี่ยวข้อง',
    faq: 'คำถามที่พบบ่อย',
    ctaTitle: 'ลองดูขั้นตอนทำงานของโชว์รูม',
    ctaBody: 'ดูตัวอย่างการมอบหมายลีด ติดตามลูกค้า และนัดทดลองขับใน MCar Lead — ทดลองใช้ฟรี 30 วันไม่ต้องผูกบัตรเครดิต',
    ctaLabel: 'ดูตัวอย่างและทดลองฟรี 30 วัน',
  },
  en: {
    title: 'Practical Guides for Thai Car Dealerships',
    description: 'Worked guides to Thai car loans, DLT transfer fees, PDPA, LINE lead handoffs, used-car margins and EV installments, with calculators and official references.',
    eyebrow: 'Dealership guides',
    readGuide: 'Read guide',
    otherLangTitle: 'Guides in other languages',
    otherLangIntro: 'These guides are not yet available in English. Each label shows the language of the full article.',
    originalLanguage: { th: 'Thai Original · ภาษาไทย', en: 'English Original', zh: 'Chinese Original · 简体中文' },
    backToHub: 'All guides',
    breadcrumb: 'Breadcrumb',
    summary: 'At a glance',
    updated: 'Last updated',
    sources: 'Official sources',
    tools: 'Related tools and resources',
    related: 'Related guides',
    faq: 'Frequently asked questions',
    ctaTitle: 'See the showroom workflow',
    ctaBody: 'Preview how MCar Lead assigns leads, tracks follow-ups and schedules test drives — free 30-day showroom pilot, no card required.',
    ctaLabel: 'View live preview & 30-day free pilot',
  },
  zh: {
    title: '泰国车行实战指南',
    description: '查阅泰国车贷、过户费、PDPA、LINE 线索交接、二手车毛利与电动车月供的计算方法、实际算例和官方资料。',
    eyebrow: '泰国车行实战指南',
    readGuide: '阅读指南',
    otherLangTitle: '其他语言的指南',
    otherLangIntro: '以下指南暂未提供中文版。点击卡片可阅读原文，封面标签标明了正文语言。',
    originalLanguage: { th: '泰语原文 · ภาษาไทย', en: '英文原文 · English', zh: '中文原文 · 简体中文' },
    backToHub: '全部指南',
    breadcrumb: '面包屑导航',
    summary: '要点速览',
    updated: '最近更新',
    sources: '官方参考资料',
    tools: '相关工具与资料',
    related: '相关指南',
    faq: '常见问题',
    ctaTitle: '查看三语展厅工作流程',
    ctaBody: '预览 MCar Lead 如何分配购车线索、追踪跟进并安排试驾——支持 30 天免费独立门店试用，免信用卡。',
    ctaLabel: '查看实机预览与 30 天免费试用',
  },
};
