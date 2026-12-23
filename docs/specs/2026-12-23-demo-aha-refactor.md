# Spec: 交互式演示页 `/demo` 重构（Aha-Moment 优先 + Apple HIG 桌面/手机框 + 去除静态说明与邀请同行模块）

- **日期**：2026-12-23
- **负责人**：Antigravity（CEO + PM + Designer）
- **开发执行**：Codex CLI
- **目标页面**：`/demo`（含泰 / 英 / 中三语）
- **涉及文件（唯一允许修改）**：
  - `app/demo/demo-screen.tsx`
  - `app/demo/demo.css`
  - `lib/demo-copy.ts`
  - `tests/public-demo.test.cjs`
- **禁止修改**：`lib/demo-state.ts`、`app/sales-tour.tsx`、`app/sales-tour.css`、`app/landing.tsx`、`app/guide/`、`app/pilot/`、`app/referral-card.tsx`、任何生产配置或推送操作。

---

## 1. 问题与目标

1. **原页面痛点**：
   - 中间或底部突兀出现一块纯白 `.demo-conversion` 卡片，孤零零放一个「申请 30 天免费试用」按钮，缺乏体验铺垫。
   - 店长桌面视图像是平铺的白色表单堆叠，AI 门店简报默认折叠、AI 进度摘要需多点一次才展开，新增线索只是普通空白输入框，无法现场体感 AI 解析泰语聊天。
   - 销售手机视图在桌面端拉宽到 920px，缺乏真实手机端操作体感与“防飞单数据隔离”的直观证明；AI LINE 话术默认隐藏。
   - 线上旧版本残留静态 `<SalesTour>`（`id="sales-ai"`，只有说明不能动手）和 `ReferralCard`（邀请同行展厅）。
2. **本次重构目标**：
   - 让访客在 `/demo` 直接动手体验 3 个核心 Aha Moment：**AI 解析泰语聊天建档**、**销售手机接单与多语 AI LINE 话术**、**店长看懂泰语进度摘要与每日简报**。
   - 将静态 AI 说明与 `ReferralCard` 彻底排除在 `/demo` 之外，把原纯白 `.demo-conversion` 替换为 Apple 薄玻璃丝带收尾区（随体验完成度动态切换文案与已完成徽章）。
   - 严格保持 `tests/public-demo.test.cjs`、`tests/sales-view-ux.test.cjs`、`tests/week1-growth.test.cjs`、`tests/sales-desk.test.cjs` 现有契约绿灯。

---

## 2. 信息架构与交互 Spec

### 2.1 顶部介绍区（`.demo-intro`）
- 保留 `<h1>`（`copy.title`）、`<p>`（`copy.intro`）和右上角轻量 `重置演示` 按钮（`.demo-reset`）。
- 重置时恢复初始线索状态、清空已完成里程碑、重置 `role = 'manager'`、`salesperson = 'mali'`、`briefOpen = true`、递增 `formVersion`。

### 2.2 角色切换 + 三步互动体验导航条（`.demo-journey`）
- 左侧：Apple 分段切换器（`店长桌面视图` / `销售手机视图`），下方或同排保留简短说明 `copy.sampleOnly`。
- 右侧/下方紧凑横排：3 个可点击的 **Aha-Moment 体验步骤按钮**（`aria-pressed` / `data-done`）：
  1. `chat`（AI 解析泰语聊天）：点击后切到店长视图，滚动并聚焦到 AI 聊天提取器，自动填入泰语示例 1（BYD Dolphin 预算 60 万、月供 9,000、周六带家人试驾），并标记 `chat` 完成。手动点击预设示例、点击 `importChat` 或通过聊天提交新线索时，同样标记 `chat` 完成。
  2. `sales`（销售接单与 LINE 话术）：点击后切到销售手机视图并直接打开一条待操作线索（优先 `sample-2` Pim S. / พิม ส. 若在 `mali` 名下，否则打开当前销售的第一条线索）。用户在销售视图执行接单 / 推进 / 保存备注 / 预约试驾 / 复制话术 / 填入跟进记录任一动作时，标记 `sales` 完成。
  3. `manager`（店长看懂泰语摘要与简报）：点击后切到店长视图并直接打开 `sample-3`（Kanya T. / กัญญา ท.，含真实泰语分期跟进备注）的详情抽屉，访客立刻看到展开的 AI 进度摘要。用户主动打开任意带备注的线索抽屉或点击 AI 门店简报中的任务时，同样标记 `manager` 完成。
- 已完成的步骤使用柔和苹果绿底（`var(--apple-green-soft)`）+ 绿字（`var(--apple-green)`）+ `Check` 图标。

### 2.3 店长桌面视图（`.demo-desktop-frame`）
- **仿 macOS 桌面应用窗口外框**：
  - 顶部极简窗口栏（`.demo-window-bar`）：3 个克制中性圆点 + `MCar Lead · MCar Motors · Bangkok` + 右侧动态统计摘要（如 `5` 条线索）。
  - 窗口内部为柔和灰底（`var(--apple-bg-alt)`），内含：
    - 4 张 KPI 筛选卡（`全部线索` / `待分配` / `已约试驾` / `已交车`），使用 `tabular-nums`，保留点击筛选与 `aria-pressed`。
    - 双栏工作区（`>= 900px` 为 `1.52fr : 1fr`）：
      - **左栏：门店线索列表（`.demo-leads`）**
        - 每行左侧增加柔和圆角首字母头像（`.demo-lead-avatar`，用 4 组温和低饱和色按 index/id 循环，呼应首页 `ProductScreen`）。
        - 保留姓名、车型 + 区域、最新备注节选（含泰文时标 `lang="th"`）、试驾时间、阶段徽章、负责人或就地分配 `<select>`、`详情 / AI 摘要 ›` 按钮。
        - 当线索备注可由 `readChat(lastNote)` 提取出意向信号时（`readChat` + `advice` 来自 `lib/sales-desk.ts`），在姓名旁额外显示一枚克制的意向徽章（`高意向` / `持续跟进`，文案直接复用 `deskCopy[lang].high` / `deskCopy[lang].warm`）。
      - **右栏：AI 互动能力与门店脉搏**
        1. **AI 聊天提取器（升级版 `AddLead`）**：
           - 置于右栏顶部（第一顺位，让访客进页就看见可玩的 AI 入口）。
           - 提供 2 个一键体验按钮（`.demo-preset-row`）：
             - 预设 1（泰语）：`สนใจ BYD Dolphin งบ 600,000 บาท ผ่อนเดือนละไม่เกิน 9,000 บาท เสาร์นี้อาจพาครอบครัวไปลองขับ`（可直接使用 `sampleChat.th` 或明确定义常量）。
             - 预设 2（按当前界面语言展示的客户建档示例）：包含客户名与 `BYD ATTO 3` 及预算/试驾意向，方便一键体验 `姓名 + 车型 + 预算` 全量提取。
           - `<textarea>` 内容非空时，**实时调用真实的 `readChat(chat)` + `advice(review.cues)`**（来自 `lib/sales-desk.ts`）和 `parseDemoChat(chat)`（保留 `demo-state.ts` 兼容），在输入框下方立即渲染薄底预览卡（`.demo-extract-preview`）：
             - 顶部：来源标签（`deskCopy[lang].local` 或 `aiCopy[lang].demoPreview`）+ 意向徽章（`high` / `warm` / `unknown` / `hold`）。
             - 结构化字段网格：识别到的车型、预算（`฿600,000`）、月供目标（`฿9,000`）、客户姓名（若识别到）。
             - 信号标签列表（复用 `deskCopy[lang].cues[cue]`）与 AI 建议下一步（`deskCopy[lang].action[hint.focus]`）。
           - **保留** 姓名/车型两个手动输入字段、`importChat` 按钮（存在 `parsed.name || parsed.model` 时显示）和主提交按钮（`addButton` / 当聊天里识别到有效内容且未手填时显示 `copy.addFromChat`）。
        2. **今日 AI 门店简报**：
           - **`briefOpen` 默认设为 `true`**，进页直接看到按优先级排列的实时待办任务（`优先` / `其次` / `稍后` + 数量），点击任一任务筛选并滚动到左侧线索列表，同时标记 `manager` 里程碑完成。保留刷新按钮。
        3. **本周门店 Top 3**：
           - 保留响应速度 / 预约试驾 / 已交车切换与动态排序。
- **店长详情抽屉（`ManagerDrawer`）**：
  - 打开任何带有备注的线索（`lead.notes.length > 0`）时，**默认直接展开 AI 进度摘要**（`useState(lead.notes.length > 0)`），立刻看到 进展概述 / 当前卡点 / 建议下一步 / 发给销售的泰语建议 + 一键复制按钮（无需多点一次）。
  - 备注为空时保留空态引导（`ai.summaryEmpty` + `copy.tryNotes`）。

### 2.4 销售手机视图（`.demo-sales-stage`）
- **桌面端（`>= 900px`）双栏布局**：
  - **左栏（固定 `390px` 真实 iPhone 比例外框 `.demo-phone-device`）**：
    - `36px` 圆角柔和外框、`1px` 细边、轻阴影（`var(--shadow-device)`），顶部紧凑状态条含小型灵动岛装饰与 `MCar Lead · Sales`。
    - 手机框内依次呈现：销售顾问切换（Mali / Arun / Somchai）、防飞单隐私隔离标签、今日跟进闭环圆环、`待处理 / 进行中 / 全部` 分段 tab、可点击线索卡，以及详情态（`SalesDetail`）。
    - **`Drafts`（AI LINE 跟进话术）在详情页默认直接展示结果**（`variant` 初始值为 `0` 而非 `-1`），访客点进任意线索即可看到立即可用的泰 / 中 / 英话术、切换 `ครับ / ค่ะ`、点击 `换一批`、`复制`、`填入跟进记录`。
  - **右栏（`.demo-sales-companion` 数据隔离与店长同步看板）**：
    - 实时统计当前销售看到的线索数 vs 门店总线索数（例如：`当前视图仅显示 2 / 5 条线索`，以及 `其余 3 位客户的资料对当前销售不可见`），用真实动态数字证明防飞单隔离。
    - 显示当前销售的今日闭环百分比、已接单数，以及 `切回店长桌面查看同步变化 →` 按钮。
- **移动端（`< 900px`）**：
  - 自动去除外层手机装饰边框与灵动岛，直接全宽呈现原生移动端操作界面（无双层边框挤压），同步看板紧凑叠放于下方。

### 2.5 体验后转化收尾区（`.demo-aha-cta`，替代原纯白 `.demo-conversion`）
- **彻底删除** `.demo-conversion` 纯白盒子。
- 改为 Apple **薄玻璃丝带底图区域**（复用 `--glass-ribbon` + `--glass-surface-strong` + `--glass-blur` + `1px` `--glass-border`，与首页 `.site-team` 同源）：
  - **未体验状态（`completedCount === 0`）**：克制、不打扰，提示用户可先体验上方 3 项功能，或直接带着真实线索开始 30 天免费试用。
  - **已体验状态（`completedCount >= 1`）**：展示绿色已完成胶囊（如 `已完成 2/3 项核心体验` + 已完成的步骤名列表），引导文案切换为「刚体验的流程，15 分钟即可在你展厅上线」，突出 Aha Moment 后的自然转化。
  - 操作按钮：
    - 主按钮：`copy.pilot` → `pilotUrl`（点击触发 `trackEvent('demo_pilot_click', { lang, milestones: completedCount })`）。
    - 次要文字链接：`copy.viewPricing` → `/pricing?lang=${lang}`。
- `/demo` 页面**严禁**出现 `ReferralCard`（邀请同行展厅）与 `<SalesTour>`（`id="sales-ai"`）。

---

## 3. 精确三语文案定稿（新增字段，严禁 AI 套话）

保留 `lib/demo-copy.ts` 中现有所有字段不变，新增 `demoAhaCopy`（导出 `Record<Locale, ...>`）：

### 中文 (`zh`)
- 窗口栏：`windowTitle`: `'MCar Lead · MCar Motors · 曼谷'`, `windowCount`: `'{n} 条线索'`
- 体验步骤（`steps`）：
  - `chat`: `'AI 解析泰语聊天'`
  - `sales`: `'销售手机与 LINE 话术'`
  - `manager`: `'店长泰语摘要与简报'`
- 体验条标题：`journeyTitle`: `'点选体验 3 个核心场景'`
- AI 提取器：
  - `presetLabel`: `'一键填入示例消息'`
  - `presetThai`: `'泰语分期与试驾咨询'`
  - `presetNamed`: `'带姓名的建档消息'`
  - `presetNamedText`: `'姓名：Nida\n车型：BYD ATTO 3\n预算 85 万泰铢，想约本周末试驾'`
  - `extractTitle`: `'实时解析结果'`
  - `budget`: `'识别预算'`
  - `monthly`: `'目标月供'`
  - `detectedModel`: `'识别车型'`
  - `detectedName`: `'客户姓名'`
  - `nextStep`: `'建议下一步'`
  - `addFromChat`: `'一键添加这条线索'`
- 销售手机与伴随看板：
  - `phoneBar`: `'MCar Lead · 销售端'`
  - `companionTitle`: `'数据隔离与同步状态'`
  - `isolationStat`: `'当前可见 {shown} / {total} 条'`
  - `isolationDetail`: `'其余 {hidden} 位客户的联系方式对当前销售不可见，避免跨员撞单。'`
  - `syncRing`: `'今日跟进进度'`
  - `syncAccepted`: `'已接单线索'`
  - `backToManager`: `'切回店长桌面查看同步'`
- 收尾薄玻璃 CTA：
  - `ctaProgress`: `'已完成 {done}/3 项体验'`
  - `ctaIdleTitle`: `'用展厅里的真实线索试跑 30 天'`
  - `ctaIdleBody`: `'独立门店空间，无需绑卡，支持协助导入现有 Excel 与 LINE 线索。'`
  - `ctaAhaTitle`: `'刚体验的流程，15 分钟即可在展厅上线'`
  - `ctaAhaBody`: `'开通独立门店空间，30 天免费试用，无需绑卡。我们协助迁移原有表格。'`
  - `viewPricing`: `'查看方案与价格'`

### 英文 (`en`)
- 窗口栏：`windowTitle`: `'MCar Lead · MCar Motors · Bangkok'`, `windowCount`: `'{n} leads'`
- 体验步骤（`steps`）：
  - `chat`: `'AI Thai chat extraction'`
  - `sales`: `'Sales phone & LINE reply'`
  - `manager`: `'Manager summary & brief'`
- 体验条标题：`journeyTitle`: `'Try 3 core workflows'`
- AI 提取器：
  - `presetLabel`: `'Load a sample chat'`
  - `presetThai`: `'Thai finance & test drive'`
  - `presetNamed`: `'Inquiry with name'`
  - `presetNamedText`: `'Name: Nida\nModel: BYD ATTO 3\nBudget ฿850,000. Looking to test drive this weekend.'`
  - `extractTitle`: `'Live extraction'`
  - `budget`: `'Budget'`
  - `monthly`: `'Monthly target'`
  - `detectedModel`: `'Model'`
  - `detectedName`: `'Name'`
  - `nextStep`: `'Suggested next step'`
  - `addFromChat`: `'Add this lead'`
- 销售手机与伴随看板：
  - `phoneBar`: `'MCar Lead · Sales'`
  - `companionTitle`: `'Isolation & live sync'`
  - `isolationStat`: `'Showing {shown} of {total} leads'`
  - `isolationDetail`: `'{hidden} other customers stay hidden from this salesperson to prevent overlap.'`
  - `syncRing`: `'Daily ring progress'`
  - `syncAccepted`: `'Accepted leads'`
  - `backToManager`: `'Back to manager view'`
- 收尾薄玻璃 CTA：
  - `ctaProgress`: `'{done}/3 workflows tried'`
  - `ctaIdleTitle`: `'Test it with real showroom leads for 30 days'`
  - `ctaIdleBody`: `'Private store workspace, no card required, with help moving from Excel and LINE.'`
  - `ctaAhaTitle`: `'Bring this workflow to your showroom in 15 minutes'`
  - `ctaAhaBody`: `'Start a private 30-day pilot with no card required. We help import your existing sheets.'`
  - `viewPricing`: `'See plans & pricing'`

### 泰文 (`th`)
- 窗口栏：`windowTitle`: `'MCar Lead · MCar Motors · กรุงเทพฯ'`, `windowCount`: `'{n} ลีด'`
- 体验步骤（`steps`）：
  - `chat`: `'AI แยกข้อมูลจากแชตไทย'`
  - `sales`: `'หน้าจอมือถือเซลส์และ LINE'`
  - `manager`: `'สรุปไทยและรายงานผู้จัดการ'`
- 体验条标题：`journeyTitle`: `'ลองเล่น 3 ขั้นตอนหลัก'`
- AI 提取器：
  - `presetLabel`: `'ลองใส่ข้อความตัวอย่าง'`
  - `presetThai`: `'แชตไทยถามผ่อนและลองขับ'`
  - `presetNamed`: `'แชตพร้อมชื่อลูกค้า'`
  - `presetNamedText`: `'ชื่อ: นิดา\nรุ่นรถ: BYD ATTO 3\nงบ 850,000 บาท อยากนัดลองขับเสาร์นี้'`
  - `extractTitle`: `'ผลแยกข้อมูลทันที'`
  - `budget`: `'งบประมาณ'`
  - `monthly`: `'ผ่อนต่อเดือน'`
  - `detectedModel`: `'รุ่นรถ'`
  - `detectedName`: `'ชื่อลูกค้า'`
  - `nextStep`: `'ขั้นถัดไปที่แนะนำ'`
  - `addFromChat`: `'เพิ่มลีดนี้ทันที'`
- 销售手机与伴随看板：
  - `phoneBar`: `'MCar Lead · ฝ่ายขาย'`
  - `companionTitle`: `'การแยกข้อมูลและซิงก์สด'`
  - `isolationStat`: `'เห็น {shown} จาก {total} ลีด'`
  - `isolationDetail`: `'อีก {hidden} รายการถูกซ่อนจากเซลส์คนนี้ เพื่อกันลูกค้ารายเดียวกันชนกัน'`
  - `syncRing`: `'ความคืบหน้าวันนี้'`
  - `syncAccepted`: `'ลีดที่รับงานแล้ว'`
  - `backToManager`: `'กลับไปดูมุมมองผู้จัดการ'`
- 收尾薄玻璃 CTA：
  - `ctaProgress`: `'ลองครบแล้ว {done}/3 ขั้นตอน'`
  - `ctaIdleTitle`: `'ลองใช้กับลีดจริงของโชว์รูมฟรี 30 วัน'`
  - `ctaIdleBody`: `'พื้นที่ร้านส่วนตัว ไม่ต้องใช้บัตร พร้อมช่วยย้ายข้อมูลจาก Excel และ LINE'`
  - `ctaAhaTitle`: `'เริ่มใช้งานจริงในโชว์รูมได้ภายใน 15 นาที'`
  - `ctaAhaBody`: `'เปิดพื้นที่ร้านส่วนตัว ทดลองฟรี 30 วันไม่ต้องใช้บัตร เราช่วยนำเข้าตารางเดิมให้'`
  - `viewPricing`: `'ดูแพ็กเกจและราคา'`

---

## 4. Apple HIG 样式标准（`app/demo/demo.css`）

- 最小字号 ≥ `12px`，禁用 `9px–11px`；数字统一 `font-variant-numeric: tabular-nums`。
- `:lang(th)` 行高 ≥ `1.65`，避免泰语上下音调裁切。
- 卡片使用 `#ffffff` + `1px solid var(--apple-border)` + `var(--shadow-card)`；薄玻璃只用于窗口栏 / 收尾丝带卡 / 抽屉遮罩。
- 禁用 `border-color: currentColor` 跳变；所有按钮/卡片 `:hover:not(:disabled)` 使用 `160–180ms ease` 平滑过渡，遵循 `prefers-reduced-motion: reduce`。
- `375px`、`768px`、`1440px` 零横向溢出。

---

## 5. 验收门禁

1. `npx tsc --noEmit` 通过（0 报错）。
2. `node --test tests/public-demo.test.cjs tests/sales-view-ux.test.cjs tests/week1-growth.test.cjs tests/sales-desk.test.cjs` 全部通过。
3. `tests/public-demo.test.cjs` 新增 SSR 断言验证 `/demo`：
   - 渲染 `demo-journey`、`demo-desktop-frame`、`demo-aha-cta`、默认展开的 AI 门店简报任务列表、实时聊天提取预设按钮。
   - 不包含 `referral-card`、`邀请同行展厅`、`id="sales-ai"`、`demo-conversion`。
4. `npm run build` 生产构建通过。
