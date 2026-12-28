# nlocdomain

**Netloc** · `nloc.im` 子域名分发平台，界面参照 HiDNS Manager 深色控制台，与 [Noxc](https://github.com/wcvjk8tnz8-create/Noxc) 互联。

**官网 `https://nic.299282.xyz`，Netloc 站点 `https://nic.nloc.im`。** Vercel 或 Netlify 二选一，不需要环境变量，不需要 Supabase 项目，不需要迁移数据。

## 架构

Netloc 是**纯代理壳**：没有数据库、没有 Supabase 客户端、没有必需环境变量。
所有读写都打到 `https://nic.299282.xyz/api/netloc/*`，由 Noxc 落在自己的 **D1 / Supabase 双源**（按已迁移表选后端、写后自动补另一边）。

- 登录走 Noxc OAuth（PKCE S256，只读 scope `user:read domains:read`）；授权码由 Noxc 的 `/api/netloc/token` 代换 token，`client_secret` 由 Noxc 保管，Netloc 不经手
- `.nloc.im` 注册、释放、查名、DNS 记录、WHOIS、转移全部经 Noxc API
- 配置在 **Noxc 后台「站点设置 → Netloc 互联」** 填一次（品牌、站点地址、client_id、client_secret、回调），写进 Noxc 的 settings 表
- nloc.im 只在 Netloc 注册；Noxc 注册页会引导外跳

## 部署

1. 在 Noxc「Noxc OAuth 应用」登记应用，回调填 `https://nic.nloc.im/auth/noxc/callback`，拿到一次性 `client_secret`
2. 在 Noxc「站点设置 → Netloc 互联」粘贴该 secret（也可改品牌 / 站点地址 / 回调），保存
3. Vercel 或 Netlify Import 本仓库，把 `nic.nloc.im` 指过去
   - Vercel：`vercel.json` 把全站 rewrite 到 `api/index.ts`（Edge Runtime）
   - Netlify：`netlify.toml` 把全站交给 `netlify/functions/app.mts`（Node 20）
4. 打开 `/api/health`，`noxcReady: true`、`db.d1: true` 即连通

可选：`NOXC_ORIGIN` 环境变量可改 Noxc 地址（默认 `https://nic.299282.xyz`），也可用请求头 `X-Netloc-Origin` 覆盖，**不填也能跑**。

## 转移

持有 Noxc 名下 `.nloc.im` 域名的用户，先用 Noxc 账号登录 Netloc，在控制台「域名转移」里核验归属并接管管理权。数据本来就在 Noxc 的 D1 / Supabase，转移不搬库；完成后回 Noxc 控制台释放原域名即可。

## 验证

`npm test` 跑纯代理静态契约、纯逻辑与反向对照回归；`npm run typecheck` 做类型检查；`.github/workflows/deploy.yml` 在 CI 跑同一套检查。Vercel / Netlify 通过 Git 集成自动部署。
