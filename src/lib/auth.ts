import { Store } from './store.js';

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
export async function createSession(s: Store, userId: number, noxcToken: string): Promise<string> {
  const token = randomToken();
  const now = Date.now();
  await s.insert('sessions', { token, user_id: userId, noxc_access_token: noxcToken,
    created_at: now, expires_at: now + 7 * DAY });
  return token;
}
export function sessionCookie(token: string): string {
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${7 * 86400}`;
}
export function clearCookie(): string {
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}
export function cookieToken(req: Request): string {
  const raw = String(req.headers.get('cookie') || '');
  const m = raw.match(/(?:^|;\s*)nloc_session=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : '';
}
