/** Netloc 页面模板：平台无关，无外部资源，Worker/Edge/Function 直出。 */
export const ESC = (s: any) => String(s ?? '')
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
  .replace(/"/g,'&quot;').replace(/'/g,'&#39;');

const ICON = {
  dash:'<path d="M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z"/>',
  domain:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18"/>',
  record:'<path d="M4 5h16v14H4zM4 10h16M9 5v14"/>',
  transfer:'<path d="M7 4 3 8l4 4V9h9a2 2 0 0 1 2 2v1h2v-1a4 4 0 0 0-4-4H7V4Zm10 12 4-4-4-4v3H8a2 2 0 0 0-2 2v1H4v-1a4 4 0 0 1 4-4h9v3Z"/>',
  whois:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  set:'<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.3 1a7 7 0 0 0-1.7-1L14.6 3H9.4l-.3 2.6a7 7 0 0 0-1.7 1l-2.3-1-2 3.4 2 1.5a7 7 0 0 0 0 2l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 1.7 1l.3 2.6h5.2l.3-2.6a7 7 0 0 0 1.7-1l2.3 1 2-3.4-2-1.5a7 7 0 0 0 .1-1Z"/>',
};
const svg = (k: string) => `<svg viewBox="0 0 24 24">${(ICON as any)[k]}</svg>`;

export const langBar = `<div class="lang" role="group" aria-label="Language">
  <button type="button" data-lang="zh" class="on">中</button>
  <button type="button" data-lang="en">EN</button></div>`;

/* ── 落地页 ──────────────────────────────────────────────────── */
export function homeHtml(u: any): string {
  const features = [
    ['⚡','即时注册','提交后立即开通，无需等待人工审批，域名马上可以开始解析。','Instant setup','Register and start resolving immediately, with no manual review.'],
    ['🛡','Spaceship 权威 DNS','nloc.im 托管在 Spaceship，支持 12 种记录类型与自定义 TTL。','Spaceship DNS','12 record types and custom TTL, hosted on Spaceship.'],
    ['🔑','Noxc 账号登录','不设独立密码，统一走 Noxc OAuth 授权码 + PKCE，只读取资料与域名列表。','Noxc account','No separate password; Noxc OAuth with PKCE and read-only scopes.'],
    ['⇄','域名转移','Noxc 名下的 .nloc.im 域名，登录后可核验归属并转移到本站。','Transfer','Move .nloc.im domains from Noxc after ownership verification.'],
    ['📊','控制台管理','域名、解析记录、配额与状态集中在一个控制台里管理。','Console','Domains, records, quota and status in a single console.'],
    ['🌐','公开 WHOIS','无需登录即可查询 .nloc.im 域名状态，持有人信息按口径脱敏。','Public WHOIS','Check any .nloc.im domain without signing in.'],
  ].map(([ico,h,p,eh,ep]) => `<div class="feat"><div class="fi">${ico}</div>
    <h3 data-en="${eh}">${h}</h3><p data-en="${ep}">${p}</p></div>`).join('');
  return `<header class="lp-top">
  <a class="brand" href="/"><i>N</i><span>Netloc<small>FREE SUBDOMAIN SERVICE</small></span></a>
  <nav class="lp-nav">
    <a href="#features" data-en="Features">功能</a>
    <a href="#stats" data-en="Platform">平台</a>
    <a href="/whois" data-en="WHOIS">WHOIS</a>
    <a href="https://docs.noxc.uk" target="_blank" rel="noopener" data-en="Docs ↗">服务文档 ↗</a>
  </nav>
  ${langBar}
  <a class="btn ${u?'pri':''}" href="${u?'/console':'/login'}" data-en="${u?'Console':'Sign in with Noxc'}">${u?'进入控制台':'使用 Noxc 账号登录'}</a>
</header>
<main>
<section class="hero"><div class="wrap">
  <p class="kicker" data-en="NETLOC · FREE SUBDOMAIN SERVICE">NETLOC · 免费子域名服务</p>
  <div class="big">nloc<span>.im</span></div>
  <p class="lede" data-en="A free .nloc.im subdomain service with full DNS control and Noxc account sign-in. Connected to Noxc: domains you already hold there can be transferred after signing in.">免费的 .nloc.im 子域名分发服务，支持 DNS 记录管理与 Noxc 账号登录。平台与 Noxc 互联，原 Noxc 名下的 nloc.im 域名可登录后转移过来。</p>
  <div class="pills">
    <span class="pill" data-en="No credit card">无需信用卡</span>
    <span class="pill" data-en="Instant activation">即时开通</span>
    <span class="pill" data-en="Full DNS control">完整 DNS 控制</span>
    <span class="pill" data-en="100% free">永久免费</span>
  </div>
  <div class="checker"><input id="lpLabel" placeholder="想注册的前缀，例如 myblog" data-en-ph="Your label, e.g. myblog" maxlength="63" aria-label="域名前缀">
    <span class="sfx">.nloc.im</span><button id="lpCheck" data-en="Check">查询可用性</button></div>
  <div class="checkout" id="lpOut"></div>
</div></section>
<section class="sec" id="features"><div class="wrap">
  <p class="kicker" data-en="WHY NETLOC">为什么选择 Netloc</p>
  <h2 data-en="Everything you need for a free subdomain">免费子域名，该有的都有</h2>
  <p class="sdesc" data-en="Registration, DNS, account federation and migration, all in one place.">注册、解析、账号互联与迁移，集中在一处完成。</p>
  <div class="grid3">${features}</div>
</div></section>
<section class="sec" id="stats"><div class="wrap">
  <p class="kicker" data-en="PLATFORM">平台概览</p>
  <h2 data-en="Built on a clear set of boundaries">口径清楚，边界明确</h2>
  <p class="sdesc" data-en="Authoritative DNS is provided by Spaceship; records are stored in Supabase and served by Vercel or Netlify.">权威 DNS 由 Spaceship 提供，记录存 Supabase，服务部署在 Vercel 或 Netlify。</p>
  <div class="metrics">
    <div class="metric"><small data-en="ROOT SUFFIX">根后缀</small><b>.nloc.im</b></div>
    <div class="metric"><small data-en="RECORD TYPES">记录类型</small><b>12</b></div>
    <div class="metric"><small data-en="SIGN-IN">登录方式</small><b style="font-size:17px">Noxc OAuth</b></div>
    <div class="metric"><small data-en="DNS PROVIDER">DNS 服务商</small><b style="font-size:17px">Spaceship</b></div>
  </div>
  <div class="card" style="margin-top:18px"><div class="cardhead"><h2 data-en="Migration notice">迁移公告</h2><span class="badge noxc">noxc → Netloc</span></div>
    <p class="hint" data-en="nloc.im has moved to Netloc. If you hold a .nloc.im domain on Noxc, sign in with your Noxc account and the transfer page will list your domains automatically. Nothing is copied or released on Noxc.">nloc.im 已转移至 Netloc。若你在 Noxc 持有 .nloc.im 域名，用 Noxc 账号登录后，转移页会自动列出并一键接管；数据不搬库，不需要回 Noxc 释放原域名。</p>
    <div class="row" style="margin-top:14px"><a class="btn pri" href="/transfer" data-en="Start transfer →">前往域名转移 →</a><a class="btn" href="https://nic.299282.xyz/" target="_blank" rel="noopener" data-en="Noxc main site ↗">Noxc 主站 ↗</a></div>
  </div>
</div></section>
</main>
<footer class="lp-foot"><div class="wrap">
  <div class="row"><a href="/login" data-en="Register / sign in">注册 / 登录</a><a href="/whois" data-en="WHOIS">WHOIS 查询</a>
   <a href="https://docs.noxc.uk" data-en="Service docs">服务文档</a><a href="https://nic.299282.xyz/terms" data-en="Terms of Service">服务条款</a>
   <a href="https://nic.299282.xyz/report" data-en="Report abuse">举报滥用</a></div>
  <div class="roots"><span>meoy.top</span><span>v-1.top</span><span>noxc.uk</span><span>noxc.cc</span><span class="cur">nloc.im</span></div>
  <div class="copyright">© 2026 Netloc · <span data-en="Hosted with Noxc federation">与 Noxc 互联</span></div>
</div></footer>`;
}

/* ── 公开 WHOIS 页（无需登录） ────────────────────────────────── */
export function whoisHtml(opts: any = {}): string {
  const pre = ESC(String(opts.domain || '').toLowerCase());
  return `<header class="lp-top">
  <a class="brand" href="/"><i>N</i><span>Netloc<small>FREE SUBDOMAIN SERVICE</small></span></a>
  <nav class="lp-nav">
    <a href="/#features" data-en="Features">功能</a>
    <a href="/#stats" data-en="Platform">平台</a>
    <a href="/whois" class="on" data-en="WHOIS">WHOIS</a>
    <a href="https://docs.noxc.uk" target="_blank" rel="noopener" data-en="Docs ↗">服务文档 ↗</a>
  </nav>
  ${langBar}
  <a class="btn" href="/login" data-en="Sign in with Noxc">使用 Noxc 账号登录</a>
</header>
<main><section class="sec" style="border-top:0"><div class="wrap" style="max-width:760px">
  <p class="kicker" data-en="PUBLIC · READ ONLY">公开 · 只读</p>
  <h2 data-en="WHOIS lookup">WHOIS 查询</h2>
  <p class="sdesc" data-en="Check the status of any .nloc.im name without signing in. Holder information is masked. Results come from the Noxc API over its D1 / Supabase dual store.">无需登录即可查询任意 .nloc.im 域名状态，持有人信息按口径脱敏。数据经 Noxc API 读取 D1 / Supabase 双源。</p>
  <div class="checker"><input id="wDomain" placeholder="例如 myblog.nloc.im 或 myblog" data-en-ph="e.g. myblog.nloc.im or myblog" maxlength="253" aria-label="域名" value="${pre}">
    <button id="wBtn" data-en="Look up">查询</button></div>
  <div class="msg" id="wMsg"></div>
  <div id="wOut"></div>
  <div class="card"><h2 data-en="About this lookup">关于本查询</h2>
    <div class="kv"><span data-en="Access">访问</span><b data-en="Public, no sign-in">公开，无需登录</b></div>
    <div class="kv"><span data-en="Suffix">后缀</span><b>.nloc.im</b></div>
    <div class="kv"><span data-en="Holder">持有人</span><b data-en="Masked">按口径脱敏</b></div>
    <div class="kv"><span data-en="Data source">数据来源</span><b>Noxc API · D1 / Supabase</b></div>
    <div class="alert" style="margin-top:14px" data-en="This is a read-only status lookup, not a registrar WHOIS service. To register an available name, sign in with your Noxc account and submit it in the console.">这是只读状态查询，不是注册商 WHOIS 服务。要注册可申请的域名，请用 Noxc 账号登录后在控制台提交。</div>
    <div class="row" style="margin-top:14px"><a class="btn" href="/login" data-en="Sign in to register →">登录后注册 →</a><a class="btn" href="/transfer" data-en="Transfer a domain →">域名转移 →</a><a class="btn" href="https://docs.noxc.uk" target="_blank" rel="noopener" data-en="Service docs ↗">服务文档 ↗</a></div>
  </div>
</div></section></main>
<footer class="lp-foot"><div class="wrap">
  <div class="row"><a href="/login" data-en="Register / sign in">注册 / 登录</a><a href="/whois" data-en="WHOIS">WHOIS 查询</a>
   <a href="https://docs.noxc.uk" data-en="Service docs">服务文档</a><a href="https://nic.299282.xyz/terms" data-en="Terms of Service">服务条款</a>
   <a href="https://nic.299282.xyz/report" data-en="Report abuse">举报滥用</a></div>
  <div class="roots"><span>meoy.top</span><span>v-1.top</span><span>noxc.uk</span><span>noxc.cc</span><span class="cur">nloc.im</span></div>
  <div class="copyright">© 2026 Netloc · <span data-en="Hosted with Noxc federation">与 Noxc 互联</span></div>
</div></footer>`;
}


/* ── 登录 / 连接向导 ─────────────────────────────────────────── */
export function loginHtml(err = ''): string {
  return `<section class="center"><div class="panel narrow">
  <p class="kicker" data-en="NETLOC ACCOUNT">NETLOC 账号</p>
  <div class="big" style="font-size:30px" data-en="Sign in">登录控制台</div>
  <p class="lede" data-en="No separate password. Sign in with your Noxc account; the first sign-in creates your Netloc account. Authorization is read-only (user:read, domains:read) and never shares your password.">本站不设独立密码，统一使用 Noxc 账号登录。首次登录会自动开通 Netloc 账号；授权只读取用户资料与域名列表，不会给出密码或改域名的权限。</p>
  ${err ? `<div class="msg err">${ESC(err)}</div>` : ''}
  <a class="btn pri" href="/auth/noxc" data-en="Continue with Noxc →">使用 Noxc 账号登录 →</a>
  <a class="btn" href="/" data-en="Back to home">返回首页</a>
  <a class="btn" href="/setup" style="color:var(--muted)" data-en="Connection setup">连接设置</a>
  <div class="hint" style="margin-top:18px" data-en="Scopes: user:read, domains:read (read-only). PKCE S256 is enforced.">授权范围：user:read、domains:read（只读），强制 PKCE S256。</div>
</div></section>`;
}
export function setupHtml(o: any): string {
  const cfg = o.cfg || {};
  const ready = !!cfg.ready, origin = String(cfg.noxcOrigin || 'https://nic.299282.xyz');
  return `<section class="center"><div class="panel" style="width:min(100%,560px)">
  <p class="kicker" data-en="CONNECTION SETUP">连接设置</p>
  <div class="big" style="font-size:30px" data-en="Fill in the console, not the dashboard">在后台填，不用改环境变量</div>
  <p class="lede" data-en="Netloc has no database and requires no platform environment variables. All data goes through the Noxc API into Noxc's D1 / Supabase dual store. Fill the OAuth credentials once in Noxc Site settings → Netloc federation.">Netloc 没有自己的数据库，也不要求平台环境变量。全部读写经 Noxc API 落在 Noxc 的 D1 / Supabase 双源；OAuth 凭据在 Noxc「站点设置 → Netloc 互联」填一次即可。</p>
  <div class="steps">
    <div class="step on"><b>01</b><span data-en="Register the Netloc OAuth app on Noxc">在 Noxc 登记 Netloc 应用</span></div>
    <div class="step ${ready?'on':''}"><b>02</b><span data-en="Paste client_secret into Noxc Site settings">把 client_secret 填进 Noxc 站点设置</span></div>
    <div class="step ${ready?'on':''}"><b>03</b><span data-en="Sign in with your Noxc account">用 Noxc 账号登录</span></div>
  </div>
  <div class="alert ${ready?'ok':'warn'}" style="margin-bottom:18px">
    <b data-en="Noxc:">Noxc：</b>${ESC(origin)} ·
    <b data-en="Brand:">品牌：</b>${ESC(cfg.brand||'Netloc')} ·
    <b data-en="Suffix:">后缀：</b>.${ESC(cfg.suffix||'nloc.im')} ·
    <b data-en="Credentials:">凭据：</b>${ready?'已配置':'待填写'}
  </div>
  ${!ready?`<div class="alert warn" data-en="Open Noxc Site settings → Netloc federation, paste the one-time client_secret from the OAuth app card, and save. No SUPABASE_* or NOXC_CLIENT_SECRET variables are needed on Vercel / Netlify.">打开 Noxc「站点设置 → Netloc 互联」，把 OAuth 应用卡里的一次性 client_secret 粘贴进去并保存。Vercel / Netlify 上不需要 SUPABASE_* 或 NOXC_CLIENT_SECRET 环境变量。</div>`:''}
  <div class="row" style="margin-top:18px">
    <a class="btn pri" href="${ESC(origin)}/admin" target="_blank" rel="noopener" data-en="Open Noxc Site settings ↗">前往 Noxc 站点设置 ↗</a>
    <a class="btn" href="/auth/noxc" data-en="Retry sign-in">重试登录</a>
    <a class="btn" href="/" data-en="Back">返回首页</a>
  </div>
  <div class="hint" style="margin-top:14px" data-en="After saving on Noxc, refresh this page. The secret stays on Noxc; Netloc only exchanges the authorization code with PKCE.">保存后刷新本页即可。密钥留在 Noxc，Netloc 只拿授权码与 PKCE verifier 换取令牌。</div>
</div></section>`;
}

export function consoleHtml(u: any): string {
  const nav = [
    ['dashboard','dash','仪表盘','Dashboard','仪表盘'],
    ['domains','domain','域名','Domains','域名管理'],
    ['records','record','解析记录','DNS records','域名管理'],
    ['transfer','transfer','域名转移','Transfer','互联'],
    ['whois','whois','WHOIS','WHOIS','互联'],
    ['settings','set','站点设置','Settings','互联'],
  ];
  let groups = '', last = '';
  for (const [k,ico,zh,en,g] of nav) {
    if (g !== last) { groups += `<div class="gtitle" data-en="${g==='仪表盘'?'DASHBOARD':g==='域名管理'?'DOMAINS':'FEDERATION'}">${g}</div>`; last = g; }
    groups += `<button class="navitem${k==='dashboard'?' on':''}" data-view="${k}">${svg(ico)}<span data-en="${en}">${zh}</span></button>`;
  }
  return `<div class="shell">
<aside class="side" id="side">
  <div class="brand"><i>N</i><span>Netloc<small>FREE SUBDOMAIN SERVICE</small></span></div>
  ${groups}
  <div class="gtitle" data-en="LINKS">链接</div>
  <a class="navitem" href="https://nic.299282.xyz/" target="_blank" rel="noopener">${svg('domain')}<span data-en="Noxc main site ↗">Noxc 主站 ↗</span></a>
  <a class="navitem" href="https://docs.noxc.uk" target="_blank" rel="noopener">${svg('record')}<span data-en="Service docs ↗">服务文档 ↗</span></a>
  <div class="side-foot"><b data-en="Signed in via Noxc">已通过 Noxc 登录</b><br>${ESC(u?.email||u?.name||'')}<br>
    <span data-en="nloc.im · Spaceship DNS">nloc.im · Spaceship DNS</span><br><a href="/logout" style="color:var(--blue)" data-en="Sign out →">退出登录 →</a></div>
</aside>
<div style="flex:1;min-width:0">
<header class="top"><button class="hamb" id="hamb" aria-label="Menu">☰</button>
  <span class="crumb">Netloc <span>/</span> <b id="topTtl" data-en="Dashboard">仪表盘</b></span>
  <div class="search"><span>⌕</span><input id="q" placeholder="搜索域名或功能" data-en-ph="Search domains or features" aria-label="Search"></div>
  <div class="top-icons">${langBar}<button class="ibtn" id="themeBtn" title="主题" aria-label="Theme">◐</button>
    <span class="avatar">${ESC(String(u?.email||u?.name||'N').charAt(0).toUpperCase())}</span></div>
</header>
<main class="main">
<div id="vDashboard">
  <h1 class="h1" id="hi" data-en="Dashboard">仪表盘</h1><p class="sub" data-en="Overview of your .nloc.im resources">.nloc.im 资源概览</p>
  <div class="grid4">
    <div class="stat b"><div class="lab" data-en="TOTAL DOMAINS">域名总数</div><div class="num" id="stDomains">0</div><div class="desc" data-en="All domains you hold">名下全部域名</div><div class="ico">🌐</div></div>
    <div class="stat"><div class="lab" data-en="DNS RECORDS">解析记录</div><div class="num" id="stRecords">0</div><div class="desc" data-en="Records on selected domain">当前域名记录数</div><div class="ico" style="background:rgba(34,197,94,.14)">📄</div></div>
    <div class="stat"><div class="lab" data-en="TRANSFERRED">已转移域名</div><div class="num" id="stTransferred">0</div><div class="desc" data-en="Migrated from Noxc">来自 Noxc</div><div class="ico" style="background:rgba(168,85,247,.14)">⇄</div></div>
    <div class="stat"><div class="lab" data-en="RECORD TYPES">记录类型</div><div class="num" id="stTypes">12</div><div class="desc" data-en="Spaceship record set">Spaceship 清单</div><div class="ico" style="background:rgba(245,158,11,.14)">⚙</div></div>
  </div>
  <div class="split" style="margin-top:18px"><div class="card"><div class="cardhead"><h2 data-en="Recent domains">最近的域名</h2><button class="btn sm" data-go="domains" data-en="View all">查看全部</button></div>
    <div style="overflow-x:auto"><table><thead><tr><th data-en="DOMAIN">域名</th><th data-en="STATUS">状态</th><th data-en="SOURCE">来源</th><th data-en="CREATED">创建时间</th></tr></thead><tbody id="recentRows"></tbody></table></div><div class="empty hide" id="recentEmpty" data-en="No domains yet">暂无域名</div></div>
  <div class="card"><h2 data-en="Quick start">快速开始</h2><div class="row" style="flex-direction:column;align-items:stretch;gap:8px">
    <button class="btn pri" data-go="domains" data-en="Register a subdomain">注册子域名</button>
    <button class="btn" data-go="transfer" data-en="Transfer from Noxc">从 Noxc 转移</button>
    <button class="btn" data-go="records" data-en="Manage DNS records">管理解析记录</button>
    <button class="btn" data-go="whois" data-en="WHOIS lookup">WHOIS 查询</button></div>
  <div class="alert" style="margin-top:16px" data-en="Authoritative DNS is hosted by Spaceship. 12 record types are available; SSHFP is not in this provider's set.">权威 DNS 由 Spaceship 托管，可用 12 种记录类型；SSHFP 不在该服务商清单内。</div></div></div>
</div>
<div id="vDomains" class="hide">
  <h1 class="h1" data-en="Domains">域名</h1><p class="sub" data-en="Register and manage .nloc.im subdomains">注册与管理 .nloc.im 子域名</p>
  <div class="card"><div class="cardhead"><h2 data-en="Register a subdomain">注册子域名</h2><span class="badge">.nloc.im</span></div>
    <div class="row"><input class="f" id="regLabel" placeholder="前缀，例如 myblog" data-en-ph="Label, e.g. myblog" style="flex:1;min-width:180px" maxlength="63"><span class="hint">.nloc.im</span><button class="btn pri" id="btnReg" data-en="Register">注册</button></div>
    <div class="hint" style="margin-top:10px" data-en="At least 2 characters; lowercase letters, digits and hyphens only. Single-character labels are not allowed.">前缀至少 2 个字符，只能用小写字母、数字与连字符；单字符前缀禁止注册。</div><div class="msg" id="regMsg"></div></div>
  <div class="card"><div class="cardhead"><h2 data-en="Domain list">域名列表</h2><span class="hint" id="domCount"></span></div>
    <div style="overflow-x:auto"><table><thead><tr><th data-en="DOMAIN">域名</th><th data-en="STATUS">状态</th><th data-en="SOURCE">来源</th><th data-en="CREATED">注册时间</th><th data-en="EXPIRES">到期</th><th data-en="ACTIONS">操作</th></tr></thead><tbody id="domainRows"></tbody></table></div><div class="empty hide" id="domainEmpty" data-en="No domains yet, register one above">暂无域名，先注册一个吧</div></div>
</div>
<div id="vRecords" class="hide">
  <h1 class="h1" data-en="DNS records">解析记录</h1><p class="sub" data-en="Choose a domain, then add or remove records">先选域名，再添加或删除记录</p>
  <div class="card"><div class="row"><select class="f" id="recDomain" style="min-width:230px"></select><span class="hint" id="recCount"></span><span class="badge" id="recProvider">Spaceship</span></div></div>
  <div class="split"><div class="card"><div class="cardhead"><h2 data-en="Record list">记录列表</h2></div><div style="overflow-x:auto"><table><thead><tr><th data-en="TYPE">类型</th><th data-en="NAME">名称</th><th data-en="VALUE">值</th><th data-en="TTL">TTL</th><th></th></tr></thead><tbody id="recRows"></tbody></table></div><div class="empty hide" id="recEmpty" data-en="No records on this domain">该域名暂无记录</div></div>
  <div class="card"><h2 data-en="Add a record">添加记录</h2><div class="row" style="flex-direction:column;align-items:stretch;gap:10px">
    <label class="f"><span data-en="Type">类型</span><select class="f" id="recType"></select></label>
    <label class="f"><span data-en="Name">名称</span><input class="f" id="recName" placeholder="@ 表示根" value="@"></label>
    <label class="f"><span data-en="Value">记录值</span><input class="f" id="recValue" placeholder="1.2.3.4 / target.example.com"></label>
    <div class="row" style="gap:10px"><label class="f" style="flex:1"><span data-en="TTL">TTL</span><select class="f" id="recTtl"></select></label>
      <label class="f" style="flex:1"><span data-en="Priority (MX/SRV)">优先级（MX/SRV）</span><input class="f" id="recPrio" placeholder="可留空"></label></div>
    <button class="btn pri" id="btnRec" data-en="Add record">添加记录</button><div class="msg" id="recMsg"></div></div></div></div>
</div>
<div id="vTransfer" class="hide">
  <h1 class="h1" data-en="Domain transfer">域名转移</h1><p class="sub" data-en="Sign in with your Noxc account and move your .nloc.im domains here">用 Noxc 账号登录后，直接把名下 .nloc.im 域名交给 Netloc</p>
  <div class="steps"><div class="step on" id="ts1"><b>01</b><span data-en="Signed in with Noxc account">已用 Noxc 账号登录</span></div>
    <div class="step" id="ts2"><b>02</b><span data-en="List domains on Noxc">列出 Noxc 名下域名</span></div>
    <div class="step" id="ts3"><b>03</b><span data-en="Transfer">完成转移</span></div></div>
  <div class="card"><div class="cardhead"><h2 data-en="Domains on your Noxc account">Noxc 账号名下的域名</h2><span class="badge noxc">noxc → Netloc</span></div>
    <p class="hint" data-en="Signing in with your Noxc account is enough: the list below is loaded automatically, with no domain to type. Select the names you want and transfer them in one click. Ownership is re-checked on the Noxc side at execution. Data stays in Noxc's D1 / Supabase, so nothing is moved and you do not need to release the original domain.">用 Noxc 账号登录就够了：下面会自动列出你名下的域名，不用手填。勾选后一键转移，执行时由 Noxc 重新核验归属。数据仍存在 Noxc 的 D1 / Supabase，不搬库，也不需要回 Noxc 释放原域名。</p>
    <div class="row" style="margin-top:16px"><button class="btn pri" id="btnTransferAll" data-en="Transfer selected">转移勾选的域名</button><button class="btn" id="btnReloadTr" data-en="Refresh list">刷新列表</button></div>
    <table class="tbl" style="margin-top:16px"><thead><tr><th style="width:44px"></th><th data-en="Domain">域名</th><th data-en="Status">状态</th><th data-en="Transfer">转移</th></tr></thead><tbody id="trRows"></tbody></table>
    <div class="empty" id="trEmpty" data-en="No .nloc.im domains on this Noxc account">该 Noxc 账号名下没有 .nloc.im 域名</div>
    <div class="msg" id="trMsg"></div></div>
  <div class="card"><h2 data-en="How it works">转移规则</h2>
    <div class="kv"><span data-en="Eligible suffix">可转移后缀</span><b>.nloc.im</b></div>
    <div class="kv"><span data-en="Account">账号要求</span><b data-en="Signed in with Noxc account">已用 Noxc 账号登录</b></div>
    <div class="kv"><span data-en="Verification">归属核验</span><b data-en="Re-checked on Noxc at execution">执行时由 Noxc 重新核验</b></div>
    <div class="kv"><span data-en="OAuth scopes">OAuth 范围</span><b>user:read domains:read</b></div>
    <div class="kv"><span data-en="Storage">数据存储</span><b data-en="Noxc D1 / Supabase, no migration needed">Noxc D1 / Supabase，不搬库</b></div></div>
</div>
<div id="vWhois" class="hide">
  <h1 class="h1" data-en="WHOIS lookup">WHOIS 查询</h1><p class="sub" data-en="Public read-only lookup for .nloc.im domains">公开只读查询 .nloc.im 域名状态</p>
  <div class="card"><div class="row"><input class="f" id="wDomain" placeholder="myblog.nloc.im" style="flex:1;min-width:200px"><button class="btn pri" id="btnWhois" data-en="Look up">查询</button></div><div class="msg" id="wMsg"></div></div>
  <div class="card hide" id="wResult"><h2 data-en="Lookup result">查询结果</h2><div id="wBox"></div></div>
</div>
<div id="vSettings" class="hide">
  <h1 class="h1" data-en="Site settings">站点设置</h1><p class="sub" data-en="Federation and connection configuration (admin only)">互联与连接配置（仅管理员可见）</p>
  <div class="card"><div class="cardhead"><h2 data-en="Connection status">连接状态</h2><span class="badge ok" id="setStatus">—</span></div><div id="setBox"></div></div>
  <div class="card"><h2 data-en="Netloc federation">Netloc 互联配置</h2><div class="grid2c" style="gap:12px">
    <label class="f"><span data-en="Brand">品牌名</span><input class="f" id="setBrand" placeholder="Netloc"></label>
    <label class="f"><span data-en="Enabled">启用互联</span><select class="f" id="setEnabled"><option value="1">启用</option><option value="0">停用</option></select></label>
    <label class="f"><span data-en="Site origin">Netloc 站点地址</span><input class="f" id="setSite" placeholder="https://nic.nloc.im"></label>
    <label class="f"><span>client_id</span><input class="f" id="setClientId" placeholder="netloc"></label>
    <label class="f" style="grid-column:1/-1"><span>client_secret</span><input class="f" id="setClientSecret" type="password" placeholder="留空保持原值，填 clear 清空" autocomplete="off"></label>
    <label class="f" style="grid-column:1/-1"><span data-en="Redirect URIs">回调地址（逗号或换行分隔）</span><textarea class="f" id="setRedirects" rows="2" style="width:100%;resize:vertical" placeholder="https://nic.nloc.im/auth/noxc/callback"></textarea></label></div>
    <div class="row" style="margin-top:14px"><button class="btn pri" id="btnSaveSet" data-en="Save settings">保存配置</button><a class="btn" id="btnReloadSet" href="javascript:void(0)" data-en="Reload">重新读取</a><a class="btn" href="https://nic.299282.xyz/admin" target="_blank" rel="noopener" data-en="Noxc Site settings ↗">Noxc 站点设置 ↗</a></div><div class="msg" id="setMsg"></div>
    <div class="hint" style="margin-top:12px" data-en="These values are stored in Noxc settings, not in platform environment variables. Netloc has no database; all data goes through the Noxc API into D1 / Supabase. The client_secret is never sent back to the browser.">这些值存在 Noxc 的 settings 表，不写进平台环境变量。Netloc 没有自己的数据库，全部数据经 Noxc API 落在 D1 / Supabase 双源；client_secret 不回显到浏览器。</div></div>
</div>
</main></div></div>
<div class="mask" id="mask"></div>
<aside class="drawer" id="drawer" aria-label="域名详情"><div class="dhead"><h3 id="dTitle">—</h3><button class="x" id="dClose" aria-label="关闭">×</button></div>
  <div class="tabs2" id="dTabs"><button data-dt="overview" class="on" data-en="Overview">概览</button><button data-dt="dns" data-en="Records">解析记录</button><button data-dt="ns" data-en="Name servers">名称服务器</button></div>
  <div class="dbody" id="dBody"></div></aside>`;
}
