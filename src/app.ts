/**
 * Netloc（nlocdomain）· 纯代理核心
 *
 * 站长口径：「全部用 noxc 的，不用去新增 supabase 的环境变量；透过 noxc api
 * 新增域名，数据储存在 d1/supabase（透过 noxc api），一切透过 noxc 的 api，
 * nloc.im 一定要在 nlocdomain 注册，品牌就叫 Netloc；环境变量可以不填，在后台填」。
 *
 * 于是本站：
 *   · 没有数据库、没有 Supabase 客户端、没有任何必需环境变量；
 *   · 所有数据读写代理到 `${NOXC_ORIGIN}/api/netloc/*`，落在 Noxc 的
 *     D1 / Supabase 双源（由 noxc 按已迁移表选后端、注册后自动补另一边）；
 *   · 登录走 Noxc OAuth（PKCE S256），授权码由 noxc 的 /api/netloc/token
 *     代换 token —— client_secret 由 noxc 保管，本站不经手；
 *   · 配置在后台「站点设置」填，写进 noxc 的 settings（不进环境变量）。
 *
 * Vercel Edge 与 Netlify Functions 共用这一份，只是入口适配不同。
 */
import { Hono } from 'hono';
import { pageHtml } from './ui.js';
import { randomToken, sha256B64 } from './lib/auth.js';
import type { Env } from './lib/env.js';
import { envOf } from './lib/env.js';

export const app = new Hono<{ Bindings: Env }>();

const DEFAULT_ORIGIN = 'https://nic.299282.xyz';
const COOKIE_TOKEN = 'nl_token';
const COOKIE_FLOW = 'nl_flow';
const ok = (c: any, data: any = {}) => c.json({ success: true, ...data });
const fail = (c: any, msg: string, status = 400) => c.json({ success: false, error: msg }, status);

/** 后台可改 Noxc 地址：请求头优先，其次平台环境变量（都可不填），最后默认值。
    仅本机联调允许 http + 端口；线上只接受 https 域名，避免被拿来指向任意内网地址。 */
const ORIGIN_OK = /^(https:\/\/[a-z0-9.-]+|http:\/\/(127\.0\.0\.1|localhost)(:\d+)?)$/i;
function noxcOrigin(c: any): string {
  const h = String(c.req.header('x-netloc-origin') || '').trim().replace(/\/$/, '');
  if (ORIGIN_OK.test(h)) return h;
  const e = String(envOf(c).NOXC_ORIGIN || '').trim().replace(/\/$/, '');
  if (ORIGIN_OK.test(e)) return e;
  return DEFAULT_ORIGIN;
}
function siteOrigin(c: any): string {
  try { return new URL(c.req.url).origin; } catch { return 'https://nic.nloc.im'; }
}
function cookie(req: Request, name: string): string {
  const raw = String(req.headers.get('cookie') || '');
  const m = raw.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : '';
}
function setCookie(name: string, value: string, maxAge = 7 * 86400): string {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
function clearCookie(name: string): string { return setCookie(name, '', 0); }

/** 统一代理：只打 noxc 的 /api/netloc/*，不碰别的前缀 */
async function proxy(c: any, path: string, init: RequestInit = {}, withToken = true): Promise<Response> {
  const base = noxcOrigin(c);
  const headers = new Headers(init.headers || {});
  if (withToken) {
    const t = cookie(c.req.raw, COOKIE_TOKEN);
    if (t) headers.set('authorization', 'Bearer ' + t);
  }
  if (init.body && !headers.has('content-type')) headers.set('content-type', 'application/json');
  const url = base + '/api/netloc' + path + (c.req.raw ? (new URL(c.req.url).search || '') : '');
  const r = await fetch(url, { ...init, headers, redirect: 'manual' });
  const body = await r.arrayBuffer();
  const res = new Response(body, { status: r.status, headers: r.headers });
  res.headers.delete('content-encoding');
  res.headers.delete('content-length');
  res.headers.set('Cache-Control', 'no-store');
  return res;
}
/** 公开配置：Netloc 启动只读这一份（品牌、后缀、client_id、双源状态） */
async function netlocConfig(c: any): Promise<any> {
  try {
    const r = await fetch(noxcOrigin(c) + '/api/netloc/config', { redirect: 'manual' });
    const j: any = await r.json().catch(() => null);
    return j && j.success !== false ? j : null;
  } catch { return null; }
}

/* ── 页面 ─────────────────────────────────────────────────────── */
app.get('/', async (c) => c.html(pageHtml({ view: 'home', cfg: await netlocConfig(c),
  logged: !!cookie(c.req.raw, COOKIE_TOKEN) })));
app.get('/whois', async (c) => c.html(pageHtml({ view: 'whois', cfg: await netlocConfig(c),
  domain: String(c.req.query('domain') || '').toLowerCase().slice(0, 253) })));
app.get('/login', async (c) => {
  if (cookie(c.req.raw, COOKIE_TOKEN)) return c.redirect('/console', 302);
  return c.html(pageHtml({ view: 'login', cfg: await netlocConfig(c) }));
});
app.get('/console', async (c) => {
  if (!cookie(c.req.raw, COOKIE_TOKEN)) return c.redirect('/login', 302);
  return c.html(pageHtml({ view: 'console', cfg: await netlocConfig(c) }));
});
app.get('/whois', async (c) => c.html(pageHtml({ view: 'whois', cfg: await netlocConfig(c),
  domain: String(c.req.query('domain') || '') })));
app.get('/transfer', async (c) => {
  const fqdn = String(c.req.query('fqdn') || '').toLowerCase().slice(0, 253);
  const auto = /^(1|true|yes)$/i.test(String(c.req.query('auto') || '')) && !!fqdn;
  /* 从 Noxc 域名详情带 fqdn 跳来：先 OAuth 登录，回来自动执行这一个域名的转移 */
  const next = '/transfer?fqdn=' + encodeURIComponent(fqdn) + (auto ? '&auto=1' : '');
  if (!cookie(c.req.raw, COOKIE_TOKEN))
    return c.redirect('/auth/noxc?next=' + encodeURIComponent(next), 302);
  return c.html(pageHtml({ view: 'transfer', cfg: await netlocConfig(c), fqdn, auto }));
});

/* ── Noxc OAuth：本站只管 PKCE，不碰 client_secret ─────────────── */
app.get('/auth/noxc', async (c) => {
  const cfg = await netlocConfig(c);
  if (!cfg || !cfg.ready)
    return c.html(pageHtml({ view: 'setup', cfg, setupReason: 'Noxc 侧尚未登记 Netloc 应用凭据，请到「站点设置」填写' }), 503);
  const state = randomToken(24);
  const verifier = randomToken(48);
  const challenge = await sha256B64(verifier);
  const next = String(c.req.query('next') || '/console');
  const safe = next.startsWith('/') && !next.startsWith('//') ? next : '/console';
  /* 回调地址以 Noxc /config 下发的后台配置为准，不再自己拼 host：
     站长在后台改站点或回调后，这里立刻跟着变，不会与登记值打架。 */
  const redirectUri = Array.isArray(cfg.redirectUris) && cfg.redirectUris.length
    ? String(cfg.redirectUris[0]) : siteOrigin(c) + '/auth/noxc/callback';
  const u = new URL(cfg.noxcOrigin + '/oauth/authorize');
  u.searchParams.set('response_type', 'code');
  u.searchParams.set('client_id', cfg.clientId);
  u.searchParams.set('redirect_uri', redirectUri);
  u.searchParams.set('scope', 'user:read domains:read');
  u.searchParams.set('state', state);
  u.searchParams.set('code_challenge', challenge);
  u.searchParams.set('code_challenge_method', 'S256');
  const res = c.redirect(u.toString(), 302);
  res.headers.append('Set-Cookie', setCookie(COOKIE_FLOW, JSON.stringify({ state, verifier, next: safe, redirectUri }), 600));
  res.headers.set('Cache-Control', 'no-store');
  return res;
});
app.get('/auth/noxc/callback', async (c) => {
  const q: any = c.req.query();
  if (q.error) return c.html(pageHtml({ view: 'login', cfg: null, loginError: String(q.error_description || q.error) }), 400);
  let flow: any = null;
  try { flow = JSON.parse(cookie(c.req.raw, COOKIE_FLOW)); } catch { /* 无效 flow */ }
  if (!flow || flow.state !== q.state || !q.code) return fail(c, '授权状态无效或已过期，请重新登录', 400);
  const r = await fetch(noxcOrigin(c) + '/api/netloc/token', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ code: String(q.code), code_verifier: flow.verifier,
      redirect_uri: flow.redirectUri || siteOrigin(c) + '/auth/noxc/callback' }),
  });
  const j: any = await r.json().catch(() => null);
  if (!r.ok || !j?.access_token) return fail(c, String(j?.error || '换取 Noxc 令牌失败'), 502);
  const res = c.redirect(String(flow.next || '/console'), 302);
  res.headers.append('Set-Cookie', setCookie(COOKIE_TOKEN, String(j.access_token)));
  res.headers.append('Set-Cookie', clearCookie(COOKIE_FLOW));
  res.headers.set('Cache-Control', 'no-store');
  return res;
});
app.get('/logout', async (c) => {
  const res = c.redirect('/', 302);
  res.headers.append('Set-Cookie', clearCookie(COOKIE_TOKEN));
  return res;
});

/* ── 一切 API 都经 noxc ───────────────────────────────────────── */
app.get('/api/config', async (c) => proxy(c, '/config', { method: 'GET' }, false));
app.get('/api/health', async (c) => {
  const cfg = await netlocConfig(c);
  return ok(c, { service: 'Netloc', brand: cfg?.brand || 'Netloc', root: 'nloc.im',
    platform: 'vercel / netlify', storage: 'noxc api → d1 + supabase',
    noxcOrigin: noxcOrigin(c), noxcReady: !!cfg, db: cfg?.storage || null });
});
app.get('/api/whois', async (c) => proxy(c, '/whois', { method: 'GET' }, false));
app.get('/api/me', async (c) => proxy(c, '/me'));
app.get('/api/domains', async (c) => proxy(c, '/domains'));
app.get('/api/check', async (c) => proxy(c, '/check'));
app.post('/api/domains', async (c) => proxy(c, '/domains', { method: 'POST', body: JSON.stringify(await c.req.json().catch(() => ({}))) }));
app.delete('/api/domains/:fqdn', async (c) => proxy(c, '/domains/' + encodeURIComponent(c.req.param('fqdn')), { method: 'DELETE' }));
app.get('/api/domains/:fqdn/records', async (c) => proxy(c, '/domains/' + encodeURIComponent(c.req.param('fqdn')) + '/records'));
app.post('/api/domains/:fqdn/records', async (c) => proxy(c, '/domains/' + encodeURIComponent(c.req.param('fqdn')) + '/records',
  { method: 'POST', body: JSON.stringify(await c.req.json().catch(() => ({}))) }));
app.delete('/api/domains/:fqdn/records/:id', async (c) => proxy(c,
  '/domains/' + encodeURIComponent(c.req.param('fqdn')) + '/records/' + c.req.param('id'), { method: 'DELETE' }));
app.get('/api/transfer/preview', async (c) => proxy(c, '/transfer/preview'));
app.get('/api/transfer/candidates', async (c) => proxy(c, '/transfer/candidates'));
app.post('/api/transfer', async (c) => proxy(c, '/transfer',
  { method: 'POST', body: JSON.stringify(await c.req.json().catch(() => ({}))) }));
app.get('/api/admin/settings', async (c) => proxy(c, '/admin/settings'));
app.post('/api/admin/settings', async (c) => proxy(c, '/admin/settings',
  { method: 'POST', body: JSON.stringify(await c.req.json().catch(() => ({}))) }));

export default app;
