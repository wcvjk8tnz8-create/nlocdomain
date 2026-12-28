/**
 * nlocdomain · nloc.im 子域名分发平台
 *
 * 与 Noxc 互联：本站不自建密码体系，登录统一走 Noxc OAuth
 * （authorization_code + PKCE S256，scope 仅 user:read domains:read）。
 * 首次登录按 noxc_sub 自动开通 nlocdomain 账号；Noxc userinfo 的
 * domains 数组是「nloc.im 域名转移」归属核验的唯一凭据。
 */
import { Hono } from 'hono';
import { ensureSchema, configOf, getSetting, setSetting } from './lib/db.js';
import { currentUser, createSession, sessionCookie, clearCookie, cookieToken } from './lib/auth.js';
import { authorizeUrl, consumeState, exchangeCode, noxcUserinfo, OAUTH_SCOPES } from './lib/oauth.js';
import { RECORD_TYPES, TTL_CHOICES, validateRecord } from './lib/records.js';
import { ROOT_SUFFIX, labelOk, fqdnOf, suffixOf } from './lib/domains.js';
import { pageHtml } from './ui.js';

type Env = { DB: any; NOXC_ORIGIN?: string; SITE_ORIGIN?: string; NOXC_CLIENT_ID?: string; NOXC_CLIENT_SECRET?: string };
const app = new Hono<{ Bindings: Env }>();
const DAY = 86400000;
const now = () => Date.now();

const ok = (c: any, data: any = {}) => c.json({ success: true, ...data });
const fail = (c: any, msg: string, status = 400) => c.json({ success: false, error: msg }, status);

function sameOrigin(c: any): boolean {
  const o = String(c.req.header('origin') || '');
  return !!o && o === new URL(c.req.url).origin;
}
function esc(s: unknown): string {
  return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
async function requireUser(c: any) {
  await ensureSchema(c.env);
  const u = await currentUser(c);
  return u || null;
}
/** 所有写操作：会话 + 同源 Origin，避免跨站表单代发 */
function guard(c: any) {
  return sameOrigin(c);
}

/* ── 页面 ─────────────────────────────────────────────────────────── */
app.get('/', async (c) => {
  await ensureSchema(c.env);
  const cfg = await configOf(c.env);
  const u = await currentUser(c);
  return c.html(pageHtml(c, { view: 'home', user: u, cfg }));
});
app.get('/login', async (c) => {
  const u = await currentUser(c);
  if (u) return c.redirect('/console', 302);
  return c.html(pageHtml(c, { view: 'login', user: null, cfg: await configOf(c.env) }));
});
app.get('/console', async (c) => {
  const u = await currentUser(c);
  if (!u) return c.redirect('/login', 302);
  return c.html(pageHtml(c, { view: 'console', user: u, cfg: await configOf(c.env) }));
});
app.get('/transfer', async (c) => {
  const fqdn = String(c.req.query('fqdn') || '').toLowerCase();
  const u = await currentUser(c);
  if (!u) return c.redirect('/auth/noxc?next=' + encodeURIComponent('/transfer?fqdn=' + encodeURIComponent(fqdn)), 302);
  return c.html(pageHtml(c, { view: 'transfer', user: u, cfg: await configOf(c.env), fqdn }));
});

/* ── Noxc OAuth ───────────────────────────────────────────────────── */
app.get('/auth/noxc', async (c) => {
  const cfg = await configOf(c.env);
  if (!cfg.clientId || !cfg.clientSecret) {
    return c.html(pageHtml(c, { view: 'setup', user: null, cfg }), 503);
  }
  const next = String(c.req.query('next') || '/console');
  return c.redirect(await authorizeUrl(c, next), 302);
});
app.get('/auth/noxc/callback', async (c) => {
  const q: any = c.req.query();
  if (q.error) return c.html(pageHtml(c, { view: 'login', user: null, cfg: await configOf(c.env), loginError: String(q.error_description || q.error) }), 400);
  const st = await consumeState(c.env, String(q.state || ''));
  if (!st || !q.code) return fail(c, '授权状态无效或已过期，请重新登录', 400);
  const t: any = await exchangeCode(c, String(q.code), String(st.verifier));
  if (!t || !t.access_token) return fail(c, '换取 Noxc 令牌失败', 502);
  const info: any = await noxcUserinfo(c, String(t.access_token));
  if (!info || !info.sub) return fail(c, '读取 Noxc 用户资料失败', 502);
  const db = c.env.DB;
  const exists: any = await db.prepare('SELECT * FROM users WHERE noxc_sub = ?').bind(String(info.sub)).first().catch(() => null);
  let user: any;
  if (exists) {
    await db.prepare('UPDATE users SET email=?, name=?, last_login_at=? WHERE id=?')
      .bind(String(info.email || ''), String(info.name || ''), now(), exists.id).run();
    user = { ...exists, email: String(info.email || ''), name: String(info.name || ''), role: exists.role, quota: exists.quota };
  } else {
    const count: any = await db.prepare('SELECT COUNT(*) AS n FROM users').first().catch(() => ({ n: 1 }));
    const first = Number(count?.n || 0) === 0;
    const r: any = await db.prepare('INSERT INTO users(noxc_sub,email,name,role,quota,created_at,last_login_at) VALUES(?,?,?,?,?,?,?)')
      .bind(String(info.sub), String(info.email || ''), String(info.name || ''), first ? 'admin' : 'user', 5, now(), now()).run();
    user = { id: Number(r.meta?.last_row_id || r.lastRowId || 0), noxc_sub: String(info.sub),
      email: String(info.email || ''), name: String(info.name || ''), role: first ? 'admin' : 'user', quota: 5 };
  }
  const token = await createSession(c.env, Number(user.id), String(t.access_token));
  const res = c.redirect(String(st.next || '/console'), 302);
  res.headers.set('Set-Cookie', sessionCookie(token));
  res.headers.set('Cache-Control', 'no-store');
  return res;
});
app.get('/logout', async (c) => {
  const t = cookieToken(c);
  if (t) await c.env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(t).run().catch(() => {});
  const res = c.redirect('/', 302);
  res.headers.set('Set-Cookie', clearCookie());
  return res;
});

/* ── 公开只读 ─────────────────────────────────────────────────────── */
app.get('/api/health', async (c) => {
  await ensureSchema(c.env);
  return ok(c, { service: 'nlocdomain', root: ROOT_SUFFIX, noxc: 'https://noxc.uk' });
});
app.get('/api/config', async (c) => {
  const cfg = await configOf(c.env);
  return ok(c, {
    root: ROOT_SUFFIX, recordTypes: RECORD_TYPES, ttlChoices: TTL_CHOICES,
    noxcOrigin: cfg.noxcOrigin, siteOrigin: cfg.siteOrigin,
    oauthReady: !!(cfg.clientId && cfg.clientSecret),
    oauthScopes: OAUTH_SCOPES, docs: 'https://docs.noxc.uk',
  });
});
app.get('/api/whois', async (c) => {
  await ensureSchema(c.env);
  const fqdn = String(c.req.query('domain') || '').toLowerCase().replace(/\.$/, '');
  if (!suffixOf(fqdn)) return fail(c, '仅支持查询 .' + ROOT_SUFFIX + ' 域名');
  const r: any = await c.env.DB.prepare(
    'SELECT d.fqdn, d.status, d.created_at, u.name FROM subdomains d JOIN users u ON u.id=d.user_id WHERE d.fqdn=?'
  ).bind(fqdn).first().catch(() => null);
  if (!r) return ok(c, { domain: fqdn, available: true, registered: false });
  return ok(c, { domain: fqdn, available: false, registered: true,
    status: String(r.status), holder: String(r.name || ''), created_at: Number(r.created_at) });
});

/* ── 会话内 API ───────────────────────────────────────────────────── */
app.get('/api/me', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  return ok(c, { user: { id: u.id, email: u.email, name: u.name, role: u.role, quota: u.quota, noxc_sub: u.noxc_sub } });
});
app.get('/api/domains', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  const { results } = await c.env.DB.prepare(
    'SELECT id,fqdn,label,status,source,noxc_fqdn,created_at,expires_at FROM subdomains WHERE user_id=? ORDER BY created_at DESC'
  ).bind(u.id).all();
  return ok(c, { domains: (results || []).map((d: any) => ({ ...d, transferred: d.source === 'noxc' })) });
});
app.post('/api/domains', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  if (!guard(c)) return fail(c, '来源校验失败', 403);
  const b: any = await c.req.json().catch(() => ({}));
  const label = String(b.label || '').toLowerCase();
  if (!labelOk(label)) return fail(c, '前缀至少 2 个字符，只能用小写字母、数字与连字符');
  const fqdn = fqdnOf(label);
  const dup: any = await c.env.DB.prepare('SELECT id FROM subdomains WHERE fqdn=?').bind(fqdn).first().catch(() => null);
  if (dup) return fail(c, '该域名已被注册');
  if (Number(u.quota) >= 0) {
    const cnt: any = await c.env.DB.prepare('SELECT COUNT(*) AS n FROM subdomains WHERE user_id=?').bind(u.id).first();
    if (Number(cnt?.n || 0) >= Number(u.quota)) return fail(c, '域名配额已用完');
  }
  await c.env.DB.prepare('INSERT INTO subdomains(fqdn,label,user_id,status,source,created_at,expires_at) VALUES(?,?,?,?,?,?,?)')
    .bind(fqdn, label, u.id, 'active', 'local', now(), now() + 365 * DAY).run();
  return ok(c, { domain: fqdn });
});
app.delete('/api/domains/:fqdn', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  if (!guard(c)) return fail(c, '来源校验失败', 403);
  const fqdn = decodeURIComponent(c.req.param('fqdn')).toLowerCase();
  const d: any = await c.env.DB.prepare('SELECT * FROM subdomains WHERE fqdn=?').bind(fqdn).first().catch(() => null);
  if (!d) return fail(c, '域名不存在', 404);
  if (Number(d.user_id) !== Number(u.id) && u.role !== 'admin') return fail(c, '无权操作该域名', 403);
  await c.env.DB.prepare('DELETE FROM dns_records WHERE domain_id=?').bind(d.id).run();
  await c.env.DB.prepare('DELETE FROM subdomains WHERE id=?').bind(d.id).run();
  return ok(c, { released: fqdn });
});
app.get('/api/domains/:fqdn/records', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  const fqdn = decodeURIComponent(c.req.param('fqdn')).toLowerCase();
  const d: any = await c.env.DB.prepare('SELECT * FROM subdomains WHERE fqdn=?').bind(fqdn).first().catch(() => null);
  if (!d) return fail(c, '域名不存在', 404);
  if (Number(d.user_id) !== Number(u.id) && u.role !== 'admin') return fail(c, '无权查看该域名', 403);
  const { results } = await c.env.DB.prepare('SELECT id,type,name,value,ttl,priority FROM dns_records WHERE domain_id=? ORDER BY id').bind(d.id).all();
  return ok(c, { records: results || [] });
});
app.post('/api/domains/:fqdn/records', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  if (!guard(c)) return fail(c, '来源校验失败', 403);
  const fqdn = decodeURIComponent(c.req.param('fqdn')).toLowerCase();
  const d: any = await c.env.DB.prepare('SELECT * FROM subdomains WHERE fqdn=?').bind(fqdn).first().catch(() => null);
  if (!d) return fail(c, '域名不存在', 404);
  if (Number(d.user_id) !== Number(u.id)) return fail(c, '无权操作该域名', 403);
  const b: any = await c.req.json().catch(() => ({}));
  const type = String(b.type || '').toUpperCase();
  const value = String(b.value || '').trim();
  const ttl = Number(b.ttl || 3600);
  const err = validateRecord(type, value, ttl);
  if (err) return fail(c, err);
  await c.env.DB.prepare('INSERT INTO dns_records(domain_id,type,name,value,ttl,priority,created_at) VALUES(?,?,?,?,?,?,?)')
    .bind(d.id, type, String(b.name || '@').slice(0, 120), value, ttl, b.priority == null ? null : Number(b.priority), now()).run();
  return ok(c, { added: type });
});
app.delete('/api/domains/:fqdn/records/:id', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  if (!guard(c)) return fail(c, '来源校验失败', 403);
  const fqdn = decodeURIComponent(c.req.param('fqdn')).toLowerCase();
  const d: any = await c.env.DB.prepare('SELECT * FROM subdomains WHERE fqdn=?').bind(fqdn).first().catch(() => null);
  if (!d) return fail(c, '域名不存在', 404);
  if (Number(d.user_id) !== Number(u.id)) return fail(c, '无权操作该域名', 403);
  await c.env.DB.prepare('DELETE FROM dns_records WHERE id=? AND domain_id=?').bind(Number(c.req.param('id')), d.id).run();
  return ok(c, { deleted: true });
});

/* ── 从 Noxc 转移：必须已登录 nlocdomain（即 Noxc OAuth）账号 ────── */
app.get('/api/transfer/preview', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  const fqdn = String(c.req.query('fqdn') || '').toLowerCase().replace(/\.$/, '');
  if (!suffixOf(fqdn)) return ok(c, { eligible: false, reason: '仅支持转移 .' + ROOT_SUFFIX + ' 域名' });
  const local: any = await c.env.DB.prepare('SELECT id,source FROM subdomains WHERE fqdn=?').bind(fqdn).first().catch(() => null);
  if (local) return ok(c, { eligible: false, reason: local.source === 'noxc' ? '该域名已转移至 nlocdomain' : '该域名已在 nlocdomain 注册' });
  const info: any = await noxcUserinfo(c, String(u.noxcAccessToken || ''));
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
  const b: any = await c.req.json().catch(() => ({}));
  const fqdn = String(b.fqdn || '').toLowerCase().replace(/\.$/, '');
  if (!suffixOf(fqdn)) return fail(c, '仅支持转移 .' + ROOT_SUFFIX + ' 域名');
  /* 每次执行都重新向 Noxc 核验，不信任前端传来的判定 */
  const info: any = await noxcUserinfo(c, String(u.noxcAccessToken || ''));
  if (!info || String(info.sub) !== String(u.noxc_sub)) return fail(c, 'Noxc 登录已过期或账号不一致，请重新登录', 401);
  const owned = (Array.isArray(info.domains) ? info.domains : [])
    .some((d: any) => String(d.fqdn).toLowerCase() === fqdn && String(d.status) !== 'rejected');
  if (!owned) return fail(c, 'Noxc 账号下查不到该域名，无法转移');
  const local: any = await c.env.DB.prepare('SELECT id,source FROM subdomains WHERE fqdn=?').bind(fqdn).first().catch(() => null);
  if (local) return fail(c, local.source === 'noxc' ? '该域名已转移' : '该域名已在本站注册');
  const label = fqdn.slice(0, -(ROOT_SUFFIX.length + 1));
  await c.env.DB.prepare('INSERT INTO subdomains(fqdn,label,user_id,status,source,noxc_fqdn,created_at,expires_at) VALUES(?,?,?,?,?,?,?,?)')
    .bind(fqdn, label, u.id, 'active', 'noxc', fqdn, now(), now() + 365 * DAY).run();
  await c.env.DB.prepare('INSERT INTO transfer_log(fqdn,user_id,noxc_sub,created_at) VALUES(?,?,?,?)')
    .bind(fqdn, u.id, String(u.noxc_sub), now()).run();
  return ok(c, { transferred: fqdn, note: '请回 Noxc 控制台释放原域名，避免两边同时占用' });
});

/* ── 后台设置（首个 Noxc 登录用户为 admin）───────────────────────── */
app.get('/api/admin/settings', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  if (u.role !== 'admin') return fail(c, '需要管理员权限', 403);
  const cfg = await configOf(c.env);
  return ok(c, { settings: {
    noxc_origin: cfg.noxcOrigin, site_origin: cfg.siteOrigin,
    noxc_client_id: cfg.clientId,
    noxc_client_secret: cfg.clientSecret ? '已配置' : '',
    spaceship_key: (await getSetting(c.env, 'spaceship_key')) ? '已配置' : '',
  } });
});
app.post('/api/admin/settings', async (c) => {
  const u = await requireUser(c);
  if (!u) return fail(c, '请先登录 nlocdomain 账号', 401);
  if (u.role !== 'admin') return fail(c, '需要管理员权限', 403);
  if (!guard(c)) return fail(c, '来源校验失败', 403);
  const b: any = await c.req.json().catch(() => ({}));
  const allowed: Record<string, (v: string) => boolean> = {
    noxc_origin: (v) => /^https:\/\/[a-z0-9.-]+$/i.test(v),
    site_origin: (v) => /^https:\/\/[a-z0-9.-]+$/i.test(v),
    noxc_client_id: (v) => v.length <= 120,
    noxc_client_secret: (v) => v.length <= 200,
    spaceship_key: (v) => v.length <= 200,
  };
  for (const [k, check] of Object.entries(allowed)) {
    if (b[k] === undefined || b[k] === '已配置') continue;
    const v = String(b[k]).trim();
    if (v === 'clear') { await setSetting(c.env, k, ''); continue; }
    if (!check(v)) return fail(c, k + ' 格式不正确');
    await setSetting(c.env, k, v);
  }
  return ok(c, { saved: true });
});

export default app;
