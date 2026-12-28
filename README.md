# nlocdomain

`nloc.im` 子域名分发平台，界面参照 HiDNS Manager 的深色控制台，与 [Noxc](https://github.com/wcvjk8tnz8-create/Noxc) 互联。

## 能力

- 使用 **Noxc 账号登录**（OAuth 授权码 + PKCE S256，只读 scope `user:read domains:read`），首次登录自动开通 nlocdomain 账号
- `.nloc.im` 子域名注册 / 释放 / 配额、DNS 记录增删改（Spaceship 后台清单 12 种，含 PTR、无 SSHFP）
- 公共 WHOIS、`/api/config`、后台站点设置、转移日志
- **从 Noxc 转移**：必须已登录 nlocdomain 账号；用 Noxc 下发的 access_token 查 `/oauth/userinfo`，其 `domains` 数组是归属核验的唯一凭据，通过后在本站建同名子域名并标记来源

## 部署

1. `npm install`
2. `npx wrangler d1 create nlocdomain-db`，把返回的 database_id 填进 `wrangler.toml`
3. 在 Noxc 的 API 控制台申请 OAuth 接入，回调填 `https://nloc.im/auth/noxc/callback`，拿到 `client_id` 与一次性 `client_secret`
4. 部署密钥里配 `NOXC_CLIENT_ID` / `NOXC_CLIENT_SECRET`（或写进 wrangler vars）；之后可在「站点设置」里改，settings 表优先
5. `npx wrangler deploy`，把 `nloc.im` 指到这个 Worker
6. `npx wrangler d1 execute nlocdomain-db --remote --file=./schema.sql`（懒建表会自动兜底，此步可选）

`SITE_ORIGIN` 必须与回调登记的 origin 一致；`NOXC_ORIGIN` 默认 `https://noxc.uk`。

## 与 Noxc 的边界

- Noxc OAuth 只有两个只读 scope，本站拿不到密码、会话或改 Noxc 域名的权限
- 转移后建议在 Noxc 控制台释放原域名，避免两边同时占用
- 记录目前存本站 D1；权威 DNS 由 Spaceship 托管，下发适配按后台配置逐步开启

## 验证

`npm test` 跑静态契约与纯逻辑回归；`.github/workflows/deploy.yml` 在 CI 跑同一套检查，配好 `CLOUDFLARE_API_TOKEN` 后自动部署。
