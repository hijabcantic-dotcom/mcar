# 后台全面体检与 Apple HIG 统一重构方案（对齐 `https://vibe-hub.org/style-apple`）

- **日期**：2026-12-13
- **负责人**：Antigravity（CEO + PM + Designer）
- **覆盖范围**：CRM 后台（`/app` 店长桌面/平板/手机端、销售手机端、店长预览态、录入中心、设置/备份/认证/邮件/LINE 弹窗）、互动预览页（`/demo`）、认证页（`/login`、`/register`、`/auth/verify`）
- **状态**：待创始人确认后派发 Codex 一次性落地 + 浏览器全视口验收

---

## 一、对齐 `https://vibe-hub.org/style-apple` 的后台设计原则

对照 `vibe-hub.org/style-apple` 原文规范，后台（数据密集工具）与官网落地页的正确落点有明确区别，避免误套：

1. **克制留白、效率优先**：不把官网的大号英雄留白照搬进后台；保持单屏高扫描效率，表单字段间距紧凑自然，避免浪费垂直空间。
2. **毛玻璃只用在“需要透出底层关系”的浮层与导航**：
   - 使用薄玻璃（`backdrop-filter: blur(20px) saturate(180%)`）：顶栏（`.topbar` / `.sales-live-top`）、侧边栏（`.sidebar`）、语言弹窗（`.site-language-menu`）、移动端底栏（`.manager-mobile-nav`）、模态遮罩与 Toast。
   - **普通内容卡片、表格、输入框**使用干净不透明/高纯度白面（`#ffffff`）+ `1px` 清晰近层边（`rgba(15, 23, 42, 0.08)`）+ 极轻软影，保证关闭模糊时依然高对比度可读。
3. **圆角与组件尺寸成比例**：
   - 大弹窗 `22px` → 内容大卡片 `16px–18px` → 紧凑子卡/控件/输入框/下拉框 `10px–12px` → 胶囊/徽章/Toast `999px`。
4. **字号阶梯清晰，彻底淘汰 9–11px 极小字**：
   - 页面主标题 `h1`：`26px`（`font-weight: 600`，`letter-spacing: -0.025em`）
   - 卡片/弹窗标题 `h2`：`16px–17px`（`font-weight: 600`）
   - 正文 / 侧边栏导航 / 表格主行 / 按钮 / 桌面输入框：**`14px`**（移动端输入 `16px` 防 iOS 缩放）
   - 表头 / 副标 / 胶囊 / Tab / 小按钮：**`12px–13px`**（全后台最小字号底线 **`12px`**，彻底消灭 `9px / 10px / 11px`）
   - 泰语（`:lang(th)`）优先 `var(--font-thai, "Noto Sans Thai")`，行高 `1.65` 防上下音调符裁切；所有数字统一 `font-variant-numeric: tabular-nums`。
5. **所有可交互元素必须有克制、统一的 Hover / Active / Focus 态**：
   - 禁止 `border-color: currentColor` 死黑跳变，禁止文字按钮 hover 冒出灰色方框；所有可点击卡片、按钮、Tab、下拉框统一 `160–180ms ease` 平滑过渡，严格尊重 `prefers-reduced-motion: reduce`。

---

## 二、全面体检发现的 14 项实锤问题（UI / 样式 / 交互 / 逻辑）

### A. 字体与字号体系（P0）
1. **后台全屏微缩字号（`9px–12px` 泛滥）**：
   - `app/globals.css` `body` 基准字号仍为 `13px`；侧边栏导航 `12px`、用户信息 `11px/10px`、表头 `10px/11px`、客户副行 `9px/10px`、胶囊 `10px/11px`、Tab `11px`、小按钮 `11px`、输入框 `12px`、审计行 `11px/10px`、销售指标副标 `9px/11px`、闭环/Top 3 次级文案 `11px/12px`。
   - `app/public.css` 里的后台组件 `.pilot-backups` 甚至还有 `10px / 11px` 按钮和文案。

### B. 语言选择与下拉控件（P0）
2. **后台 `/app` 切换语言不更新浏览器 `<title>`**：
   - `app/app/page.tsx` 无 `generateMetadata`，`app/crm.tsx` 切换语言只更新了 `<html lang>`，未同步 `document.title`，浏览器标签页始终停在默认泰文首页标题。
3. **`Language` 语言弹窗键盘无障碍与样式复用收口**：
   - `app/site-shared.tsx` 的 `Language` 弹窗已支持 `Escape` 和点击外部关闭，但缺少 `ArrowDown / ArrowUp` 键盘切换与统一 `min-height: 36px` 触控高度；同时 `globals.css` 与 `public.css` 存在重复定义。
4. **全后台与 `/demo` 原生 `<select>` 风格割裂**：
   - 账单月份（`crm.tsx:282`）、弹窗表单（`crm.tsx`、`customer-capture.tsx`、`mobile-fields.tsx`）、录入入口语言与渠道（`intake-panel.tsx:74`）、试点状态（`recruitment-panel.tsx:49`）、互动预览页 `/demo`（`demo-screen.tsx:160,180`）均未统一成 Apple 风格自定义柔和下拉箭头与 hover/focus 态。

### C. 预览页面（`/demo` + 销售预览态）与全后台 Hover 态（P0）
5. **致命纯黑边框 Hover（`app/workspace-upgrade.css:31`）**：
   - `.stat-link:hover { border-color: currentColor; }` 导致店长总览 6 张 KPI 卡及销售端「今日试驾」卡在鼠标悬停时瞬间变成生硬 `1px` 纯黑框。
6. **互动预览页 `/demo` 全页 0 条 `:hover` 规则（`app/demo/demo.css`）**：
   - `.demo-switch button`（店长/销售切换）缺 `border: 0; background: transparent;`、缺 `:hover` 与 `transition`；KPI 卡、面板、折叠笔记、次级按钮均缺平滑交互反馈。
7. **后台按钮与卡片 Hover 态错乱或缺失（`app/globals.css` / `app/workspace-upgrade.css`）**：
   - `.btn.text`（退出、查看全部、关闭 `×`）、`.btn.soft`、`.btn.danger` 未定义专属 `:hover`，继承了 `.btn:hover` 的灰底深框，文字按钮悬停出现违和灰框；
   - `.phone-lead`（销售线索卡）、`.appointment-card`（试驾卡）、`.workspace-more-grid > button`（更多页大卡）、`.tabs button`、`.phone-tabs button`、`.sales-main-nav > button`、`.top3-seg button`、`.intake-tabs button` 全部缺柔和 hover 与过渡；
   - `.manager-lead-table .customer-open:hover b` 使用老式下划线，未采用 Apple 列表变蓝 + 整行轻亮反馈；
   - `.trial-bar`（店长点击「预览」进入销售视角顶部横幅）仍是旧色块 `#eaf1ff / #4166a9`，未升级薄玻璃规范。

### D. CSS 架构污染与僵尸代码（P1）
8. **后台意外注入 `public.css` 导致双份变量/样式打架**：
   - `app/auth-panel.tsx:8` 与 `app/pilot-panel.tsx:8` 引入了 `import './public.css'`，把整套官网落地页 CSS 注入 `/app` 后台，而 `.auth-config-form`、`.pilot-backups`、`.pilot-start` 等后台弹窗样式又寄宿在 `public.css`（仍含旧 `#dfe5ef`、`8px` 圆角、`10px/11px` 小字）。
9. **僵尸旧样式残留**：
   - `app/globals.css` 残留未使用的旧版深蓝块（`.pilot-box` `#182f50`、`.opc-hero` 渐变、`.device` `#182b49`、`.demo-bar` / `.role-switch` `#1d4cb8`）。

### E. 交互体验与小逻辑缺陷（P1）
10. **新建客户弹窗点遮罩无法关闭（`app/customer-capture.tsx:49`）**：
    - 其他全部弹窗（`crm.tsx`、`auth-panel.tsx`、`pilot-panel.tsx`、`mail-panel.tsx`）都支持点击遮罩关闭，唯独 `CustomerCapture` 的 `.overlay-backdrop` 漏绑 `onMouseDown`。
11. **LINE 设置页复制按钮嵌套在 `<label>` 内且缺 `type="button"`（`app/line-panel.tsx:16`）**：
    - `<label className="intake-field line-webhook">` 包裹了 `<input>` 和 `<button>`，点击复制按钮会错误触发关联输入框全选聚焦；应拆出 `<label>` 并显式加 `type="button"`。
12. **店长「预览销售视角」时顶栏同时出现「退出登录」易误点（`app/crm.tsx:308`）**：
    - `viewer.isTest === true` 时 `.sales-live-top` 仍展示账号「退出登录」，店长极易误点把主账号踢出登录；预览态下应隐藏「退出登录」，仅保留 `.trial-bar` 的「退出预览」作为唯一明确出口。
13. **设置页 `settingsPage` 缺少分组结构（`app/crm.tsx:281`）**：
    - 邮件设置、Google 认证、试点与备份、使用指引、示例重置、试点申请管理垂直平铺在同一白框中，信息层级弱；拆分为清晰 Apple 分组卡片/细分隔区（认证与登录 / 邮件通知 / 试点与数据备份 / 招募管理），零业务逻辑改动。
14. **后台表格/列表空态与加载态一致性**：
    - 检查所有空态与按钮禁用态（`disabled` 时不得触发 hover 抬起或变色），统一 `:hover:not(:disabled)` 保护。

---

## 三、分模块完整落地改造方案（Codex 执行蓝图）

| 模块 | 涉及文件 | 改造要点 |
| :--- | :--- | :--- |
| **1. 后台字号与视觉 Token 重塑** | `app/globals.css`<br>`app/workspace-upgrade.css`<br>`app/intake.css` | `body` 升至 `14px`，全后台最小字号 ≥ `12px`（清零 `9–11px`）；清理 `.pilot-box` / `.opc-*` / 旧 `.device` 等僵尸样式；普通内容卡用纯白 `#ffffff` + `1px` 柔边，仅顶栏/侧栏/浮层/底栏/Toast 用薄玻璃。 |
| **2. 后台 CSS 去污染（解耦 `public.css`）** | `app/auth-panel.tsx`<br>`app/pilot-panel.tsx`<br>`app/globals.css`<br>`app/public.css` | 把 `.auth-config-form`、`.pilot-backups`、`.pilot-confirm`、`.pilot-start`、`.pilot-backup-note` 迁入 `app/globals.css` 并按 Apple HIG 升级字号（`13px–14px`）与圆角（`10–12px`），移除 `auth-panel.tsx` 和 `pilot-panel.tsx` 对 `public.css` 的误引入。 |
| **3. 全量 Hover / Active / Focus 态重构** | `app/globals.css`<br>`app/workspace-upgrade.css`<br>`app/intake.css`<br>`app/demo/demo.css` | 删除 `.stat-link:hover { border-color: currentColor }`；为所有可点击卡（`.stat-link` / `.phone-lead` / `.appointment-card` / `.workspace-more-grid > button` / `.intake-inquiry`）、按钮变体（`.btn.primary` / `.btn.soft` / `.btn.text` / `.btn.danger`）、Tab/分段器（`.tabs` / `.phone-tabs` / `.sales-main-nav` / `.top3-seg` / `.intake-tabs` / `.demo-switch`）补全 `:hover:not(:disabled)` 与 `160–180ms` 平滑过渡；升级 `.trial-bar` 为薄玻璃预览条。 |
| **4. 语言选择、页面标题与 `<select>` 统一** | `app/app/page.tsx`<br>`app/crm.tsx`<br>`app/site-shared.tsx`<br>`app/globals.css`<br>`app/demo/demo.css` | `app/app/page.tsx` 新增 `generateMetadata` + `app/crm.tsx` 动态同步 `document.title`；`Language` 弹窗补充键盘上下键支持与统一 `36px` 触控高度；为全后台与 `/demo` 所有 `<select>` 统一 Apple `appearance: none` + 自定义柔和箭头 + hover/focus 环。 |
| **5. 交互与设置页细节修复** | `app/customer-capture.tsx`<br>`app/line-panel.tsx`<br>`app/crm.tsx` | `CustomerCapture` 补齐遮罩点击关闭；`LinePanel` 将复制按钮移出 `<label>` 并加 `type="button"`；`viewer.isTest` 预览态隐藏顶部「退出登录」防误点；`settingsPage` 按功能分组排版（保留全部现有文案与功能，零新增未审核文案）。 |

---

## 四、强制验收标准（上线前必须逐项打钩）

1. **字号零违规扫描**：脚本校验 `globals.css` / `workspace-upgrade.css` / `intake.css` / `demo.css` 中后台在用规则**不存在 `< 12px` 的 `font-size`**（除已废弃的缩略示意图外）。
2. **Hover 与交互零违规扫描**：确认已彻底移除 `border-color: currentColor`；`/demo`、`/app` 店长总览、`/app` 销售预览态、按钮变体、分段控件均具备 `:hover:not(:disabled)` 与平滑 `transition`，且遵循 `prefers-reduced-motion: reduce`。
3. **语言与标题实测**：`/app` 与 `/login` 切换 `th / en / zh` 时 `<html lang>`、`document.title`、泰语 `Noto Sans Thai` 字体、薄玻璃语言弹窗位置均同步无误。
4. **逻辑与回归门禁**：`npx tsc --noEmit` 0 错，全量 `node --test` 通过，所有 `data-testid`、`Escape/Tab` 焦点陷阱、PDPA 权限隔离与前台官网页面零回归。
