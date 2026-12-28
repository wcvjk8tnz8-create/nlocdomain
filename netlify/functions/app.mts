/**
 * Netlify Functions 入口：把 API Gateway event 转成标准 Web Request，
 * 调用同一份平台无关核心，再把 Response 转回 Netlify 格式。
 */
import { app } from '../../src/app.js';
import { loadEnv } from '../../src/lib/env.js';

type Event = {
  httpMethod: string; path: string; rawUrl?: string;
  headers?: Record<string, string>; body?: string | null; isBase64Encoded?: boolean;
  queryStringParameters?: Record<string, string> | null;
};

async function toRequest(event: Event): Promise<Request> {
  const origin = (event.headers?.['x-forwarded-proto'] || 'https') + '://' + (event.headers?.host || 'nic.nloc.im');
  let url = origin + (event.rawUrl || event.path);
  const q = event.queryStringParameters;
  if (q && Object.keys(q).length) url += (url.includes('?') ? '&' : '?') + new URLSearchParams(q).toString();
  const headers = new Headers(event.headers || {});
  const method = event.httpMethod || 'GET';
  const body = event.body
    ? (event.isBase64Encoded ? Buffer.from(event.body, 'base64') : event.body)
    : undefined;
  return new Request(url, { method, headers, body: body as any });
}

export async function handler(event: Event): Promise<any> {
  try {
    const req = await toRequest(event);
    const res: Response = await app.fetch(req, loadEnv());
    const headers: Record<string, string> = {};
    res.headers.forEach((v, k) => { if (k.toLowerCase() !== 'set-cookie') headers[k] = v; });
    /* 回调会一次下发 nl_token 与清 nl_flow 两个 Set-Cookie；Headers 会把它们
       合并成一行，必须取原始数组，否则登录 cookie 会被丢掉。 */
    const setCookies: string[] = typeof (res.headers as any).getSetCookie === 'function'
      ? (res.headers as any).getSetCookie()
      : (res.headers.get('set-cookie') ? [String(res.headers.get('set-cookie'))] : []);
    return {
      statusCode: res.status, headers,
      ...(setCookies.length ? { multiValueHeaders: { 'Set-Cookie': setCookies } } : {}),
      body: await res.text(),
    };
  } catch (e: any) {
    return { statusCode: 500, headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ success: false, error: String(e?.message || e) }) };
  }
}
