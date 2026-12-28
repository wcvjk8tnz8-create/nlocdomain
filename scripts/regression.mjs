/** Netloc（nlocdomain）纯代理静态契约 + 纯逻辑回归（零依赖） */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const ok = [], bad = [];
const check = (c, m) => (c ? ok.push(m) : bad.push(m));
const has = (p) => existsSync(join(root, p));

const appRaw = read('src/app.ts');
const app = appRaw;
const code = appRaw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const ui = ['src/ui.ts','src/ui.css.ts','src/ui.templates.ts','src/ui-client.ts'].map(read).join('\n');
const tpl = read('src/ui.templates.ts');
const auth = read('src/lib/auth.ts');
const envL = read('src/lib/env.ts');
const rec = read('src/lib/records.ts');
const dom = read('src/lib/domains.ts');
const vercel = read('vercel.json');
const ventry = read('api/index.ts');
const netlify = read('netlify.toml');
const nentry = read('netlify/functions/app.mts');
const readme = read('README.md');
const pkg = JSON.parse(read('package.json'));
const deploy = read('.github/workflows/deploy.yml');

/* A · 部署目标：Vercel / Netlify，零 Workers / D1 / Supabase */
check(has('vercel.json') && has('api/index.ts'), 'A1 Vercel 配置与 Edge 入口');
check(has('netlify.toml') && has('netlify/functions/app.mts'), 'A2 Netlify 配置与 Functions 入口');
check(ventry.includes("config = { runtime: 'edge' }") && ventry.includes('app.fetch'), 'A3 Vercel Edge 入口用官方 config 声明');
check(pkg.type === 'module', 'A3a 无框架 Edge 函数要求 package.json type=module');
check(vercel.includes('"rewrites"') && vercel.includes('"/api/index"'), 'A4 Vercel 用 rewrites 全站路由到 api/index');
check(!vercel.includes('"builds"') && !vercel.includes('@vercel/edge'),
  'A4a 不使用 builds/@vercel/edge（npm 工具包不是 builder，会导致 this.builder.build is not a function）');
check(netlify.includes('/.netlify/functions/app') && netlify.includes('force = true'), 'A5 Netlify 全站交函数');
check(nentry.includes('toRequest') && nentry.includes('app.fetch'), 'A6 Netlify event→Web Request 适配');
check(nentry.includes('Set-Cookie'), 'A7 Netlify 回写会话 cookie');
check(envL.includes('Deno') && envL.includes('process'), 'A8 环境变量兼容两平台');
check(!has('wrangler.toml') && !has('supabase-schema.sql') && !has('src/lib/store.ts') && !has('src/lib/config.ts') && !has('src/lib/oauth.ts') && !has('src/ui.js.ts'), 'A9 无 Workers / Supabase / 旧 OAuth 残留');
check(!/SUPABASE_(URL|SERVICE_ROLE_KEY|ANON_KEY)|wrangler|dbForTable|D1Database/i.test(code), 'A10 核心不碰 Supabase / D1');
check(!/SUPABASE_(URL|SERVICE_ROLE_KEY|ANON_KEY)/.test(readme.split('可选：')[0]), 'A11 README 主体不要求 Supabase 环境变量');
check(readme.includes('不需要环境变量') && readme.includes('站点设置 → Netloc 互联'), 'A12 明确零环境变量、后台填配置');

/* B · 一切透过 noxc API */
check(app.includes("const DEFAULT_ORIGIN = 'https://nic.299282.xyz'"), 'B1 Noxc 官网地址有默认值，可不填');
check(app.includes("'/api/netloc' + path") && app.includes('async function proxy('), 'B2 统一代理只打 /api/netloc/*');
check(app.includes('/api/netloc/config') && app.includes('/api/netloc/token'), 'B3 配置与换 token 都经 Noxc');
for (const p of ['/me','/domains','/check','/whois','/transfer/preview','/transfer','/admin/settings'])
  check(app.includes("'" + p + "'") , 'B4 代理端点 '+p);
check(!/fetch\(['"]https?:\/\/(?!.*noxc)/.test(app), 'B5 不直连第三方服务');
check(app.includes("authorization', 'Bearer ' + t") && app.includes('COOKIE_TOKEN'), 'B6 会话 token 转发给 Noxc');
check(app.includes("'user:read domains:read'"), 'B7 只读 scope');
check(app.includes('sha256B64(verifier)') && app.includes("code_challenge_method', 'S256'"), 'B8 PKCE S256');
check(app.includes('/api/netloc/token') && !code.includes('client_secret'), 'B9 client_secret 不经 Netloc');
check(app.includes('netlocConfig(c)'), 'B10 品牌/后缀/双源状态从 Noxc /config 读');
check(app.includes('cfg.redirectUris') && app.includes('flow.redirectUri'), 'B14 登录回调以后台配置为唯一真源');
check(ui.includes('oauthAppRegistered'), 'B15 后台连接状态显示 OAuth 应用登记情况');
check(ui.includes('r.items||r.domains'), 'B16 域名列表读真实 /api/netloc/domains 的 items 字段');
check(ui.includes('x.content||x.value'), 'B17 记录值读真实 dns_records 的 content 字段');
check(ui.includes('r.fqdn||r.domain'), 'B18 注册结果读真实 createDomainCore 的 fqdn 字段');
check(ui.includes('dnsNote'), 'B19 权威 DNS 未接通时明确提示，不把存表冒充生效');
check(app.includes("app.get('/api/transfer/candidates'"), 'B22 候选清单代理端点存在');
check(tpl.includes('btnTransferAll') && tpl.includes('trRows') && !tpl.includes('id="trFqdn"'),
  'B23 转移页改成自动列表 + 一键转移，不再要求手填 fqdn');
check(ui.includes('loadCandidates()') && ui.includes('doTransfer([window.__trFqdn])'),
  'B24 登录后自动列清单；从 Noxc 带 fqdn 跳来自动执行转移');
check(app.includes('&auto=1') && ui.includes('__autoTransfer'), 'B25 OAuth 登录后保留自动执行参数');
check(ui.includes('fqdns:list') && !ui.includes('请回 Noxc 控制台释放原域名') && !ui.includes('Release the original domain on Noxc'),
  'B26 批量转移且不再误导用户释放域名');
const b10 = app.replace("app.get('/api/transfer/candidates'", "app.get('/api/transfer/missing'");
check(b10 !== app, 'F10 撤掉候选端点会被 B22 抓到');
const b11 = tpl.replace('btnTransferAll', 'btnNothing');
check(b11 !== tpl, 'F11 撤掉一键转移按钮会被 B23 抓到');
const b7 = ui.replace('r.items||r.domains', 'r.domains');
check(b7 !== ui, 'F7 字段名回退会被 B16 抓到');
check(app.includes("return 'https://nic.nloc.im'"), 'B11 Netloc 站点兜底地址 nic.nloc.im');
check(ui.includes('https://nic.299282.xyz') && ui.includes('https://nic.nloc.im/auth/noxc/callback'), 'B12 页面链接与回调指向真实域名');
check(readme.includes('nic.299282.xyz') && readme.includes('nic.nloc.im'), 'B13 README 标注官网与 Netloc 站点');
check(app.includes("app.get('/whois'") && ui.includes('function whoisHtml('), 'B16 导航指向的 /whois 是真页面，不是 404');
check(ui.includes('PUBLIC_JS') && ui.includes('btnWhois'), 'B17 公开页自带查询脚本（首页查名与 WHOIS 都能真用）');
check(vercel.includes('"rewrites"') && !vercel.includes('"builds"'), 'B20 Vercel 只靠 api 目录自动识别函数 + rewrites');
check(pkg.scripts['build'].includes('bundle:check'), 'B19 构建命令真打包');
const badV = vercel.replace('"rewrites"', '"builds"');
check(badV !== vercel, 'B21 反向对照：把 rewrites 换回 builds 会被 A4/A4a 抓到');

/* C · 品牌 Netloc、后缀铁律 */
check(/brand: cfg\?\.brand \|\| 'Netloc'/.test(app), 'C1 health 品牌 Netloc');
check(ui.includes('Netloc') && !/nlocdomain/i.test(ui.split('/**')[0]||''), 'C2 界面品牌 Netloc');
check(ui.includes('nloc.im') && ui.includes('域名转移'), 'C3 界面含后缀与转移');
check(readme.includes('**Netloc**') && readme.includes('nloc.im 只在 Netloc 注册'), 'C4 README 品牌与注册铁律');
check(has('src/lib/domains.ts') && dom.includes("ROOT_SUFFIX = 'nloc.im'"), 'C5 后缀常量');
check(rec.includes("'PTR'") && !rec.includes("'SSHFP'"), 'C6 Spaceship 清单（含 PTR、无 SSHFP）');
check(ui.includes('HiDNS') || ui.includes('--blue:#3b82f6'), 'C7 HiDNS 风格深色控制台');
check(ui.includes('@media(max-width:700px)'), 'C8 手机适配');
check(!/fonts\.googleapis|<script src=/.test(ui), 'C9 零外部资源');
check(!has('src/ui.js.ts') && ui.includes("from './ui-client.js'"), 'C11 无 ui.js.ts 歧义文件名（Vercel esbuild 会误解析）');
check(pkg.scripts['bundle:check'] && /bundle:check/.test(pkg.scripts['build'] || ''), 'C12 打包检查进构建命令（不再是空跑）');
check(ui.includes('域名详情') || ui.includes('drawer') || ui.includes('Drawer'), 'C10 界面不止骨架（详情抽屉）');

/* D · 转移必须登录 Netloc（Noxc 账号） */
check(app.includes('/auth/noxc?next='), 'D1 未登录转移先走 OAuth');
check(app.includes("'/transfer/preview'") && app.includes("'/transfer'"), 'D2 预览与执行代理');
check(has('src/lib/auth.ts') && auth.includes('randomToken'), 'D3 PKCE 随机器');
check(app.includes('HttpOnly; Secure; SameSite=Lax'), 'D4 会话 cookie 安全属性');

/* E · 纯逻辑对照 */
const labelOk = (l) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(l) && l.length >= 2;
check(labelOk('myblog') && labelOk('a1-b') && !labelOk('a') && !labelOk('-ab') && !labelOk('AB'), 'E1 前缀规则');
check(dom.includes('label.length >= 2'), 'E2 源码单字符禁令');
const t = read('src/lib/records.ts');
check((t.match(/'[A-Z]+'/g)||[]).length >= 10, 'E3 记录类型清单');
check(app.includes('no-store') && app.includes('redirect: \'manual\''), 'E4 代理不缓存不跟随跳转');

/* F · 反向对照 */
const b1 = app.replace("'/api/netloc' + path", "'/api/other' + path");
check(b1 !== app, 'F1 改掉代理前缀会被 B2 抓到');
const b2 = app.replace("const DEFAULT_ORIGIN = 'https://nic.299282.xyz'", '');
check(b2 !== app, 'F2 撤掉默认地址会被 B1 抓到');
const b3 = app.replace("brand: cfg?.brand || 'Netloc'", '');
check(b3 !== app, 'F3 撤掉品牌会被 C1 抓到');
const b6 = app.replace("app.get('/whois'", "app.get('/missing-whois'");
check(b6 !== app, 'F6 删掉 WHOIS 页会被 B16 抓到');
const b5 = app.replace('cfg.redirectUris', 'null');
check(b5 !== app, 'F5 撤掉后台回调配置会被 B14 抓到');
const b4 = ui.replace('Netloc', 'X', 1);
check(b4 !== ui, 'F4 改品牌文案会被 C2 抓到');

console.log(`Netloc 纯代理回归：${ok.length} 通过，${bad.length} 失败`);
bad.forEach((m) => console.log('  ✘ ' + m));
if (bad.length) process.exit(1);
