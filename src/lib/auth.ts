import { ensureSchema } from './db.js';

export const COOKIE = 'nloc_session';
const DAY = 86400000;

function b64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function randomToken(len = 32): string {
  return b64(crypto.getRandomValues(new Uint8Array(len)));
}
export async function sha256B64(input: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return b64(new Uint8Array(d));
}
export async function createSession(env: any, userId: number, noxcToken: string) {
  await ensureSchema(env);
  const token = randomToken();
  const now = Date.now();
  await env.DB.prepare('INSERT INTO sessions(token,user_id,noxc_access_token,created_at,expires_at) VALUES(?,?,?,?,?)')
    .bind(token, userId, noxcToken, now, now + 7 * DAY).run();
  return token;
}
export function sessionCookie(token: string, maxAge = 7 * 86400): string {
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
export function clearCookie(): string {
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}
export function cookieToken(c: any): string {
  const raw = String(c.req.header('cookie') || '');
  const m = raw.match(/(?:^|;\s*)nloc_session=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : '';
}
export async function currentUser(c: any): Promise<any | null> {
  const token = cookieToken(c);
  if (!token) return null;
  await ensureSchema(c.env);
  const s: any = await c.env.DB.prepare('SELECT * FROM sessions WHERE token = ? AND expires_at > ?')
    .bind(token, Date.now()).first().catch(() => null);
  if (!s) return null;
  const u: any = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(s.user_id).first().catch(() => null);
  return u ? { ...u, noxcAccessToken: String(s.noxc_access_token || ''), sessionToken: token } : null;
}
