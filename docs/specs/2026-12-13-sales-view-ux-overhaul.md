# MCar Lead — Sales View, Manager Preview & Interactive Demo UX Overhaul Spec

- **Date**: 2026-12-13
- **Status**: Approved by Founder for implementation
- **Scope**:
  1. **Backend Salesperson Workspace (`/app` sales role)**
  2. **Backend Manager Read-Only Sales Preview (`/app` `viewer.isTest === true`)**
  3. **Public Interactive Demo Sales View (`/demo` -> `Sales mobile view` & shared localization/alignment)**
- **Design System**: Apple HIG (`https://vibe-hub.org/style-apple`) — solid `#ffffff` cards + `1px` crisp borders (`var(--line)`), thin glass only on sticky nav/overlays, `≥12px` minimum text, `≥44px` mobile touch targets, `Noto Sans Thai` + `line-height: 1.65` in `:lang(th)`, smooth `160–180ms` hover/active transitions.

---

## 1. Objectives & User Problems Solved

1. **Fix Trilingual Inconsistency & Thai Overflow**
   - Eliminate untranslated English salesperson names (`viewer.name` -> localized `employeeName(viewer.employeeId)` across `/app`, preview bar, daily ring banner, PNG export, and `/demo`).
   - Clarify the boundary between **UI language** and **AI customer reply language** (`发给客户` / `Customer language` / `ภาษาที่ส่งลูกค้า`) so `zh`/`en` users never mistake Thai LINE drafts for broken i18n.
   - Remove hardcoded English `ICT` suffixes from `zh`/`th` rendered timestamps (keep `Thailand time` / `泰国时间` / `เวลาไทย` on datetime inputs only).
   - Shorten overly long Thai labels that caused 3–4 line wrapping (`active`: `กำลังติดตาม`, `toHandle`: `ต้องทำ`, `intake.pending`: `รอตรวจสอบ`).

2. **Declutter Above-the-Fold Mobile Hierarchy & Eliminate 4-Layer Stacking**
   - Remove the redundant `.phone-metrics` 3-card block and standalone `.sales-subbar` row that pushed the first lead ~520px below the top on 390×844 mobile.
   - Show the compact localized salesperson header + `SalesDailyRingBanner` **only on the primary `work` (`待办`) view**, never on `drive` (`日程`) or `intake` (`咨询`).
   - Consolidate the 4 overlapping lead sub-tabs (`todo` / `due` / `active` / `all`) into **3 clear, non-overlapping tabs with live count badges**:
     - `todo`: **待处理 / To do / ต้องทำ** — open unaccepted leads + open leads without first contact + any follow-up due today or earlier (`thaiDay(nextFollowUpAt) <= thaiDay(now)`).
     - `active`: **进行中 / Active / กำลังติดตาม** — `leadMatchesFilter(l, 'active', now)`.
     - `all`: **全部 / All / ทั้งหมด** — all leads assigned to this salesperson.
   - Add live count badge to the `日程` (`drive`) segment button in `.sales-main-nav` when `todayActive.filter(openAppointment).length > 0` (or `todayActive.length > 0`).

3. **Reorder Lead Detail Around Real Sales Workflow**
   - Sticky compact `.phone-header`:
     - Row 1: `← 返回` on left; `stagePill` + compact `编辑资料` button (`Pencil` icon, disabled with `title={u.noWrite}` when `viewer.isTest`) on right.
     - Row 2: customer name (`<h2>`) + vehicle model subtitle (`<p>`). Move internal ID `LD-xxxx` out of header/list cards and into the `详情` KV card below.
   - `.phone-detail` uses `display: flex; flex-direction: column; gap: 14px;` so every block has crisp breathing room and zero flush collisions.
   - Vertical order inside `.phone-detail`:
     1. Read-only notice banner (only when `viewer.isTest`).
     2. **Primary Action Card (`.sales-action-card`)**:
        - Unaccepted lead (`!lead.acceptedAt`): full-width blue primary CTA **确认接单** (`acceptLead`).
        - Accepted actionable lead (`lead.acceptedAt && canFollow(lead)`):
          - Primary full-width CTA: **记录跟进** (or **交付后跟进** when `stage === 'delivered'`).
          - Secondary stage-action row (`.sales-stage-actions`): only the 1–2 valid next-step actions for the current stage (`预约试驾` / `查看试驾` / `到店签到` / `试驾完成` / `更正签到` / `记录下订` / `记录交付`) — never orphan grid gaps.
          - Contact row (`.contact-actions`): `拨打电话` / `发送邮件` (rendered as disabled buttons in `viewer.isTest` so managers see the exact 1:1 layout).
        - In `viewer.isTest`, **render the exact same action card structure with buttons `disabled` and `title={u.noWrite}`** instead of hiding them into an empty void.
     3. **AI Follow-up Draft Card (`LeadDraftPanel`)** (open leads when `session.aiEnabled`):
        - Visible inline label before language `<select>`: `发给客户` / `Customer language` / `ภาษาที่ส่งลูกค้า`.
        - When `viewer.isTest`, omit `useAsFollow` (manager preview can still test generating/copying drafts).
        - When `!viewer.isTest && !lead.acceptedAt`, disable `useAsFollow` and show a clear subtle hint (`acceptToFillHint`: e.g. `确认接单后可一键填入跟进记录`).
     4. **Next Follow-up Summary (`followSummary`)** (if present).
     5. **Customer Details (`info`)** — includes `线索编号` / `Lead ID` / `รหัสลูกค้า` (`l.id`) as a clean KV row.
     6. **Follow-up History (`historyBlock`)**.
     7. **Low-emphasis Danger Zone (`.sales-danger-zone`)** (only for open accepted leads): isolated subtle card/row with red danger button **记录失单** (`disabled` when `viewer.isTest`), completely separated from primary actions.

4. **Clean Up Lead List Cards & Upgrade Desktop Shell**
   - `.phone-lead` cards show a crisp 3-row scannable layout:
     - Row 1: Customer name (`<h3>`) + `stagePill`
     - Row 2: Vehicle (`Car` icon + `model`) + Source dot (`sourceLabel`)
     - Row 3 (conditional): Urgent due pill / follow-up time or `nextTask` summary + `ArrowRight`
     - No noisy `LD-xxxx` line on list cards (keep `data-testid={'mobile-' + l.id}` untouched).
   - Desktop `.sales-live` shell:
     - Full-width sticky `.sales-live-top` (glass) and full-width `.trial-bar` (when `viewer.isTest`), each containing an inner wrapper aligned to `max-width: 760px; margin: 0 auto;`.
     - Remove rigid `max-width: 680px; border-inline: 1px solid var(--line)` strip from `.sales-live`; center `.phone-screen` cleanly at `max-width: 760px; margin: 0 auto;`.
     - Add a lightweight Refresh icon button (`RefreshCw`) to `.sales-live-top`.

5. **Align Public Interactive Demo (`/demo`) with Redesigned Sales UX**
   - Align `.demo-shell` track with site-wide public standard (`max-width: var(--site-max, 1180px); padding-inline: var(--site-gutter, clamp(20px, 4vw, 40px))`).
   - Localize salesperson names (`Mali`/`Arun`/`Somchai` -> `มะลิ`/`อรุณ`/`สมชาย` in `th`) and default sample lead display names in `th` (`sample-1`..`sample-5` -> `นรินทร์ พ.`, `พิม ส.`, `กัญญา ท.`, `วิชัย ก.`, `สุดา ร.`) via display helpers in `lib/demo-copy.ts` without breaking `lib/demo-state.ts` data contracts or `tests/week1-growth.test.cjs`.
   - Upgrade `/demo` Sales mobile view (`!manager`):
     - Mirror the `/app` 3-tab filter bar with live counts: **待处理 (N)** / **进行中 (N)** / **全部 (N)** (`To do` / `Active` / `All`, `ต้องทำ` / `กำลังติดตาม` / `ทั้งหมด`).
     - Match stage labels cleanly with `/app` (distinguishing unaccepted `assigned` as `待接单` / `Awaiting acceptance` / `รอรับงาน` vs accepted `assigned` as `跟进中` / `Following up` / `กำลังติดตาม`).
     - Clean card spacing and clear action hierarchy (unaccepted card leads with full-width primary `确认接单`; accepted card cleanly groups primary progression CTA + collapsible/structured follow-up & test-drive forms).
     - Keep desktop `.demo-sales` centered cleanly (`max-width: 680px`) with crisp Apple HIG cards and controls.

---

## 2. File Ownership & Constraints

### Files to Modify
- `app/crm.tsx`
- `app/ai-copilot.tsx`
- `app/gamification-panel.tsx`
- `app/intake-panel.tsx` (minor: keep `.intake-sales` heading compact inside sales shell)
- `app/globals.css`
- `app/workspace-upgrade.css`
- `app/intake.css` (minor `.intake-sales` spacing polish)
- `app/demo/demo-screen.tsx`
- `app/demo/demo.css`
- `lib/i18n.ts`
- `lib/mobile-copy.ts`
- `lib/workspace-copy.ts`
- `lib/ai-copy.ts`
- `lib/intake-copy.ts`
- `lib/demo-copy.ts`
- `tests/` (add/update focused tests covering the new sales tab logic & demo localization without breaking existing tests)

### Non-Negotiable Constraints
1. Preserve all `data-testid` attributes (`mobile-${l.id}`, `appointment-${l.id}`, `lead-${l.id}`, `ledger-${l.id}`, `bill-total`).
2. Do NOT alter `lib/demo-state.ts` data structures, `DEMO_STORAGE_KEY`, or `demoCopy[lang].title` / `demoCopy[lang].intro` (asserted by `tests/week1-growth.test.cjs`).
3. Do NOT alter `lib/gamification.ts` scoring rules or `tests/gamification.test.cjs` contracts.
4. Keep every control `≥44px` tap target on mobile (`max-width: 600px`), `≥12px` minimum font size everywhere, solid `#ffffff` cards + `1px` crisp borders, zero AI copywriting clichés, and zero horizontal overflow at `390px` and `1440px`.
5. Keep `SalesDailyRingBanner` `onNavigateTab` compatible: clicking `taskAccept` or `taskFollow` navigates to `'todo'`, clicking `taskDrive` navigates to `'drive'`.

---

## 3. Acceptance & Verification Checklist

1. `npx tsc --noEmit` exits 0 with zero errors.
2. Full local test suite (`tests/*.test.cjs`, excluding any live-server tests that need extra ports unless runnable cleanly) passes 100%, including `tests/ai-copilot.test.cjs`, `tests/gamification.test.cjs`, `tests/mobile-workflow.test.cjs`, `tests/workspace-upgrade.test.cjs`, `tests/week1-growth.test.cjs`, `tests/recruitment.test.cjs`.
3. `npm run build` succeeds cleanly.
4. Post-Codex Antigravity review covers:
   - **样式 (Styling)**: Desktop 1440px & Mobile 390px alignment, full-width sticky header, spacing in `.phone-detail`, Thai 1.65 line-height, zero text clipping/wrapping bugs.
   - **文案 (Copywriting)**: `zh` / `en` / `th` consistency across `/app` (sales + manager preview) and `/demo`, localized names, zero hardcoded `ICT` in `zh`/`th`, clear AI customer-language label.
   - **逻辑 (Logic)**: Tab filtering & counts (`todo` includes unaccepted + uncontacted + due today/overdue), ring banner navigation, read-only preview buttons disabled & non-mutating, `/demo` full interactive flow (assign -> switch to sales -> accept -> note -> book -> deliver -> reset).
