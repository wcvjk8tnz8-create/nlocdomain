# nlocdomain

`nloc.im` 子域名分发平台，界面参照 HiDNS Manager 的深色控制台，与 [Noxc](https://github.com/wcvjk8tnz8-create/Noxc) 互联。

**部署在 Vercel 或 Netlify，二选一**；数据放 Supabase，不用 Cloudflare Workers / D1。

## 能力

- 使用 **Noxc 账号登录**（OAuth 授权码 + PKCE S256，只读 scope `user:read domains:read`），首次登录按 `noxc_sub` 自动开号
- `.nloc.im` 子域名注册 / 释放 / 配额、DNS 记录增删改（Spaceship 清单 12 种，含 PTR、无 SSHFP）
- 公共 WHOIS、`/api/config`、后台站点设置、转移日志
- **从 Noxc 转移**：必须已登录 nlocdomain 账号；用 Noxc access_token 查 `/oauth/userinfo`，其 `domains` 数组是归属核验的唯一凭据，预览与执行都重新核验

## 一次性准备

1. 在 Supabase **SQL Editor** 跑一次 `supabase-schema.sql`（七张 `nloc_` 前缀表 + 索引 + RLS；service_role 绕过 RLS，不要加 anon policy）
2. 在 Noxc 的 API 控制台申请 OAuth 接入，回调填 `https://nloc.im/auth/noxc/callback`，拿到 `client_id` 与一次性 `client_secret`
3. 在部署平台配环境变量：
   - `SUPABASE_URL`、`SUPABASE_SERVICE_ROLE_KEY`（必需，后台不改写连接参数）
   - `SUPABASE_SCHEMA`（可选，默认 `public`）、`TABLE_PREFIX`（可选，默认 `nloc_`）
   - `SITE_ORIGIN`（默认 `https://nloc.im`）、`NOXC_ORIGIN`（默认 `https://noxc.uk`）
   - `NOXC_CLIENT_ID` / `NOXC_CLIENT_SECRET` 可在这里给，也可以**登录后到「站点设置」里填**（settings 表优先）

## 部署

- **Vercel**：Import 本仓库，`vercel.json` 把全站 rewrite 到 `api/index.ts`（Edge Runtime），无需构建命令
- **Netlify**：Import 本仓库，`netlify.toml` 把全站交给 `netlify/functions/app.mts`（Node 20），构建命令 `npm run build`（跑回归）

两个入口共用同一份 `src/app.ts`，业务逻辑只有一份。

## 与 Noxc 的边界

- Noxc OAuth 只有两个只读 scope，本站拿不到密码、会话或改 Noxc 域名的权限
- 转移后建议在 Noxc 控制台释放原域名，避免两边同时占用
- 记录目前存 Supabase；权威 DNS 由 Spaceship 托管，下发适配按后台配置逐步开启

## 验证

`npm test` 跑 60+ 项静态契约、纯逻辑与反向对照回归；`npm run typecheck` 做类型检查；`.github/workflows/deploy.yml` 在 CI 跑同一套检查。Vercel / Netlify 各自通过 Git 集成自动部署。
