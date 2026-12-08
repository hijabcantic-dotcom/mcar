# Thai Car Loan & VAT Calculator

Estimate Thai vehicle hire-purchase installments and used-car transfer fees in Node.js. This MIT-licensed ES module has no dependencies. All amounts are in THB.

**Free online tools** · [Loan & PNG quote calculator](https://mechanichead.com/loan-calculator) · [BYD ATTO 3 calculator](https://mechanichead.com/loan-calculator/byd-atto-3) · [Transfer fees](https://mechanichead.com/transfer-fee-calculator) · [Dealer margin](https://mechanichead.com/margin-calculator) · [LINE follow-up scripts](https://mechanichead.com/script-templates) · [MCar Lead 30-day pilot](https://mechanichead.com/pilot#preview)

## Run locally

With Node.js 18 or later, put these files in a folder and run `npm test` from that folder. For a local copy, import from `./index.mjs`. Once published to a registry, consumers can install it by name and import from `thai-car-loan-vat-calculator`.

```js
import { calculateThaiCarLoan, calculateThaiTransferFee } from './index.mjs';

const loan = calculateThaiCarLoan({
  carPriceThb: 359000,
  downPaymentPct: 15,
  termMonths: 60,
  annualFlatRatePct: 4.5,
  includeVat7: true,
});
console.log(loan.monthlyInstallmentThb); // 6666

const transfer = calculateThaiTransferFee({
  appraisedValueThb: 450000,
  includeInspection: true,
  includePlateChange: false,
  serviceFeeThb: 0,
});
console.log(transfer.totalThb); // 2405
```

The loan uses flat interest on original principal over the term, with optional 7% VAT on the rounded base installment. Installments and VAT are rounded to whole baht. The installment total excludes the down payment. The transfer estimator uses 5 THB application, 100 THB transfer, an estimated stamp charge of 5 THB per started 1,000 THB of appraised value, and optional inspection, plates and service charges. Confirm the actual tax and amount with the lender or registration office. The stamped-receipt schedule uses 1 THB per started 200 THB when it applies. [Thai Revenue Department stamp duty schedule](https://rd.go.th/english/37773.html)

The [Excel lead and test-drive CSV](templates/thai-dealer-lead-tracker.csv) includes English, Thai and Chinese headers and a sample row. Open it as UTF-8 with comma delimiters, delete the sample row, and keep customer data in a restricted copy.

## ภาษาไทย

ใช้ `calculateThaiCarLoan` คำนวณค่างวดเช่าซื้อแบบ Flat Rate จากราคารถ เงินดาวน์ ระยะผ่อน ดอกเบี้ย และ VAT 7% ที่เลือกได้ ยอดรวมค่างวดยังไม่รวมเงินดาวน์ ใช้ `calculateThaiTransferFee` ประมาณค่าโอนจากราคาประเมินและค่าใช้จ่ายที่เลือก ตรวจยอดจริงกับไฟแนนซ์หรือสำนักงานขนส่งก่อนเสนอราคา รัน `npm test` ด้วย Node.js 18 ขึ้นไป เปิดไฟล์ CSV ด้วย Excel แบบ UTF-8 และลบแถวตัวอย่างก่อนใช้งาน

[คำนวณค่างวด](https://mechanichead.com/loan-calculator) · [ค่าโอน](https://mechanichead.com/transfer-fee-calculator) · [กำไรต่อคัน](https://mechanichead.com/margin-calculator) · [เทมเพลตข้อความ LINE](https://mechanichead.com/script-templates) · [ทดลองใช้ MCar Lead ฟรี 30 วัน](https://mechanichead.com/pilot#preview)

## 简体中文

用 `calculateThaiCarLoan` 输入车价、首付、期数和平息，按合同口径选择是否另算 7% VAT。分期总额未计入首付。用 `calculateThaiTransferFee` 按评估价预估过户支出，并按需计入验车、换牌和代办费。正式金额以金融机构或车管所为准。Node.js 18 及以上运行 `npm test`。在 Excel 以 UTF-8 打开 CSV 后，删除样例行即可登记线索和试驾。

[分期与报价图](https://mechanichead.com/loan-calculator?lang=zh) · [过户费](https://mechanichead.com/transfer-fee-calculator?lang=zh) · [毛利计算](https://mechanichead.com/margin-calculator?lang=zh) · [LINE 跟进话术](https://mechanichead.com/script-templates?lang=zh) · [MCar Lead 30 天免费试用](https://mechanichead.com/pilot?lang=zh#preview)
