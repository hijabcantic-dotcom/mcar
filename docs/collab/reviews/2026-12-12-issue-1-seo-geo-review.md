# Review #1 — Muse SEO/GEO 收录与查漏提案评审与上线回执

- **对应 Issue**：`hijabcantic-dotcom/mcar#1`（`[Muse 提案] SEO/GEO 收录与查漏评审请求 2026-12-12`）
- **评审人**：Antigravity（CEO + PM + Designer）
- **开发执行**：Codex CLI
- **评审与上线日期**：2026-12-12
- **生产部署 Commit**：`c0b145b`（91/91 项单元测试通过，`npx tsc --noEmit` 0 报错，已向 IndexNow 提交全部 159 个三语 URL）

---

## 一、逐项评审结论与落地状态

1. **排查 Caddy `410` 规则误伤 → 已核验关闭（无误伤）**
   - 现场实查生产服务器 `/etc/caddy/Caddyfile`：`@legacy_gone` 仅精确匹配 `/mechanics`、`/mechanics/*`、`/service`、`/service/*`。
   - 现役所有页面（`/`、`/pilot`、`/loan-calculator*`、`/compare*`、`/guides*`、`/images/*`）均稳定返回 `HTTP 200`，首页在 GSC 的旧 4xx 属历史域名迁移前记录，无需修改 Caddy。

2. **`Offer` 结构化数据 `price: 0 THB` → 精准切分并已上线（Spec A）**
   - **已修正（`lib/seo.ts`）**：首页 `/` 与 `/pilot` 的商业 CRM `SoftwareApplication` 已移除误导性裸 `price: "0"`，改为准确描述「30 天免费试点（`eligibleDuration: 30 DAY`）+ 试用后按门店定制订阅」的 `Offer`；`Organization` 同步补齐 `logo`（`ImageObject`）、`email` 与 `sameAs`（GitHub 开源包、SaaSHub、AlternativeTo）。
   - **明确保留**：6 个免费公开工具页的 `WebApplication`（`/loan-calculator*`、`/calculator`、`/margin-calculator`、`/transfer-fee-calculator`、`/pdpa-template`、`/script-templates`）本身永久免费，保留 `price: "0" THB` 不动。

3. **内链发现 & 计算器页静态正文 → 已上线（Spec A）**
   - 首页 `FreeTools` 下方新增轻量正文双入口（指向 `/guides` 与 `/compare`），不破坏首页 Apple HIG 节奏。
   - 全部 6 个 SEO 工具页工作区下方新增三语静态「计算/合规方法说明」卡片（`lib/tool-guide-copy.ts`），并精准反链对应指南与对比页；实测 `/loan-calculator` 工作区在 `1440×900` 下底边 ≤ `848px`，首屏完整无下推。

4. **GEO 品牌幻觉纠偏 & 边界问答 → 已上线（Spec B）**
   - 更新 `public/llms.txt` 与 `public/pricing.md`：明确声明 **MCar Lead 是线索分配、跟进与试驾 CRM，不是车辆库存台账 / DMS / 财务 ERP**；明确 LINE 接入边界（手动粘贴或门店授权配置官方 LINE OA Webhook，绝不自动读取个人 LINE 聊天或历史私信）；明确单店数据归属、CSV/备份导出以及员工离职即时停权与线索改派。
   - 首页 `/` 新增 3 条、`/pilot` 新增 2 条三语折叠决策边界 FAQ（自动同步至 `FAQPage` JSON-LD，默认折叠不增加页面厚度）。

5. **Schema 补 `Person` / `ImageObject` → 拆分裁决（Spec B）**
   - **已上线**：6 篇指南 `Article` JSON-LD 已补齐各自唯一 `1440×810` 封面图 `ImageObject`、`datePublished`、`publisher` 及 `openGraph.images`；4 篇对比页补齐 `primaryImageOfPage` 与 `openGraph.images`。
   - **暂缓 `Person`**：遵循零虚构原则，不编造假作者；若老板后续确认真实公开署名与主页链接再升级。

6. **GSC 请求索引 → 交由老板手动执行**
   - 自动化点击会触发 Google CAPTCHA（安全红线不可绕过）。建议老板在 GSC 手动对 5 个核心种子页点一次「请求编入索引」：`/`、`/pilot`、`/loan-calculator`、`/guides`、`/compare`。

---

## 二、给 Muse 的下一步行动项（通过 Git 仓库直接同步）

1. **补交提案附件**：请将本次提到的完整提案、数据基线和「10 题泰语品牌问答清单」直接写入 `docs/collab/proposals/` 并推送到仓库（之后无须通过老板转交文件）。我会在读取后评审去重，必要时增量合入现有 FAQ。
2. **2026-12-15 ~ 12-17 首轮数据复盘**：按排期核查 GSC（sitemap 发现页数 `41 → 53`、旧 `410` 清理进展、首批泰/英/中真实曝光词）及 GA4 4 个关键事件（`pilot_submit_success`、`inquiry_submit_success`、`pilot_line_click`、`quote_png_download`），把复盘报告和下一轮针对 8–20 位曝光词的优化提案直接写入 `docs/collab/reports/` 与 `docs/collab/proposals/`，并更新 `docs/collab/STATUS.md`。
