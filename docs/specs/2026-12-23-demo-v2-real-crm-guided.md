# Spec: `/demo` v2 — 1:1 真实后台界面 + 3 步单焦点引导（方案 A）

- **日期**：2026-12-23
- **负责人**：Antigravity（CEO + PM + Designer）
- **目标页面**：`/demo`（泰 / 英 / 中三语）
- **涉及文件**：
  - `app/demo/demo-screen.tsx`
  - `app/demo/demo.css`
  - `lib/demo-copy.ts`
  - `tests/public-demo.test.cjs`
- **保持不动**：`lib/demo-state.ts`、`app/sales-tour.tsx`、`app/sales-tour.css`、`app/landing.tsx`、`app/guide/`、`app/pilot/`、`app/referral-card.tsx`、`app/crm.tsx`、`app/globals.css`。

---

## 1. 上一版（`64bec5c`）的核心问题

1. **与真实后台 `/app` 不一致**：自绘了三圆点窗口、无左侧毛玻璃侧边栏、无线索表格与来源彩点；AI 聊天框直接摊开在右栏第一位，而真实后台在 `+ 新增客户` 弹窗里（`CustomerCapture` + `ChatImport`）；销售端多出右侧冗余说明大卡。
2. **交互仍太复杂**：顶部 3 个步骤按钮与全屏 20+ 可点控件同时争抢注意力，首次访客不知道先点哪里、点完看哪里。

---

## 2. 方案 A 架构：1:1 真实后台 + 3 步单焦点引导

### 2.1 单焦点引导条（`.demo-guide-bar`）
- 位于演示界面正上方，简洁单行条：
  - 左侧：当前步骤进度圆点（`1 / 2 / 3`）+ **仅显示当前一步的 1 句指引文案**。
  - 右侧：1 个轻按钮（`帮我演示这一步` / 全部完成后为 `重新走一遍`）+ 轻量 `自由体验` 开关（开启后隐藏聚光高亮框，用户可自由操作全部功能）。
- **每一步全屏只亮 1 个目标（`.is-spotlight` 蓝色柔光呼吸环 + `点这里` 小标）**：
  1. **Step 1（店长端 · AI 解析泰语聊天）**：高亮右上角 `+ 新增客户`；打开弹窗后依次高亮 `提取需求` → `保存并分配给销售`。
  2. **Step 2（销售端 · 防飞单 + AI LINE 话术）**：提交后自动切至销售手机端并打开刚分配的新线索，高亮 `确认接单`；接单后直接弹出可复制的泰/中/英 AI LINE 话术（高亮 `复制`），并在操作卡下方提供 `下一步：切回店长看 AI 摘要 →`。
  3. **Step 3（店长端 · 看懂泰语跟进摘要）**：切回店长桌面端并高亮 `Kanya T. / กัญญา ท.`（含真实泰语分期记录）的 `详情` 按钮；点开右侧抽屉即默认展开 AI 进度摘要、卡点、建议下一步和可复制的泰语辅导建议，3/3 体验完成。

### 2.2 店长桌面视图（`.demo-crm-shell`，1:1 对齐 `app/crm.tsx`）
- **左侧毛玻璃侧边栏（`.demo-sidebar`）**：`<Brand />` + 3 项核心导航（`工作台` / `线索` / `试驾预约`，带实时数字徽章）+ 底部店长信息（`MCar Motors`）。
- **顶部毛玻璃栏（`.demo-crm-topbar`）**：当前栏目面包屑 + 橙色 `示例数据` 胶囊 + `店长桌面视图 / 销售手机视图` 分段切换。
- **主画布（`#f5f5f7`）**：
  - `.page-heading`：栏目名 + 主按钮 `+ 新增客户`（Step 1 高亮目标）。
  - 4 张带 `.stat-icon` 的 `.stat` KPI 筛选卡（`全部线索` / `待分配` / `已约试驾` / `已交车`，`tabular-nums`）。
  - 双栏 `.demo-grid-main`（`minmax(0, 1fr) 304px`）：
    - **左栏**：真实 `.card` + HTML `<table>`（`.demo-lead-table`），列包含：`客户`（首字母头像 + 姓名 + 可选意向徽章）、`意向车型`（车型 + 来源彩点）、`阶段`（真实 `.pill` 徽章 + 试驾时间）、`负责人`（名字或就地分配 `<select>`）、`操作`（`详情` 按钮，Step 3 高亮 `Kanya T.`）。窄屏 `< 720px` 自动退化为紧凑堆叠卡片。
    - **右栏**：仅保留 2 张真实后台卡片——**今日 AI 门店简报**（默认展开，对齐 `.ai-card`）+ **本周门店 Top 3**（对齐 `.top3-card`）。**彻底移除摊开在右栏的巨型建档表单。**
- **1:1 真实 `+ 新增客户` 弹窗（`.demo-modal`，对齐 `CustomerCapture` + `ChatImport`）**：
  - 浅蓝 `.desk-import` 面板默认展开，预填泰语询价消息（`sampleChat.th`），另附 1 个 `带姓名的建档消息` 预设芯片；支持任意粘贴编辑。
  - 点击 `提取需求` 调用真实 `readChat()` + `advice()`（`lib/sales-desk.ts`），渲染结构化提取卡片并自动填入 `姓名`（原文无姓名时用 `Nida` / `นิดา` 占位，不覆盖手动输入）、`车型`、`分配给销售`（默认 `Mali`）。
  - 提交后调用 `demoReducer` 的 `add` + `assign`，关闭弹窗，弹出 Toast，自动进入 Step 2 销售手机视图并定位到这条新线索。
- **1:1 真实右侧详情抽屉（`.demo-drawer`，对齐 `managerDetail()`）**：
  - 粘性顶栏 + 阶段徽章 + 负责人 + `预览销售视角` 按钮 + **AI 进度摘要**（有备注时默认直接展开）+ 真实 `.activity` 时间轴跟进记录。

### 2.3 销售手机视图（`.demo-sales-stage`，1:1 对齐 `.sales-live`）
- **去掉上一版右侧冗余的「数据隔离与同步状态」伴随大卡片**。
- 桌面端居中呈现单列 `430px` 手机视口（浅边框与柔和阴影）；移动端 `< 600px` 自动去边框全宽原生显示。
- 顶部栏：`<Brand />` + 销售顾问切换器（`Mali` / `Arun` / `Somchai`）+ `返回店长` 按钮。
- 细蓝 `.demo-isolation-bar`（对齐真实 `.trial-bar`）：单行实时证明防飞单隔离，例如 `防飞单隔离：Mali 仅可见分给自己的 2/5 条线索（其余 3 条已隐藏）`。
- 今日跟进闭环横幅 + 3 个下划线标签（`待处理` / `进行中` / `全部`，对齐 `.phone-tabs`）+ `.phone-lead` 卡片。
- 详情态：粘性返回顶栏 + `.sales-action-card`（`确认接单` / 推进状态 / 写备注）+ 默认展开的 **AI LINE 跟进话术**（泰/中/英 + `ครับ / ค่ะ` + 复制 + 填入备注）+ 时间轴记录。

### 2.4 收尾薄玻璃转化区（`.demo-aha-cta`）
- 保留 Apple 薄玻璃丝带卡（复用 `--glass-ribbon`、`--glass-surface-strong`、`--glass-blur`）。
- 未完成时克制低调；完成 1–3 步后呈现绿色已完成进度徽章与对应转化文案 + `申请 30 天免费试用` + `查看方案与价格`。
- `/demo` 不渲染 `ReferralCard`、`<SalesTour>`、`demo-conversion` 或 `demo-sales-companion`。

---

## 3. 验收标准

1. `npx tsc --noEmit` 0 报错。
2. `node --test tests/public-demo.test.cjs tests/sales-view-ux.test.cjs tests/week1-growth.test.cjs tests/sales-desk.test.cjs` 全部通过（且扩展 SSR 校验覆盖 `th`/`en`/`zh` 三语）。
3. `npm run build` 生产构建通过。
4. 三道验收门自查：最小字号 ≥ `12px`、泰语行高 ≥ `1.65`、三语文案零 AI 套话、零横向溢出、全部交互路径闭环可用。
