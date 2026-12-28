import { Store, configOf } from './store.js';
import type { Env } from './env.js';
import { randomToken, sha256B64 } from './auth.js';

/** Noxc OAuth 只提供 user:read / domains:read 两个只读 scope，绝不请求写权限。 */
export const OAUTH_SCOPES = 'user:read domains:read';

export async function authorizeUrl(s: Store, env: Env, next = '/console'): Promise<string> {
  const cfg = await configOf(s, env);
  const state = randomToken(24);
  const verifier = randomToken(48);
  const challenge = await sha256B64(verifier);
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/console';
  await s.insert('oauth_states', { state, verifier, next: safeNext, created_at: Date.now() });
  const u = new URL(cfg.noxcOrigin + '/oauth/authorize');
  u.searchParams.set('response_type', 'code');
  u.searchParams.set('client_id', cfg.clientId);
  u.searchParams.set('redirect_uri', cfg.siteOrigin + '/auth/noxc/callback');
  u.searchParams.set('scope', OAUTH_SCOPES);
  u.searchParams.set('state', state);
  u.searchParams.set('code_challenge', challenge);
  u.searchParams.set('code_challenge_method', 'S256');
  return u.toString();
}
export async function consumeState(s: Store, state: string): Promise<any | null> {
  const r = await s.first('oauth_states', { select: '*', state: 'eq.' + state });
  if (!r) return null;
  await s.remove('oauth_states', { state: 'eq.' + state });
  if (Date.now() - Number(r.created_at) > 10 * 60 * 1000) return null;
  return r;
}
export async function exchangeCode(s: Store, env: Env, code: string, verifier: string): Promise<any | null> {
  const cfg = await configOf(s, env);
  const body = new URLSearchParams({
    grant_type: 'authorization_code', code,
    redirect_uri: cfg.siteOrigin + '/auth/noxc/callback',
    client_id: cfg.clientId, client_secret: cfg.clientSecret,
    code_verifier: verifier,
  });
  const r = await fetch(cfg.noxcOrigin + '/oauth/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: body.toString(),
  });
  if (!r.ok) return null;
  return await r.json().catch(() => null);
}
/** 用 Noxc 下发的 access_token 查 userinfo：domains 数组是转移归属核验的唯一凭据。 */
export async function noxcUserinfo(s: Store, env: Env, token: string): Promise<any | null> {
  if (!token) return null;
  const cfg = await configOf(s, env);
  const r = await fetch(cfg.noxcOrigin + '/oauth/userinfo', { headers: { authorization: 'Bearer ' + token } });
  if (!r.ok) return null;
  return await r.json().catch(() => null);
}
