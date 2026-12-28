/**
 * Netloc · 页面装配
 * 视觉参照 HiDNS Manager：深色底 + 分组侧栏（蓝色高亮）+ 顶栏搜索
 * + 蓝色渐变统计卡 + 紧凑表格 + 域名详情抽屉。
 * 零外部资源，Vercel Edge / Netlify Functions 直接直出 HTML。
 */
import { CSS } from './ui.css.js';
import { homeHtml, loginHtml, setupHtml, consoleHtml, whoisHtml } from './ui.templates.js';
import { JS, PUBLIC_JS } from './ui-client.js';

export function pageHtml(opts: any): string {
  const view = opts.view || 'home';
  let body = '', boot = '';
  if (view === 'console' || view === 'transfer') {
    body = consoleHtml(opts.user);
    boot = `<script>window.__view=${JSON.stringify(view)};window.__trFqdn=${JSON.stringify(String(opts.fqdn||''))};window.__autoTransfer=${JSON.stringify(!!opts.auto)};</script>` + '<' + 'script>' + JS + '</' + 'script>';
  }
  else if (view === 'whois') { body = whoisHtml({ domain: String(opts.domain || '') }); boot = '<' + 'script>' + PUBLIC_JS + '</' + 'script>'; }
  else if (view === 'login') body = loginHtml(String(opts.loginError || ''));
  else if (view === 'setup') { body = setupHtml(opts); boot = '<' + 'script>' + JS + '</' + 'script>'; }
  else { body = homeHtml(opts.user); boot = '<' + 'script>' + PUBLIC_JS + '</' + 'script>'; }
  const title = view==='home' ? 'nloc.im · Netloc' :
    view==='whois' ? 'WHOIS 查询 · Netloc' :
    view==='setup' ? '连接设置 · Netloc' :
    view==='login' ? '登录 · Netloc' : '控制台 · Netloc';
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0b0d10">
<meta name="description" content="nloc.im — 免费子域名分发服务，与 Noxc 互联">
<title>${title}</title>
<link rel="icon" href="https://nic.299282.xyz/favicon.ico">
<style>${CSS}</style></head><body>${body}${boot}</body></html>`;
}
