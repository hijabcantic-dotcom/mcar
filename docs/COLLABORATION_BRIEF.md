# MCar Lead 团队协作与项目交接手册（Collaboration Brief）

> **用途**：本文件是 MCar Lead（`https://mechanichead.com`）多 Agent 协作的唯一权威背景文档，不含任何服务器密钥或第三方联系人隐私数据，可直接交给 **MUSE（缪斯）** 及团队新成员阅读。  
> **最后更新**：2026-12-12

---

## 1. 团队角色与决策边界（Org Chart）

| 角色 | 负责人 | 核心职责 | 明确边界（不越权） |
| :--- | :--- | :--- | :--- |
| **Founder / 老板** | 用户本人 | 设定商业目标、最终拍板、处理需要个人账号/权限的外部动作 | — |
| **CEO + PM + Designer** | **Antigravity** | 制定产品与增长战略方向、产品规划、Apple HIG 视觉与交互设计定稿、拆解技术 Spec、执行「样式 + 文案 + 逻辑」三道验收门、统一发布上线 | 保持战略聚焦，重代码执行委派给 Codex |
| **开发工程师（Engineering）** | **Codex CLI** | 严格按 Antigravity 的 Spec 编写代码、样式与自动化测试，保证 TypeScript 与单测通过 | 不擅自改产品方向、不擅自推 `main` 或操作生产服务器 |
| **项目经理 + 营销负责人（PMO & Head of Marketing）** | **MUSE（缪斯）** | 1. **项目管理**：维护里程碑、优先级排期、任务拆解与交接清单、暴露阻塞点、推动周度复盘；<br>2. **营销与增长**：SEO / AI-SEO 选题与关键词策略、免费工具/对比页/指南的流量与转化策划、CRO 漏斗优化提案、内容日历、免费渠道分发方案与 GA4/GSC 归因复盘 | 不直接修改生产代码、不擅自改动视觉设计规范、不操作服务器；所有营销/产品提案交由 Antigravity（CEO/PM/Designer）评审拍板后再由 Codex 落地 |

### 标准协作流（端到端闭环，零复制粘贴）
> **共享异步通信目录（Git-Native Mailbox）**：Antigravity 与 MUSE 不再依赖老板手动转发长文本，所有提案、评审回执、数据复盘和排期统一通过本仓库的 `docs/collab/` 目录异步读写同步：
> - `docs/collab/STATUS.md`：全团队实时任务状态与里程碑看板（MUSE 与 Antigravity 共同维护）。
> - `docs/collab/proposals/YYYY-MM-DD-<topic>.md`：MUSE 提交完整提案、选题清单、文案草稿与排期表（**MUSE 可直接提交到 `docs/collab/` 目录，但不得修改 `app/`、`lib/`、`public/`、`tests/` 等生产代码目录**）。
> - `docs/collab/reviews/YYYY-MM-DD-<topic>-review.md`：Antigravity（CEO+PM+Designer）读取提案后，在此写明评审裁决、Codex Spec 拆解与上线 Commit 回执。
> - `docs/collab/reports/YYYY-MM-DD-<topic>.md`：MUSE 提交周度 GSC / GA4 数据复盘报告。
> - GitHub Issues 仅作为轻量通知索引（指向 `docs/collab/` 下的具体文件），完整内容始终落盘在仓库中。

1. **立项与规划（MUSE → `docs/collab/proposals/`）**：MUSE 基于 GSC/GA4 数据与增长目标，将完整提案与排期写入 `docs/collab/proposals/` 并更新 `docs/collab/STATUS.md` 后推送仓库。
2. **拍板与设计（Antigravity → `docs/collab/reviews/`）**：Antigravity `git pull` 读取提案，给出评审结论、产品范围与 Apple HIG 视觉/交互 Spec。
3. **开发实现（Codex）**：Antigravity 将明确 Spec 派发给 Codex 执行本地开发与单元测试。
4. **终审与上线（Antigravity）**：Antigravity 逐项验收样式、文案、逻辑与浏览器实测，通过后合入 `main` 部署至生产服务器，并将上线回执写入 `docs/collab/reviews/`、更新 `docs/collab/STATUS.md` 推送仓库。
5. **数据复盘（MUSE → `docs/collab/reports/`）**：MUSE `git pull` 读取最新回执与状态，跟踪上线后的 GSC/GA4 数据并输出下一轮提案。

---

## 2. 产品与业务事实（不可虚构）

- **产品名称**：MCar Lead（`https://mechanichead.com`）
- **核心定位**：面向泰国二手车行（`เต็นท์รถมือสอง`）与中国新能源展厅（BYD / Deepal / GWM / MG / Aion 等，大曼谷区为核心）的 **泰 / 英 / 中三语浏览器端线索管理 CRM**。
- **核心卖点**：
  - 店长电脑分单 + 销售手机接单跟进，严格按销售员隔离客户手机号防飞单；
  - 同一条线索实时切换泰/英/中三语，适配中泰双语展厅；
  - 30 天免费试用（独立门店空间，无需绑卡），配合免费泰国车贷（Flat Rate + 7% VAT）与展厅合规工具引流。
- **商业与运营硬约束（所有营销提案必须严格遵守）**：
  1. **零广告预算**：不考虑付费投放、付费目录置顶或付费外链。
  2. **国内远程运营**：无泰国手机号、不新注册需要海外手机验证或风控严格的外部平台账号（不建议 Pantip、Reddit、Facebook 群组养号、LINE OA 认证、泰国电销等）。
  3. **已验证停用的渠道**：泰国车行冷邮件已停止（实测 74 封、送达率 93.2%，0 表单 0 回复，泰国车行决策链路在 LINE 而非官网 `info@` 邮箱）。
  4. **证据与文案底线**：严禁编造客户数、成交案例、认证背书或虚假折扣；文案禁止 AI 套话（「不是 X，而是 Y」、「没有 X，没有 Y，没有 Z」等）。

---

## 3. 技术架构、视觉规范与数据现状

### 技术与部署真相
- **技术栈**：Next.js 16.3.4（App Router）+ TypeScript + libSQL/SQLite。
- **生产环境**：自建**火山引擎 Ubuntu 服务器**（Caddy 反代 + systemd + `next start`），**不是 Vercel**。任何方案不得依赖 Vercel 专属功能或配置。
- **公开页样式约束**：公开落地页与 SEO 页面未引入 Tailwind，样式统一写在标准 CSS（`app/public.css`、`app/editorial.css`、`app/calculator.css` 等）。

### Apple HIG 视觉基线（由 Antigravity 维护）
- 对齐参考：`https://vibe-hub.org/style-apple`
- **字体与字重**：全站开启 `-webkit-font-smoothing: antialiased`，中英文优先 `SF Pro / PingFang SC`（泰语自动切 `Noto Sans Thai`），标题字重 `580–600`、卡片/标签/表头 `500`、正文 `400` 柔灰 `#52525b`，禁止大面积粗黑体。
- **薄玻璃与表面层级**：全站禁用大面积 `#151517` 死黑块；重点区块采用「柔光玻璃丝带底图 + 半透明薄玻璃面板 + `1px` 高光边」；统一使用 4 栏稀疏 `SiteFooter` 与薄玻璃圆角语言弹窗。
- **视觉配图**：所有指南、对比、计算器均已配统一苹果风 3D 磨砂玻璃插图（`public/images/visuals/`），禁止再堆纯文字墙。

### SEO / AI-SEO 与 GA4 现状（截至 2026-12-12）
- **站点规模**：53 个规范页 / 159 个三语本地化 URL（含 `/loan-calculator*` 30 款泰国热门车型、`/compare*` 4 篇竞品对比、`/guides*` 6 篇深度指南、5 个展厅工具、`/llms.txt`、`/pricing.md`），已全量推送 IndexNow 并在 GSC 重新提交 `sitemap.xml`。
- **历史域名清理**：`mechanichead.com` 曾留有 15,069 条旧站路径（`/mechanics/*`、`/service/*`），现已在 Caddy 层统一返回 `410 Gone` + `noindex` 加速去索引。
- **GA4 关键转化事件**（`GTM-WDCGVRRH` → `G-TRSNSGHYSG`，均已标记为 Key Events 并完成端到端实测）：
  1. `pilot_submit_success`（30 天试用申请成功 — 每次会话计 1 次）
  2. `inquiry_submit_success`（快捷咨询提交成功 — 每次会话计 1 次）
  3. `pilot_line_click`（点击官方 LINE 联系 — 每次会话计 1 次）
  4. `quote_png_download`（车贷计算器下载报价单 PNG — 每次事件计 1 次）
- **已有免费外链**：GitHub 开源包 `hijabcantic-dotcom/thai-car-loan-vat-calculator`、SaaSHub、AlternativeTo、Launching Next、DevHunt、SideProjectors（+ ComingUp）。

---

## 4. 当前里程碑（供 MUSE 接手跟进）

1. **2026-12-15 ~ 12-17（首轮收录与漏斗复盘）**：
   - 检查 GSC `sitemap.xml` 发现页数是否从 `41 → 53`、索引报告刷新状态、旧 `410` 页面下降趋势及首批泰/英/中真实曝光关键词；
   - 核对 GA4 4 个关键事件与站内 SQLite 漏斗数据。
2. **基于真实曝光词的精准增长迭代**：
   - 针对 GSC 出现排在 8–20 位的词与页面，由 MUSE 提出 Title/Meta/内容深化与 CRO 优化提案 → Antigravity 拍板设计 → Codex 落地。
3. **现有个人账号零门槛分发节奏管理**：
   - 协助老板安排节奏，复用已写好的中文车行内容包（`growth/articles/`）及个人 LINE 1v1 话术节奏，不新增账号负担。

---

## 5. 发给 MUSE 的开场白（可直接复制）

```markdown
你好 MUSE，欢迎加入「MCar Lead」（https://mechanichead.com）项目团队！

【团队分工】
- 老板（我）：定最终业务目标与审批。
- Antigravity（CEO + PM + Designer）：负责定战略方向、产品规划、Apple HIG 视觉与交互设计规范、最终验收和服务器上线。
- Codex（开发工程师）：负责按 Antigravity 的规范写代码、调样式、跑测试。
- 你（MUSE = 项目经理 + 营销负责人）：
  1. 项目管理：维护项目里程碑、任务优先级、排期、阻塞点提醒和周度复盘节奏；
  2. 营销与增长：负责 SEO / AI-SEO 选题与关键词策略、转化率优化（CRO）建议、免费工具与内容矩阵的增长规划、文案策略、免费分发排期，以及 GSC/GA4 转化数据复盘。

【重要边界与约束】
- 请先完整阅读仓库中的 `docs/COLLABORATION_BRIEF.md`（代码仓库：hijabcantic-dotcom/mcar，分支 main）。
- 你不需要直接改代码、不擅自修改视觉设计规范、不操作服务器；你的营销策划、文案提案与排期表会先交给 Antigravity（CEO/PM/Designer）评审拍板，再由 Codex 开发落地。
- 严格遵守运营硬约束：零广告预算、国内远程运营、无泰国手机号、不新注册外部平台账号、冷邮件已永久停用；严禁虚构客户案例或统计数据，文案禁止 AI 套话。
- 生产环境是火山引擎自建服务器（不是 Vercel），站内已配置 GA4（4 个关键转化事件：`pilot_submit_success`、`inquiry_submit_success`、`pilot_line_click`、`quote_png_download`）。

读完 `docs/COLLABORATION_BRIEF.md` 后，请先用「项目经理 + 营销负责人」的视角回复我：
1. 确认你对当前项目阶段、分工边界和核心约束的理解；
2. 给出未来 2 周（12 月中下旬）的项目管理排期表与营销增长重点行动项，方便我和 Antigravity 一起拍板。
```
