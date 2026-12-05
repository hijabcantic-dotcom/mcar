# MCar Lead 第 3–4 周零预算增长执行手册

面向在泰国做二手车或新能源车的中文老板和泰语销售。用中文搜索内容答疑，用免费报价工具和演示帮车行先体验，再由试点车行转介绍。预算为零，不开通 LINE 官方账号，不批量私信或发小红书广告。使用已有的知乎、公众号和小红书账号，按各平台允许的方式发布。公众号发布前在手机端确认外链展示方式和访问情况。

| 时间（曼谷） | 操作 |
| --- | --- |
| 第 3 周周一 | 打开中文版演示、计算器和车型页，核对报价 PNG 与文章里的参数。用邀请链接打开试点页，在测试环境提交一条样例，确认后台显示来源 `dealer_referral`、媒介 `referral`、活动 `ref_<CODE>`。 |
| 第 3 周周二至周四 | 依次把三篇文章发到知乎和公众号，每篇对应一个搜索问题。读者问到费用时优先回答判断方法和算例。小红书只发一条工具展示笔记，在站内公开回应先提问的用户。 |
| 第 3 周周五 | 在 Product Hunt、SaaSHub、G2 等目录准备免费提交。记录日期、提交地址、状态和最终上线链接。首次提交后等待审核。 |
| 第 4 周周一 | 跑开源包测试并打包。将独立目录发布到团队有权管理的新公开仓库后，补充 GitHub 主页说明和 Topics，再使用目录包里的 Show HN 草稿。 |
| 第 4 周周二至周四 | 预览邮件草稿，人工核对邮箱、联络上下文、发送渠道许可及退订名单。优先回复已联系过团队并许可继续沟通的展厅。对已进入体验的试点展示如何分享推荐链接。 |
| 第 4 周周五 | 用曼谷时间记本周的演示访问、报价 PNG 下载、咨询提交、试点提交及有效推荐申请，和上一周同样长度的时间段对比。有真实使用记录的受邀展厅满两周时，人工核对双方并登记各加赠三个月。 |

内置后台显示近 30 天事件累计次数，周五按同一时间取快照即可观察变化。需要精确周环比时，记录每周各事件数或从已有日汇总取曼谷日期范围。各事件总数是操作次数，可以用于发现体验流程中哪一步少人使用。若需计算同一批访客的转化，需另有同批访客的测量数据。推荐码来自展厅输入，新码可能相同，发放前以申请人和邀请关系核实。推荐码和试用活跃度一并由试点联系人核对，保留内部处理记录。

## 文件和用途

| 文件 | 使用方式 |
| --- | --- |
| [README.md](README.md) | 两周排期、质量复核和执行命令 |
| [01-zhihu-wechat-bilingual-crm.md](articles/01-zhihu-wechat-bilingual-crm.md) | 对应「泰国车行 CRM」「LINE 漏单」的工作流文章 |
| [02-zhihu-wechat-thai-car-loan-vat.md](articles/02-zhihu-wechat-thai-car-loan-vat.md) | 对应「泰国二手车分期」「Flat Rate VAT」的两组算例 |
| [03-zhihu-wechat-thai-pdpa-transfer.md](articles/03-zhihu-wechat-thai-pdpa-transfer.md) | 对应「泰国车行 PDPA」「过户印花税」的办事指南 |
| [04-xiaohongshu-zero-risk-post.md](articles/04-xiaohongshu-zero-risk-post.md) | 在三个标题中选一个，按清单截取样例图，只用给出的正文和站内回复。审核由平台决定。[小红书规则](https://school.xiaohongshu.com/rule/detail/1944) |
| [directory-submission-kit.md](directory-submission-kit.md) | 三语长短介绍、各入口的分类、文案、落地页及 Show HN 草稿。免费提交遇到收费或不符合分类时使用表内可行的替代入口 |
| [github-oss-kit/README.md](github-oss-kit/README.md) | 独立项目的三语说明、用法和产品链接 |
| [github-oss-kit/package.json](github-oss-kit/package.json) | npm 包入口、文件清单、测试命令 |
| [github-oss-kit/index.mjs](github-oss-kit/index.mjs) | 无外部依赖的分期与过户费估算函数 |
| [github-oss-kit/test.mjs](github-oss-kit/test.mjs) | Node 内置测试，校验模型、取整和可选费用 |
| [github-oss-kit/LICENSE](github-oss-kit/LICENSE) | MIT 许可 |
| [github-oss-kit/templates/thai-dealer-lead-tracker.csv](github-oss-kit/templates/thai-dealer-lead-tracker.csv) | 用 Excel 打开 UTF-8 BOM 三语登记表，删除样例行后记录线索与试驾 |
| [outreach/dns-and-sending-playbook.md](outreach/dns-and-sending-playbook.md) | 域名认证、渠道条款、权限核对、发送节奏及退订处理 |
| [outreach/dealers-template.csv](outreach/dealers-template.csv) | 六条 `.invalid` 演示记录。将表复制到仓库外的受限位置后录入已核对的公开工作邮箱 |
| [scripts/generate-outreach-emails.mjs](../scripts/generate-outreach-emails.mjs) | 把 CSV 转为可以逐条复核的泰语、英语和中文草稿 |

## 从仓库根目录执行

应用测试需要仓库依赖。安装过依赖即可直接运行以下命令。

```sh
node --test tests/seo-tools.test.cjs tests/calculator.test.cjs tests/recruitment.test.cjs tests/week1-growth.test.cjs tests/week2-pseo-tools.test.cjs tests/week3-4-growth.test.cjs growth/github-oss-kit/test.mjs
npx tsc --noEmit
npm run lint
npm run build

node scripts/generate-outreach-emails.mjs --input growth/outreach/dealers-template.csv --format markdown --dry-run

MCAR_DRAFT_DIR="$(mktemp -d)"
cp growth/outreach/dealers-template.csv "$MCAR_DRAFT_DIR/dealers.csv"
# 用本地表格编辑器，在该副本中填入核对过的联系方式及本地化备注。
node scripts/generate-outreach-emails.mjs --input "$MCAR_DRAFT_DIR/dealers.csv" --format jsonl --output "$MCAR_DRAFT_DIR/drafts.jsonl"
node scripts/generate-outreach-emails.mjs --input "$MCAR_DRAFT_DIR/dealers.csv" --format markdown --output "$MCAR_DRAFT_DIR/drafts.md"

MCAR_OSS_STAGE="$(mktemp -d)"
cp -R growth/github-oss-kit/. "$MCAR_OSS_STAGE/"
(cd "$MCAR_OSS_STAGE" && npm test && npm pack --dry-run)
```

`--dry-run` 始终输出到终端。指定 `--output` 时使用新路径，生成器只写草稿。把开源暂存目录的源文件上传到新的公开仓库，使用 `thai-car-loan-vat-calculator` 作为仓库名称。先确认 npm 名称可用，再按团队的发布流程决定是否登记 npm 包。
