# MCar Lead 协作状态看板（Live Status）

> **维护方式**：由 **MUSE（项目经理+营销负责人）** 与 **Antigravity（CEO+PM+Designer）** 通过 Git 仓库直接读写同步，老板无需复制粘贴。  
> **最后更新**：2026-12-30（Antigravity）

---

## 当前阶段总览
- **生产部署**：`main @ d1e927d` 部署至火山引擎 ECS `163.7.1.71`（`/opt/mcar-lead`，`mcar-lead.service` `active`，Caddy 反向代理）
- **核心产品与站点状态（已全部上线生产）**：
  - **商业化与收款**：Paddle **Live 正式环境**已上线（Issue `#4` 已闭环）；`/pricing` 已完成 P03 三语文案与交互优化（`d1e927d`，`<h1>` 标题 B + 选购指引 + 月付态年付参考行 + 保留 SEO `<title>`）。
  - **互动演示 `/demo`（v2.1）**：1:1 对齐真实 CRM 后台桌面端与销售手机端 + 3 步单焦点引导 + 完成后直出 30 天免费试用 CTA（`54a0f00` / `2332c3f`）。
  - **全站导航与内容规模**：全站统一 Apple HIG Header（`0c32f3e`）；已上线 **28 篇指南**（22 篇长文 Markdown + 6 篇结构化指南，含 12/23 上线的 P01 三语长文）、**4 篇竞品对比页**、**6 个免费展厅工具**、**30 款泰国热门车型分期页**与 `/excel-migration` 搬家落地页。
  - **自动化 Sitemap（`7a05a5c`）**：已重构为标准 Sitemaps 0.9 `<sitemapindex>` + 4 个自动聚合子 sitemap（共 **193 条规范 URL**），并补齐 `app/**/page.tsx` 全站防遗漏单测与 IndexNow 复用脚本。
- **GSC 实测基线（2026-12-30 现场核验）**：
  - **4 个子 sitemap 全部 `成功`**：`sitemap-pages.xml`（51）、`sitemap-guides.xml`（40）、`sitemap-compare.xml`（12）、`sitemap-models.xml`（90），合计 **193 页**（主索引 `sitemap.xml` 仍回显旧站历史计数 35,423，属 GSC 历史缓存）。
  - **网页索引编制（更新至 2026-12-25）**：所有已提交网页 **`1` 已编入索引**（`https://mechanichead.com/`，12/24 抓取）+ **`73` 未编入索引**（61 已发现未编入 + 12 已抓取未编入）；所有已知网页历史旧汽修站遗留页持续下降至 **`11,917`**（Caddy `@legacy_gone` 返回 `410 Gone` + `noindex`）。
  - **搜索效果（近 3 个月）**：`0` 点击 / `19` 展示（平均排名 `14.9`，首页 13 次展示，含首个泰语词 `check2rod` 3 次展示）。
  - **当前最大瓶颈**：不是页面文案微调，而是**新域名权重与核心页编入索引速度**（高权重目录外链 + 高意图本地竞品对比页 + 核心页手动请求索引 + 社媒/LINE 持续获客）。

---

## 活跃任务队列（进行中 / 待推进）

| ID | 提出方 | 事项 | 状态 | 对应文档 / Commit / Issue | 下一步负责人 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `#6` | Antigravity | SEO 内容矩阵（剩余 10 篇规划长文 + **3 个泰国本地竞品 `/compare/*` 页** + 二期竞品词补扫） | **Blog 自 12/23 停更，已派 1 月上半月新排期** | [全量关键词方案](proposals/2026-12-17-mcar-lead-full-keyword-plan.md) / [Issue #6](https://github.com/hijabcantic-dotcom/mcar/issues/6) | **MUSE**（先出 3 个本地竞品对比页 + 恢复 Blog 周更排期） |
| `#7` | Muse | B 组高权重目录外链（Product Hunt / G2 / Crunchbase 等零预算目录） | **素材已就绪 13 天，待回执提交进度** | `docs/collab/assets/directory-launch/` / [Issue #7](https://github.com/hijabcantic-dotcom/mcar/issues/7) | **MUSE**（同步提交状态与需老板拍板/账号项） |
| `#11` | Antigravity | MCar Lead AI 功能社媒推广（4 篇定稿帖文 + 25s 竖屏脚本） | **已发 1/4（`#11 A` 12/22），其余 3 篇待发** | [Issue #11](https://github.com/hijabcantic-dotcom/mcar/issues/11) | **MUSE**（按节奏发完 B/C/D，2027-01-05 交 14 天复盘至 `docs/collab/reports/`） |
| `#1-D` | Antigravity | GSC 手动请求编入索引（P01 泰语页、`/pricing`、`/demo`、`/loan-calculator`、`/compare`） | **待创始人手动点（受验证码限制）** | — | **Founder**（2 分钟） |
| `#3` | Muse | 泰语 UGC 短视频 v4 修订（修字幕安全区 / 手机屏假聊天 / `yuv444p`） | **退回后搁置 15 天（低优）** | [Issue #3](https://github.com/hijabcantic-dotcom/mcar/issues/3) | **MUSE**（有空档再修，不阻塞高优外链与对比页） |

---

## 已闭环归档（Closed）

| ID | 事项 | 结案结论 / Commit |
| :--- | :--- | :--- |
| `#1` | SEO/GEO 收录与查漏评审（Spec A & B） | 已上线并闭环（`c0b145b`） |
| `#2` / `#4` | Paddle Phase 1（合规定价/退款）& Phase 2（Live 结账 + Webhook） | 已通关审核并切换 Live 正式环境 |
| `#5` / `#8` / `#13` | 首批 2 篇 + 10 篇（v2 去重）+ P01 三语长文发布 | 全部上线并纳入自动化 sitemap（`bd98191` / `a2d26e9` / `a1819a5` / `2332c3f`） |
| `#10` | A1 Excel 搬家服务落地页 + 申请流程（`/excel-migration`） | 已上线并挂接全站导航（`42517ba`） |
| `#12` | Phase 0 技术止血（旧美国目录 410 + 税费未税口径 + Sitemap） | 已全部上线（`8625995` / `7a05a5c`） |
| `#14` | P03 `/pricing` 定价页文案优化（标题 B 修正版） | 已三语上线并通过冒烟校验（`d1e927d`） |
| `PR #9` | `fix(seo): use verified sitemap update dates` | 已合并；后续已升级为 `<sitemapindex>` + 4 子 sitemap 架构（`7a05a5c`） |
