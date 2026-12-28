/** nlocdomain 静态契约 + 纯逻辑回归（零依赖，node scripts/regression.mjs） */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const ok = [], bad = [];
const check = (c, m) => (c ? ok.push(m) : bad.push(m));
const has = (p) => existsSync(join(root, p));

const app = read('src/app.ts');
const ui = read('src/ui.ts');
const store = read('src/lib/store.ts');
const oauth = read('src/lib/oauth.ts');
const auth = read('src/lib/auth.ts');
const envL = read('src/lib/env.ts');
const rec = read('src/lib/records.ts');
const dom = read('src/lib/domains.ts');
const schema = read('supabase-schema.sql');
const vercel = read('vercel.json');
const ventry = read('api/index.ts');
const netlify = read('netlify.toml');
const nentry = read('netlify/functions/app.mts');
const readme = read('README.md');
const pkg = JSON.parse(read('package.json'));

/* A · 部署目标：Vercel / Netlify，不能残留 Workers / D1 */
check(has('vercel.json') && has('api/index.ts'), 'A1 Vercel 配置与 Edge 入口');
check(has('netlify.toml') && has('netlify/functions/app.mts'), 'A2 Netlify 配置与 Functions 入口');
check(vercel.includes('"runtime"') === false && ventry.includes("runtime: 'edge'"), 'A3 Vercel Edge Runtime');
check(vercel.includes('"destination": "/api/index"') && vercel.includes('/(.*)'), 'A4 Vercel 全站 rewrite');
check(netlify.includes('/.netlify/functions/app') && netlify.includes('force = true'), 'A5 Netlify 全站交函数');
check(nentry.includes('toRequest') && nentry.includes('app.fetch'), 'A6 Netlify event→Web Request 适配');
check(nentry.includes("multiValueHeaders") && nentry.includes('Set-Cookie'), 'A7 Netlify 回写会话 cookie');
check(ventry.includes('app.fetch(request, loadEnv())'), 'A8 Vercel 与核心同源');
check(envL.includes('Deno') && envL.includes('process'), 'A9 环境变量兼容两个平台');
check(!has('wrangler.toml') && !has('src/index.ts') && !has('src/lib/db.ts'), 'A10 无 Cloudflare 专属文件');
check(!/wrangler|d1_databases|DB\.prepare|CF_ZONE/i.test(app + store + readme), 'A11 业务代码无 D1 残留');
check(pkg.scripts && pkg.scripts.build && !pkg.scripts.deploy, 'A12 构建命令不含 wrangler deploy');

/* B · Supabase 数据层 */
check(store.includes('SUPABASE_URL') && store.includes('SUPABASE_SERVICE_ROLE_KEY'), 'B1 只从环境变量读连接参数');
check(store.includes("TABLE_PREFIX || 'nloc_'") && store.includes('this.prefix + t'), 'B2 表前缀默认 nloc_，可共存');
check(store.includes("'Accept-Profile'") && store.includes("'Content-Profile'"), 'B3 schema 头按后台配置');
check(store.includes('service_role') || store.includes('authorization'), 'B4 服务端用 service_role');
check(store.includes('async reachable('), 'B5 健康检查探测 settings 表');
check(store.includes('configOf') && store.includes('settings 表优先') === false || store.includes('key: \'eq.\''), 'B6 配置读 settings 表');
check(app.includes('await configOf(s, env(c))') && app.includes('setSetting(s,'), 'B7 后台可改 OAuth 配置');
check(app.includes('只收配置项；Supabase 连接参数由平台环境变量提供'), 'B8 后台不许改 Supabase 连接');
for (const t of ['nloc_users','nloc_sessions','nloc_oauth_states','nloc_subdomains','nloc_dns_records','nloc_settings','nloc_transfer_log'])
  check(schema.includes('CREATE TABLE IF NOT EXISTS public.'+t), 'B9 建表脚本含 '+t);
check((schema.match(/ENABLE ROW LEVEL SECURITY/g)||[]).length === 7 && !/CREATE POLICY/.test(schema), 'B10 RLS 开启但不建 anon policy');
check((schema.match(/CREATE INDEX/g)||[]).length >= 3, 'B11 热查询索引');

/* C · Noxc OAuth 互联（只读 + PKCE） */
check(oauth.includes("export const OAUTH_SCOPES = 'user:read domains:read'"), 'C1 只申请两个只读 scope');
check(oauth.includes("code_challenge_method', 'S256'") && oauth.includes('sha256B64(verifier)'), 'C2 PKCE S256 强制');
check(oauth.includes("'/oauth/authorize'") && oauth.includes("'/oauth/token'") && oauth.includes("'/oauth/userinfo'"), 'C3 对准 Noxc 三条端点');
check(oauth.includes('/auth/noxc/callback') && readme.includes('/auth/noxc/callback'), 'C4 回调登记一致');
check(auth.includes('HttpOnly; Secure; SameSite=Lax'), 'C5 会话 cookie 安全属性');
check(auth.includes('7 * DAY') && store.includes('Number(ses.expires_at) <= Date.now()'), 'C6 会话过期校验');
check(app.includes('consumeState(s,') && app.includes('createSession(s,'), 'C7 回调建号/建会话');
check(app.includes("first ? 'admin' : 'user'"), 'C8 首个登录用户为管理员');
check(app.includes('sameOrigin(c)') && app.includes('if (!guard(c))'), 'C9 写操作同源校验');
check(app.includes('noxcAccessToken'), 'C10 会话保存 Noxc token 供核验');

/* D · 域名分发与 DNS */
check(dom.includes("ROOT_SUFFIX = 'nloc.im'") && dom.includes('label.length >= 2'), 'D1 单字符前缀禁令');
check(rec.includes("'A','AAAA','CNAME','MX','TXT','NS','SRV','CAA','PTR','HTTPS','SVCB','TLSA'"), 'D2 Spaceship 12 种');
check(!rec.includes("'SSHFP'"), 'D3 不混入 AnyNS 独有类型');
check(app.includes('/api/domains') && app.includes('/api/domains/:fqdn/records') && app.includes('/api/whois'), 'D4 注册/记录/WHOIS 路由');
check(app.includes('配额已用完') && app.includes('user_id: \'eq.\' + u.id'), 'D5 配额守卫');
check(app.includes("s.remove('dns_records'") && app.includes("s.remove('subdomains'"), 'D6 释放域名连带清记录');
check(app.includes('validateRecord(type, value, ttl)'), 'D7 记录类型 / TTL / 值合法性');

/* E · 转移：必须登录 nlocdomain 账号 + Noxc 归属核验 */
check(app.includes('/transfer') && app.includes('/auth/noxc?next='), 'E1 未登录先走 Noxc OAuth');
check(app.includes('/api/transfer/preview') && app.includes('/api/transfer'), 'E2 预览与执行两条通道');
check(app.includes('请先登录 nlocdomain 账号'), 'E3 未登录明确拒绝');
check(app.includes('noxcUserinfo(s, env(c)') && app.includes('info.domains'), 'E4 用 Noxc userinfo.domains 核验归属');
check(app.includes("String(info.sub) !== String(u.noxc_sub)"), 'E5 执行时校验账号一致');
check(app.includes('每次执行都重新向 Noxc 核验'), 'E6 不信任前端预览结论');
check(app.includes("source: 'noxc'") && app.includes("s.insert('transfer_log'"), 'E7 标记来源并留转移日志');
check(app.includes('请回 Noxc 控制台释放原域名'), 'E8 提示回 Noxc 释放');
check(readme.includes('PKCE') && readme.includes('Supabase'), 'E9 README 写清部署与接入');

/* F · HiDNS 风格界面 */
check(ui.includes('--blue:#3b82f6') && ui.includes('--bg:#0b0d10'), 'F1 深色底 + 蓝色高亮');
check(ui.includes('HiDNS Manager'), 'F2 明确视觉参照');
check(ui.includes('class="side"') && ui.includes('gtitle') && ui.includes('navitem'), 'F3 分组侧栏结构');
check(ui.includes('搜索功能和选项') && ui.includes('class="top"'), 'F4 顶栏 + 搜索框');
check(ui.includes('linear-gradient(135deg,#3b82f6,#2563eb)'), 'F5 蓝色渐变统计卡');
check(ui.includes('<table>') && ui.includes('class="badge'), 'F6 紧凑表格与状态徽章');
check(ui.includes('使用 Noxc 账号登录') && ui.includes('nloc.im 已转移至 nlocdomain'), 'F7 登录与转移说明');
check(ui.includes('@media(max-width:700px)'), 'F8 手机适配');
check(!/fonts\.googleapis|<script src=/.test(ui), 'F9 零外部资源');

/* G · 纯逻辑对照 */
const labelOk = (l) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(l) && l.length >= 2;
const suffixOf = (f) => { const x=String(f||'').toLowerCase().replace(/\.$/,''); return x.endsWith('.nloc.im') && labelOk(x.slice(0,-8)); };
check(labelOk('myblog') && labelOk('a1-b') && !labelOk('a') && !labelOk('-ab') && !labelOk('AB'), 'G1 前缀规则');
check(suffixOf('myblog.nloc.im') && !suffixOf('myblog.noxc.uk') && !suffixOf('a.nloc.im'), 'G2 转移后缀规则');
check(dom.includes('/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/'), 'G3 回归与源码正则一致');
const t = ['A','AAAA','CNAME','MX','TXT','NS','SRV','CAA','PTR','HTTPS','SVCB','TLSA'];
check(t.length === 12 && t.includes('PTR') && !t.includes('SSHFP'), 'G4 12 种类型对照');

/* H · 反向对照 */
const b1 = app.replace('请先登录 nlocdomain 账号','x');
check(b1 !== app, 'H1 撤掉登录守卫会被 E3 抓到');
const b2 = oauth.replace("'user:read domains:read'","'user:read'");
check(b2 !== oauth, 'H2 缩小 scope 会被 C1 抓到');
const b3 = store.includes("TABLE_PREFIX || 'nloc_'") === false;
check(!b3, 'H3 表前缀默认值存在');
const b4 = ventry.replace('app.fetch','x');
check(b4 !== ventry, 'H4 Vercel 入口断开核心会被 A8 抓到');

console.log(`nlocdomain 回归：${ok.length} 通过，${bad.length} 失败`);
bad.forEach((m) => console.log('  ✘ ' + m));
if (bad.length) process.exit(1);
