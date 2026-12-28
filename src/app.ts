/**
 * nlocdomain · nloc.im 子域名分发平台（平台无关核心）
 *
 * 部署目标：Vercel / Netlify。数据层是 Supabase PostgREST，不用 Cloudflare D1。
 * 与 Noxc 互联：登录统一走 Noxc OAuth（PKCE S256，只读 scope），
 * 转移归属以 Noxc /oauth/userinfo 的 domains 数组为准。
 */
import { Hono } from 'hono';
import { Store, configOf, setSetting, sessionUser, userByNoxcSub, Tables } from './lib/store.js';
import { envOf, type Env } from './lib/env.js';
import { createSession, sessionCookie, clearCookie, cookieToken } from './lib/auth.js';
import { authorizeUrl, consumeState, exchangeCode, noxcUserinfo, OAUTH_SCOPES } from './lib/oauth.js';
import { RECORD_TYPES, TTL_CHOICES, validateRecord } from './lib/records.js';
import { ROOT_SUFFIX, labelOk, fqdnOf, suffixOf } from './lib/domains.js';
import { pageHtml } from './ui.js';

export const app = new Hono<{ Bindings: Env }>();
const DAY = 86400000;
const now = () => Date.now();

const ok = (c: any, data: any = {}) => c.json({ success: true, ...data });
const fail = (c: any, msg: string, status = 400) => c.json({ success: false, error: msg }, status);
const store = (c: any) => new Store(envOf(c));
const env = (c: any) => envOf(c);

function sameOrigin(c: any): boolean {
  const o = String(c.req.header('origin') || '');
  return !!o && o === new URL(c.req.url).origin;
}
function guard(c: any) { return sameOrigin(c); }
function esc(s: unknown): string {
  return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
async function requireUser(c: any) {
  const s = store(c);
  if (!s.ready) return null;
  return await sessionUser(s, cookieToken(c.req.raw));
}

/* ── 页面 ─────────────────────────────────────────────────────── */
app.get('/', async (c) => {
  const s = store(c);
  const cfg = await configOf(s, env(c)).catch(() => null);
  const u = s.ready ? await sessionUser(s, cookieToken(c.req.raw)) : null;
  return c.html(pageHtml({ view: 'home', user: u, cfg }));
});
app.get('/login', async (c) => {
  const s = store(c);
  if (s.ready && await sessionUser(s, cookieToken(c.req.raw))) return c.redirect('/console', 302);
  return c.html(pageHtml({ view: 'login', user: null, cfg: await configOf(s, env(c)).catch(() => null) }));
});
app.get('/console', async (c) => {
  const s = store(c);
  const u = s.ready ? await sessionUser(s, cookieToken(c.req.raw)) : null;
  if (!u) return c.redirect('/login', 302);
  return c.html(pageHtml({ view: 'console', user: u, cfg: await configOf(s, env(c)) }));
});
app.get('/transfer', async (c) => {
  const s = store(c);
  const fqdn = String(c.req.query('fqdn') || '').toLowerCase();
  const u = s.ready ? await sessionUser(s, cookieToken(c.req.raw)) : null;
  if (!u) return c.redirect('/auth/noxc?next=' + encodeURIComponent('/transfer?fqdn=' + encodeURIComponent(fqdn)), 302);
  return c.html(pageHtml({ view: 'transfer', user: u, cfg: await configOf(s, env(c)), fqdn }));
});

/* ── Noxc OAuth ───────────────────────────────────────────────── */
app.get('/auth/noxc', async (c) => {
  const s = store(c);
  if (!s.ready) return c.html(pageHtml({ view: 'setup', user: null, cfg: null, setupReason: 'Supabase 未配置' }), 503);
  const cfg = await configOf(s, env(c));
  if (!cfg.clientId || !cfg.clientSecret) {
    return c.html(pageHtml({ view: 'setup', user: null, cfg, setupReason: '尚未配置 Noxc OAuth 凭据' }), 503);
  }
  return c.redirect(await authorizeUrl(s, env(c), String(c.req.query('next') || '/console')), 302);
});
app.get('/auth/noxc/callback', async (c) => {
  const s = store(c);
  const q: any = c.req.query();
  if (q.error) return c.html(pageHtml({ view: 'login', user: null, cfg: null, loginError: String(q.error_description || q.error) }), 400);
  const st = await consumeState(s, String(q.state || ''));
  if (!st || !q.code) return fail(c, '授权状态无效或已过期，请重新登录', 400);
  const t: any = await exchangeCode(s, env(c), String(q.code), String(st.verifier));
  if (!t || !t.access_token) return fail(c, '换取 Noxc 令牌失败', 502);
  const info: any = await noxcUserinfo(s, env(c), String(t.access_token));
  if (!info || !info.sub) return fail(c, '读取 Noxc 用户资料失败', 502);
  const exists = await userByNoxcSub(s, String(info.sub));
  let user: any;
  if (exists) {
    await s.update('users', { id: 'eq.' + exists.id },
      { email: String(info.email || ''), name: String(info.name || ''), last_login_at: now() });
    user = { ...exists, email: String(info.email || ''), name: String(info.name || '') };
  } else {
    const all = await s.select('users', { select: 'id', limit: 1 });
    const first = all.length === 0;
    const r: any = await s.insert('users', {
      noxc_sub: String(info.sub), email: String(info.email || ''), name: String(info.name || ''),
      role: first ? 'admin' : 'user', quota: 5, created_at: now(), last_login_at: now(),
    });
    user = { id: Number(r?.id || 0), noxc_sub: String(info.sub), email: String(info.email || ''),
      name: String(info.name || ''), role: first ? 'admin' : 'user', quota: 5 };
  }
  const token = await createSession(s, Number(user.id), String(t.access_token));
  const res = c.redirect(String(st.next || '/console'), 302);
  res.headers.set('Set-Cookie', sessionCookie(token));
  res.headers.set('Cache-Control', 'no-store');
  return res;
});
app.get('/logout', async (c) => {
  const s = store(c);
  const t = cookieToken(c.req.raw);
  if (s.ready && t) await s.remove('sessions', { token: 'eq.' + t }).catch(() => {});
  const res = c.redirect('/', 302);
  res.headers.set('Set-Cookie', clearCookie());
  return res;
});

/* ── 公开只读 ─────────────────────────────────────────────────── */
app.get('/api/health', async (c) => {
  const s = store(c);
  return ok(c, { service: 'nlocdomain', root: ROOT_SUFFIX, platform: 'vercel / netlify',
    storage: 'supabase', noxc: 'https://noxc.uk', dbReachable: s.ready ? await s.reachable() : false });
});
app.get('/api/config', async (c) => {
  const s = store(c);
  const cfg = s.ready ? await configOf(s, env(c)).catch(() => null) : null;
  return ok(c, {
    root: ROOT_SUFFIX, recordTypes: RECORD_TYPES, ttlChoices: TTL_CHOICES,
    noxcOrigin: cfg?.noxcOrigin || 'https://noxc.uk', siteOrigin: cfg?.siteOrigin || 'https://nloc.im',
    oauthReady: !!(cfg?.clientId && cfg?.clientSecret), oauthScopes: OAUTH_SCOPES,
    docs: 'https://docs.noxc.uk',
  });
});
app.get('/api/whois', async (c) => {
  const s = store(c);
  const fqdn = String(c.req.query('domain') || '').toLowerCase().replace(/\.$/, '');
  if (!suffixOf(fqdn)) return fail(c, '仅支持查询 .' + ROOT_SUFFIX + ' 域名');
  if (!s.ready) return ok(c, { domain: fqdn, available: true, registered: false });
  const d: any = await s.first('subdomains', { select: 'fqdn,status,created_at,user_id', fqdn: 'eq.' + fqdn });
  if (!d) return ok(c, { domain: fqdn, available: true, registered: false });
  const u: any = await s.first('users', { select: 'name', id: 'eq.' + d.user_id });
  return ok(c, { domain: fqdn, available: false, registered: true,
    status: String(d.status), holder: String(u?.name || ''), created_at: Number(d.created_at) });
});

/* ── 会话内 API ───────────────────────────────────────────────── */
app.get('/api/me', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  return ok(c, { user: { id: u.id, email: u.email, name: u.name, role: u.role, quota: u.quota, noxc_sub: u.noxc_sub } });
});
app.get('/api/domains', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  const s = store(c);
  const rows = await s.select('subdomains', { select: 'id,fqdn,label,status,source,noxc_fqdn,created_at,expires_at',
    user_id: 'eq.' + u.id, order: 'created_at.desc' });
  return ok(c, { domains: rows.map((d: any) => ({ ...d, transferred: d.source === 'noxc' })) });
});
app.post('/api/domains', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  if (!guard(c)) return fail(c, '来源校验失败', 403);
  const s = store(c);
  const b: any = await c.req.json().catch(() => ({}));
  const label = String(b.label || '').toLowerCase();
  if (!labelOk(label)) return fail(c, '前缀至少 2 个字符，只能用小写字母、数字与连字符');
  const fqdn = fqdnOf(label);
  if (await s.first('subdomains', { select: 'id', fqdn: 'eq.' + fqdn })) return fail(c, '该域名已被注册');
  if (Number(u.quota) >= 0) {
    const rows = await s.select('subdomains', { select: 'id', user_id: 'eq.' + u.id });
    if (rows.length >= Number(u.quota)) return fail(c, '域名配额已用完');
  }
  await s.insert('subdomains', { fqdn, label, user_id: u.id, status: 'active', source: 'local',
    noxc_fqdn: '', created_at: now(), expires_at: now() + 365 * DAY });
  return ok(c, { domain: fqdn });
});
app.delete('/api/domains/:fqdn', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  if (!guard(c)) return fail(c, '来源校验失败', 403);
  const s = store(c);
  const fqdn = decodeURIComponent(c.req.param('fqdn')).toLowerCase();
  const d: any = await s.first('subdomains', { select: '*', fqdn: 'eq.' + fqdn });
  if (!d) return fail(c, '域名不存在', 404);
  if (Number(d.user_id) !== Number(u.id) && u.role !== 'admin') return fail(c, '无权操作该域名', 403);
  await s.remove('dns_records', { domain_id: 'eq.' + d.id });
  await s.remove('subdomains', { id: 'eq.' + d.id });
  return ok(c, { released: fqdn });
});
app.get('/api/domains/:fqdn/records', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  const s = store(c);
  const fqdn = decodeURIComponent(c.req.param('fqdn')).toLowerCase();
  const d: any = await s.first('subdomains', { select: '*', fqdn: 'eq.' + fqdn });
  if (!d) return fail(c, '域名不存在', 404);
  if (Number(d.user_id) !== Number(u.id) && u.role !== 'admin') return fail(c, '无权查看该域名', 403);
  const rows = await s.select('dns_records', { select: 'id,type,name,value,ttl,priority', domain_id: 'eq.' + d.id, order: 'id.asc' });
  return ok(c, { records: rows });
});
app.post('/api/domains/:fqdn/records', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  if (!guard(c)) return fail(c, '来源校验失败', 403);
  const s = store(c);
  const fqdn = decodeURIComponent(c.req.param('fqdn')).toLowerCase();
  const d: any = await s.first('subdomains', { select: '*', fqdn: 'eq.' + fqdn });
  if (!d) return fail(c, '域名不存在', 404);
  if (Number(d.user_id) !== Number(u.id)) return fail(c, '无权操作该域名', 403);
  const b: any = await c.req.json().catch(() => ({}));
  const type = String(b.type || '').toUpperCase();
  const value = String(b.value || '').trim();
  const ttl = Number(b.ttl || 3600);
  const err = validateRecord(type, value, ttl);
  if (err) return fail(c, err);
  await s.insert('dns_records', { domain_id: d.id, type, name: String(b.name || '@').slice(0, 120),
    value, ttl, priority: b.priority == null ? null : Number(b.priority), created_at: now() });
  return ok(c, { added: type });
});
app.delete('/api/domains/:fqdn/records/:id', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  if (!guard(c)) return fail(c, '来源校验失败', 403);
  const s = store(c);
  const fqdn = decodeURIComponent(c.req.param('fqdn')).toLowerCase();
  const d: any = await s.first('subdomains', { select: '*', fqdn: 'eq.' + fqdn });
  if (!d) return fail(c, '域名不存在', 404);
  if (Number(d.user_id) !== Number(u.id)) return fail(c, '无权操作该域名', 403);
  await s.remove('dns_records', { id: 'eq.' + Number(c.req.param('id')), domain_id: 'eq.' + d.id });
  return ok(c, { deleted: true });
});

/* ── 从 Noxc 转移：必须已登录 nlocdomain（即 Noxc OAuth）账号 ──── */
app.get('/api/transfer/preview', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  const s = store(c);
  const fqdn = String(c.req.query('fqdn') || '').toLowerCase().replace(/\.$/, '');
  if (!suffixOf(fqdn)) return ok(c, { eligible: false, reason: '仅支持转移 .' + ROOT_SUFFIX + ' 域名' });
  const local: any = await s.first('subdomains', { select: 'id,source', fqdn: 'eq.' + fqdn });
  if (local) return ok(c, { eligible: false, reason: local.source === 'noxc' ? '该域名已转移至 nlocdomain' : '该域名已在 nlocdomain 注册' });
  const info: any = await noxcUserinfo(s, env(c), String(u.noxcAccessToken || ''));
  if (!info) return ok(c, { eligible: false, reason: 'Noxc 登录已过期，请重新登录后再转移' });
  const owned = (Array.isArray(info.domains) ? info.domains : [])
    .some((d: any) => String(d.fqdn).toLowerCase() === fqdn && String(d.status) !== 'rejected');
  if (!owned) return ok(c, { eligible: false, reason: 'Noxc 账号下查不到该域名，无法转移' });
  return ok(c, { eligible: true, fqdn, noxcAccount: String(info.email || '') });
});
app.post('/api/transfer', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  if (!guard(c)) return fail(c, '来源校验失败', 403);
  const s = store(c);
  const b: any = await c.req.json().catch(() => ({}));
  const fqdn = String(b.fqdn || '').toLowerCase().replace(/\.$/, '');
  if (!suffixOf(fqdn)) return fail(c, '仅支持转移 .' + ROOT_SUFFIX + ' 域名');
  /* 每次执行都重新向 Noxc 核验，不信任前端传来的判定 */
  const info: any = await noxcUserinfo(s, env(c), String(u.noxcAccessToken || ''));
  if (!info || String(info.sub) !== String(u.noxc_sub)) return fail(c, 'Noxc 登录已过期或账号不一致，请重新登录', 401);
  const owned = (Array.isArray(info.domains) ? info.domains : [])
    .some((d: any) => String(d.fqdn).toLowerCase() === fqdn && String(d.status) !== 'rejected');
  if (!owned) return fail(c, 'Noxc 账号下查不到该域名，无法转移');
  if (await s.first('subdomains', { select: 'id,source', fqdn: 'eq.' + fqdn }))
    return fail(c, '该域名已在本站存在');
  const label = fqdn.slice(0, -(ROOT_SUFFIX.length + 1));
  await s.insert('subdomains', { fqdn, label, user_id: u.id, status: 'active', source: 'noxc',
    noxc_fqdn: fqdn, created_at: now(), expires_at: now() + 365 * DAY });
  await s.insert('transfer_log', { fqdn, user_id: u.id, noxc_sub: String(u.noxc_sub), created_at: now() });
  return ok(c, { transferred: fqdn, note: '请回 Noxc 控制台释放原域名，避免两边同时占用' });
});

/* ── 后台设置（首个 Noxc 登录用户为 admin）───────────────────── */
app.get('/api/admin/settings', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  if (u.role !== 'admin') return fail(c, '需要管理员权限', 403);
  const s = store(c);
  const cfg = await configOf(s, env(c));
  const get = async (k: string) => {
    const r = await s.first('settings', { select: 'value', key: 'eq.' + k });
    return r ? String(r.value) : String(env(c)[k] || '');
  };
  return ok(c, { settings: {
    noxc_origin: cfg.noxcOrigin, site_origin: cfg.siteOrigin,
    noxc_client_id: cfg.clientId, noxc_client_secret: cfg.clientSecret ? '已配置' : '',
    supabase_url: s.url, supabase_schema: s.schema, table_prefix: s.prefix,
    supabase_service_role_key: s.key ? '已配置' : '',
  } });
});
app.post('/api/admin/settings', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  if (u.role !== 'admin') return fail(c, '需要管理员权限', 403);
  if (!guard(c)) return fail(c, '来源校验失败', 403);
  const s = store(c);
  const b: any = await c.req.json().catch(() => ({}));
  /* 只收配置项；Supabase 连接参数由平台环境变量提供，不允许后台改写 */
  const map: Record<string, string> = {
    noxc_origin: 'NOXC_ORIGIN', site_origin: 'SITE_ORIGIN',
    noxc_client_id: 'NOXC_CLIENT_ID', noxc_client_secret: 'NOXC_CLIENT_SECRET',
  };
  for (const [k, key] of Object.entries(map)) {
    if (b[k] === undefined || b[k] === '已配置') continue;
    const v = String(b[k]).trim();
    if (key.endsWith('ORIGIN') && v && !/^https:\/\/[a-z0-9.-]+$/i.test(v)) return fail(c, k + ' 格式不正确');
    if (v.length > 200) return fail(c, k + ' 过长');
    await setSetting(s, key, v === 'clear' ? '' : v);
  }
  return ok(c, { saved: true });
});

export default app;
