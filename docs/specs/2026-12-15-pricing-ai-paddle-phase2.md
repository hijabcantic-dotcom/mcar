# Spec: 批次 4 — 定价页 AI 与轻游戏化权益升级 + Paddle Phase 2（结账与 Webhook 自动开通）

- **日期**: 2026-12-15
- **关联 Issue**: `hijabcantic-dotcom/mcar#4`（Paddle Phase 2）、`docs/specs/2026-12-13-ai-copilot-mvp-v1.md` §8、`docs/specs/2026-12-12-light-gamification-mvp-v1.md` §7
- **前置基线**: 批次 3 多门店架构与平台超管隔离已上线（`d307d5f`）
- **设计规范**: Apple HIG 极简实用主义（`https://vibe-hub.org/style-apple`）—— 纯白实底卡片 `#ffffff` + `1px` 细边框、极薄毛玻璃仅限浮层与导航、无多余眉标、三语（`zh`/`en`/`th`）一致、`:lang(th)` 使用 `Noto Sans Thai` 且行高 `1.65`、移动端触控区 `≥44px`、零横向溢出。

---

## 1. 目标与核心决策（已获创始人确认）

1. **`/pricing` 补齐核心差异化权益（Starter & Pro 均包含，按 AI 每日额度分层）**：
   - **Starter（`฿1,490 / 月`、`฿14,900 / 年`）**：
     - 保留原有 1 独立门店空间、最多 5 名活跃销售、泰/英/中三语切换、线索分配、手机跟进与试驾预约、手动录入与 CSV 导出、上手指导。
     - 新增：**AI 销售与管理助手（每日 30 次 AI 额度，缓存命中不计次）**——含销售端 LINE 跟进话术草稿、店长端跨语种跟进摘要与每日门店简报。
     - 新增：**销售每日跟进闭环与本周门店 Top 3 荣誉榜**（支持导出 PNG 战报图分享至 LINE 群）。
   - **Pro（`฿2,990 / 月`、`฿29,900 / 年`）**：
     - 保留原有包含 Starter 全部功能、不限销售人数、LINE OA Webhook 自动入库、优先协助上手与多店规划。
     - 新增：**AI 助手每日额度提升至 120 次/日（Starter 的 4 倍）**，满足多人展厅高频跟进与管理复盘需求。
   - **30 天免费试用（`฿0`）**：全功能开放，默认享有 Pro 级 120 次/日 AI 额度；不绑卡、到期不自动扣费。
   - **严格保持合规与测试契约**：不修改价格数字、不修改 `/refund` 退款政策、不修改 `/pricing` 既有 6 条 FAQ、不向 `/pricing` SSR HTML 泄漏任何 `paddlePriceId` 或密钥、`getPricingConfig()` 与 `PublicPlan` 原有字段结构保持 100% 向后兼容。

2. **Paddle Phase 2 商业闭环（供应商抽象 + 定价页结账 + Webhook 自动开通/状态机）**：
   - **服务商抽象（P0-0）**：新建 `lib/billing/provider.ts`（支付无关类型与事件模型）、`lib/billing/paddle.ts`（Paddle Billing v2 HMAC-SHA256 验签与事件标准化）、`lib/billing/service.ts`（SQLite 幂等账本与工作区订阅状态机）。
   - **定价页双按钮方案（Scheme A）**：
     - 保留主按钮「开始 30 天免费试用（无需信用卡）」跳转 `/pilot`；
     - 客户端挂载后请求 `GET /api/billing/checkout-config`：当环境变量已配置 `PADDLE_CLIENT_TOKEN` 与对应 `priceId` 时，在主按钮下方渲染克制的 Apple HIG 次按钮「直接付费订阅 / Subscribe now / สมัครใช้งานเลย」；未配置时自动隐藏，零报错、零 SSR 泄漏。
     - 已登录店长点击直接携带 `workspace_id` / `email` 唤起 `Paddle.Checkout.open()` 升级当前门店；未登录访客弹出 Apple HIG 极简确认框（仅填「门店名称」与「店长邮箱」），确认后唤起 `Paddle.Checkout.open()` 并在 `customData` 传递门店信息。
   - **Webhook 自动开通与续费状态机（`POST /api/paddle/webhook`）**：
     - 挂载在 `lib/server.ts` 中 `secureWrite(r)` 之前，独立验证 `Paddle-Signature`（`ts=...;h1=...` HMAC-SHA256 恒定时间校验 + 5 分钟防重放窗口 + 支持多 `h1` 轮换签名）。
     - 幂等去重表 `crm_billing_events(provider, event_id)` + 订阅表 `crm_billing_subscriptions(workspace_id, ...)`（通过 `ensureBillingSchema(db)` 零停机懒建表，同步登记在 `db/schema.ts`）。
     - 处理 `subscription.created` / `subscription.activated` / `subscription.updated` / `subscription.past_due` / `subscription.canceled` / `transaction.completed`：
       - 若匹配已有工作区（按 `provider_subscription_id`、`customData.workspace_id` 或 `crm_members` 中已存在的店长邮箱），更新订阅状态并记录 `subscriptionUpdated` 审计；
       - 若为全新付费访客（有 `manager_email` 且尚未有工作区），复用批次 3 多门店建店引擎自动创建独立正式工作区（`sampleMode: false`, `cplBilling: false`）并发送 14 天免密店长邀请邮件。
   - **回落与配额规则**：
     - `past_due`：自动设置 **7 天宽限期**（`grace_until = now + 7 天`），期间正常使用，后台设置页与顶栏给出温和续费提醒；
     - `canceled`（或 `past_due` 超过宽限期）：自动切换为 **只读/导出模式**（保留全部历史数据、CSV 导出与备份下载，拦截 `mutate`、`invites`、`intake` 写入与 AI 生成，返回 `403 SUBSCRIPTION_READ_ONLY`），绝不删除门店数据；
     - **Starter 席位限制（5 人）**：付费生效中的 `starter` 门店在 `employee.create`、重新启用员工及创建新销售邀请时，若活跃销售将超过 5 人，返回 `403 PLAN_SEAT_LIMIT`；
     - **AI 每日额度按套餐生效**：付费生效中的 `starter` 门店每日 AI 上限为 `30` 次，付费 `pro` 门店与未付费 30 天试用门店为 `120` 次（缓存命中不扣次数）。
   - **后台订阅状态展示**：
     - `SessionState` 新增 `subscription?: WorkspaceSubscriptionSummary | null`；
     - 店长「设置」页仅当工作区存在订阅记录时展示 Apple HIG 订阅卡片（当前方案、计费周期、状态胶囊、下次续费日/宽限截止日、AI 日额度与升级/管理链接）；`past_due` 或只读态在店长视图顶部展示单行温和提醒条；
     - 平台超管 `GET /api/admin/workspaces` 与 `AdminWorkspacesPanel` 同步展示各门店订阅状态胶囊（如有）。

---

## 2. 精确三语定稿文案（Codex 必须逐字对齐）

### 2.1 `/pricing` 新增权益条目（`lib/pricing-copy.ts`）
- **`zh`**：
  - Starter 新增 2 条（放在现有 5 条之后）：
    - `'内置 AI 助手（每日 30 次额度）：LINE 跟进话术草稿、跨语种进展摘要与每日门店简报'`
    - `'销售每日跟进闭环与本周门店 Top 3 荣誉榜，支持导出 PNG 战报图'`
  - Pro 新增 1 条（放在 `包含 Starter 全部功能` 后、不限销售之后）：
    - `'AI 助手额度提升至每日 120 次（Starter 的 4 倍），缓存命中不计次'`
- **`en`**：
  - Starter 新增 2 条：
    - `'Built-in AI Copilot (30 generations/day): LINE follow-up drafts, translated summaries, and daily showroom briefings'`
    - `'Sales daily follow-up ring and weekly showroom Top 3 board with PNG share cards'`
  - Pro 新增 1 条：
    - `'Higher AI Copilot allowance: 120 generations/day (4x Starter; cached results do not count)'`
- **`th`**：
  - Starter 新增 2 条：
    - `'ผู้ช่วย AI ในตัว (30 ครั้ง/วัน): ร่างข้อความติดตาม LINE สรุปบันทึกข้ามภาษา และสรุปภาพรวมโชว์รูมรายวัน'`
    - `'วงแหวนภารกิจติดตามลูกค้าประจำวัน และกระดาน Top 3 ประจำสัปดาห์ พร้อมส่งออกการ์ด PNG'`
  - Pro 新增 1 条：
    - `'โควตาผู้ช่วย AI เพิ่มเป็น 120 ครั้ง/วัน (มากกว่า Starter 4 เท่า และไม่นับซ้ำเมื่อใช้ผลจากแคช)'`

### 2.2 `/pricing` 直接订阅与结账确认弹窗文案（`lib/pricing-copy.ts`）
- `subscribeCta`: `zh: '直接付费订阅'`, `en: 'Subscribe now'`, `th: 'สมัครใช้งานเลย'`
- `checkoutTitle`: `zh: '确认门店信息并前往付款'`, `en: 'Confirm showroom details to subscribe'`, `th: 'ยืนยันข้อมูลโชว์รูมก่อนชำระเงิน'`
- `checkoutIntro`: `zh: '付款成功后系统将自动开通独立门店空间，并发送免密登录链接至店长邮箱。'`, `en: 'After payment, your isolated showroom workspace is created automatically and a sign-in link is emailed to the manager.'`, `th: 'หลังชำระเงิน ระบบจะเปิดพื้นที่โชว์รูมให้ทันทีและส่งลิงก์เข้าสู่ระบบไปยังอีเมลผู้จัดการ'`
- `showroomNameLabel`: `zh: '门店名称'`, `en: 'Showroom name'`, `th: 'ชื่อโชว์รูม'`
- `showroomNamePlaceholder`: `zh: '例如：Bangkok EV Center'`, `en: 'e.g. Bangkok EV Center'`, `th: 'เช่น Bangkok EV Center'`
- `managerEmailLabel`: `zh: '店长邮箱（用于接收登录链接）'`, `en: 'Manager email (for workspace sign-in)'`, `th: 'อีเมลผู้จัดการ (สำหรับรับลิงก์เข้าสู่ระบบ)'`
- `continueCheckout`: `zh: '前往安全结账'`, `en: 'Continue to checkout'`, `th: 'ไปหน้าชำระเงินปลอดภัย'`
- `checkoutLoading`: `zh: '正在打开安全结账…'`, `en: 'Opening checkout…'`, `th: 'กำลังเปิดหน้าชำระเงิน…'`
- `checkoutError`: `zh: '暂时无法加载在线结账，请稍后重试或先开启 30 天免费试用。'`, `en: 'Unable to open checkout right now. Please try again or start the 30-day free pilot.'`, `th: 'ยังไม่สามารถเปิดหน้าชำระเงินได้ในขณะนี้ กรุณาลองใหม่หรือเริ่มทดลองใช้ฟรี 30 วัน'`
- `checkoutSignedIn`: `zh: '将为当前登录门店直接升级：'`, `en: 'Upgrading your signed-in showroom: '`, `th: 'กำลังอัปเกรดโชว์รูมที่เข้าสู่ระบบอยู่: '`
- `close`: `zh: '取消'`, `en: 'Cancel'`, `th: 'ยกเลิก'`

### 2.3 后台订阅状态文案（`lib/workspace-copy.ts` / `lib/admin-copy.ts`）
- 状态：`trialing` (`试用中` / `Trialing` / `ช่วงทดลอง`), `active` (`已生效` / `Active` / `ใช้งานอยู่`), `past_due` (`待续费（宽限期内）` / `Past due (grace period)` / `รอชำระต่ออายุ (ระยะผ่อนผัน)`), `canceled` (`已取消（只读导出模式）` / `Canceled (read-only export)` / `ยกเลิกแล้ว (โหมดอ่านและส่งออกข้อมูล)`)
- 错误提示：`SUBSCRIPTION_READ_ONLY` (`当前订阅已暂停，工作区处于只读导出模式。历史数据完整保留，续费后即可恢复编辑。` / `Subscription is inactive. Your workspace is in read-only export mode with all records preserved.` / `แพ็กเกจหยุดใช้งานชั่วคราว พื้นที่ทำงานอยู่ในโหมดอ่านและส่งออกข้อมูลเท่านั้น ข้อมูลเดิมยังอยู่ครบถ้วน`), `PLAN_SEAT_LIMIT` (`当前 Starter 方案最多支持 5 名活跃销售，请升级至 Pro 方案以解锁不限销售人数。` / `Starter supports up to 5 active salespeople. Upgrade to Pro for unlimited sales seats.` / `แพ็กเกจ Starter รองรับพนักงานขายที่ใช้งานได้สูงสุด 5 คน กรุณาอัปเกรดเป็น Pro เพื่อเพิ่มได้ไม่จำกัด`)

---

## 3. 涉及文件清单

| 层级 | 文件 | 变更内容 |
| :--- | :--- | :--- |
| 计费抽象与 Paddle | `lib/billing/provider.ts`（新增）、`lib/billing/paddle.ts`（新增）、`lib/billing/service.ts`（新增） | 支付无关类型、Paddle HMAC-SHA256 验签与事件解析、SQLite 懒建表与幂等状态机、自动开通新门店与发信 |
| 定价配置与文案 | `lib/pricing-config.ts`、`lib/pricing-copy.ts`、`public/pricing.md`、`public/llms.txt` | 新增 `STARTER_AI_DAILY_LIMIT=30` / `PRO_AI_DAILY_LIMIT=120` 常量；补齐 Starter/Pro AI 与轻游戏化权益文案及结账弹窗文案；同步 `pricing.md` 与 `llms.txt` |
| 数据与服务端 | `db/schema.ts`、`lib/types.ts`、`lib/ai-service.ts`、`lib/server.ts` | 增加订阅表 schema 与 `SessionState.subscription`；挂载 `POST /api/paddle/webhook` 与 `GET /api/billing/checkout-config`；接入只读回落、Starter 5 人限制、按套餐 AI 每日配额、超管列表订阅概要 |
| 前端界面 | `app/pricing/pricing-screen.tsx`、`app/pricing.css`、`app/crm.tsx`、`app/admin-workspaces-panel.tsx`、`lib/workspace-copy.ts`、`lib/admin-copy.ts`、`app/globals.css` | `/pricing` 双按钮 + Paddle.js 结账集成 + 结账前确认浮层；CRM 设置页订阅卡片与温和提醒条；超管门店列表订阅徽章 |
| 自动化测试 | `tests/billing-paddle.test.cjs`（新增） | 覆盖签名校验（有效/篡改/重放/多签名）、事件幂等、新门店自动开通、已有门店升级、`past_due` 7 天宽限、`canceled` 只读拦截与备份导出可用、Starter 5 席位限制与 AI 30/120 配额切换、`GET /api/billing/checkout-config` 安全隔离 |

---

## 4. 环境变量清单（绝不入库）

- `PADDLE_ENV`: `sandbox` 或 `live`（默认 `sandbox`）
- `PADDLE_CLIENT_TOKEN`: 前端 Paddle.js Token（`test_...` 或 `live_...`）
- `PADDLE_WEBHOOK_SECRET`: Webhook 签名密钥（`pdl_ntfset_...`）
- `PADDLE_API_KEY`: （预留，可选）服务端 API Key
- `PADDLE_PRICE_STARTER_MONTHLY` / `PADDLE_PRICE_STARTER_ANNUAL` / `PADDLE_PRICE_PRO_MONTHLY` / `PADDLE_PRICE_PRO_ANNUAL`: 对应环境的 4 个 Price ID

---

## 5. 验收门禁
1. `npx tsc --noEmit` 0 错误；
2. 全量既有测试（特别包括 `tests/pricing-refund.test.cjs`、`tests/ai-seo-compare.test.cjs`、`tests/multitenant-admin.test.cjs`、`tests/ai-copilot.test.cjs`）+ 新增 `tests/billing-paddle.test.cjs` 100% 通过；
3. `npm run build` 0 错；
4. Antigravity 独立复核样式（Apple HIG `1440×900` & `390×844`）、文案（三语零套话/零泄漏）与逻辑（Webhook 验签/幂等/权限隔离/只读回落）。
