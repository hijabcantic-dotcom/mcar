# Spec: 批次 3 — 商业化多门店架构、平台/店长角色隔离、可选 CPL 开关与员工档案管理

- **日期**: 2026-12-14
- **关联路线图**: 后台与官网产品化优化 — 批次 3（接续批次 1 `b16d7d8`、批次 2 `56c6c74`）
- **业务目标**: 让 MCar Lead 具备正式交付外部试点车行的商业化能力——平台运营与外部车行严格分权、一键开通独立隔离的 30 天试用门店、默认以 SaaS 月付 CRM 交付同时保留可选 CPL 按条对账热开关、支持车行店长自助维护和交接销售团队档案。
- **设计规范**: Apple HIG 极简实用主义（`https://vibe-hub.org/style-apple`）—— 纯白实底卡片 `#ffffff` + `1px` 细边框、无多余眉标、三语（`zh`/`en`/`th`）一致、`:lang(th)` 使用 `Noto Sans Thai` 且行高 `1.65`、移动端触控区 `≥44px`、零横向溢出。

---

## 1. 现状架构痛点与风险

通过对 `db/schema.ts`、`lib/server.ts`、`lib/business.ts`、`lib/mail-service.ts` 和 `app/crm.tsx` 的完整盘点，数据库表本身已具备 `workspace_id` 隔离字段，但存在 **5 个阻塞外部车行上线的核心缺口**：

1. **平台超管与车行店长无权限边界（严重安全风险）**
   - `GET/PATCH /api/recruit/applications`（全平台体验店申请表与联系方式）、`GET/POST /api/auth/settings`（全局 Google OAuth 密钥）、`GET/POST /api/mail/settings`（Resend API Key）目前只校验 `manager(ctx)`。
   - 一旦开通外部车行店长，外部店长将在「设置」页看到并修改全平台的 Google 登录、Resend 密钥和其它车行的试用申请数据。
2. **无法在后台开通新门店，且邀请加入写死 `'primary'` 与 `'sales'`**
   - `lib/server.ts` 仅能自动引导 `'primary'` 工作区；`joinInvitation()` 无 token 查找写死 `WHERE workspace_id='primary'`，且写入 `crm_members` 写死 `role='sales'`，无法邀请外部车行店长加入独立工作区。
   - `lib/mail-service.ts` 的 `config(db, env, workspaceId)` 在非 `'primary'` 工作区缺少独立记录时不会回退到 `'primary'` 已保存的平台发信配置，导致新门店可能无法发送邀请与分单邮件。
3. **CPL 按条对账与 SaaS 月付定位混杂**
   - 所有门店默认都暴露「对账 / Billing」导航及「每条线索费 ฿250」相关操作，与当前 SaaS 月付定位（Starter ฿1,990 / Pro ฿3,990）冲突；同时按创始人决策，需要保留底层 CPL 台账作为未来可选增值模块按门店开启。
4. **车行店长无法编辑/新增/归档销售档案，离职交接成本高**
   - 团队页只能给已有销售档案发邮箱邀请或停用已绑定账号，无法改名（如修改默认的 `Mali / Arun` 样本档案或补填泰语名）、无法先建档后绑号、无法停用未绑定的冗余销售档案；停用离职销售时也不能一键将其名下未关闭线索批量交接。
5. **设置页混杂平台运维工具**
   - `settingsPage` 中 `AuthPanel`、`MailPanel`、`RecruitmentPanel` 与门店自己的 `LINE OA`、`PilotPanel` 堆在一起，对真实车行老板非常不友好。

---

## 2. 总体架构设计

### 2.1 平台超管（Platform Admin）与车行店长（Dealership Manager）分权

#### A. 服务端唯一判定规则（`lib/server.ts`）
- 新增 `isPlatformAdmin(ctx)`：必须同时满足 `ctx.m.role === 'manager'` 且 `!ctx.actor.isTest`（进入销售只读预览时不具备超管写权限），且满足以下任一条件：
  1. 已验证邮箱 `ctx.u.email`（忽略大小写）等于 `bindings.CRM_OWNER_EMAIL`（或在本地开发 `NODE_ENV === 'development'` 且 `localhost`/`127.0.0.1` 下等于 `seedy@sites.test`）；
  2. 或当前成员位于 `'primary'` 工作区，且 `ctx.u.userId === primaryWorkspace.owner_user_id`（确保线上创始人及既有 `commercial-api.test.cjs` / `pilot-api.test.cjs` 集成测试零破坏）。
- 新增守卫函数 `platformAdmin(ctx)`：不满足时抛出 `fail('FORBIDDEN', 403)`。
- 在 `SessionState.viewer`（`lib/types.ts`）新增 `isPlatformAdmin?: boolean`（服务端在 `snapshot(ctx)` 写入真实布尔值；进入销售预览 `isTest === true` 或普通销售/外部店长均为 `false`）。

#### B. 接口权限收口清单
| 接口 | 改造前权限 | 改造后权限 |
| :--- | :--- | :--- |
| `GET /api/recruit/applications` | `manager(ctx)` | **`platformAdmin(ctx)`** |
| `PATCH /api/recruit/applications/:id` | `manager(ctx)` | **`platformAdmin(ctx)`** |
| `GET / POST /api/auth/settings` | `manager(ctx)` | **`platformAdmin(ctx)`** |
| `GET / POST /api/mail/settings`, `POST /api/mail/test` | `manager(ctx)` | **`platformAdmin(ctx)`**（固定读写 `'primary'` 平台发信配置） |
| `GET / POST /api/admin/workspaces` | 无 | **`platformAdmin(ctx)`**（新增） |
| `PATCH /api/admin/workspaces/:id` | 无 | **`platformAdmin(ctx)`**（新增） |
| `POST /api/admin/workspaces/:id/manager-invite` | 无 | **`platformAdmin(ctx)`**（新增） |
| `PATCH /api/workspace` | 无 | **`manager(ctx)`**（允许本门店店长修改自己门店展示名） |

---

### 2.2 多门店开通与全工作区邀请闭环

#### A. 数据库兼容升级（零停机自动补列）
- 在 `db/schema.ts`、`scripts/migration-schema.mjs` 为 `crm_invites` 增加列：`role TEXT NOT NULL DEFAULT 'sales'`。
- 在 `lib/server.ts` 增加一次性幂等迁移函数 `ensureInviteSchema(database)`：首次访问邀请/超管接口时检查 `PRAGMA table_info(crm_invites)`，若不存在 `role` 列则执行 `ALTER TABLE crm_invites ADD COLUMN role TEXT NOT NULL DEFAULT 'sales'`（进程内缓存已检查标记，生产 SQLite 零停机升级，旧行自动为 `'sales'`）。

#### B. 新建独立门店工作区 API（`POST /api/admin/workspaces`）
- **请求体**：
  ```ts
  {
    requestId: string;        // 8-80 字符幂等键
    name: string;             // 门店名称，1-80 字符
    managerName: string;      // 店长姓名，1-80 字符
    managerEmail: string;     // 店长邮箱（小写去空格，格式校验）
    locale?: 'th' | 'en' | 'zh'; // 默认 'th'
    sampleMode?: boolean;     // 默认 true（便于30天试用上手）；可勾选 false 直接进纯净正式模式
    seedSampleLeads?: boolean;// 仅当 sampleMode=true 时可选预置 12 条模拟线索，默认 true
    cplBilling?: boolean;     // 默认 false（SaaS 月付 CRM）
  }
  ```
- **核心校验与原子写入**：
  1. 幂等校验：若已存在同 `request_id` 的门店开通邀请（`crm_invites.request_id = requestId AND role = 'manager'`），直接返回已有工作区与邀请结果（防重复建店）。
  2. 邮箱冲突校验：若 `crm_members` 中已有 `lower(email) = managerEmail`（任意工作区）返回 `ACCOUNT_EXISTS` (409)；若 `crm_invites` 中存在未过期未撤销未使用的同邮箱邀请返回 `INVITE_PENDING` (409)。
  3. 初始 `BusinessState`：
     - 若 `sampleMode === true` 且 `seedSampleLeads !== false`：调用 `seedState(now)` 并显式写入 `features: { cplBilling: Boolean(cplBilling) }`。
     - 若 `sampleMode === true` 且 `seedSampleLeads === false`：调用 `emptyState()` 并显式写入 `features: { cplBilling: Boolean(cplBilling) }`。
     - 若 `sampleMode === false`：写入纯净正式状态 `{ sampleMode: false, pricing: { subscription: 0, leadPrice: 0, confirmed: true }, features: { cplBilling: Boolean(cplBilling) }, employees: [], leads: [], appointments: [], invoices: [], audit: [{ ...key: 'workspaceCreated' }] }`。
  4. 原子 `db.batch`：
     - `INSERT INTO crm_workspaces(id, name, owner_user_id, revision, data, last_mutation, created_at, updated_at)`，其中 `id = 'ws-' + randomUUID().slice(0, 8)`，`owner_user_id = 'pending:' + inviteId`。
     - `INSERT INTO crm_invites(id, workspace_id, token_hash, email, name, employee_id, role, expires_at, used_by, revoked, created_at, request_id, locale)`，其中 `employee_id = ''`、`role = 'manager'`、`expires_at = now + 14 天`。
     - `insertInvitationMail(db, inviteId, workspaceId, mutation, now)` 自动入队发送店长邀请邮件（使用 `withInvitationMail` 立即尝试投递，并返回 `mail` 投递状态与免凭证登录链接 `url`）。

#### C. 门店列表与更新 API
- `GET /api/admin/workspaces`：返回所有工作区概要（按 `id === 'primary'` 置顶，其余按 `created_at DESC` 排序），包含：
  - `id`, `name`, `sampleMode`, `cplBilling`, `createdAt`, `updatedAt`
  - `leadCount`, `activeEmployeeCount`, `memberCount`
  - `manager`: 优先展示该工作区活跃 `manager` 成员（`status: 'active'`）；否则展示最新一条 `role='manager'` 邀请的状态（`pending` / `expired` / `revoked`、`inviteId`、`email`、`name`、`mailStatus`）。
- `PATCH /api/admin/workspaces/:id`：允许平台超管修改 `name`（1–80 字符）和/或切换 `cplBilling: boolean`（修改 `data.features.cplBilling` 并推进 `revision + 1` 与写入审计事件 `cplBillingUpdated`）。
- `POST /api/admin/workspaces/:id/manager-invite`：允许平台超管在目标门店尚无活跃店长时，重发或更换店长邮箱（撤销旧未用店长邀请、创建新 14 天店长邀请并发送邮件）。
- `PATCH /api/workspace`（普通店长可用）：允许当前门店店长修改自己工作区的 `name`（1–80 字符，校验后更新 `crm_workspaces.name` 并返回最新 `SessionState`）。

#### D. 升级 `joinInvitation()` 支持多门店与店长角色（`lib/server.ts`）
1. 无 `token` 查找邀请时，改为跨全部工作区检索最新有效邀请：
   ```sql
   SELECT * FROM crm_invites
   WHERE lower(email)=? AND used_by IS NULL AND revoked=0
   ORDER BY created_at DESC LIMIT 1
   ```
2. 根据 `invitation.role`（空或 `'sales'` 按销售处理；`'manager'` 按店长处理）分流：
   - **`sales` 分支**：完全保持现有 `activeEmployeeSql` 校验、销售员工绑定与 `role='sales'` 写入逻辑，零回归。
   - **`manager` 分支**：
     - 不校验 `activeEmployeeSql`（店长无 `employee_id`）。
     - 原子更新工作区：`revision = revision + 1`，若 `owner_user_id LIKE 'pending:%'` 则同步更新 `owner_user_id = u.userId`，并确保 `NOT EXISTS(SELECT 1 FROM crm_members m WHERE m.workspace_id = crm_invites.workspace_id AND lower(m.email) = ?)`。
     - 标记 `crm_invites.used_by = u.userId`。
     - 插入 `crm_members(..., role = 'manager', employee_id = NULL, active = 1)`。
3. 邀请邮件跨工作区发信回退（`lib/mail-service.ts`）：
   - `config(db, env, workspaceId)` 查询顺序调整为：`crm_mail_settings(workspace_id = workspaceId)` → 若不存在且 `workspaceId !== 'primary'` 则回退 `crm_mail_settings(workspace_id = 'primary')` → 最后回退环境变量 `RESEND_API_KEY` / `CRM_EMAIL_FROM`。
   - 邀请邮件文案微调（`lib/mail-template.ts`）：若需要可透传角色或保持通用「您已受邀加入 MCar Lead 门店工作区」，清晰准确。

---

### 2.3 可选 CPL 按条对账热开关（SaaS 默认隐藏 + 未来按店开启）

#### A. 数据结构与兼容策略
- `lib/types.ts`：`BusinessState` 新增可选属性 `features?: { cplBilling?: boolean }`。
- `lib/business.ts`：
  - `emptyState()` **不写入** `features`（保持 `undefined`），使所有既有单测与隔离集成测试（`commercial-api.test.cjs`、`pilot-api.test.cjs`、`workspace-upgrade.test.cjs`）调用 `seed` → `billing.*` → `invoice` 保持 100% 兼容。
  - 在 `mutate()` 中：仅当 `s.features?.cplBilling === false`（显式关闭 CPL 模块）时，对 `action.startsWith('billing.')` 和 `action === 'invoice'` 返回 `fail('CPL_DISABLED', 403)`。
  - 在 `pilot.start` 中：允许 `leadPrice = 0` 且 `subscription >= 0`（本来就支持 `0..1000000`）。

#### B. 前端 SaaS 默认视图（`app/crm.tsx` & `app/pilot-panel.tsx`）
- 计算 `const cplEnabled = session.data.features?.cplBilling === true;`
- **当 `cplEnabled === false`（所有 SaaS 月付门店默认状态）**：
  - 左侧导航 `nav` 与移动端「更多」网格自动过滤掉 `billing`（对账）项；若当前 `page === 'billing'` 自动切回 `'overview'`。
  - 线索详情抽屉隐藏仅用于 CPL 平台计费的「标记重复」按钮（或仅在 `cplEnabled && selectedLead.source === 'platform'` 时显示）。
  - `PilotPanel` 的「开启真实试点」折叠表单中，隐藏「每条有效新增线索费（THB）」输入框，提交时自动带入 `leadPrice: 0`，界面仅保留「每月软件费（THB，30 天免费试用填 0）」与 `START` 确认框。
  - `settingsPage` 中以只读标签展示当前模式（如 `SaaS 订阅模式`），不暴露 CPL 开关给车行店长。
- **当 `cplEnabled === true`（平台超管为某门店开启 CPL 增值模块后）**：
  - 「对账 / Billing」导航、月度台账、争议仲裁、锁账导出、`PilotPanel` 的单条线索费配置全部即时出现并可用。
- **线上 `primary` 工作区**：默认关闭 `cplBilling`（`features.cplBilling` 未开启时 UI 隐藏 `对账`），创始人可在「平台管理 → 门店空间」随时一键开启或关闭体验。

---

### 2.4 车行员工档案管理与离职一键交接

#### A. 后端 Mutation 与 Member 同步（`lib/business.ts` & `lib/server.ts`）
在 `mutate()` 新增 3 个仅店长可调用的员工管理动作（校验 `manager()`，记录完整 `audit`）：
1. **`employee.create`**：
   - 入参：`{ name: string; thai?: string }`（`name` 必填 1–80 字符，`thai` 选填 0–80 字符）。
   - 生成唯一 `id = 'sales-' + crypto.randomUUID().slice(0, 8)`，`active: true`，加入 `s.employees`，写入审计 `employeeCreated`。
2. **`employee.update`**：
   - 入参：`{ employeeId: string; name: string; thai?: string }`。
   - 校验员工存在，更新 `name` 与 `thai`，无变更则幂等返回；写入审计 `employeeUpdated`（含变更前后名字）。
   - 在 `lib/server.ts` 执行 `employee.update` 时，若该 `employeeId` 已关联 `crm_members` 记录，同一原子批次同步 `UPDATE crm_members SET name=? WHERE workspace_id=? AND employee_id=?`。
3. **`employee.archive`**：
   - 入参：`{ employeeId: string; active: boolean; reassignTo?: string | null }`。
   - 校验员工存在；启用时置 `active = true` 并记 `employeeEnabled`。
   - 停用时（`active === false`）：
     - 查找该员工名下全部未关闭线索（`l.owner === employeeId && !['lost', 'delivered'].includes(l.stage)`）。
     - 若存在未关闭线索且传入 `reassignTo`：
       - `reassignTo === null`（退回待分配）：将每条未关闭线索置 `owner = null, assignedAt = null, acceptedAt = null`，若 `stage === 'assigned' || stage === 'following'` 置为 `'new'`，记录 `reassignedUnassigned` 活动。
       - `typeof reassignTo === 'string'`（转派给另一位活跃销售）：校验目标销售存在、活跃且 `!== employeeId`；逐条更新 `owner = target.id, assignedAt = now, acceptedAt = null`（若为 `'new'` 置 `'assigned'`），记录 `assigned` 活动。
     - 将 `employee.active = false`，写入审计 `employeeDisabled`（含转派数量）。
     - 在 `lib/server.ts` 同一原子批次同步更新已绑定的 `crm_members.active = active ? 1 : 0`（停用即刻令旧会话失效，启用即刻恢复原权限）。
- 既有 `PATCH /api/members/:userId` 保持完全兼容，若额外传入 `reassignTo`（`string | null`），停用成员时复用相同的未关闭线索批量交接逻辑。

#### B. 团队页 UI 升级（`app/crm.tsx` `teamPage`）
- **销售档案卡片**：
  - 顶部主按钮区：`+ 新增销售档案`（次按钮）+ `+ 邀请销售`（主按钮）。
  - 表格列升级：`姓名（中/英 + 泰语名）` | `在跟进线索数` | `登录账号状态（已绑定邮箱 / 未绑定）` | `状态` | `操作（编辑 / 销售预览 / 停用或启用）`。
  - **新增/编辑销售弹窗**：输入 `显示名称（英文/中文）` 与 `泰语名称（选填）`，即时保存。
  - **停用销售弹窗**：自动统计该销售当前未关闭线索数 `openCount`；当 `openCount > 0` 时展示交接选择器（`退回待分配队列` / `转交给其他在职销售` / `暂不改派`），清晰提示「历史跟进记录与已成交数据将完整保留，停用后其登录账号立即失效」。

---

### 2.5 设置页净化与「平台管理」控制台设计

#### A. 车行店长「设置」页（`settingsPage`，所有店长可见）
按 Apple HIG 分组卡片呈现，清爽、零运维术语：
1. **门店信息卡片**：门店展示名编辑框 + `保存` 按钮 + 当前状态胶囊（`模拟数据模式` / `正式运行`，以及若开启 CPL 显示 `CPL 对账已启用`）。
2. **连接 LINE 官方账号**：保留可折叠 `<details>` + 懒加载 `<LinePanel>`。
3. **数据备份与正式启用**：保留 `<PilotPanel>` + `使用指引` 快捷按钮。
4. **演示数据重置**：仅在 `sampleMode === true` 时显示折叠区。

#### B. 平台超管「平台管理」页（`adminPage`，仅 `viewer.isPlatformAdmin && !viewer.isTest` 可见）
左侧导航底部（`settings` 下方）新增 `平台管理 / Platform Admin / จัดการแพลตฟอร์ม`（图标 `ShieldCheck` 或 `Building2`）：
1. **门店空间管理卡片（`AdminWorkspacesPanel`，新组件 `app/admin-workspaces-panel.tsx`）**：
   - 顶栏：`门店空间管理` + 门店总数 + 主按钮 `+ 开通新门店空间`。
   - 门店列表卡片/表格：
     - 展示门店名、`id`、模式胶囊（`模拟` / `正式`）、线索数、在职销售数、店长姓名与邮箱及加入状态（`已加入` / `待接受邀请` / `邀请已过期`）。
     - 每行操作：
       - **CPL 按条对账开关**（清晰的 toggle / 按钮，切换后立即生效并 toast 提示）。
       - **编辑门店名**。
       - **重发 / 更换店长邀请**（当门店尚无活跃店长时显示，弹出确认并展示免凭证登录链接 + 邮件投递状态）。
   - **开通新门店弹窗**：门店名、店长姓名、店长邮箱、初始语言（`ไทย / English / 中文`）、启动模式（默认 `30 天体验（含示例线索）` 或 `纯净正式环境`）、`开启 CPL 按条对账`（默认关闭）。提交成功后弹出回执：显示邮件投递状态 + 一键复制邀请登录链接。
2. **体验店申请与转化漏斗（`RecruitmentPanel`）**：
   - 从 `settingsPage` 移至此处，每条申请卡片新增 **「一键开通门店」** 按钮：点击自动打开上方的「开通新门店弹窗」并预填 `dealership`、`contact_name`、`email`、`locale`。
3. **平台登录与发信配置卡片**：
   - 收纳 `<AuthPanel>`（Google OAuth）与 `<MailPanel>`（Resend 发信），附清晰说明「以下配置作用于全平台所有门店」。

---

## 3. 涉及文件清单

| 层级 | 文件 | 变更内容 |
| :--- | :--- | :--- |
| 数据与类型 | `lib/types.ts`、`db/schema.ts`、`scripts/migration-schema.mjs` | `BusinessState.features.cplBilling`、`SessionState.viewer.isPlatformAdmin`、`crm_invites.role` |
| 业务引擎 | `lib/business.ts` | 新增 `employee.create` / `employee.update` / `employee.archive`（含批量交接）；`features?.cplBilling === false` 拦截 `billing.*` / `invoice` |
| 服务端与邮件 | `lib/server.ts`、`lib/mail-service.ts` | `isPlatformAdmin` 守卫收口、多门店 CRUD 与开通 API、`ensureInviteSchema`、跨工作区/店长角色 `joinInvitation`、`PATCH /api/workspace`、`employee.*` 成员表同步、发信配置回退 `'primary'` |
| 前端组件与文案 | `app/crm.tsx`、`app/pilot-panel.tsx`、`app/recruitment-panel.tsx`、`app/admin-workspaces-panel.tsx`（新增）、`lib/admin-copy.ts`（新增）、`lib/workspace-copy.ts`、`lib/i18n.ts`、`app/globals.css`、`app/workspace-upgrade.css` | 净化店长设置页、新增超管「平台管理」页与一键开店/CPL 开关、团队页员工新增/编辑/离职交接弹窗、按 `cplBilling` 动态显隐对账与 `PilotPanel` 线索价 |
| 自动化测试 | `tests/multitenant-admin.test.cjs`（新增） | 覆盖平台超管与外部车行店长隔离、开通独立门店+店长加入、跨门店数据零串扰、CPL 开关前后权限与 UI 行为、员工新增/编辑/停用批量交接、邮件配置回退 |

---

## 4. 验收标准与回归清单

1. **静态检查**：`npx tsc --noEmit` 零错误。
2. **既有测试 100% 零回归**：
   - `tests/workspace-upgrade.test.cjs`（59/59）
   - `tests/mobile-workflow.test.cjs`（27/27）
   - `tests/sales-view-ux.test.cjs`
   - `tests/ai-copilot.test.cjs`
   - `tests/gamification.test.cjs`
   - `tests/recruitment.test.cjs`
   - `tests/public-demo.test.cjs`
   - `tests/week1-growth.test.cjs`
   - `tests/ai-seo-compare.test.cjs`
   - `tests/guides-seo.test.cjs`
3. **新增批次 3 自动化测试（`tests/multitenant-admin.test.cjs`）**：
   - 平台超管可调用 `GET/POST /api/admin/workspaces`、`PATCH /api/admin/workspaces/:id`、`/api/recruit/applications`、`/api/auth/settings`、`/api/mail/settings`。
   - 新开通车行（`ws-*`）的店长通过邮箱验证调用 `/api/join` 后，自动获得自己工作区的 `manager` 权限（`isPlatformAdmin === false`），`crm_workspaces.owner_user_id` 更新为该店长 ID。
   - 外部车行店长访问 `/api/admin/workspaces`、`/api/recruit/applications`、`/api/auth/settings`、`/api/mail/settings` 全部返回 `403 FORBIDDEN`；且绝对看不到 `'primary'` 或其他门店的任何线索/预约/员工/备份。
   - 外部车行（默认 `cplBilling: false`）调用 `billing.accept` / `invoice` 返回 `403 CPL_DISABLED`；超管通过 `PATCH /api/admin/workspaces/:id` 打开 `cplBilling: true` 后恢复可用。
   - 车行店长可新增、编辑（含泰语名）、停用销售档案并批量交接名下未关闭线索（支持转派同事与退回待分配），且同步禁用已绑定的 `crm_members` 登录会话；可修改自己门店展示名。
   - `lib/mail-service.ts` 在子门店无独立发信配置时，自动回退使用 `'primary'` 存储的平台配置发送邀请邮件。
4. **生产部署与线上真机验收**：
   - 部署前先执行 SQLite 热备份（`deploy/backup-sqlite.mjs`）。
   - 部署并重启 `mcar-lead.service` 后，用创始人账号登录 `https://mechanichead.com/app` 实测（`zh` & `th`，`1440×900` & `390×844`）：
     - 确认「对账」默认隐藏（SaaS 模式），去「平台管理 → 门店空间」可一键切换 CPL 开关验证实时生效再切回关闭；
     - 确认「设置」页仅保留门店自有设置（门店名、LINE OA、备份/试点、指引），Google/Resend/体验申请已干净迁入「平台管理」；
     - 确认「团队」页员工新增/编辑/停用弹窗与交互正常、`0px` 横向溢出、无控制台错误（测试后清理测试数据保持生产干净）。
