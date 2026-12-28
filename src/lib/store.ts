/**
 * 数据层：Supabase PostgREST（Vercel / Netlify 通用，不依赖 Cloudflare D1）。
 * 只用 fetch + service_role key，服务端函数内调用；表由 supabase-schema.sql 创建。
 * 表名统一带前缀，默认 nloc_，可与同一 Supabase 项目里的其它业务表共存。
 */
import type { Env } from './env.js';

type Row = Record<string, any>;

export class Store {
  readonly url: string;
  readonly key: string;
  readonly schema: string;
  readonly prefix: string;
  constructor(env: Env) {
    this.url = String(env.SUPABASE_URL || '').replace(/\/$/, '');
    this.key = String(env.SUPABASE_SERVICE_ROLE_KEY || '');
    this.schema = String(env.SUPABASE_SCHEMA || 'public');
    this.prefix = String(env.TABLE_PREFIX || 'nloc_');
  }
  get ready() { return !!(this.url && this.key); }
  private table(t: string) { return this.prefix + t; }
  private headers(extra: Record<string, string> = {}): Record<string, string> {
    return {
      apikey: this.key,
      authorization: 'Bearer ' + this.key,
      'content-type': 'application/json',
      'Accept-Profile': this.schema,
      'Content-Profile': this.schema,
      ...extra,
    };
  }
  private async call(path: string, init: RequestInit = {}): Promise<any> {
    if (!this.ready) throw new Error('Supabase 未配置');
    const r = await fetch(this.url + '/rest/v1/' + path, {
      ...init, headers: this.headers(init.headers as any || {}),
    });
    const txt = await r.text();
    let data: any = null;
    try { data = txt ? JSON.parse(txt) : null; } catch { data = txt; }
    if (!r.ok) throw new Error('Supabase ' + r.status + ': ' + String(txt).slice(0, 200));
    return data;
  }
  private q(params: Record<string, any>): string {
    const s = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) s.set(k, String(v));
    return s.toString();
  }
  async select(t: string, params: Record<string, any> = {}): Promise<Row[]> {
    return (await this.call(this.table(t) + '?' + this.q(params), { method: 'GET' })) || [];
  }
  async first(t: string, params: Record<string, any> = {}): Promise<Row | null> {
    const r = await this.select(t, { ...params, limit: 1 });
    return r[0] || null;
  }
  async insert(t: string, row: Row): Promise<Row | null> {
    const r = await this.call(this.table(t), {
      method: 'POST', body: JSON.stringify(row),
      headers: { Prefer: 'return=representation' } as any,
    });
    return Array.isArray(r) ? (r[0] || null) : r;
  }
  async update(t: string, params: Record<string, any>, row: Row): Promise<Row[]> {
    return (await this.call(this.table(t) + '?' + this.q(params), {
      method: 'PATCH', body: JSON.stringify(row),
      headers: { Prefer: 'return=representation' } as any,
    })) || [];
  }
  async remove(t: string, params: Record<string, any>): Promise<void> {
    await this.call(this.table(t) + '?' + this.q(params), { method: 'DELETE' });
  }
  /** 建表由 supabase-schema.sql 完成；这里只探测 settings 表是否可达。 */
  async reachable(): Promise<boolean> {
    try { await this.select('settings', { select: 'key', limit: 1 }); return true; }
    catch { return false; }
  }
}

/* ── 站点配置：settings 表优先，环境变量只作首次兜底 ─────────── */
export async function configOf(s: Store, env: Env) {
  const get = async (k: string, fallback = '') => {
    const r = await s.first('settings', { select: 'value', key: 'eq.' + k }).catch(() => null);
    return r ? String(r.value) : String(env[k] || fallback);
  };
  return {
    noxcOrigin: (await get('NOXC_ORIGIN', 'https://noxc.uk')).replace(/\/$/, ''),
    siteOrigin: (await get('SITE_ORIGIN', 'https://nloc.im')).replace(/\/$/, ''),
    clientId: await get('NOXC_CLIENT_ID'),
    clientSecret: await get('NOXC_CLIENT_SECRET'),
  };
}
export async function setSetting(s: Store, key: string, value: string) {
  const exists = await s.first('settings', { select: 'key', key: 'eq.' + key });
  if (exists) await s.update('settings', { key: 'eq.' + key }, { value });
  else await s.insert('settings', { key, value });
}

/* ── 业务方法 ────────────────────────────────────────────────── */
export const Tables = {
  users: 'users', sessions: 'sessions', oauth_states: 'oauth_states',
  subdomains: 'subdomains', dns_records: 'dns_records', settings: 'settings', transfer_log: 'transfer_log',
};

export async function userByNoxcSub(s: Store, sub: string) {
  return s.first('users', { select: '*', noxc_sub: 'eq.' + sub });
}
export async function userById(s: Store, id: number) {
  return s.first('users', { select: '*', id: 'eq.' + id });
}
export async function sessionUser(s: Store, token: string): Promise<any> {
  if (!token) return null;
  const ses = await s.first('sessions', { select: '*', token: 'eq.' + token });
  if (!ses || Number(ses.expires_at) <= Date.now()) return null;
  const u = await userById(s, Number(ses.user_id));
  return u ? { ...u, noxcAccessToken: String(ses.noxc_access_token || ''), sessionToken: token } : null;
}
