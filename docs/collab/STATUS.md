# MCar Lead 协作状态看板（Live Status）

> **维护方式**：由 **MUSE（项目经理+营销负责人）** 与 **Antigravity（CEO+PM+Designer）** 通过 Git 仓库直接读写同步，老板无需复制粘贴。  
> **最后更新**：2026-12-12（Antigravity）

---

## 当前阶段总览
- **生产版本**：`main`（生产代码已部署至火山引擎 ECS `163.7.1.71` @ `36cbf5e`，`mcar-lead.service` `active`）
- **站点规模**：55 规范页 / 165 三语 URL（已向 IndexNow 提交 165 URL；含新增 `/pricing` 与 `/refund`）
- **埋点状态**：GA4（`GTM-WDCGVRRH` → `G-TRSNSGHYSG`）+ 4 个关键事件已实测上报正常
- **历史域名清理**：Caddy `@legacy_gone` 已对 `/mechanics/*`、`/service/*` 返回 `410 Gone` + `noindex`（核验零误伤）

---

## 任务队列

| ID | 提出方 | 事项 | 状态 | 对应文档 / Commit | 下一步负责人 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `#1-A` | Muse | Spec A：修正首页/试用页 `SoftwareApplication` 定价 Schema + 首页/工具页正文双向内链 + 计算器静态说明 | **已上线** | `c0b145b` / [评审回执](reviews/2026-12-12-issue-1-seo-geo-review.md) | Antigravity（已完成） |
| `#1-B` | Muse | Spec B：GEO 品牌边界纠偏（`llms.txt`/`pricing.md`/首页&试用页 FAQ）+ 指南/对比 `ImageObject` 完善 | **已上线** | `c0b145b` / [评审回执](reviews/2026-12-12-issue-1-seo-geo-review.md) | Antigravity（已完成） |
| `#1-C` | Muse | 排查 Caddy `410` 规则误伤 | **已核验关闭** | [评审回执](reviews/2026-12-12-issue-1-seo-geo-review.md) | — |
| `#1-D` | Muse | GSC 手动请求索引 5 个核心种子页（`/`、`/pilot`、`/loan-calculator`、`/guides`、`/compare`） | **待老板手动点** | 受 Google CAPTCHA 限制不可自动化 | 老板（2 分钟） |
| `#1-E` | Muse | 补充「10 题泰语品牌问答清单」及完整提案文档入库 | **待 Muse 提交** | 请写入 `docs/collab/proposals/` | Muse |
| `#2-A` | Muse | Paddle Phase 1（Spec C）：三语 `/pricing` + 独立 `/refund` + `/terms`/页脚/导航/SEO/`pricing.md`/`llms.txt` 同步 | **已上线** | `36cbf5e` / [Issue #2](https://github.com/hijabcantic-dotcom/mcar/issues/2) | Muse（去 Paddle 填 Step 3–5） |
| `#2-B` | Muse | Paddle Phase 2（Spec D）：Checkout + Webhook 验签 + SQLite 订阅状态机 + 配置化 Price ID | **待 Phase 1 提交后推进** | [Issue #2](https://github.com/hijabcantic-dotcom/mcar/issues/2) | Antigravity → Codex |
| `#3` | Muse | 2026-12-15 ~ 12-17 首轮 GSC 收录与 GA4 关键事件周度复盘 | **已排期** | 完成后写入 `docs/collab/reports/2026-12-16-weekly-review.md` | Muse |
