# Product Spec — MCar Lead 轻游戏化激励系统（MVP v1）

- **文档状态**：Draft v1.0（待创始人确认后派发 Codex 执行）
- **负责人**：Antigravity（CEO + PM + Designer）
- **目标版本**：CRM 核心工作台 MVP v1（零数据库表迁移，纯派生计算 + Canvas 战报卡）
- **创建日期**：2026-12-12
- **适用仓库**：`hijabcantic-dotcom/mcar`

---

## 1. 产品目标与战略定位

### 1.1 解决的核心问题
泰国车行（二手车展厅与中国新能源 4S 店）启用 CRM 失败的第一大阻力，是一线销售（เซลส์）把 CRM 视为“老板监控工具”，导致接单慢、到期回访不记录、客户停留在个人 LINE 里。

本版本引入**极轻、克制、防刷分**的本土化轻游戏化机制，目标只有两个：
1. **对一线销售**：把枯燥的“填跟进记录”转化为清晰、有掌控感的每日闭环（类似 Apple Watch 健身圆环）与连胜正反馈（类似 Shopee 每日连胜）。
2. **对展厅店长 / 老板**：不用天天口头催单，通过「本周 Top 3 荣誉榜 + 一键导出 LINE 群表扬图」用正向认可带动团队节奏（顺应泰国职场 *Sanuk* 氛围与重面子 *หน้าตา* 文化）。

### 1.2 明确不做的事（Non-Goals for v1）
- **不做**虚拟金币商城、抽卡、卡通宠物/头像框或页游风等级条（会破坏 Apple HIG 极简专业质感，且高客单价汽车销售不在乎纯虚拟币）。
- **绝不公开垫底排名**：排行榜严格限制为 **Top 3 正向荣誉榜**，不展示第 4 名及以后、不展示 0 分人员、不出现“最慢/垫底”标签，避免在泰国团队内引发当众丢脸与抵触。
- **不改 SQLite 表结构**：v1 完全基于 `BusinessState` 现有时间戳与审计事件派生计算，零迁移风险，可随时开关。
- **不虚构营销数据**：对外一律**禁止**写“提高销售动力 50% 以上”等无实测依据的承诺；真实提升幅度将在大曼谷试点展厅跑满 30 天后，用系统实测的第 1 周 vs 第 4 周响应率/按时回访率数据验证。

---

## 2. 核心功能与防刷分规则（Engineering Logic）

所有时间计算统一使用 **曼谷时区 `Asia/Bangkok`（ICT, UTC+7）**：
- **自然日（`thaiDay`）**：`YYYY-MM-DD`（ICT `00:00:00` – `23:59:59`）。
- **自然周（`thaiWeek`）**：周一 `00:00:00` ICT 至周日 `23:59:59` ICT。

### 2.1 销售端：今日跟进闭环（Daily Follow-Up Ring）
复用 `Lead` 与 `Appointment` 现有字段，为当前登录销售（`actor.employeeId`）计算今日 3 项可验证工作闭环：

| 闭环项 | 待办计数（`pending`） | 今日完成计数（`done`） | 清零条件 |
| :--- | :--- | :--- | :--- |
| **1. 新线索接单** | 本人名下未关闭线索中 `acceptedAt === null` 的数量 | 今日（ICT）完成 `accept`（`acceptedAt` 落在今天）的线索数 | `pending === 0` |
| **2. 今日跟进回访** | 本人名下已接单未关闭线索中满足以下任一条件的数量：<br>① 尚未首次跟进（`firstAttemptAt === null`）；<br>② 存在到期/逾期回访（`nextFollowUpAt != null && thaiDay(nextFollowUpAt) <= today`） | 今日（ICT）在本人名下线索上提交了有效 `follow` 活动（非空 `note`）的去重线索数 | `pending === 0` |
| **3. 今日试驾安排** | 关联到本人名下线索、预约时间 `at` 落在今日（ICT）且 `status === 'booked'` 的试驾数 | 同日 `status` 为 `arrived` 或 `completed`（或已填原因 `cancelled`）的试驾数 | `pending === 0` |

**环形进度百分比（`ringPct`）与状态判定**：
- `totalDone = doneAccept + doneFollow + doneDrive`
- `totalPending = pendingAccept + pendingFollow + pendingDrive`
- 状态机（3 态，杜绝“空账号假庆祝”）：
  - **`idle`**（`totalDone === 0 && totalPending === 0`）：今日暂无待办线索，`ringPct = 0`，显示轻量提示，不触发完成庆祝。
  - **`in_progress`**（`totalPending > 0`）：`ringPct = Math.round(totalDone / (totalDone + totalPending) * 100)`。
  - **`cleared`**（`totalDone > 0 && totalPending === 0`）：`ringPct = 100`，圆环转为绿色 `#16a34a`，解锁「导出今日清零卡片（PNG）」按钮。

### 2.2 销售端：极速响应连胜（Speed Streak）
- **单条线索极速达标定义**：
  - 线索满足 `assignedAt != null && acceptedAt != null && firstAttemptAt != null`，且 **`firstAttemptAt - assignedAt <= 15 * 60 * 1000`（15 分钟内）**。
  - **防刷分关键**：仅点击“接单（`accept`）”但未真正提交首条非空跟进记录（`firstAttemptAt`）**不计入达标**，防止销售只点接单不联系客户。
- **连续达标天数（`streakDays`）计算**：
  - 按 `assignedAt` 所属的 ICT 自然日分组，取该销售最近 30 天内**有新线索分配的活跃工作日**（没有新线索分配的休息日/淡季日**自动跳过，不中断连胜**）。
  - 从最近的活跃日向前连续计数：若当日所有新分配线索（且分配已超过 15 分钟或已完成首次跟进）100% 满足 ≤ 15 分钟首次跟进，则计入连胜天数；遇到任一不达标日即终止计数。
  - 若当日有新分配线索但均在 15 分钟倒计时内且尚未超时，保留前一活跃日连胜并在界面显示「今日极速进行中」。
- **防刷分补充规则**：
  - 同一销售对**同一条线索**在 **15 分钟内**连续提交多条 `follow` 记录，只计为 1 次有效跟进动作。
  - 凡被 `statusCorrected` 撤销的活动（参照现有 `statusHistory` 的 `corrected` 集合），均不计入完成数、连胜或排行榜。

### 2.3 店长端 & 销售端共享：本周展厅 Top 3 荣誉榜（Showroom Recognition）
- **统计窗口**：本周一 `00:00` ICT 至当前时刻。
- **3 个正向维度**（默认展示 `speed`）：
  1. **极速响应（`speed`）**：本周 15 分钟内完成「接单 + 首跟」的线索数降序；同分按本周中位响应分钟数升序。至少 `1` 条才上榜。
  2. **试驾邀约（`drives`）**：本周归属该销售的试驾中，`booked` / `arrived` / `completed`（以活动时间戳落在本周为准，排除 `cancelled`）的去重预约数降序。至少 `1` 条才上榜。
  3. **订单与交车（`deals`）**：本周归属该销售且未被撤销的 `ordered` 或 `delivered` 线索去重数降序。至少 `1` 条才上榜。
- **文化与隐私铁律**：
  - 每个维度严格截取 **前 3 名（`.slice(0, 3)`）**；若本周全店某维度均无记录，展示温和空状态提示，不展示 0 分名单。
  - **PDPA 严格零泄露架构（必须由服务端聚合）**：
    - `lib/business.ts` 的 `projectState()` 会将销售视角下的其他员工线索全部剥离。
    - 因此必须在 `lib/server.ts` 的 `snapshot()` 中，于 `projectState()` **之前**调用纯函数 `buildShowroomRecognition(fullState, ctx.actor, now)`，生成严格去敏的 `recognition?: ShowroomRecognition` 挂到 `SessionState` 返回。
    - 返回结构中**严禁包含任何客户姓名、手机号、线索 ID、报价或账单字段**，仅允许：

```ts
export type RecognitionMetric = 'speed' | 'drives' | 'deals';

export interface RecognitionEntry {
  employeeId: string;
  name: string;
  thai: string;
  count: number;
  medianResponseMin?: number; // 仅 speed 维度提供
  isSelf: boolean;
}

export interface ShowroomRecognition {
  weekStart: string; // YYYY-MM-DD (ICT Monday)
  weekEnd: string;   // YYYY-MM-DD (ICT Sunday)
  boards: Record<RecognitionMetric, RecognitionEntry[]>; // 每项长度 0..3
}
```

### 2.4 一键导出 LINE 群战报图（PNG Share Card）
复用现有 `lib/loan-quote-card.ts` 的纯浏览器 Canvas 2D（`1080×1350` 竖版 4:5，零外部依赖、零服务器压力）方案，新增 `lib/recognition-card.ts`：
1. **店长端「本周展厅 Top 3 表扬卡」**：
   - 展示：展厅名称（`workspace.name`）+ 本周日期范围（ICT）+ 当前选中维度标题 + Top 3 姓名与数字 + 底部克制水印 `MCar Lead`。
   - 场景：店长点击一键下载 PNG，直接发到门店 LINE 群公开表扬，零操作成本且自带品牌自然曝光。
2. **销售端「今日跟进全清零卡」**（仅在 `ring.status === 'cleared'` 时出现）：
   - 展示：销售姓名 + 今日日期（ICT）+ `100%` 绿色圆环 + 今日已跟进数 + 极速响应连胜天数 + 底部克制水印 `MCar Lead`。
3. **PDPA 安全保证**：两类卡片均**不出现任何客户姓名、手机号、车牌或成交金额**，可安全发至任意 LINE 群。

---

## 3. Apple HIG 视觉与交互设计规范（Designer Spec）

严格对齐全站 Apple HIG 基线（`docs/COLLABORATION_BRIEF.md`）：
- **表面与层级**：使用浅色薄玻璃质感卡片（`background: rgba(255, 255, 255, 0.88)`、`border: 1px solid rgba(15, 23, 42, 0.08)`、`border-radius: 18px`、`box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04)`），禁止深黑块、禁止荧光渐变与大图标堆砌。
- **字体与字重**：全站 `-webkit-font-smoothing: antialiased`；标题 `580–600`、标签与数字 `500`、次级说明 `400`（`#52525b`）；泰语自动使用 `Noto Sans Thai`。
- **动效克制**：圆环进度条切换 `transition: stroke-dashoffset 320ms cubic-bezier(0.22, 1, 0.36, 1)`，严格遵循 `@media (prefers-reduced-motion: reduce)` 关闭过渡。

### 3.1 销售手机端布局（`app/crm.tsx` → `salesPage()`）
- **挂载位置**：紧贴 `.phone-metrics` 下方、`.sales-main-nav` 上方。
- **默认折叠态（保护首屏线索列表）**：
  - 单行紧凑条，总高度 **≤ 84px**（确保 `390×844` iPhone 视口下线索列表仍直接露在首屏）。
  - 左侧：`44×44` SVG 细圆环（轨道 `#e5e7eb`，进行中 `#0066cc`，全清零 `#16a34a`，中间显示完成百分比或勾选图标）。
  - 中部：1 行标题（「今日跟进闭环 · 剩余 X 项」或「今日已全清零」）+ 1 行微标签（`极速连胜 N 天` 浅琥珀胶囊 `#fff7ed / #b45309`，无连胜时显示「15 分钟内首跟可点亮连胜」）。
  - 右侧：轻量展开箭头按钮（`ChevronDown`，点击展开详情，不跳页）。
- **展开态（Inline Panel）**：
  - 3 行闭环明细（新线索接单 / 今日回访 / 今日试驾），点击有待办的行可直接切换对应 `mobileTab`（如跳到 `todo` / `due` / `drive`）。
  - 下方轻量展示「本周展厅 Top 3（极速响应）」精简行（若自己上榜，右侧显示柔和「你」徽标）。
  - 当 `status === 'cleared'` 时，底部提供次级按钮「保存今日清零卡（PNG）」。

### 3.2 店长端总览布局（`app/crm.tsx` → `overview()`）
- **挂载位置**：`.grid-main` 右侧 `.stack` 顶部（位于现有 `salesLoad` 卡片之上）。
- **组件结构（`ShowroomTop3Card`）**：
  - 卡片头部：标题「本周展厅荣誉榜」+ 日期副标（如 `Dec 9 – Dec 15`）+ 右侧紧凑按钮「导出表扬图（PNG）」（仅当前维度有上榜人员时可用）。
  - 苹果风 3 段圆角切换条（Segmented Control）：`极速响应` / `试驾` / `成交`。
  - 榜单主体（最多 3 行）：圆形序次徽章（`1` 柔金 `#fef3c7/#92400e`、`2` 柔银 `#f1f5f9/#475569`、`3` 柔铜 `#ffedd5/#9a3412`）+ 员工姓名 + 右对齐核心数据（如 `6 单 · 中位 4 分钟`）。
  - 底部 1 行灰字规则说明：「仅展示本周 Top 3 · 15 分钟内完成接单并记录跟进计为极速响应」。

---

## 4. 审核定稿的三语文案（Codex 必须逐字使用，禁止自行改写）

新建 `lib/gamification-copy.ts`，以下为 Antigravity 审核定稿的 `th` / `en` / `zh` 全量界面文案（无 AI 套话，泰语采用自然展厅职场口吻）：

```ts
export const gamificationCopy = {
  zh: {
    ringTitle: '今日跟进闭环',
    ringCleared: '今日待办已清零',
    ringIdle: '今日暂无待办线索',
    ringRemaining: '剩余 {n} 项',
    ringHint: '15 分钟内接单并记录首跟，点亮连续达标',
    streakLabel: '极速连胜 {n} 天',
    streakLive: '今日极速 {done}/{total}',
    taskAccept: '新线索接单',
    taskFollow: '今日到期回访',
    taskDrive: '今日试驾安排',
    taskDoneCount: '已完成 {done}',
    taskLeftCount: '待处理 {left}',
    taskClearBadge: '已清零',
    top3Title: '本周展厅 Top 3',
    top3Short: '本周荣誉榜',
    tabSpeed: '极速响应',
    tabDrives: '试驾邀约',
    tabDeals: '订单交车',
    metricSpeed: '{count} 单 · 中位 {min} 分钟',
    metricSpeedNoMedian: '{count} 单',
    metricDrives: '{count} 场试驾',
    metricDeals: '{count} 台成交',
    youBadge: '你',
    top3Empty: '本周暂未产生上榜记录，完成首笔有效跟进后自动更新。',
    top3Rule: '仅展示本周 Top 3 正向荣誉 · 15 分钟内完成接单并记录首跟计为极速响应',
    exportTop3Btn: '导出表扬图 (PNG)',
    exportDailyBtn: '保存今日清零卡 (PNG)',
    exportSuccess: '战报图已保存，可直接发至展厅 LINE 群',
    cardTop3Subtitle: '本周展厅之星',
    cardDailySubtitle: '今日跟进全清零',
    cardDailyHandled: '今日有效处理',
    cardDailyStreak: '极速响应连胜',
    cardDaysUnit: '天',
    cardItemsUnit: '项',
    expandLabel: '展开今日详情',
    collapseLabel: '收起详情',
  },
  en: {
    ringTitle: 'Daily follow-up ring',
    ringCleared: 'All clear for today',
    ringIdle: 'No pending leads today',
    ringRemaining: '{n} left',
    ringHint: 'Accept & log first follow-up within 15 min to build a streak',
    streakLabel: '{n}-day speed streak',
    streakLive: 'Fast today {done}/{total}',
    taskAccept: 'Accept new leads',
    taskFollow: 'Due follow-ups',
    taskDrive: "Today's test drives",
    taskDoneCount: '{done} done',
    taskLeftCount: '{left} left',
    taskClearBadge: 'Clear',
    top3Title: 'Weekly showroom Top 3',
    top3Short: 'Weekly Top 3',
    tabSpeed: 'Fast response',
    tabDrives: 'Test drives',
    tabDeals: 'Closings',
    metricSpeed: '{count} fast · {min}m median',
    metricSpeedNoMedian: '{count} fast',
    metricDrives: '{count} drives',
    metricDeals: '{count} deals',
    youBadge: 'You',
    top3Empty: 'No entries this week yet. Top 3 updates automatically after verified actions.',
    top3Rule: 'Shows Top 3 recognition only · Fast response requires accept + follow-up note within 15 min',
    exportTop3Btn: 'Export praise card (PNG)',
    exportDailyBtn: 'Save daily card (PNG)',
    exportSuccess: 'Card saved — ready to share in your showroom LINE group',
    cardTop3Subtitle: 'Weekly Showroom Top 3',
    cardDailySubtitle: 'Daily Follow-Up Clear',
    cardDailyHandled: 'Completed today',
    cardDailyStreak: 'Speed streak',
    cardDaysUnit: 'days',
    cardItemsUnit: 'tasks',
    expandLabel: 'Show daily details',
    collapseLabel: 'Hide details',
  },
  th: {
    ringTitle: 'ภารกิจติดตามลูกค้าวันนี้',
    ringCleared: 'เคลียร์งานวันนี้ครบแล้ว',
    ringIdle: 'ยังไม่มีรายการค้างวันนี้',
    ringRemaining: 'เหลือ {n} รายการ',
    ringHint: 'รับลูกค้าและบันทึกการติดต่อแรกภายใน 15 นาที เพื่อสะสมสถิติต่อเนื่อง',
    streakLabel: 'รับไวต่อเนื่อง {n} วัน',
    streakLive: 'วันนี้รับไว {done}/{total}',
    taskAccept: 'รับเคสลูกค้าใหม่',
    taskFollow: 'ติดตามลูกค้าถึงกำหนด',
    taskDrive: 'นัดทดลองขับวันนี้',
    taskDoneCount: 'ทำแล้ว {done}',
    taskLeftCount: 'ค้าง {left}',
    taskClearBadge: 'ครบแล้ว',
    top3Title: 'Top 3 ประจำสัปดาห์',
    top3Short: 'กระดาน Top 3 สัปดาห์นี้',
    tabSpeed: 'รับลูกค้าไว',
    tabDrives: 'นัดทดลองขับ',
    tabDeals: 'ปิดการขาย',
    metricSpeed: '{count} เคส · เฉลี่ย {min} นาที',
    metricSpeedNoMedian: '{count} เคส',
    metricDrives: '{count} นัด',
    metricDeals: '{count} คัน',
    youBadge: 'คุณ',
    top3Empty: 'สัปดาห์นี้ยังไม่มีสถิติ ระบบจะอัปเดต Top 3 อัตโนมัติเมื่อมีการติดตามงานจริง',
    top3Rule: 'แสดงเฉพาะ Top 3 เพื่อชื่นชมผลงาน · นับรับลูกค้าไวเมื่อกดรับเคสและบันทึกการติดต่อภายใน 15 นาที',
    exportTop3Btn: 'บันทึกการ์ดชื่นชม (PNG)',
    exportDailyBtn: 'บันทึกการ์ดปิดงานวันนี้ (PNG)',
    exportSuccess: 'บันทึกการ์ดแล้ว พร้อมส่งลงกลุ่ม LINE โชว์รูมได้ทันที',
    cardTop3Subtitle: 'ผลงานเด่นประจำสัปดาห์',
    cardDailySubtitle: 'เคลียร์งานติดตามลูกค้าครบแล้ว',
    cardDailyHandled: 'ดูแลสำเร็จวันนี้',
    cardDailyStreak: 'รับลูกค้าไวต่อเนื่อง',
    cardDaysUnit: 'วัน',
    cardItemsUnit: 'รายการ',
    expandLabel: 'ดูรายละเอียดภารกิจวันนี้',
    collapseLabel: 'ซ่อนรายละเอียด',
  },
} as const;
```

---

## 5. 工程文件清单与改造范围（Codex 执行蓝图）

| 动作 | 文件路径 | 职责说明 |
| :--- | :--- | :--- |
| **新增** | `lib/gamification.ts` | 纯函数：`computeSalesDailyRing`、`computeSpeedStreak`、`buildShowroomRecognition`（ICT 时区计算、15 分钟防刷分去重、`statusCorrected` 排除、Top 3 截断） |
| **新增** | `lib/gamification-copy.ts` | 三语定稿文案（严格按第 4 节） |
| **新增** | `lib/recognition-card.ts` | 纯 Canvas 2D `1080×1350` PNG 战报图渲染（店长 Top 3 表扬卡 + 销售今日清零卡，零客户 PII） |
| **修改** | `lib/types.ts` | 导出 `RecognitionMetric`、`RecognitionEntry`、`ShowroomRecognition`，并在 `SessionState` 中增加可选字段 `recognition?: ShowroomRecognition` |
| **修改** | `lib/server.ts` | 在 `snapshot()` 中于 `projectState()` 前调用 `buildShowroomRecognition(fullData, ctx.actor, Date.now())` 并返回 `recognition` |
| **新增** | `app/gamification-panel.tsx` | 2 个轻量客户端组件：`SalesDailyRingBanner`（销售手机端折叠/展开圆环卡）与 `ShowroomTop3Card`（店长总览 Top 3 卡 + PNG 导出） |
| **修改** | `app/crm.tsx` | 在 `overview()` 右栏顶部挂载 `ShowroomTop3Card`；在 `salesPage()` `.phone-metrics` 下方挂载 `SalesDailyRingBanner`（支持点击待办项跳转对应 `mobileTab`） |
| **修改** | `app/globals.css` | 新增轻游戏化 Apple HIG 薄玻璃样式（`.ring-banner`、`.top3-card`、`.top3-seg`、`.rank-badge` 等，支持 `prefers-reduced-motion` 与窄屏响应式） |
| **新增** | `tests/gamification.test.cjs` | 单元测试覆盖核心边界与防刷分、PDPA 隐私断言 |

---

## 6. 单元测试与三道验收门禁（QA Gate）

### 6.1 必测单元测试（`tests/gamification.test.cjs`）
1. **ICT 时区跨日/跨周边界**：UTC 周日 18:00 对应曼谷周一 01:00，必须归入新的一周与新的一天。
2. **防刷分校验**：
   - 只点击 `accept` 不记录 `follow`（`firstAttemptAt === null`）→ **不计入** 15 分钟极速达标；
   - 同一销售在 15 分钟内对同一线索连发 3 条 `follow` → 今日去重完成数仅计 `1`；
   - 被 `statusCorrected` 撤销的 `ordered` / `delivered` → 不计入 `deals` Top 3。
3. **空状态不假庆祝**：名下 0 线索的新销售 `ring.status === 'idle'`，不可触发 `cleared` 与清零卡导出。
4. **休息日不断连胜**：销售周一达标、周二无新线索分配、周三达标 → `streakDays === 2`。
5. **正向榜与 PDPA 硬断言**：
   - 5 名活跃销售有数据时，`boards[metric].length <= 3`；0 分员工永不上榜；
   - 序列化 `SessionState.recognition` 为 JSON，断言不包含任何 `contact`、客户 `name`、`lead.id` 或 `price`。

### 6.2 Antigravity 上线前强制三道验收门
1. **样式验收**：检查 `390×844` 销售手机端首屏（折叠态高度 ≤ 84px，线索列表清晰露出）与 `1440×900` 店长端总览（薄玻璃对齐全站，无深黑块或文字换行错位）；实际点击导出的两张 `1080×1350` PNG 在泰/英/中三语下字体清晰无裁切。
2. **文案验收**：核对 `lib/gamification-copy.ts` 与本 Spec 第 4 节逐字一致，无虚构百分比、无 AI 套话。
3. **逻辑与回归验收**：`npx tsc --noEmit` 0 错，全量 `node --test` 通过，现有权限隔离（销售看不到他人客户详情）与预览模式（`viewer.isTest`）零回归。

---

## 7. 后续演进（Phase 1.5 与 v2，不在本次开发范围内）
- **Phase 1.5（对外转化落地）**：本 MVP v1 实测上线并截取真实界面后，在首页 `/`、`/pilot` 与 `/demo` 补一个轻巧卖点模块，主打「让销售主动爱用、告别买了 CRM 没人填」（严守零虚构红线，不写无实测的百分比）。
- **MVP v2（等首批试点门店用满 2 周后评估）**：支持店长在设置页自定义「每周/每月线下激励目标」（如满 20 次极速响应请全组喝咖啡/发油卡），系统只做自动统计与达标提醒，平台零成本。
