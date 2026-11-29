# MCar Lead 门店 2–5 开通手册

## 首次准备

- 在主站 Linux 服务器将最新版发布到 `/opt/mcar-lead`，进入该目录执行 `npm ci` 和 `npm run build`。运行 `sudo -u mcar env CRM_DATABASE_URL=file:/var/lib/mcar-lead/mcar.sqlite /usr/bin/npm run db:migrate`，再重启主站。已有门店升级时，将数据库路径换成 `/var/lib/mcar-lead-stores/<slug>/mcar.sqlite`，迁移后重启对应服务。
- 确认 `mcar` 用户和组、`/usr/bin/node`（22.13+）、`/usr/bin/npm`、Caddy、`curl`、`openssl`、`iproute2` 和 `flock` 可用。主站环境文件 `/etc/mcar-lead/mcar-lead.env` 权限为 `0600`。新门店从该文件读取共享的 Resend、Google OAuth、LINE 和客服邮箱设置。主站后台加密保存的凭据需要在对应门店单独配置。
- 安装模板 `sudo install -m 644 /opt/mcar-lead/deploy/mcar-lead-store@.service /etc/systemd/system/`。在 `/etc/caddy/Caddyfile` 顶层加入 `import /etc/caddy/stores/*.caddy`，并确认 Caddy 可以接收公网 80 和 443 端口的流量。

## 开通一家门店

```bash
cd /opt/mcar-lead
bash deploy/provision-store.sh --dry-run create store-02 owner@example.com
sudo deploy/provision-store.sh create store-02 owner@example.com
sudo deploy/provision-store.sh status store-02
```

脚本从 `3001` 开始分配空闲端口，也可在邮箱后指定端口。它生成独立密钥和 SQLite 库，执行迁移，配置 Caddy 并检查服务。第 3–5 家门店换用各自的 slug 和店长邮箱，重复执行即可。若主域的 DNS 指向 CDN 或其他服务器，在 `sudo` 后加 `MCAR_STORE_PUBLIC_IPV4=203.0.113.10`，并将示例 IP 换成服务器的公网 IPv4。

1. 在 Namecheap 的 **Advanced DNS → Host Records** 添加 **A Record**。Host 填 `store-02`，Value 填脚本输出的服务器公网 IPv4，TTL 选 **Automatic**。[Namecheap 操作说明](https://www.namecheap.com/support/knowledgebase/article.aspx/319/2237/how-can-i-set-up-an-a-address-record-for-my-domain/)
2. 在 Google Cloud 的 Web OAuth 客户端添加 `https://store-02.mechanichead.com/api/auth/google/callback` 到 **Authorized redirect URIs**。每家门店都要添加自己的回调地址。[Google OAuth 操作说明](https://developers.google.com/workspace/guides/create-credentials)
3. DNS 生效、Caddy 证书签发后，打开 `https://store-02.mechanichead.com/login`。用配置的店长邮箱完成验证，进入 CRM 初始化门店并邀请员工。DNS 和证书的生效时间由服务商决定。

## 备份与下线

- `sudo deploy/provision-store.sh list` 查看门店端口和服务状态。故障日志用 `sudo journalctl -u mcar-lead-store@store-02.service -n 100`。
- 每天以 root 运行 `/opt/mcar-lead/deploy/backup-all-stores.sh`。主站备份在 `/var/backups/mcar-lead`，门店备份在其 `stores/<slug>` 子目录，各保留 14 份。将 `/etc/mcar-lead/stores/` 中的环境文件另存到受控备份位置，恢复加密邮件或 OAuth 设置时需要原密钥。
- `sudo deploy/provision-store.sh remove store-02` 停止服务并移除 Caddy 路由，保留原库，同时在 `stores/store-02/removed/` 归档 SQLite 快照和环境文件。恢复前请保管原密钥。`remove store-02 --purge` 会删除原库和该门店的本机备份。下线后可在 Namecheap 和 Google Cloud 删除该门店的记录。
- 主站如需启用 Search Console HTML 验证，在 `/etc/mcar-lead/mcar-lead.env` 设置 `CRM_GSC_VERIFICATION` 并重启 `mcar-lead.service`。
