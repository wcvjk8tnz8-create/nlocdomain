/** Vercel Edge Function 入口：把 Web Request 交给平台无关核心。 */
import { app } from '../src/app.js';
import { loadEnv } from '../src/lib/env.js';

export const config = { runtime: 'edge' };

export default async (request: Request): Promise<Response> => await app.fetch(request, loadEnv());
