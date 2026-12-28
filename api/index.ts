/** Vercel Edge Function 入口：把 Web Request 交给平台无关核心。 */
import { app } from '../src/app.js';
import { loadEnv } from '../src/lib/env.js';

/* 无框架 Vercel Functions：api/ 下的文件自动识别为函数，
   runtime 必须在 config 里声明（prerequisite）。vercel.json 不在 builds 里
   指定任何 builder —— @vercel/edge 是 npm 工具包，不是构建器。 */
export const config = { runtime: 'edge' };

export default async (request: Request): Promise<Response> => await app.fetch(request, loadEnv());
