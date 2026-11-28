# MCar Lead Vercel 移植

源自 MCar Lead 正式站第 23 版。官网和试用表单保留中文、英文、泰语。使用原生 Next.js 的 Node.js API 和 libSQL。登录验证由 CRM 自身处理。

## 运行

```sh
npm ci
npm run build
```

本地空库可以使用独立的 SQLite 文件。环境变量配置在本机或 Vercel 环境设置，密钥应保存为敏感变量。

| 环境变量 | 用途 |
| --- | --- |
| `TURSO_DATABASE_URL` | 新库连接地址。Vercel 运行时用远程 libSQL 地址，本机验收可用独立 `file:` URL。 |
| `TURSO_AUTH_TOKEN` | 远程数据库访问令牌。 |
| `CRM_PUBLIC_ORIGIN` | 当前环境的正式 HTTPS 源。生产域名切换后为 `https://mechanichead.com`。 |
| `CRM_OWNER_EMAIL` | 空库首次配置时允许初始化的店长邮箱。由邮箱或 Google 验证身份。 |
| `CRM_MAIL_SETTINGS_KEY` | 用于加密 CRM 配置、保护验证码和申请限流的密钥。 |
| `RESEND_API_KEY`、`CRM_EMAIL_FROM` | 邮箱验证码和邀请的发件配置。 |
| `GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET` | Google 登录配置。授权回调使用当前环境的 `/api/auth/google/callback`。 |

新库运行 `npm run db:migrate`，再启动服务。该命令在事务中按版本应用库结构，重复执行会核对已应用的迁移。

## 正式切换

1. 在 Vercel 建立独立部署，先接测试域名和隔离库。用大陆无 VPN 和泰国公网复核首页、泰语申请页、表单、邮箱和 Google 登录。
2. 从原站获取完整的、可核验的源数据。迁移前比对工作区、客户、账单、团队、申请和留资记录。对处于有效期内的登录会话和待发送邮件单独核对。若原站密钥无法安全转移，在 Vercel 配置独立密钥并重新配置发信及 Google OAuth。
3. 以最后一份可核验的只读快照为准。在短切换窗口确认没有漏掉期间的新增数据，再将官网与 www 的网页解析切到 Vercel。原域发信、邮箱和身份验证记录单独保留。
4. 切换后再次实测两个页面、表单和登录，同时核对业务数据。使用平台和 DNS 的原配置记录备查。

此目录为源代码，正式站数据、环境变量和登录凭据在原平台管理。
