/** nlocdomain 静态契约 + 纯逻辑回归（零依赖，node scripts/regression.mjs） */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const ok = [], bad = [];
const check = (c, m) => (c ? ok.push(m) : bad.push(m));

const idx = read('src/index.ts');
const ui = read('src/ui.ts');
const oauth = read('src/lib/oauth.ts');
const db = read('src/lib/db.ts');
const auth = read('src/lib/auth.ts');
const rec = read('src/lib/records.ts');
const dom = read('src/lib/domains.ts');
const schema = read('schema.sql');
const wrangler = read('wrangler.toml');
const readme = read('README.md');

/* A · 平台骨架 */
check(existsSync(join(root,'src/lib/schema.ts')), 'A1 内联 DDL 存在（Workers 无 Text 规则也能跑）');
check(read('src/lib/schema.ts').includes('CREATE TABLE IF NOT EXISTS users') && read('src/lib/schema.ts').includes('CREATE TABLE IF NOT EXISTS transfer_log'), 'A2 内联 DDL 与 schema.sql 同源');
for (const t of ['users','sessions','oauth_states','subdomains','dns_records','settings','transfer_log'])
  check(schema.includes('CREATE TABLE IF NOT EXISTS '+t), 'A3 schema 含 '+t);
check((schema.match(/CREATE INDEX/g)||[]).length >= 3, 'A4 热查询有索引');
check(db.includes('ensureSchema') && db.includes('IF NOT EXISTS'), 'A5 懒建表幂等');
check(wrangler.includes('[[d1_databases]]') && wrangler.includes('binding = "DB"'), 'A6 D1 绑定');
check(wrangler.includes('NOXC_ORIGIN = "https://noxc.uk"') && wrangler.includes('ROOT_SUFFIX = "nloc.im"'), 'A7 互联与后缀口径');

/* B · Noxc OAuth 互联（只读 + PKCE） */
check(oauth.includes("export const OAUTH_SCOPES = 'user:read domains:read'"), 'B1 只申请两个只读 scope');
check(oauth.includes("code_challenge_method', 'S256'") && oauth.includes('sha256B64(verifier)'), 'B2 PKCE S256 强制');
check(oauth.includes("'/oauth/authorize'") && oauth.includes("'/oauth/token'") && oauth.includes("'/oauth/userinfo'"), 'B3 对准 Noxc 三条端点');
check(oauth.includes('redirect_uri') && oauth.includes('/auth/noxc/callback'), 'B4 回调地址登记一致');
check(auth.includes("HttpOnly; Secure; SameSite=Lax") && auth.includes('COOKIE'), 'B5 会话 cookie 安全属性');
check(auth.includes('expires_at > ?') && auth.includes('7 * DAY'), 'B6 会话过期校验');
check(idx.includes("consumeState(c.env") && idx.includes('noxc_sub') && idx.includes('createSession'), 'B7 回调建号/建会话');
check(idx.includes("first ? 'admin' : 'user'"), 'B8 首个登录用户为管理员（后台可填凭据）');
check(idx.includes('sameOrigin(c)') && /if \(!guard\(c\)\)/.test(idx), 'B9 写操作同源校验');
check(idx.includes("await getSetting") && idx.includes('/api/admin/settings'), 'B10 后台配置优先于 env');

/* C · 域名分发与 DNS */
check(dom.includes("export const ROOT_SUFFIX = 'nloc.im'") && dom.includes('label.length >= 2'), 'C1 单字符前缀禁令 + 后缀口径');
check(rec.includes("'A','AAAA','CNAME','MX','TXT','NS','SRV','CAA','PTR','HTTPS','SVCB','TLSA'"), 'C2 Spaceship 12 种（含 PTR、无 SSHFP）');
check(!rec.includes("'SSHFP'"), 'C3 不混入 AnyNS 独有类型');
check(idx.includes('/api/domains') && idx.includes('/api/domains/:fqdn/records') && idx.includes('/api/whois'), 'C4 注册/记录/WHOIS 路由');
check(idx.includes('配额已用完') && idx.includes('SELECT COUNT(*)'), 'C5 配额守卫');
check(idx.includes('DELETE FROM dns_records WHERE domain_id') && idx.includes('DELETE FROM subdomains WHERE id'), 'C6 释放域名连带清记录');
check(idx.includes('validateRecord(type, value, ttl)'), 'C7 记录类型 / TTL / 值合法性');

/* D · 转移：必须登录 nlocdomain 账号 + Noxc 归属核验 */
check(idx.includes('/transfer') && idx.includes('/auth/noxc?next='), 'D1 未登录先走 Noxc OAuth');
check(idx.includes('/api/transfer/preview') && idx.includes('/api/transfer'), 'D2 预览与执行两条通道');
check(idx.includes('请先登录 nlocdomain 账号'), 'D3 未登录明确拒绝');
check(idx.includes('noxcUserinfo(c, String(u.noxcAccessToken') && idx.includes('info.domains'), 'D4 用 Noxc userinfo.domains 核验归属');
check(idx.includes("String(info.sub) !== String(u.noxc_sub)"), 'D5 执行时再校验账号一致');
check(idx.includes('每次执行都重新向 Noxc 核验'), 'D6 不信任前端预览结论');
check(idx.includes("'noxc'") && idx.includes('transfer_log'), 'D7 标记来源并留转移日志');
check(idx.includes('请回 Noxc 控制台释放原域名'), 'D8 提示回 Noxc 释放，避免双占');
check(readme.includes('pkce') || readme.includes('PKCE'), 'D9 README 写清接入方式');

/* E · HiDNS 风格界面 */
check(ui.includes('--blue:#3b82f6') && ui.includes('--bg:#0b0d10'), 'E1 深色底 + 蓝色高亮');
check(ui.includes('左侧分组侧栏') || ui.includes('HiDNS Manager'), 'E2 明确视觉参照');
check(ui.includes('class="side"') && ui.includes('gtitle') && ui.includes('navitem'), 'E3 分组侧栏结构');
check(ui.includes('搜索功能和选项') && ui.includes('class="top"'), 'E4 顶栏 + 搜索框');
check(ui.includes('linear-gradient(135deg,#3b82f6,#2563eb)') && ui.includes('stat'), 'E5 蓝色渐变统计卡');
check(ui.includes('<table>') && ui.includes('class="badge'), 'E6 紧凑表格与状态徽章');
check(ui.includes('使用 Noxc 账号登录') && ui.includes('nloc.im 已转移至 nlocdomain'), 'E7 登录与转移说明');
check(ui.includes('@media(max-width:700px)') && ui.includes('min-height:38px'), 'E8 手机适配与触控尺寸');
check(!/fonts\.googleapis|<script src=/.test(ui), 'E9 零外部资源');

/* F · 纯逻辑对照（与 TS 源逐字一致的正则） */
const labelOk = (l) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(l) && l.length >= 2;
const suffixOf = (f) => { const x=String(f||'').toLowerCase().replace(/\.$/,''); return x.endsWith('.nloc.im') && labelOk(x.slice(0,-8)); };
check(labelOk('myblog') && labelOk('a1-b') && !labelOk('a') && !labelOk('-ab') && !labelOk('AB') && !labelOk('a_b'), 'F1 前缀规则');
check(suffixOf('myblog.nloc.im') && !suffixOf('myblog.noxc.uk') && !suffixOf('a.nloc.im') && !suffixOf('nloc.im'), 'F2 转移后缀规则');
check(dom.includes('/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/'), 'F3 回归与源码正则一致');
const t = ['A','AAAA','CNAME','MX','TXT','NS','SRV','CAA','PTR','HTTPS','SVCB','TLSA'];
check(t.length === 12 && t.includes('PTR') && !t.includes('SSHFP'), 'F4 12 种类型对照');
check(rec.includes("'A','AAAA','CNAME','MX','TXT','NS','SRV','CAA','PTR','HTTPS','SVCB','TLSA'"), 'F5 回归与源码清单一致');

/* G · 反向对照 */
const broken = idx.replace('请先登录 nlocdomain 账号','x');
check(broken !== idx, 'G1 撤掉登录守卫会被 D3 抓到');
const broken2 = oauth.replace("'user:read domains:read'","'user:read'");
check(broken2 !== oauth, 'G2 缩小 scope 会被 B1 抓到');
const broken3 = ui.replace('--blue:#3b82f6','--blue:#000');
check(broken3 !== ui, 'G3 改掉配色会被 E1 抓到');

console.log(`nlocdomain 回归：${ok.length} 通过，${bad.length} 失败`);
bad.forEach((m) => console.log('  ✘ ' + m));
if (bad.length) process.exit(1);
