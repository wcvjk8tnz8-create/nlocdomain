/**
 * 平台无关的环境读取：Vercel Edge 用 process.env，
 * Netlify Functions 用 process.env，Netlify Edge 用 Deno.env。
 * 只在这里碰平台差异，业务代码一律收 env 对象。
 */
export type Env = Record<string, string | undefined>;
export function loadEnv(): Env {
  try {
    const d = (globalThis as any).Deno;
    if (d?.env?.toObject) return d.env.toObject() as Env;
  } catch { /* 非 Deno 环境 */ }
  return (typeof process !== 'undefined' && (process as any).env) ? (process as any).env as Env : {};
}
export function envOf(c: any): Env { return (c?.env || {}) as Env; }
