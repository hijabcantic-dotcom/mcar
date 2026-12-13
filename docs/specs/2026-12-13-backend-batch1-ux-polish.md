# MCar Lead — Backend UX & Data Loop Polish (Batch 1) Spec

- **Date**: 2026-12-13
- **Status**: Approved by Founder
- **Scope**: Backend `/app` (Manager + Sales + Preview) — high-impact daily UX & data loop improvements while preserving all existing Billing/CPL data models and test contracts.

---

## 1. Deliverables

### 1.1 Enrich Default Sample Dataset (`lib/business.ts` `seedState`)
Preserve ALL 12 leads (`LD-1001`..`LD-1012`), their exact `id`, `stage`, `owner`, `source`, `quality`, `billing`, `price`, `acceptedAt`, `firstAttemptAt`, `contactedAt`, and all 3 appointments (`AP-01`..`AP-03`) so zero existing test assertions break (`tests/workspace-upgrade.test.cjs`, `tests/mobile-workflow.test.cjs`, `tests/pilot-api.test.cjs`, `tests/commercial-api.test.cjs`).
Enrich non-breaking UX fields so managers & salespeople immediately see live AI summaries, Thai coaching tips, daily ring progress, and quick LINE/phone actions right after resetting sample data:
- **`LD-1011` (`Mint` / `มิ้นท์`, `mali`, `contacted`)**:
  - `nextFollowUpAt: now - 15 * 60000` (so Mali always has an active item in `待处理` & the daily ring banner, and Manager Daily Brief has a real overdue item)
  - `nextTask: 'ส่งตารางผ่อน BYD SEALION 7 และยืนยันวันนัดดูรถ'`
  - `contactKind: 'line'`, `contact: 'mint.sealion'`, `contacts: [{ kind: 'line', value: 'mint.sealion' }]`
  - Prepend a `follow` activity (`at: createdAt + 240000`, `actor: 'Mali'`, `values: { method: 'line', result: 'connected' }`, `note: 'ลูกค้าสนใจ BYD SEALION 7 สีขาว อยากเปรียบเทียบเงินดาวน์ 15% กับ 20% และขอเช็กเวลาทดลองขับเสาร์นี้'`)
- **`LD-1004` (`Suda` / `สุดา`, `mali`, `contacted`)**:
  - Keep `contact: 'SAMPLE-004'` and omit `contactKind`/`contacts` untouched for full compatibility with `workspace-upgrade.test.cjs`.
  - Prepend a `follow` activity (`at: createdAt + 240000`, `actor: 'Mali'`, `values: { method: 'line', result: 'connected' }`, `note: 'ลูกค้าสอบถาม BYD DOLPHIN รุ่น Standard Range ใช้ขับไปทำงานในกรุงเทพฯ กังวลเรื่องจุดชาร์จที่คอนโดและค่างวดต่อเดือน'`)
- **`LD-1005` (`Ploy` / `พลอย`, `mali`, `scheduled`, `AP-01`)**:
  - `contactKind: 'phone'`, `contact: '081-555-0105'`, `contacts: [{ kind: 'phone', value: '081-555-0105' }, { kind: 'line', value: 'ploy.ev' }]`
  - Prepend a `follow` activity (`at: createdAt + 240000`, `actor: 'Mali'`, `values: { method: 'phone', result: 'connected' }`, `note: 'ยืนยันนัดทดลองขับ DEEPAL S05 วันนี้ ลูกค้าจะพาครอบครัวมาดูพื้นที่เบาะหลังและเทียบราคากับรถน้ำมันคันเดิม'`)
- **`LD-1006` (`Anan` / `อนันต์`, `arun`, `scheduled`, `AP-02`)**:
  - `contactKind: 'line'`, `contact: 'anan.auto'`, `contacts: [{ kind: 'line', value: 'anan.auto' }]`
  - Prepend a `follow` activity (`at: createdAt + 240000`, `actor: 'Arun'`, `values: { method: 'line', result: 'connected' }`, `note: 'ลูกค้าจองเวลาทดลองขับ BYD ATTO 3 ช่วงบ่าย สอบถามสีรถพร้อมส่งมอบภายในเดือนนี้'`)
- **`LD-1007` (`Chai` / `ชัย`, `arun`, `tested`, `AP-03`)**:
  - Prepend a `follow` activity (`at: createdAt + 240000`, `actor: 'Arun'`, `values: { method: 'visit', result: 'connected' }`, `note: 'ทดลองขับ BYD SEALION 7 แล้วชอบอัตราเร่ง แต่ยังรอปรึกษาเรื่องเทิร์นรถคันเก่าและขอโปรโมชันประกันชั้น 1'`)

### 1.2 Mount LINE OA Webhook Settings in Manager Settings (`app/crm.tsx`)
- Mount `<LinePanel lang={lang} onError={error} />` inside `settingsPage()` inside a clean collapsible `<details>` block (`summary = lineCopy[lang].title`), lazy-mounted only once expanded (`onToggle`) so `/api/line/settings` is not fetched until opened.
- Ensure `.system-settings > details` renders `LinePanel` cleanly with Apple HIG spacing on desktop and mobile.

### 1.3 One-Click "Copy LINE ID" in Contact Actions & Manager Drawer (`app/crm.tsx`, `lib/mobile-copy.ts`, `app/workspace-upgrade.css`)
- Add trilingual copy in `lib/mobile-copy.ts`:
  - `copyLine`: `zh: '复制 LINE ID'`, `en: 'Copy LINE ID'`, `th: 'คัดลอก LINE ID'`
  - `lineCopied`: `zh: '已复制 LINE ID'`, `en: 'LINE ID copied'`, `th: 'คัดลอก LINE ID แล้ว'`
- Extend `contactActions(l: Lead)`:
  - Include `phone` (`tel:`), `email` (`mailto:`), and `line` (button with `Copy` icon copying `c.value` and firing `notify(mobileCopy[lang].lineCopied)` or `notify('error.copyFailed')`).
  - Keep read-only preview (`viewer.isTest`) disabled with `title={u.noWrite}` consistently alongside phone/email.
- Render `contactActions(selectedLead)` inside `managerDetail()` right below `.detail-manager-actions` so managers can call, email, or copy LINE IDs directly from the drawer.

### 1.4 Sales Quick "+ New Customer" Entry & Warm "All Clear" Empty State (`app/crm.tsx`, `lib/mobile-copy.ts`, `app/workspace-upgrade.css`)
- In `salesPage()` work view:
  - Combine `.sales-search` and a compact `+ {u.newCustomer}` button (`.sales-quick-add`, `disabled={salesDisabled}`, `title={readOnlyTitle || u.newCustomer}`) into a responsive `.sales-toolbar` row.
  - Clicking opens `open('capture')` (`<CustomerCapture ... />`).
  - Fix `dialog()` `modal.kind === 'capture'` `onComplete`: when `!manager`, navigate to `goSalesTab('all')` + `salesLeadDetails(id)` if a lead was created, or `goSalesTab('intake')` if saved to review.
- When `mobileTab === 'todo' && !salesSearch.trim() && !visible.length && lists.active.length > 0`:
  - Render warm all-clear message `mobileCopy[lang].todoAllClear` (`zh: '今日待办已清零'`, `en: 'All caught up for today.'`, `th: 'เคลียร์งานที่ต้องทำวันนี้ครบแล้ว'`) + soft button `mobileCopy[lang].viewActiveLeads.replace('{n}', String(lists.active.length))` (`zh: '查看进行中的 {n} 位客户'`, `en: 'View {n} active leads'`, `th: 'ดูลูกค้าที่กำลังติดตาม {n} ราย'`) navigating to `goSalesTab('active')`.

### 1.5 Clean Remaining Manager i18n & Copy Loose Ends (`app/recruitment-panel.tsx`, `app/crm.tsx`, `lib/dealer-copy.ts`)
- `app/recruitment-panel.tsx`: remove hardcoded `ICT` in `zh` and `th` (`{formatter.format(a.created_at)}{locale === 'en' ? ' ICT' : ''}`).
- `app/crm.tsx`: add `actorLabel(actor: string)` helper that maps known employee names (`Mali` -> `มะลิ`, `Arun` -> `อรุณ` in `th`) across `historyBlock`, `auditPage`, and `correctStatus`.
- `lib/dealer-copy.ts`: tighten verbose `waiting` copy (`zh: '等待首联'`, `en: 'Awaiting first contact'`, `th: 'รอติดต่อครั้งแรก'`).

---

## 2. Verification
- `npx tsc --noEmit`
- `node --test tests/ai-copilot.test.cjs tests/gamification.test.cjs tests/week1-growth.test.cjs tests/sales-view-ux.test.cjs tests/recruitment.test.cjs`
- `node tests/mobile-workflow.test.cjs && node tests/workspace-upgrade.test.cjs`
- Add focused tests in `tests/sales-view-ux.test.cjs` verifying:
  - Enriched `seedState(now)` gives Mali 1 due lead in `salesLeadTabs().todo` (`LD-1011`), realistic Thai follow notes on `LD-1004`/`1005`/`1006`/`1007`/`1011`, LINE contacts on `LD-1005`/`1006`/`1011`, while keeping `LD-1001..1012` stages/owners/queues intact.
  - New trilingual copy keys (`copyLine`, `lineCopied`, `todoAllClear`, `viewActiveLeads`, concise `waiting`) exist across `th`/`en`/`zh`.
- Post-deploy live browser check on `https://mechanichead.com/app` (`zh` & `th`, Desktop 1440px & Mobile 390px).
