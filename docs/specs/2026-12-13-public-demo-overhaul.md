# Spec: 批次 2 — 官网系统演示全面升级（`/demo`、首页预览、`/pilot#preview`）

- **日期**: 2026-12-13
- **关联路线图**: 后台与官网产品化优化 — 批次 2（接续批次 1 `b16d7d8`）
- **适用范围**:
  - 交互式演示页: `/demo`（`app/demo/demo-screen.tsx`、`app/demo/demo.css`、`lib/demo-copy.ts`、`lib/demo-state.ts`）
  - 官网与试用页静态产品预览: `app/product-preview.tsx`、`app/public.css`、`app/landing.tsx`、`app/pilot/recruitment.tsx`、`lib/site-copy.ts`、`lib/recruitment-copy.ts`
  - 官网演示入口: `app/landing.tsx`、`app/pilot/recruitment.tsx`、`app/site-footer.tsx`
- **设计规范**: Apple HIG 极简实用主义（`https://vibe-hub.org/style-apple`）—— 纯白实底卡片 `#ffffff` + `1px` 细边框、极薄毛玻璃仅限顶栏/抽屉浮层、无 AI 眉标/无营销套话、移动端最小字号 `≥12px`、泰语 `:lang(th)` 使用 `Noto Sans Thai` 且行高 `1.65`、可点击触控区 `≥44px`。
- **商业定位约束**:
  - 与 `/pricing` 的 **SaaS 门店月付 CRM**（Starter ฿1,990 / Pro ฿3,990）完全一致；不再在公开演示前台突出旧版「按条 ฿200 CPL 对账单」。
  - `lib/demo-state.ts` 保留 `demoMonthlyStatement` 与 `DEMO_LEAD_FEE_THB` 导出，确保既有纯函数单测与未来可选 CPL 模块兼容。

---

## 1. 现状核心问题

1. **商业叙事冲突（旧 CPL 对账残留）**
   - `/demo` 店长侧边栏仍展示「月度对账 · 按销售顾问每接收一条线索计费 200 泰铢」，首页与 `/pilot#preview` 的第 3 步静态图 `ProductScreen(step=2)` 也仍展示 `฿ 3,500 · 账单已锁` 对账卡片，与当前 SaaS 月付定价页自相矛盾。
2. **核心卖点完全缺席（无 AI 副驾、无轻游戏化）**
   - 真实后台 `/app` 已经上线 **AI 跟进草稿（中/英/泰 + `ครับ / ค่ะ`）**、**AI 进度摘要 + 泰语管理建议**、**今日 AI 门店简报**、**销售每日跟进闭环（Daily Ring）** 与 **本周门店 Top 3**，但 `/demo` 和官网预览完全没有体现这些差异化能力。
3. **`/demo` 交互与真实 `/app` 割裂**
   - **销售端视图**：把「预约试驾表单」「写备注表单」直接平铺堆在每一张列表卡片里，视觉拥挤；缺少真实 `/app` 的「今日跟进闭环进度条 → 3 标签筛选 → 点进客户详情执行主操作 + 一键生成 AI LINE 话术」动线。
   - **店长端视图**：列表只能改归属人，点不开详情抽屉，看不到跟进备注的跨语言 AI 摘要与今日门店简报。
4. **首页与 `/pilot#preview` 预览图粗糙且泰语未本地化**
   - `ProductScreen` 和 `ProductPhone` 里的客户名（`Narin`/`Suda`/`Thanawat`/`Ploy`）和销售名（`Mali`/`Arun`）在泰语模式下仍是英文。
   - `ProductPhone` 卡片底部是两条无意义的灰色占位杠（`phone-note-lines`），像未完成线框图。
5. **`/demo` 成为孤岛页面**
   - 首页、`/pilot#preview` 和页脚目前都没有指向 `/demo` 的入口，访客无法主动发现互动演示。

---

## 2. 改造目标与核心原则

1. **所见即所得**：`/demo` 的布局层级、状态语义、操作流与已验收上线的真实 `/app` 保持高度一致。
2. **零 API 成本的确定性 AI 体验**：`/demo` 中所有 AI 能力（销售端 LINE 话术生成、店长端进度摘要+泰语建议、今日门店简报）均由前端纯函数基于当前演示状态实时生成，**不请求 `/api/ai/*`、不消耗 Gemini 额度**，并明确标注「演示示例（Demo preview / ตัวอย่างสาธิต）」及隐私脱敏说明。
3. **不虚构商业数据**：所有数字仅来自本地演示样本数据，不写未经证实的百分比承诺或虚构客户案例。
4. **保持既有 SEO 与测试契约**：不改动 `public/llms.txt`、`lib/guides-data.ts`、以及首页/试用页的 `faqQ` / `faqA`；保留 `lib/demo-state.ts` 既有导出签名与核心 reducer 行为。

---

## 3. 详细产品与交互 Spec

### 3.1 交互式演示页 `/demo` 重构

#### A. 顶部控制区与布局规范
- 保持 `.demo-shell` 最大宽度 `var(--site-max, 1180px)`、居中对齐。
- **不放多余眉标**，标题行仅保留 `<h1>`、一句清晰定位说明（去除「月度对账」字样，改为突出线索分配、AI LINE 跟进与团队节奏）、以及右上角 `重置演示` 按钮。
- 角色切换器沿用 Apple 分段控件：`店长桌面视图` / `销售手机视图`，右侧保留「仅使用虚构资料，操作进度保存在当前浏览器」简短提示。

#### B. 演示样本数据增强（`lib/demo-state.ts` & `lib/demo-ai.ts`）
- 保持 `createDemoState(period)` 现有的 5 条样本线索顺序、车型（`demoModels`）、阶段、归属人和 `accepted` 状态完全不变：
  - `sample-1`: `Narin P.` (`นรินทร์ พ.`) — `BYD ATTO 3` · `Bangkok` · `new` · 未分配（`notes: []`，确保单测 `tests/week1-growth.test.cjs` 的 `leads[0].notes` 断言 100% 兼容）
  - `sample-2`: `Pim S.` (`พิม ส.`) — `BYD DOLPHIN` · `Nonthaburi` · `assigned` (`mali`, `accepted: false`)
  - `sample-3`: `Kanya T.` (`กัญญา ท.`) — `DEEPAL S05` · `Samut Prakan` · `contacted` (`arun`, `accepted: true`)
  - `sample-4`: `Wichai K.` (`วิชัย ก.`) — `Toyota Yaris ATIV` · `Pathum Thani` · `test_drive` (`somchai`, `accepted: true`, `testDrive: period + '-18T14:00'`)
  - `sample-5`: `Suda R.` (`สุดา ร.`) — `Isuzu D-Max` · `Bangkok` · `delivered` (`mali`, `accepted: true`)
- **预置真实泰语跟进备注（仅加在 `sample-3` 与 `sample-4`）**：
  - `sample-3` (`Kanya T.` / `DEEPAL S05`): `'ลูกค้าสนใจ DEEPAL S05 สอบถามเงินดาวน์ 15% และขอตารางผ่อน 72 งวดผ่าน LINE'`
  - `sample-4` (`Wichai K.` / `Toyota Yaris ATIV`): `'ยืนยันนัดทดลองขับวันเสาร์ 14:00 และขอประเมินเทิร์นรถคันเก่าหน้าโชว์รูม'`
  - 目的：用户刚进 `/demo` 店长端，点开 `Kanya T.` 或 `Wichai K.` 就能立刻点击「翻译并总结进展」，体验泰语笔记一键转中文/英文/泰语摘要 + 泰语管理建议，无需先手打备注。
- **新建纯前端确定性辅助模块 `lib/demo-ai.ts`**：
  - `buildDemoLineDrafts(lead, lang, targetLang, particle, variant)`: 复用 `lib/ai-copy.ts` 的 `demoDraftText` 模板结构，结合当前线索的本地化姓名、车型、阶段（`assigned`/`contacted`/`test_drive`/`delivered`）和试驾时间生成 2 条可直接复制的 LINE 跟进草稿；支持 `targetLang: 'th' | 'zh' | 'en'`、`particle: 'ครับ' | 'ค่ะ'` 和「换一批」切换。
  - `buildDemoLeadSummary(lead, lang)`: 基于当前线索阶段与备注，生成结构化摘要：`summary`（1–2 句概述）、`blocker`（当前卡点）、`nextStep`（建议下一步）、`thaiCoachingTip`（发给销售的礼貌泰语提醒，可一键复制）。当 `lead.notes.length === 0` 时返回空状态提示（与真实 `/app` 一致）。
  - `buildDemoDailyBrief(state, lang)`: 动态扫描当前 `state.leads`（未分配、待接单、已约试驾、进行中），生成 2–3 条带优先级标签的「今日 AI 门店简报」，用户分配完线索或销售接单后点击「刷新」会实时反映新状态。
  - `computeDemoSalesRing(leads)` & `computeDemoTop3(state, metric)`:
    - 销售端闭环进度：以该销售名下总线索为基数，计算「已完成今日待办（已接单且已推进至 `contacted` 及以上）」的比例与剩余待办数，驱动 SVG 进度圆环。
    - 店长端「本周门店 Top 3」：支持 3 个指标切换（`响应速度` / `到店试驾` / `已交车`），按演示基线 + 当前用户在沙盒里实时产生的接单/约试驾/交车变化动态排行，展示本地化姓名（`มะลิ` / `อรุณ` / `สมชาย`）。

#### C. 店长桌面视图（`role === 'manager'`）
- **顶部 4 张 KPI 卡片**：保留 `全部线索` / `待分配` / `已约试驾` / `已交车`（数字来自 `managerDemoKpis(state)`），升级为**可点击筛选按钮**（点击高亮并筛选下方线索列表，再次点击或点「全部线索」恢复全量），hover 与 active 遵循 Apple 柔和反馈。
- **主栏（左 ~1.55fr）：门店线索列表**
  - 每条线索行结构紧凑清晰：
    - 左侧：本地化客户名 + 车型 · 区域 + 若有备注显示简短最新一条备注摘要（单行截断）+ 若有试驾显示时间胶囊。
    - 右侧：阶段状态胶囊（未接单显示 `待接单` 琥珀色，跟进中/已约试驾蓝色，已交车绿色）+ 归属人标签（未分配时直接行内显示 `分配给` 下拉框）+ 明确的 `详情 / AI 摘要` 按钮。
  - 点击任意线索（或 `详情 / AI 摘要` 按钮）打开 **右侧滑出抽屉（Desktop `460px` / Mobile 全宽底部抽屉，支持 `Esc` 与点击遮罩关闭）**：
    - 抽屉头部：客户名、车型、区域、阶段胶囊、关闭按钮。
    - 归属与状态区：未分配时可直接分配给销售；已分配时显示负责销售与接单状态；若有试驾展示预约时间。
    - **AI 进度摘要卡片**（与真实 `/app` `ManagerLeadSummary` 视觉一致）：
      - 标题 `AI 进度摘要` + `演示示例` 轻量标签。
      - 若有备注：按钮 `翻译并总结进展`，点击后展开结构化摘要（进展概述 / `当前卡点` / `建议下一步` / `发给销售的泰语建议` + `复制` 按钮与 `已复制泰语建议` 反馈）。
      - 若无备注：展示温和空状态提示（`暂无跟进备注，待销售记录后可生成摘要`），并提示可切换至销售视图记录备注或查看已有备注的客户（如 `Kanya T.` / `Wichai K.`）。
    - **跟进记录列表**：按时间倒序展示备注（如有）。
- **侧边栏（右 ~1fr，3 张干净实底卡片，取代旧版 ฿200 对账单）**：
  1. **今日 AI 门店简报（Daily AI Briefing）**：
     - 标题 + `生成今日简报` / `刷新` 按钮 + `演示示例` 轻标注。
     - 点击生成（或默认展示 1 条简短引导，点后展开 2–3 条基于当前真实沙盒状态的优先动作），每一条带点击定位/高亮对应筛选的功能。
  2. **本周门店 Top 3（轻游戏化激励）**：
     - 标题 + 3 项指标分段切换（`响应速度` / `预约试驾` / `已交车`）。
     - 展示 1/2/3 排名徽章、本地化销售名（`มะลิ` / `อรุณ` / `สมชาย`）、实时代数指标。
  3. **添加示例线索（`AddLead`）**：
     - 折叠或精简为清晰卡片，保留手动输入 + 粘贴中/英/泰三语聊天自动解析功能（确保单测与体验完整）。

#### D. 销售手机视图（`role === 'sales'`）
- 整体采用与真实 `/app` 一致的单列居中容器（`max-width: 760px`，详情态桌面端 `≥900px` 可延展至 `920px` 2 列布局，移动端自动单列），彻底消除旧版列表内嵌大表单的杂乱感。
- **顶部条**：销售顾问切换器（`มะลิ` / `อรุณ` / `สมชาย`）+ 精简的数据隔离提示胶囊（`销售顾问只能查看分配给自己的线索`）。
- **列表态（未选中线索时）**：
  1. **今日跟进闭环（Daily Follow-up Ring）**：
     - 复刻真实 `/app` `SalesDailyRingBanner` 的极简风格：左侧 44px SVG 圆环（显示百分比或绿色完成勾）、右侧销售名 + `今日跟进闭环 · 剩余 N 项`（或 `今日待办已清零`）。
     - 在用户接单或推进跟进后，圆环百分比实时平滑更新。
  2. **3 标签筛选栏（带实时计数）**：
     - `待处理` (`todo`: 未接单或 `assigned`) / `进行中` (`active`: 已接单且未交车) / `全部` (`all`)。
     - 键名与文案严格对齐 `tests/sales-view-ux.test.cjs`（`tabTodo`, `tabActive`, `tabAll`, `awaitingAcceptance`, `stages.assigned`）。
  3. **极简 3 行客户卡片列表**：
     - 第 1 行：本地化客户名（加粗）+ 右侧阶段胶囊。
     - 第 2 行：意向车型 · 区域。
     - 第 3 行：下一步提示 / 试驾时间 + 右侧轻箭头 `>`（提示可点击进入详情）。
     - 若 `待处理` 标签为空，显示温和的 `今日待办已清零` 空状态 + 快捷按钮 `查看进行中的 {n} 位客户`（若 `active.length > 0`）。
- **详情态（点击任意客户卡片进入，顶部提供 `← 返回列表`）**：
  - 桌面端 `≥900px` 左侧主操作区 + 右侧客户信息/记录区；移动端 `<900px` 按优先级单列排布：
  1. **主操作卡片（第一屏焦点）**：
     - 未接单：主按钮 `确认接单`（蓝色胶囊/圆角实底）。
     - `assigned` 且已接单：主按钮 `标记已联系`。
     - `contacted`：行内紧凑的「预约试驾日期时间 + `保存试驾预约`」表单。
     - `test_drive`：主按钮 `标记已交车` + 可展开 `调整试驾时间`。
     - 紧邻下方：简洁的 `保存跟进备注` 输入框与按钮（支持被 AI 草稿一键填入）。
  2. **AI 跟进草稿卡片（与真实 `/app` `SalesAiDrafts` 一致）**：
     - 标题 `AI 跟进草稿` + `演示示例` 轻标注。
     - 控件行：可见标签 `发给客户` + 本地化语言下拉（中文界面显示 `泰语 / 中文 / 英语`；英文界面显示 `Thai / Chinese / English`；泰语界面显示 `ไทย / จีน / อังกฤษ`）；目标语言为泰语时展示可见标签 `礼貌语尾` + `ครับ / ค่ะ` 分段切换；按钮 `生成 LINE 话术` / `换一批`。
     - 产出 2 条匹配当前阶段与车型的真实话术卡片，每条提供 `复制`（点击显示 `已复制` 反馈）与 `填入跟进记录`（已接单时将草稿填入备注输入框；未接单时按钮禁用并提示先接单）。
     - 底部一行 12px 次要文字：`仅发送脱敏后的车型与跟进进展，不上传客户联系方式。`
  3. **客户详情与跟进历史**：
     - 简洁 KV 展示：意向车型、区域、当前阶段、预约试驾时间。
     - 跟进记录列表（含预置泰语笔记与用户刚保存的新备注）。

---

### 3.2 官网与试用页静态产品预览升级（`app/product-preview.tsx` & `app/public.css`）

#### A. 组件接口扩展
- `ProductScreen({ c, lang = 'en', step = 0, hero = false })`
- `ProductPhone({ c, lang = 'en' })`
- 在 `app/landing.tsx` 和 `app/pilot/recruitment.tsx` 均显式传入 `lang={lang}`。

#### B. 泰语与三语本地化样本数据
- 当 `lang === 'th'` 时，使用地道泰语客户名与销售名：
  - 客户：`นรินทร์` / `สุดา` / `ธนวัฒน์` / `พลอย`
  - 销售：`มะลิ` / `อรุณ` / `สมชาย`
- 当 `lang === 'zh'` 或 `'en'` 时，保留 `Narin` / `Suda` / `Thanawat` / `Ploy` 及 `Mali` / `Arun` / `Somchai`。

#### C. `ProductScreen` 三步界面升级
- 左侧导航栏第 4 项由旧版「对账 / Statements」改为「团队成效 / Insights / ผลงานทีม」（仍保留图标与极简结构）。
- **Step 0（接收并分配 / Hero 桌面主图）**：
  - 保留 3 张门店 KPI 卡片 + 4 行客户表（已本地化名称）。
  - 在 KPI 与表格之间加入一条单行紧凑的 **AI 门店提醒条**（如 `AI 今日简报 · 2 条待分配 · 3 场今日试驾`，不增加过多高度，保证 Hero 比例依然利落）。
- **Step 1（试驾日程与跟进）**：
  - 保留 3 条预约试驾日程，客户名全量本地化，展示紧凑的时间 + 车型 + 状态标签。
- **Step 2（替换旧版 `฿ 3,500 账单已锁` CPL 对账卡片 → 「AI 进度复盘与门店 Top 3」）**：
  - 展示两块并列/上下清爽卡片：
    1. **本周门店 Top 3 迷你卡**：1/2/3 名次徽章 + 本地化销售名 + 试驾/响应指标。
    2. **AI 进度摘要预览卡**：展示一条简短的多语言跟进结论（如客户关注点与建议下一步），体现「老板看摘要 + 团队有激励」的核心卖点。

#### D. `ProductPhone` 升级（替换死板灰色 `phone-note-lines`）
- 顶部由旧版 `3 待接收` 升级为精致的 **今日跟进闭环胶囊**（迷你圆环图标 + `今日闭环 2/3` / `Ring 2/3` / `งานวันนี้ 2/3`）。
- 2 张客户卡片：
  - 去除 `.phone-note-lines` 两条假灰线。
  - 第 1 张卡片显示 `客户名 + 车型 + 阶段` + 一枚简洁的 `AI LINE 草稿已就绪` 蓝色轻胶囊。
  - 第 2 张卡片显示 `客户名 + 车型 + 试驾时间（10:30）`。

#### E. 同步更新首页与试用页 Step 2 文案（不动 FAQ）
- `lib/site-copy.ts`：
  - `steps[2]`：
    - `zh`: `'AI 复盘与团队激励'`
    - `en`: `'AI summaries & team pace'`
    - `th`: `'สรุป AI และผลงานทีม'`
  - `stepBodies[2]`：
    - `zh`: `'用 AI 总结跟进进展并生成泰语提醒，结合每日跟进闭环与本周 Top 3，帮助店长看清全店节奏并随时导出记录。'`
    - `en`: `'Summarize follow-up notes with AI, send clear Thai reminders, and track daily follow-up rings and weekly showroom Top 3 with full CSV export.'`
    - `th`: `'ให้ AI ช่วยสรุปบันทึกการติดตามและแนะนำขั้นตอนถัดไป พร้อมวงแหวนงานประจำวันและ Top 3 ประจำสัปดาห์ และส่งออกข้อมูลได้ทุกเมื่อ'`
  - 同时微调 `intro`（去除「核对月度成效 / monthly statements」的旧 CPL 暗示，改为「记录跟进、用 AI 生成 LINE 话术并跟踪全店试驾节奏」）、`managerBody`（改为「分配线索、查看 AI 进度摘要、管理试驾日程与团队表现」）。
  - `publicGrowthCopy[lang].intro`（同步用于 `/demo` 页面 `meta.description` 与 H1 副标题）：
    - `zh`: `'用门店示例数据体验线索分配、AI LINE 跟进话术、试驾预约与团队 Top 3，无需注册。'`
    - `en`: `'Try lead assignment, AI LINE follow-up drafts, test-drive booking, and showroom Top 3 with sample data. No signup required.'`
    - `th`: `'ลองมอบหมายลีด สร้างข้อความติดตาม LINE ด้วย AI นัดทดลองขับ และดู Top 3 โชว์รูมด้วยข้อมูลตัวอย่าง ใช้ได้ทันทีไม่ต้องสมัคร'`
- `lib/recruitment-copy.ts`：
  - `previewTabs[2]`：
    - `zh`: `'AI 复盘与团队激励'`
    - `en`: `'AI insights & Top 3'`
    - `th`: `'สรุป AI และผลงานทีม'`
  - **严格不改动** `siteCopy[lang].faqQ/faqA` 与 `recruitmentCopy[lang].faqQ/faqA`，确保 `tests/ai-seo-compare.test.cjs` 的 40–60 词长度与结构化数据校验零回归。

---

### 3.3 恢复官网各处 `/demo` 入口（兼顾 SEO 测试契约）

1. **首页 Hero (`app/landing.tsx`)**：
   - 主按钮保持 `申请 30 天免费试用` (`/pilot?lang=${lang}`)。
   - 次链接由 `#workflow` 升级为直达互动演示 `试用互动演示 >` (`/demo?lang=${lang}`，使用 `publicGrowthCopy[lang].demoCta`)；顶部导航已有 `工作流程` (`#workflow`) 锚点，功能无损失。
   - 在 `#workflow` 流程演示面板文案下方也放一枚轻量的 `打开全功能互动演示 >` 链接，方便看完流程介绍的访客直接上手。
2. **试用招募页预览区 (`app/pilot/recruitment.tsx`)**：
   - 在 `PilotPreview` 的截图预览与视频预览下方，增加居中次级按钮 `打开互动演示（无需注册）` (`/demo?lang=${lang}`)，让还在犹豫填表的车行老板先玩 1 分钟沙盒再决定申请。
3. **全局页脚 (`app/site-footer.tsx`)**：
   - 在「产品 / Product / ผลิตภัณฑ์」列新增 `{ path: '/demo', zh: '互动演示', en: 'Interactive Demo', th: 'เดโมแบบโต้ตอบ' }`，排在 `方案与定价` 与 `30 天免费试用` 之间。
4. **保持既有 SEO 隔离**：
   - **不修改** `public/llms.txt`、`lib/guides-data.ts`、`lib/sitemap-pages.json`（保留 `tests/ai-seo-compare.test.cjs` 和 `tests/guides-seo.test.cjs` 全部断言通过）。

---

## 4. 视觉与响应式验收标准

| 维度 | 验收标准 |
| :--- | :--- |
| **Apple HIG 视觉** | 所有卡片 `#ffffff` + `1px solid var(--apple-border)` + 柔和阴影；无渐变花哨装饰；无无用眉标；主蓝 `#0071e3` 仅用于主 CTA / 选中态 / 链接 |
| **三语与泰语排版** | `zh` / `en` / `th` 完整覆盖，无中英泰混杂；泰语客户名与销售名在 `/demo`、`/`、`/pilot` 全本地化；`:lang(th)` 使用 `Noto Sans Thai`、`line-height: 1.65`、`letter-spacing: 0` |
| **桌面端 (`1440×900`)** | `/demo` 容器对齐 `1180px`；店长端 4 KPI + 主栏 + 侧栏比例均衡；抽屉打开时层级高于内容且支持 `Esc`/点击遮罩关闭；销售详情 2 列排布清晰 |
| **移动端 (`390×844`)** | 零水平溢出（`scrollWidth <= innerWidth`）；所有可点击按钮/标签/输入框高度 `≥44px`；表单字号 `≥16px` 防 iOS 缩放；`ProductPhone` 与 `ProductScreen` 在小屏无文字截断叠字 |
| **交互闭环** | 店长分配 `Narin P.` → 切销售视图选中该销售 → 圆环待办数增加 → 点进客户详情 → 确认接单 → 生成并复制泰语 LINE 话术 → 填入备注并保存 → 切回店长抽屉点「翻译并总结进展」能看到 AI 摘要与泰语建议；点「重置演示」完整恢复初始状态 |

---

## 5. 测试与验收清单

1. **静态类型检查**：`npx tsc --noEmit` 零错误。
2. **既有单元测试全绿**：
   - `node --test tests/week1-growth.test.cjs`（保留 `demoMonthlyStatement`、`createDemoState`、`demoReducer`、`demoJsonLd` 全部通过）
   - `node --test tests/sales-view-ux.test.cjs`
   - `node --test tests/ai-seo-compare.test.cjs`
   - `node --test tests/guides-seo.test.cjs`
   - `node --test tests/recruitment.test.cjs`
   - `node --test tests/ai-copilot.test.cjs`
   - `node --test tests/gamification.test.cjs`
3. **新增批次 2 单元测试（扩展 `tests/sales-view-ux.test.cjs` 或新建 `tests/public-demo.test.cjs`）**：
   - 验证 `lib/demo-ai.ts` 三语确定性输出（LINE 草稿含客户名与车型、`ครับ`/`ค่ะ` 切换正确、无备注时返回空状态、有备注时输出卡点+下一步+泰语建议、门店简报动态响应未分配/待接单数量、Top 3 随交车/试驾动作变化）。
   - 验证 `ProductScreen`（`step=0/1/2`）与 `ProductPhone` 在 `th` 模式下渲染泰语姓名且无旧版 `฿ 3,500` / `phone-note-lines`。
   - 验证 `/` 和 `/pilot` 页面包含 `/demo` 入口链接。
4. **生产构建与线上真机视口验收**：
   - 部署至 ECS（`/opt/mcar-lead`）并重启 `mcar-lead.service`。
   - 浏览器真实验收 `/demo`（`zh` & `th`，`1440×900` & `390×844`：店长 KPI 筛选 + 抽屉 AI 摘要 + 今日简报 + Top 3；销售端圆环 + 列表点进详情 + AI LINE 话术 + 接单推进）、`/`（Hero 预览图 + 3 步流程切换 + `/demo` 入口）、`/pilot#preview`（预览卡片 + `/demo` 入口）。
