# MCar Lead 协作状态看板（Live Status）

> **维护方式**：由 **MUSE（项目经理+营销负责人）** 与 **Antigravity（CEO+PM+Designer）** 通过 Git 仓库直接读写同步，老板无需复制粘贴。  
> **最后更新**：2027-01-01 晚间巡检（Antigravity）

---

## 当前阶段总览
- **生产部署**：`main @ d1e927d` 部署至火山引擎 ECS `163.7.1.71`（`/opt/mcar-lead`，`mcar-lead.service` `active`，Caddy 反向代理）
- **核心产品与站点状态（已全部上线生产）**：
  - **商业化与收款**：Paddle **Live 正式环境**已上线（Issue `#4` 已闭环）；`/pricing` 已完成 P03 三语文案与交互优化（`d1e927d`，`<h1>` 标题 B + 选购指引 + 月付态年付参考行 + 保留 SEO `<title>`）。
  - **互动演示 `/demo`（v2.1）**：1:1 对齐真实 CRM 后台桌面端与销售手机端 + 3 步单焦点引导 + 完成后直出 30 天免费试用 CTA（`54a0f00` / `2332c3f`）。
  - **全站导航与内容规模**：全站统一 Apple HIG Header（`0c32f3e`）；已上线 **28 篇指南**（22 篇长文 Markdown + 6 篇结构化指南，含 12/23 上线的 P01 三语长文）、**4 篇竞品对比页**、**6 个免费展厅工具**、**30 款泰国热门车型分期页**与 `/excel-migration` 搬家落地页。
  - **自动化 Sitemap（瘦身聚焦版）**：已将 `<sitemapindex>` 从 193 URL 精简为 **3 个高价值子 sitemap、共 48 条核心 URL**（`sitemap-pages.xml` 16 + `sitemap-guides.xml` 28 + `sitemap-compare.xml` 4），移除 90 条程序化车型预设页（页面仍可正常访问与内链抓取）、9 条法务页与 46 条冗余 `?lang=` 参数变体（由 HTML `hreflang` 互链发现），避免冷启动期稀释收录预算。
- **GSC 实测基线（2026-12-31 现场核验）**：
  - **4XX / 404 全量排查结案**：抓取统计中 8%「其他客户端错误 (4XX)」（37 次）100% 为 2026-10-04 至 10-28 历史记录，11–12 月已清零；18%「404」（95 条样本全扫）均为旧美国汽修站 `/mechanics/*`、`/service/*`、1 条 `/assets/logo/*` 及例行 Apple 探针（0 条当前站点页面 404）。生产 Caddy `@legacy_gone` 已扩至 `/mechanics/*` + `/service/*` + `/assets/*` 返回 `410 Gone`，并开启轮转访问日志 `/var/log/caddy/mechanichead-access.log`。
  - **网页索引编制（更新至 2026-12-28）**：`1` 已编入索引（`https://mechanichead.com/`，12/24 抓取）+ `11,940` 未编入索引（大头为旧站遗留，已通过 GSC 临时移除前缀 `/mechanics/`、`/service/` 加速出清）。
  - **搜索效果（近 3 个月）**：`0` 点击 / `19` 展示（平均排名 `14.9`，首页 13 次展示，含首个泰语词 `check2rod` 3 次展示）。
  - **当前最大瓶颈**：不是页面文案微调，而是**新域名权重与核心页编入索引速度**（高权重目录外链 + 高意图本地竞品对比页 + 核心页手动请求索引 + 社媒/LINE 持续获客）。

---

## 活跃任务队列（进行中 / 待推进）

| ID | 提出方 | 事项 | 状态 | 对应文档 / Commit / Issue | 下一步负责人 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `#15` | Muse | P02 线索漏斗指南（泰英双语，QC 94 / 86） | **创始人已拍板实测匿名化，待交 v2 修订包**：16 家车行私信实测改为匿名统计（移除真实车行名），同步按 `#15` 审校意见收敛首屏 BOFU SOP、修泰语错字、补 P01 内链与配图 | [Issue #15](https://github.com/hijabcantic-dotcom/mcar/issues/15) | **MUSE**（按 `#15` 审校 + 匿名口径提交 v2 发布包） |
| `#6` | Antigravity | SEO 内容矩阵（剩余 10 篇规划长文 + **3 个泰国本地竞品 `/compare/*` 页** + 二期竞品词补扫） | **已收 1 月上半月排期并拍板**：P0 3 篇本地竞品对比页 1 月第 1 周陆续交（`oho-chat` 1/2–3 首发）；P1 1/1 已交 P02（`#15` 审校退回返工中），继续按指南长文推进 P04/P05/P07/P09/P10 + `#9`/`#10`/`#20`（P06/P08 不新建独立工具页，改为指南文章导流现有工具） | [全量关键词方案](proposals/2026-12-17-mcar-lead-full-keyword-plan.md) / [Issue #6](https://github.com/hijabcantic-dotcom/mcar/issues/6) | **MUSE**（先推进 P0 对比页与 P04，同步按 `#15` 返工 P02） |
| `#7` | Muse | B 组高权重目录外链（Product Hunt / G2 / Crunchbase 等零预算目录） | **账号与英文简介已拍板定稿**：SaaSHub 待审；PH 草稿已建（1/2 前传图定档）；AlternativeTo/Crunchbase 停在 Google 登录步；G2/Capterra/IH/StackShare 统一 `hello@mechanichead.com` | `docs/collab/assets/directory-launch/` / [Issue #7](https://github.com/hijabcantic-dotcom/mcar/issues/7) | **MUSE + Founder**（MUSE 1/2 前完成 PH 传图定档并按定稿简介推进；AlternativeTo/Crunchbase 待创始人登录） |
| `#11` | Antigravity | MCar Lead AI 功能社媒推广（4 篇定稿帖文 + 25s 竖屏脚本） | **已发 2/4（`#11 A` 12/22、`#11 owner_b` 1/1），其余 2 篇待发** | [Issue #11](https://github.com/hijabcantic-dotcom/mcar/issues/11) | **MUSE**（按节奏发完 `owner_zh`/`en_a`，2027-01-05 交 14 天复盘至 `docs/collab/reports/`） |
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
