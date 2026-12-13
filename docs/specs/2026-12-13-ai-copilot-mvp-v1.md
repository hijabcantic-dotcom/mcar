# Product & Engineering Spec — MCar Lead AI 销售与管理助手（MVP v1）

- **文档状态**：Draft v1.0（待创始人确认后派发 Codex 执行）
- **负责人**：Antigravity（CEO + PM + Designer）
- **目标版本**：CRM 核心工作台 AI MVP v1（销售端泰语跟进草稿 + 店长端双语进度摘要与每日异常简报）
- **创建日期**：2026-12-13
- **适用仓库**：`hijabcantic-dotcom/mcar`

---

## 1. 产品目标与战略定位

### 1.1 解决的核心业务痛点
调研泰国车行（中资 EV 展厅与本地二手车行）的一线落地现状，CRM 推行受阻来自两端不对称：
1. **销售侧（泰国一线销售 / เซลส์）**：抗拒被老板当作“监工工具”催单，也不愿花时间想客套话或手动整理长段回访；遇到沉默客户时经常拖延不回。
2. **老板/店长侧（尤其是跨语种中资老板）**：看不懂泰语跟进记录，每天人工逐条查进度成本高；直接高压催单容易触碰泰国职场“面子（หน้าตา / เกรงใจ）”文化导致销售抵触或离职。

### 1.2 v1 核心双引擎
- **销售端｜一键生成泰语 LINE 跟进草稿**：替销售省脑子、给弹药，点两下就能复制地道礼貌的泰语回复发给客户，并可顺手记录跟进。
- **店长端｜泰语跟进自动双语摘要 + 门店每日 AI 简报**：帮老板 3 秒看透泰语备注里的真实卡点，每天挑出最该介入的 3 个漏单/停滞风险，并附带温和不伤和气的泰语指导话术。

### 1.3 明确不做的事（Non-Goals for v1）
- **不做**全自动代发 LINE 消息或 AI 聊天机器人替代真人谈单（购车属高客单决策，自动乱回会毁掉门店口碑）。
- **不做**对话式大聊天框、炫光紫色渐变“AI 味”浮窗（严格维持 Apple HIG 克制工具感）。
- **严禁**向外部大模型发送客户手机号、LINE ID、邮箱、证件号或真实姓名（必须服务端确定性脱敏）。
- **严禁**在营销中虚构“AI 提升成交 50%”等无实测数据承诺；真实提升以试点门店上线前后的跟进率/响应时长数据为准。
- **不做**在 `/api/state` 首屏同步调用 LLM（所有 AI 生成均为用户按需触发 + 服务端缓存，绝不拖慢工作台打开速度）。

---

## 2. 功能设计与防幻觉工程规范

所有时间与配额按 **曼谷时区 `Asia/Bangkok`（ICT, UTC+7）** 计算。

### 2.1 销售端：一键生成 LINE 跟进草稿（`POST /api/ai/follow-draft`）

#### 权限与入口
- **可用角色**：`sales`（仅限分配给本人的未关闭线索）与 `manager`（本门店任意未关闭线索，方便店长协助示范）。
- **前端位置**：客户详情页/抽屉内，紧贴「记录跟进（Follow-up）」区域上方，默认折叠为一条轻操作栏，点击「生成跟进草稿」后展开结果卡片。

#### 请求参数
```ts
type FollowDraftRequest = {
  leadId: string;
  targetLang?: Locale;          // 默认 'th'，允许切 'zh' / 'en'（服务华裔/外籍购车客户）
  politeParticle?: 'khrap' | 'kha'; // 仅 targetLang === 'th' 生效，默认 'khrap'，前端 localStorage 记忆
  refresh?: boolean;            // 点击“换一批”时为 true，跳过缓存重新生成
};
```

#### 服务端场景判定（纯确定性推导，避免模型瞎猜）
后端根据 `Lead` 与 `Appointment` 现有字段计算 `scenario`：
1. `drive_reminder`：存在 `status === 'booked'` 且预约时间在未来 48 小时内的试驾；
2. `post_drive_close`：`stage` 为 `visited` 或 `tested`，且尚未下单；
3. `first_contact`：`firstAttemptAt === null`（尚未首次联系）；
4. `post_quote_nudge`：已首次联系，但距离最近一条有效跟进已超过 24 小时或已逾期；
5. `general_followup`：其余在跟进阶段。

#### 脱敏输入上下文
仅向模型传入脱敏 JSON：
- `customerToken`: `"[CUSTOMER]"`（不传真名）
- `model`, `stage`, `source`, `budget`（脱敏后）, `purchaseWindow`, `nextTask`（脱敏后）
- `upcomingDriveAt`（仅日期时间，如 `2026-12-14 10:30 ICT`）
- `recentNotes`：最近 3 条非空跟进备注（每条截断 ≤ 300 字并过 PII 脱敏器）
- `scenario`, `targetLang`, `politeParticle`, `uiLang`（用于返回每条草稿的用途短说明）

#### 严格结构化响应
```ts
type FollowDraftOption = {
  angle: 'gentle' | 'next_step'; // 轻松关心型 / 温和推进型
  label: string;                 // 当前 UI 语言简短标签（≤ 18 字）
  message: string;               // 生成的可发送文本（≤ 280 字，含 [CUSTOMER] 占位符或自然无称呼）
};

type FollowDraftResponse = {
  leadId: string;
  scenario: string;
  cached: boolean;
  demoPreview?: boolean;         // 未配置 Key 且在 sampleMode 时的确定性示例标记
  drafts: [FollowDraftOption, FollowDraftOption];
  remainingToday: number;
};
```

#### 交互细节
- 前端渲染每条草稿时，**本地**将 `[CUSTOMER]` 替换为客户展示名（若客户名含泰文且 `targetLang === 'th'` 则优先 `lead.thai || lead.name`）；若模型未输出占位符则原样展示。
- 每条草稿提供两个动作：
  1. **「复制话术」**：复制到剪贴板，Toast 提示「已复制，可直接粘贴到 LINE 发送」；
  2. **「填入跟进记录」**：点击后把该条话术摘要预填到现有「记录跟进」弹窗/输入框中，仍由销售确认提交（兼容既有防刷分与只读预览规则，`viewer.isTest === true` 时禁用写入按钮）。
- 泰语模式顶部提供极简切换胶囊：`ครับ` / `ค่ะ` + 语言选择（`ไทย` / `中文` / `EN`），支持一键「换一批」。

---

### 2.2 店长端：跨语种线索摘要与温和指导（`POST /api/ai/lead-summary`）

#### 权限与入口
- **可用角色**：严格仅 `manager`（`actor.role === 'manager'`，销售调用返回 `403 FORBIDDEN`）。
- **前端位置**：店长打开客户详情抽屉时，位于顶部基础信息下方；若线索尚无任何非空跟进备注或 `intake.note`，展示温和静态提示「该线索暂无跟进记录，待销售记录后可生成摘要」（**0 Token 消耗**）。

#### 请求与响应
```ts
type LeadSummaryRequest = {
  leadId: string;
  locale?: Locale;   // 默认取店长当前 viewer.locale（zh / en / th）
  refresh?: boolean;
};

type LeadSummaryResponse = {
  leadId: string;
  locale: Locale;
  cached: boolean;
  demoPreview?: boolean;
  summary: string;         // 1-2 句大白话进度摘要（自动将泰语备注翻译成店长当前语言）
  blocker: string;         // 当前主要卡点；信息不足时明确写“暂无明确卡点，建议确认预算/试驾时间”
  suggestedAction: string; // 给店长的 1 条具体管理/推进建议
  coachingTh: string;      // 1 句温和、顾面子的泰语指导消息，店长可一键复制发给该销售
  remainingToday: number;
};
```
- **交互**：展示紧凑 3 段式卡片（当前进展 / 卡点与建议 / 发给销售的泰语建议 + 一键复制按钮），避免大段冗长分析。

---

### 2.3 店长端：门店每日 AI 异常简报（`POST /api/ai/daily-brief`）

#### 权限与入口
- **可用角色**：严格仅 `manager`（销售调用返回 `403 FORBIDDEN`）。
- **前端位置**：店长端「概览（Overview）」页右侧栏，位于 `ShowroomTop3Card` 上方（或桌面主列上方紧凑卡）。默认展示状态条 + 「生成今日 AI 简报」按钮；若当天已有缓存（30 分钟内有效），自动展示上次简报并标明更新时间 + 「刷新」按钮。

#### 两段式反幻觉架构（Deterministic First, LLM Second）
1. **第一步：纯确定性扫描（`lib/ai-brief.ts`）**
   服务端用纯函数基于 ICT 当前时间从全店 `BusinessState` 精确筛出真实异常池（不含已关闭 `delivered`/`lost` 或 `statusCorrected` 撤销项）：
   - `unacceptedOverdue`：已分配超 15 分钟仍未接单，或已接单超 15 分钟未首次跟进的线索（最多取最紧急 5 条）；
   - `postDriveSilent`：试驾 `arrived`/`completed` 超 48 小时无后续推进的线索（最多 5 条）；
   - `overdueFollowup`：到期/逾期未回访或停滞超 5 天的线索（最多 5 条）；
   - `unassignedPending`：已核实但尚未分配的新线索数。
   - **零异常短回路**：若以上四类异常总数均为 `0`，直接由服务端本地返回“今日跟进节奏正常，暂无超时或停滞线索”，**不调用 LLM，0 Token 消耗**。
2. **第二步：匿名映射 + LLM 归并归纳**
   - 把上述异常线索编号为 `L1`, `L2`, ...，涉及销售编号为 `R1`, `R2`, ...（**严禁传客户名、手机号或真实员工邮箱**），交给模型归纳为最多 **3 条最高优先级行动项**。
   - 服务端校验模型返回的 `leadRef` 是否严格属于本次传入的白名单集合（过滤任何越界/幻觉编号），再映射回真实 `leadId` 与脱敏展示名返回前端。

#### 严格结构化响应
```ts
type DailyBriefItem = {
  priority: 'high' | 'medium';
  category: 'speed' | 'post_drive' | 'overdue' | 'unassigned';
  title: string;        // 一句话问题（跟随店长语言）
  action: string;       // 温和可执行的处理建议
  leadIds: string[];    // 经过白名单校验的真实 leadId（前端可点击直达详情抽屉）
};

type DailyBriefResponse = {
  day: string;          // YYYY-MM-DD (ICT)
  generatedAt: number;
  cached: boolean;
  demoPreview?: boolean;
  healthy: boolean;     // 无异常时为 true
  headline: string;     // 1 句总览
  items: DailyBriefItem[]; // 0..3 条
  remainingToday: number;
};
```

---

## 3. PDPA 隐私保护与数据脱敏红线

### 3.1 服务端强制脱敏层（`lib/ai-redact.ts`）
所有送入 LLM 的字符串必须经过纯函数 `redactForAi(text, knownNames)`：
1. **实体剥离**：不读取、不拼接 `lead.contact`、`lead.contacts`、`lead.consentEvidence`、`lead.price`、`invoices`、`member.email`。
2. **姓名替换**：将 `lead.name`、`lead.thai`（长度 ≥ 2）不区分大小写替换为 `[CUSTOMER]`；将员工姓名替换为 `[REP_1]` 等代号。
3. **模式脱敏正则**：
   - 手机号（泰国 `06/08/09` 10 位含空格/横杠、国际 `+66/+86/...`）→ `[PHONE]`
   - 邮箱地址 → `[EMAIL]`
   - LINE ID / 链接（`line.me/...`、`lin.ee/...`、`@handle`、`ID: xxx`）→ `[LINE_ID]`
   - 13 位泰国身份证号（含横杠格式 `x-xxxx-xxxxx-xx-x`）→ `[ID_NUMBER]`
   - 长数字串（≥ 9 位，防银行卡/车架号片段泄露）→ `[NUMBER]`

### 3.2 模型供应商隐私要求
- **生产环境强制使用 Paid Tier API**（例如通过 Google AI Studio 绑定 Cloud Billing 的 Gemini API Paid Tier，支持使用 Google AI Pro/Ultra 每月赠送的 Cloud Credits 抵扣）。
- Paid Tier 下 Google Cloud 条款明确 **Prompts & Responses 不用于训练模型**；严禁在生产环境使用无 Billing 绑定的 Gemini Free Tier Key。
- 同步在 `/privacy`（`lib/privacy-copy.ts`）新增一段简洁透明的 AI 辅助功能说明（中/英/泰三语）：说明仅在用户主动触发时发送脱敏后的意向车型与跟进状态，不发送客户联系方式，不用于第三方模型训练。

---

## 4. 模型接入、缓存、配额与降级架构

### 4.1 供应商无关的适配层（`lib/ai-client.ts`）
通过环境变量控制，**零厂商锁死**，默认支持 **Gemini REST API**（已实测生产 ECS `163.7.1.71` 直连 `generativelanguage.googleapis.com` 仅 `55ms`），同时兼容任意 `openai_compat` 接口（OpenAI / DeepSeek / 火山方舟）：

| 环境变量 | 默认值 | 说明 |
| :--- | :--- | :--- |
| `MCAR_AI_PROVIDER` | `gemini` | `gemini` 或 `openai_compat` |
| `MCAR_AI_API_KEY` | （空） | API Key（仅存服务端 `.env`，绝不下发前端） |
| `MCAR_AI_MODEL` | `gemini-3.5-flash-lite` | 轻量低延迟多语模型（泰/中/英极佳） |
| `MCAR_AI_BASE_URL` | （按 provider 默认） | 可选覆盖端点 |
| `MCAR_AI_DAILY_LIMIT` | `120` | 单门店每日（ICT）AI 请求上限（不含缓存命中） |
| `MCAR_AI_TIMEOUT_MS` | `12000` | 单次上游超时 12 秒，超时优雅降级 |

- **JSON 强约束**：Gemini 使用 `responseMimeType: "application/json"` + 明确 Schema 提示；服务端用严格校验器验证返回字段类型、长度与白名单，校验失败返回 `AI_UNAVAILABLE`（不崩溃、不吐乱码）。

### 4.2 SQLite 缓存与日配额（懒建表，零风险迁移）
在 `lib/ai-service.ts` 首次调用时执行 `CREATE TABLE IF NOT EXISTS`：
- `crm_ai_cache(cache_key TEXT PRIMARY KEY, workspace_id TEXT NOT NULL, kind TEXT NOT NULL, payload TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)`
  - `follow-draft`：按 `workspaceId + leadId + contextHash + targetLang + politeParticle + uiLang` 缓存 6 小时；
  - `lead-summary`：按 `workspaceId + leadId + contextHash + locale` 缓存 24 小时；
  - `daily-brief`：按 `workspaceId + ictDay + anomalyHash + locale` 缓存 30 分钟；
  - 缓存命中**不扣每日配额**。
- `crm_ai_usage(workspace_id TEXT NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (workspace_id, day))`
  - 原子自增配额，达到 `MCAR_AI_DAILY_LIMIT` 时返回 `429 AI_QUOTA_EXCEEDED`。

### 4.3 优雅降级与演示模式
- **`sampleMode === true` 且未配置 `MCAR_AI_API_KEY`**：提供高质量、本地确定性生成的多语示例草稿/摘要/简报（带 `demoPreview: true` 温和标识），确保演示门店和 30 天试用引导零报错。
- **真实门店且未配置 `MCAR_AI_API_KEY`**：`/api/state` 增加 `aiEnabled: boolean` 布尔标记（绝不暴露 Key 或供应商细节），前端未开启时优雅隐藏或展示单行轻提示，不出现报错红框。

---

## 5. Apple HIG 视觉与交互规范

严格遵守 `vibe-hub.org/style-apple` 与现有工作台视觉体系：
- **表面**：纯白实体卡片 `#ffffff` + `1px solid var(--line)` + `border-radius: var(--radius)`，草稿气泡用浅灰 `#f5f5f7` 承托；**禁止**紫粉渐变、发光动画、漂浮机器人头像。
- **字体**：正文 `14px`，标签/辅助说明 `≥ 12px`（零 `<12px` 字体），泰语行高 `1.65`（`Noto Sans Thai`）。
- **交互**：
  - 所有生成按钮使用 `btn soft small` 或 `btn small`（带 `Sparkles` 15px 图标 + `:hover:not(:disabled)` 过渡），生成中按钮禁用并显示 `Loader2` 旋转态与「正在生成…」文案；
  - 复制按钮点击后 2 秒内切换为 `Check` + 「已复制」反馈；
  - 每日简报中的线索快捷标签点击后直接调用现有 `setSelected(leadId)` 打开客户详情抽屉，无缝衔接跟进动作。

---

## 6. 精确三语 UI 文案（`lib/ai-copy.ts`）

> 零 AI 套话，克制清晰，符合泰国本地车行用语习惯。

| Key | 中文 (`zh`) | English (`en`) | ไทย (`th`) |
| :--- | :--- | :--- | :--- |
| `draftTitle` | AI 跟进草稿 | AI Follow-up Drafts | ร่างข้อความติดตามลูกค้า (AI) |
| `draftBtn` | 生成 LINE 话术 | Draft LINE reply | สร้างข้อความส่ง LINE |
| `draftRefresh` | 换一批 | Regenerate | สร้างใหม่ |
| `draftLoading` | 正在生成… | Drafting… | กำลังสร้างข้อความ… |
| `copyBtn` | 复制 | Copy | คัดลอก |
| `copied` | 已复制 | Copied | คัดลอกแล้ว |
| `useAsFollow` | 填入跟进记录 | Fill follow-up note | ใส่ในบันทึกการติดตาม |
| `summaryTitle` | AI 进度摘要 | AI Progress Summary | สรุปความคืบหน้า (AI) |
| `summaryBtn` | 翻译并总结进展 | Summarize notes | สรุปและแปลบันทึก |
| `summaryEmpty` | 暂无跟进备注，待销售记录后可生成摘要。 | No follow-up notes yet. Summary unlocks after the first note. | ยังไม่มีบันทึกการติดตาม สามารถสรุปได้หลังเซลส์ลงบันทึกแรก |
| `blockerLabel` | 当前卡点 | Key blocker | จุดติดขัดหลัก |
| `actionLabel` | 建议下一步 | Suggested next step | แนะนำขั้นตอนถัดไป |
| `coachingLabel` | 发给销售的泰语建议 | Thai coaching tip for rep | ข้อความแนะนำทีมขาย (ภาษาไทย) |
| `briefTitle` | 今日 AI 门店简报 | Daily AI Briefing | สรุปประเด็นสำคัญวันนี้ (AI) |
| `briefBtn` | 生成今日简报 | Generate briefing | สร้างสรุปวันนี้ |
| `briefHealthy` | 今日全店跟进节奏正常，暂无超时或明显卡单。 | Showroom follow-up pace is on track with no urgent bottlenecks. | การติดตามลูกค้าวันนี้เป็นไปตามแผน ยังไม่พบรายการค้างเร่งด่วน |
| `quotaExceeded` | 今日 AI 调用次数已达上限，明天自动恢复。 | Today's AI allowance is reached and resets tomorrow. | ใช้งาน AI ครบโควตาวันนี้แล้ว ระบบจะรีเซ็ตพรุ่งนี้ |
| `unavailable` | AI 暂时无法响应，请稍后重试，不影响正常跟进。 | AI is temporarily unavailable. You can continue logging follow-ups normally. | AI ไม่พร้อมใช้งานชั่วคราว สามารถบันทึกการติดตามได้ตามปกติ |
| `privacyHint` | 仅发送脱敏后的车型与跟进进展，不上传客户联系方式。 | Only redacted vehicle and stage notes are sent—no phone or LINE ID. | ส่งเฉพาะรุ่นรถและสถานะที่ปิดบังข้อมูลติดต่อแล้ว ไม่ส่งเบอร์โทรหรือ LINE ID |

---

## 7. 涉及文件与实施清单

| 文件 | 变更类型 | 职责 |
| :--- | :--- | :--- |
| `lib/ai-redact.ts` | 新增 | 确定性 PII 脱敏器（姓名/手机/邮箱/LINE ID/身份证）与本地称呼回填 |
| `lib/ai-brief.ts` | 新增 | ICT 时区门店异常扫描纯函数 + 匿名编号映射与白名单校验 |
| `lib/ai-client.ts` | 新增 | 供应商无关 LLM 客户端（支持 `gemini` & `openai_compat`、超时、JSON 强校验） |
| `lib/ai-service.ts` | 新增 | 业务编排（草稿/摘要/日报）、SQLite 懒建表缓存、日配额限流与示例降级 |
| `lib/ai-copy.ts` | 新增 | 精确三语 UI 文案表 |
| `lib/types.ts` | 修改 | 补充 `SessionState.aiEnabled` 与 AI DTO 类型 |
| `lib/server.ts` | 修改 | 挂载 `POST /api/ai/follow-draft`、`POST /api/ai/lead-summary`、`POST /api/ai/daily-brief`（复用 `secureWrite` + 角色权限校验） |
| `lib/privacy-copy.ts` | 修改 | 补充 AI 脱敏处理透明披露条款（中/英/泰） |
| `app/ai-copilot.tsx` | 新增 | 3 个克制 UI 组件：`LeadDraftPanel`、`ManagerLeadSummary`、`ManagerDailyBriefCard` |
| `app/crm.tsx` & `app/globals.css` | 修改 | 挂载 3 个组件并遵循 Apple HIG 样式规范（≥ 12px 字体、平滑 hover 态） |
| `tests/ai-copilot.test.cjs` | 新增 | 完整单测覆盖（脱敏、权限隔离、白名单防幻觉、缓存、配额、降级） |

---

## 8. 营销与商业化定位（待创始人确认）

- **对外诚实卖点（可后续上首页与 `/pricing`）**：
  - 销售端：「内置泰语 LINE 跟进话术助手，按车型与阶段一键出稿，减少填表和开口阻力」；
  - 老板端：「跨语种自动总结泰语跟进卡点，每日挑出超时与停滞线索，帮店长温和带队」。
- **套餐分层建议（待拍板）**：
  - 30 天免费试用期全功能开放；
  - 正式付费后，建议把 AI 助手作为 **Pro 方案核心权益**（或 Starter 含每日基础额度如 20 次/日、Pro 含 120 次/日），拉大 Starter 与 Pro 的价值差。

---

## 9. 验收标准（Definition of Done）
1. `npx tsc --noEmit` 0 错误；
2. `tests/ai-copilot.test.cjs` 与全量既有测试套件 100% 通过；
3. 脱敏测试证明手机号、LINE ID、邮箱、泰国 13 位身份证与客户姓名在发往上游前被 100% 剔除；
4. 权限测试证明销售无法调用 `/api/ai/lead-summary`、`/api/ai/daily-brief` 或他人线索的 `/api/ai/follow-draft`；
5. 生产 ECS 配置 `MCAR_AI_API_KEY` 后，实测中/英/泰三语生成速度、界面排版与手机端响应式均符合 Apple HIG 规范。
