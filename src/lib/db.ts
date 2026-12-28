import { SCHEMA_SQL } from './schema.js';

/** 懒建表：每个 isolate 首次请求跑一次，全部 IF NOT EXISTS，稳态零写入。 */
let done = new WeakSet<object>();
export async function ensureSchema(env: any) {
  const db = env?.DB;
  if (!db || done.has(db as object)) return;
  const statements = SCHEMA_SQL.split(';').map((s) => s.trim()).filter((s) => s && !s.startsWith('--') || s.includes('CREATE'));
  for (const s of statements) {
    const q = s.replace(/^--[^\n]*\n/gm, '').trim();
    if (/^(CREATE TABLE|CREATE INDEX)/i.test(q)) await db.prepare(q).run();
  }
  done.add(db as object);
}
export async function getSetting(env: any, key: string, fallback = ''): Promise<string> {
  await ensureSchema(env);
  const r: any = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first().catch(() => null);
  return r ? String(r.value) : fallback;
}
export async function setSetting(env: any, key: string, value: string) {
  await ensureSchema(env);
  await env.DB.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value')
    .bind(key, value).run();
}
export async function configOf(env: any) {
  return {
    noxcOrigin: (await getSetting(env, 'noxc_origin', env.NOXC_ORIGIN || 'https://noxc.uk')).replace(/\/$/, ''),
    siteOrigin: (await getSetting(env, 'site_origin', env.SITE_ORIGIN || 'https://nloc.im')).replace(/\/$/, ''),
    clientId: await getSetting(env, 'noxc_client_id', env.NOXC_CLIENT_ID || ''),
    clientSecret: await getSetting(env, 'noxc_client_secret', env.NOXC_CLIENT_SECRET || ''),
  };
}
