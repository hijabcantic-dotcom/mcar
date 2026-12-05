import type { Locale } from './types';

export type ThaiCarModel = {
  slug: string;
  name: string;
  brand: string;
  category: 'ev' | 'pickup' | 'sedan' | 'suv' | 'mpv';
  priceThb: number;
  downPaymentPct: number;
  termMonths: number;
  annualFlatRatePct: number;
  includeVat7: boolean;
  note: Record<Locale, string>;
};

type ModelSeed = [
  slug: string, name: string, brand: string, category: ThaiCarModel['category'], priceThb: number,
  th: string, en: string, zh: string,
];

// Illustrative Thai-market prices for comparing quotes. Used examples assume a financed retail purchase.
const newEnergy: ModelSeed[] = [
  ['byd-atto-3', 'BYD ATTO 3', 'BYD', 'ev', 699900,
    'เช็กว่าใบเสนอราคา ATTO 3 รวมเครื่องชาร์จบ้านและค่าติดตั้งหรือไม่',
    'Ask whether the ATTO 3 quote includes a home charger and standard installation.',
    '询价时确认 ATTO 3 是否包含家用充电桩及标准安装。'],
  ['byd-dolphin', 'BYD DOLPHIN', 'BYD', 'ev', 549900,
    'ขอใบเสนอราคาแยก Standard Range และ Extended Range ก่อนเทียบค่างวด',
    'Get separate Standard Range and Extended Range quotes before comparing installments.',
    '分别索取标准续航版和长续航版的报价，再对比分期月供。'],
  ['byd-seal', 'BYD SEAL', 'BYD', 'ev', 1099900,
    'เทียบเบี้ยประกันของรุ่นขับหลังกับรุ่น AWD ก่อนสรุปงบ',
    'Compare insurance premiums for the rear-wheel-drive and AWD SEAL trims before setting your budget.',
    '在确定预算前，对比后驱版与四驱版 SEAL 的保险费用。'],
  ['byd-sealion-6-dmi', 'BYD SEALION 6 DM-i', 'BYD', 'suv', 899900,
    'ขอราคาเงินสดและราคาโปรไฟแนนซ์ของรุ่น DM-i เดียวกันเพื่อเทียบยอดจ่ายรวม',
    'Request cash and promotional finance quotes for the same DM-i trim and compare the total payable.',
    '索取同一 DM-i 配置的现金价和金融优惠价，对比总支出。'],
  ['deepal-s07', 'DEEPAL S07', 'DEEPAL', 'ev', 1099000,
    'ระบุรุ่นย่อยและปีผลิต S07 ในใบเสนอราคา โดยเฉพาะรถสต็อก',
    'Ask the dealer to put the S07 trim and production year in writing, especially for stock vehicles.',
    '请经销商在报价中写明 S07 的配置和生产年份，尤其是库存车。'],
  ['deepal-s05', 'DEEPAL S05', 'DEEPAL', 'ev', 799000,
    'เลือก S05 รุ่น BEV หรือ REEV ให้ชัดก่อนขอราคาผ่อน',
    'Confirm whether the S05 quote is for the battery-electric or range-extended version.',
    '询价时先确认 S05 是纯电版还是增程版。'],
  ['deepal-l07', 'DEEPAL L07', 'DEEPAL', 'ev', 1079000,
    'ให้โชว์รูมแยกส่วนลด ค่าจดทะเบียน และประกันปีแรกในใบเสนอราคา L07',
    'Ask for the L07 discount, registration and first-year insurance as separate quote lines.',
    '请门店在 L07 报价中分列折扣、上牌费用和首年保险。'],
  ['gwm-ora-good-cat', 'GWM ORA Good Cat', 'GWM', 'ev', 599000,
    'ถ้าเป็นรถสต็อก ให้เช็กเดือนผลิตและวันเริ่มรับประกันแบตเตอรี่',
    'For stock cars, confirm the production month and when the battery warranty starts.',
    '如选购库存车，请核对生产月份和动力电池保修起始日期。'],
  ['gwm-haval-h6', 'GWM HAVAL H6', 'GWM', 'suv', 1099000,
    'แยกใบเสนอราคา H6 รุ่น HEV และ PHEV เพราะราคาและเงื่อนไขไฟแนนซ์อาจต่างกัน',
    'Compare separate H6 HEV and PHEV quotes because price and financing terms can differ.',
    '分别比较 H6 油电混动版和插混版的报价，两者价格和贷款条件可能不同。'],
  ['gwm-tank-300', 'GWM TANK 300', 'GWM', 'suv', 1499000,
    'ตรวจว่าราคาเป็นของรุ่นและเครื่องยนต์ที่ต้องการ แล้วขอแยกราคาชุดแต่ง',
    'Confirm the TANK 300 trim and powertrain, and have accessories priced separately.',
    '核对 TANK 300 的配置和动力版本，并要求单列加装件价格。'],
  ['mg4-electric', 'MG4 Electric', 'MG', 'ev', 669900,
    'ตรวจขนาดแบตเตอรี่และรุ่นย่อย MG4 ให้ตรงกันก่อนเทียบโปรดอกเบี้ย',
    'Match the MG4 trim and battery size before comparing promotional finance rates.',
    '对比 MG4 的优惠利率时，请确保车型配置和电池容量一致。'],
  ['mg-zs-ev', 'MG ZS EV', 'MG', 'ev', 899900,
    'หากเป็นรถโชว์หรือรถทดลองขับ ให้ขอเลขไมล์และวันเริ่มรับประกันก่อนจอง',
    'For an ex-display or demonstration ZS EV, check mileage and the warranty start date before reserving.',
    '如购买展车或试驾车，预订前核对里程和保修起始日期。'],
  ['aion-y-plus', 'AION Y Plus', 'AION', 'ev', 769900,
    'ตรวจรุ่นแบตเตอรี่ของ Y Plus และขอเงื่อนไขรับประกันเป็นลายลักษณ์อักษร',
    'Check which Y Plus battery is quoted and get the warranty terms in writing.',
    '核对 Y Plus 的电池版本，并索取书面保修条款。'],
  ['neta-v-ii', 'NETA V-II', 'NETA', 'ev', 459000,
    'ก่อนวางมัดจำ ให้ยืนยันศูนย์บริการที่ดูแลรถคันนี้และเงื่อนไขรับประกันที่ใช้ได้',
    'Before paying a deposit, confirm which service center will support this car and what warranty applies.',
    '付订金前，确认可为该车提供售后的服务网点和适用保修条款。'],
  ['omoda-c5-ev', 'OMODA C5 EV', 'OMODA', 'ev', 649000,
    'ขอให้แยกค่าอุปกรณ์ชาร์จและระบุวันส่งมอบ C5 EV ในใบเสนอราคา',
    'Ask the dealer to itemize charging equipment and include the C5 EV delivery date in the quote.',
    '请经销商在 C5 EV 报价中单列充电设备并注明交车日期。'],
];

const used: ModelSeed[] = [
  ['toyota-hilux-revo', 'Toyota Hilux Revo', 'Toyota', 'pickup', 529000,
    'เทียบราคาตามแบบหัวเก๋ง ระบบขับเคลื่อน และประวัติใช้งานบรรทุก',
    'Compare Revo prices by cab style, drivetrain and prior load-carrying use.',
    '对比 Hilux Revo 时，核对驾驶室形式、驱动方式和既往载货用途。'],
  ['toyota-yaris-ativ', 'Toyota Yaris Ativ', 'Toyota', 'sedan', 429000,
    'ขอปีจดทะเบียนและรุ่นย่อย Ativ เพื่อเช็กวงเงินจัดก่อนวางมัดจำ',
    'Ask for the Ativ registration year and trim so the lender can estimate the finance amount before you pay a deposit.',
    '付订金前，提供 Ativ 的登记年份和配置，请贷款方预估可贷额度。'],
  ['toyota-yaris', 'Toyota Yaris', 'Toyota', 'sedan', 359000,
    'เช็กปีและรุ่นย่อยของ Yaris แฮทช์แบ็ก แล้วเทียบกับรถเลขไมล์ใกล้กัน',
    'Check the Yaris hatchback model year and trim, then compare listings with similar mileage.',
    '核对 Yaris 两厢版的年份和配置，再对比里程相近的车辆。'],
  ['toyota-corolla-cross', 'Toyota Corolla Cross', 'Toyota', 'suv', 679000,
    'ถ้าเป็น Corolla Cross Hybrid ให้ขอประวัติตรวจแบตเตอรี่และระยะรับประกันที่เหลือ',
    'For a Corolla Cross Hybrid, ask for battery inspection records and the remaining warranty.',
    '选购 Corolla Cross 混动版时，索取电池检测记录并确认剩余保修。'],
  ['toyota-fortuner', 'Toyota Fortuner', 'Toyota', 'suv', 879000,
    'เทียบ Fortuner ตามรุ่นเครื่องยนต์และระบบขับเคลื่อน พร้อมดูประวัติเข้าศูนย์',
    'Compare Fortuners with the same engine and drivetrain, and review their service records.',
    '对比发动机和驱动形式相同的 Fortuner，并查看保养记录。'],
  ['toyota-camry', 'Toyota Camry', 'Toyota', 'sedan', 729000,
    'เช็กรุ่นเบนซินหรือไฮบริดและประวัติเข้าศูนย์ก่อนใช้ราคา Camry เทียบไฟแนนซ์',
    'Confirm whether the Camry is petrol or hybrid and check its service record before comparing financed prices.',
    '比较贷款报价前，确认 Camry 是燃油版还是混动版，并核对保养记录。'],
  ['honda-city', 'Honda City', 'Honda', 'sedan', 419000,
    'แยกราคา City รุ่น Turbo กับ e:HEV และขอใบประเมินวงเงินตามรถจริง',
    'Compare City Turbo and e:HEV listings separately and request a valuation for the actual car.',
    '分别比较 City Turbo 和 e:HEV 的车源，并请贷款方按实际车辆估值。'],
  ['honda-civic', 'Honda Civic', 'Honda', 'sedan', 699000,
    'ตรวจประวัติการดัดแปลงและขอเทียบราคากับ Civic รุ่นปีเดียวกัน',
    'Check for modifications and compare with Civics from the same model year.',
    '核查改装记录，并与同款年份的 Civic 对比价格。'],
  ['honda-hr-v', 'Honda HR-V', 'Honda', 'suv', 659000,
    'เช็กว่าเป็น HR-V รุ่นเบนซินหรือ e:HEV และขอประวัติบำรุงรักษา',
    'Confirm whether the HR-V is a petrol or e:HEV model and ask for maintenance records.',
    '确认 HR-V 是燃油版还是 e:HEV，并索取维护记录。'],
  ['honda-cr-v', 'Honda CR-V', 'Honda', 'suv', 749000,
    'เทียบ CR-V รุ่นขับสองล้อกับ AWD แยกกัน และตรวจจำนวนที่นั่งของรถคันจริง',
    'Compare two-wheel-drive and AWD CR-V listings separately and verify the seat count.',
    '分开比较两驱和四驱 CR-V 车源，并确认实车座位数。'],
  ['isuzu-d-max', 'Isuzu D-Max', 'Isuzu', 'pickup', 489000,
    'เช็กแบบหัวเก๋ง เครื่องยนต์ และร่องรอยบรรทุกหนักก่อนต่อรองราคา D-Max',
    'Check the D-Max cab style, engine and signs of heavy use before negotiating.',
    '议价前确认 D-Max 的驾驶室形式和发动机，并检查重载痕迹。'],
  ['isuzu-mu-x', 'Isuzu MU-X', 'Isuzu', 'suv', 829000,
    'ตรวจปีรุ่นและเครื่องยนต์ของ MU-X และขอรายการบำรุงรักษาดีเซลล่าสุด',
    'Check the MU-X model year and engine, and ask for the latest diesel maintenance record.',
    '核对 MU-X 的车型年份和发动机，并索取最近的柴油动力系统保养记录。'],
  ['ford-ranger', 'Ford Ranger', 'Ford', 'pickup', 569000,
    'เช็กประวัติบำรุงรักษาเกียร์และระบบขับเคลื่อนของ Ranger ก่อนขอวงเงินจัด',
    'Review Ranger transmission and drivetrain service records before requesting a valuation.',
    '申请贷款估值前，查看 Ranger 的变速箱和驱动系统保养记录。'],
  ['nissan-almera', 'Nissan Almera', 'Nissan', 'sedan', 329000,
    'ตรวจประวัติเปลี่ยนน้ำมันเกียร์ CVT และเทียบ Almera ปีเดียวกัน',
    'Check CVT fluid service history and compare Almeras from the same model year.',
    '查看 CVT 变速箱油更换记录，并对比同款年份的 Almera。'],
  ['mitsubishi-xpander', 'Mitsubishi Xpander', 'Mitsubishi', 'mpv', 479000,
    'เทียบ Xpander กับรุ่น Cross แยกกัน และเช็กสภาพเบาะแถวสามก่อนตกลงราคา',
    'Compare Xpander and Xpander Cross listings separately and inspect the third-row seats before agreeing to a price.',
    '分开比较 Xpander 与 Xpander Cross 的价格，并在议价前检查第三排座椅。'],
];

function makeModel([slug, name, brand, category, priceThb, th, en, zh]: ModelSeed, isUsed: boolean): ThaiCarModel {
  return {
    slug, name, brand, category, priceThb,
    downPaymentPct: isUsed ? 15 : 20,
    termMonths: isUsed ? 60 : 72,
    annualFlatRatePct: isUsed ? 4.5 : 2.79,
    includeVat7: isUsed,
    note: { th, en, zh },
  };
}

export const thaiCarModels: readonly ThaiCarModel[] = [
  ...newEnergy.map((model) => makeModel(model, false)),
  ...used.map((model) => makeModel(model, true)),
];

const modelsBySlug = new Map(thaiCarModels.map((model) => [model.slug, model]));

export function getThaiCarModel(slug: string) {
  return modelsBySlug.get(slug);
}

export function relatedThaiCarModels(slug: string, limit = 6) {
  const model = getThaiCarModel(slug);
  if (!model) return [];

  const rank = (candidate: ThaiCarModel) =>
    Number(candidate.category === model.category) * 2 + Number(candidate.brand === model.brand);
  return thaiCarModels
    .filter((candidate) => candidate.slug !== slug)
    .sort((a, b) => rank(b) - rank(a) || Math.abs(a.priceThb - model.priceThb) - Math.abs(b.priceThb - model.priceThb))
    .slice(0, Math.max(0, limit));
}
