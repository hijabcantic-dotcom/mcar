# MCar Lead 数据基线（2026-12-12 首读）

数据来源：Google 官方 API 只读接入，2026-12-12 12:15 CST 前后读取。GA4 当前属性 569320428（G-TRSNSGHYSG，Asia/Shanghai）；GSC 属性 sc-domain:mechanichead.com。

## 结论

- 接入已打通且为真只读。当前 GA4 属性今天才开始有数据，历史流量在旧属性里，复盘时不能把两个属性混算。
- GSC 已收到 53 条 sitemap URL，但搜索曝光接近于零，12 月 15 日至 17 日复盘的重点是收录是否开始，而不是排名优化。

## GA4

- 当前属性 569320428 创建于 2026-12-12 09:11 CST。2026-12-12 当天（未满一天）：4 sessions、4 users、4 page views，全部在首页 `/`，事件只有 first_visit、page_view、session_start、user_engagement。四个关键事件 pilot_submit_success、inquiry_submit_success、pilot_line_click、quote_png_download 在当前属性尚无记录。
- 旧属性 541583387（G-J4X9SRVR13，America/Los_Angeles）：2026-06-13 至 2026-09-27 有数据，峰值日 2026-06-20 为 205 sessions；2026-11-14 至 2026-12-11 无任何事件行。旧属性数据对应旧站阶段，不作为新站基线。

## GSC

- sitemap.xml 于 2026-12-12 09:01 CST 提交，09:01 CST 被 Google 下载，errors 0、warnings 0，submitted 53。API 返回的 indexed 为 0，该字段不可靠，收录判断以 URL 检查和 GSC 索引报告为准。
- 2026-09-01 至 2026-12-09：clicks 合计 0，impressions 合计约 21，单日最高 3。2026-11-12 至 2026-12-09 按 query 和 page 维度无任何行，即这段时间没有可报告的曝光关键词。

## 爬虫抓取验证（2026-12-12，zhidaow AI 爬虫抓取验证工具）

- 首页、/loan-calculator/toyota-hilux-revo、/guides/thai-used-car-loan-flat-rate-vat-7 三页结果一致：48 项检测，46 可正常访问，0 访问异常，0 robots.txt 禁止。Googlebot、OAI-SearchBot、ChatGPT-User、PerplexityBot、Claude-SearchBot、GPTBot、ClaudeBot、CCBot、bingbot 均 HTTP 200、robots 允许、meta robots 未设置；Google-Extended 为 Token 型标识、无独立请求、robots 允许。
- 两内页静态 HTML 含全部内容模块，静态可见文本约渲染后 100%，不依赖 JS 渲染。
- 工具仅模拟 User-Agent，不模拟真实爬虫 IP 与签名；结论是站点未误拦这些 UA、robots 与 meta 未设限，不等于真实爬虫已抓取或收录。第一环抓取资格通过，瓶颈在第二环收录与理解，等 12 月 15 日至 17 日 GSC 数据。

## 12 月 15 日至 17 日复盘清单

1. GSC sitemap submitted 是否仍为 53，索引报告中已收录页数与 410 旧页下降情况（索引报告需 URL 检查抽样或后台查看，API 无全量索引报告）。
2. 是否出现首批真实曝光关键词（泰语、英语、中文分开看），有曝光才进入排名 8 至 20 优化池。
3. GA4 当前属性 sessions、来源、落地页，以及四个关键事件是否开始有真实触发；与站内 SQLite 漏斗对账需 Antigravity 提供站内数。
4. 缺失项标暂无数据，不估算。
