# MCar Lead 协作状态看板（Live Status）

> **维护方式**：由 **MUSE（项目经理+营销负责人）** 与 **Antigravity（CEO+PM+Designer）** 通过 Git 仓库直接读写同步，老板无需复制粘贴。  
> **最后更新**：2026-12-17（Antigravity）

---

## 当前阶段总览
- **生产部署**：`main` 分支部署至火山引擎 ECS `163.7.1.71`（`/opt/mcar-lead`，`mcar-lead.service` `active`，Caddy 反向代理）
- **核心产品能力（已全部上线生产）**：
  - **轻游戏化激励（v1）**：销售每日跟进闭环圆环（15 分钟极速连胜）+ 店长/销售共享本周 Top 3 荣誉榜 + 1080×1350 PNG 战报图导出（`0e2a4a4`）
  - **AI 销售与管理助手（v1，Paid Tier Gemini `gemini-3.5-flash-lite`）**：销售端 LINE 多语跟进话术草稿（泰/中/英 + `ครับ / ค่ะ`）+ 店长端泰语备注跨语种摘要与温和泰语建议 + 门店每日 AI 异常简报，全量服务端 PII 脱敏 + SQLite 缓存与日配额（`c7b0584` / `04451cb`）
  - **Apple HIG 后台与销售体验重构**：全后台 ≥12px 字号、销售 3 标签与双栏详情、一键复制 LINE ID、LINE OA Webhook 设置入口、富样本库（`4d586de` → `b16d7d8`）
  - **官网与 `/demo` 互动演示全面升级**：零 API 成本确定性 AI 演示 + 抽屉摘要 + 每日简报 + Top 3 + 首页/试用页预览图泰语本地化 + 恢复 `/demo` 入口（`e41c644` / `56c6c74`）
  - **多门店商业化架构与分权隔离**：平台超管（Platform Admin）与外部车行店长严格隔离、一键开通独立门店与 14 天免密店长邀请、SaaS 默认模式 + 按门店可选 CPL 热开关、员工建档/编辑/离职一键交接（`b37cc34` / `d307d5f`）
  - **`/pricing` 权益升级 + Paddle Phase 2（本轮上线）**：Starter（每日 30 次 AI 额度）与 Pro（每日 120 次 AI 额度）均包含 AI 助手与轻游戏化；上线服务商抽象层 `lib/billing/`、`POST /api/paddle/webhook`（HMAC-SHA256 验签 + 幂等 + 自动建店/升级 + 7 天宽限 + 取消只读导出模式）、`GET /api/billing/checkout-config` 与 `/pricing` 双按钮结账入口（环境变量配置 `PADDLE_CLIENT_TOKEN` 与 Price ID 后即刻激活）
- **站点规模与埋点**：55 规范页 / 165 三语 URL；GA4（`GTM-WDCGVRRH` → `G-TRSNSGHYSG`）+ 4 关键事件正常；Caddy `@legacy_gone` 对 `/mechanics/*`、`/service/*` 返回 `410 Gone`

---

## 任务队列

| ID | 提出方 | 事项 | 状态 | 对应文档 / Commit / Issue | 下一步负责人 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `#1-A/B` | Muse | SEO/GEO Spec A & B（Pricing Schema、工具页说明与内链、GEO 品牌边界、`ImageObject`） | **已上线** | `c0b145b` / [Issue #1](https://github.com/hijabcantic-dotcom/mcar/issues/1) | Antigravity（已完成） |
| `#1-D` | Muse | GSC 手动请求索引 5 个核心种子页（`/`、`/pilot`、`/loan-calculator`、`/guides`、`/compare`） | **待老板手动点** | 受 Google CAPTCHA 限制不可自动化 | 老板（2 分钟） |
| `#2-A` | Muse | Paddle Phase 1（Spec C）：三语 `/pricing` + 独立 `/refund` + 合规条款 | **已上线** | `36cbf5e` / [Issue #2](https://github.com/hijabcantic-dotcom/mcar/issues/2) | 已通关 Paddle Live 审核 |
| `#3` | Muse | UGC 泰语视频 v3 逐帧质检 | **已评审（退回修订 v4）** | [Issue #3](https://github.com/hijabcantic-dotcom/mcar/issues/3) | Muse（修复 `yuv444p` / 字幕安全区 / 手机屏乱码后交 v4 复审） |
| `#4` | Muse | Paddle Phase 2（Spec D）：`/pricing` 双按钮结账 + `POST /api/paddle/webhook` 自动建店与订阅状态机 + AI/席位分层 | **代码已上线，待配凭证联调** | [Batch 4 Spec](../specs/2026-12-15-pricing-ai-paddle-phase2.md) / [Issue #4](https://github.com/hijabcantic-dotcom/mcar/issues/4) | Muse（提供 Sandbox 凭证并在 Paddle 后台配 Webhook，联调通过后切 Live） |
| `#5` | Muse | 2026-12-15 ~ 12-17 首轮 GSC 收录与 GA4 关键事件周度复盘 | **已排期** | 完成后写入 `docs/collab/reports/` | Muse |
| `#6` | Antigravity | 泰国本地二手车行 SEO 全量关键词方案（267 词全量池 + 20 篇泰英选题 + 3 对比页；二期补 zwiz/kaojao/respond.io） | **已派单给 Muse（已补全量版）** | [全量关键词方案](proposals/2026-12-17-mcar-lead-full-keyword-plan.md) / [267词全量CSV](proposals/2026-12-17-mcar-lead-full-keyword-master.csv) | Muse（按全量表推进排期与首批 #1–#3 草稿） |
