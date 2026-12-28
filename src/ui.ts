/**
 * nlocdomain · 界面层
 * 视觉参照 HiDNS Manager：深色底 + 左侧分组侧栏（蓝色高亮）+ 顶栏搜索框
 * + 蓝色统计卡 + 圆形彩色图标 + 紧凑表格。无构建链、无外部资源，
 * Worker 直接直出 HTML，交互用原生 fetch 调同源 API。
 */
const ESC = (s: any) => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');

const CSS = `
:root{--bg:#0b0d10;--side:#141619;--card:#17191d;--card2:#1d2025;--line:#2a2e35;--ink:#f2f4f7;--muted:#8b929e;--blue:#3b82f6;--blue2:#2563eb;--green:#22c55e;--amber:#f59e0b;--red:#ef4444;--r:10px}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}button,input,select{font:inherit}
button{cursor:pointer}
.shell{display:flex;min-height:100vh}
/* 侧栏 */
.side{width:224px;flex:0 0 224px;background:var(--side);border-right:1px solid var(--line);display:flex;flex-direction:column;padding:14px 12px;position:sticky;top:0;height:100vh;overflow-y:auto}
.brand{display:flex;align-items:center;gap:10px;padding:6px 10px 18px;font-weight:700;font-size:17px;letter-spacing:-.02em}
.brand i{display:inline-flex;width:28px;height:28px;border-radius:8px;background:var(--blue);align-items:center;justify-content:center;font-style:normal;font-size:14px;color:#fff}
.gtitle{font-size:11px;letter-spacing:.12em;color:var(--muted);padding:14px 12px 6px;text-transform:uppercase}
.navitem{display:flex;align-items:center;gap:10px;min-height:40px;padding:0 12px;border-radius:8px;color:#c7ccd5;font-size:13.5px;border:0;background:none;width:100%;text-align:left;cursor:pointer}
.navitem:hover{background:var(--card2);color:#fff}
.navitem.on{background:var(--blue);color:#fff;font-weight:600}
.navitem svg{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8}
.side-foot{margin-top:auto;padding:14px 12px 4px;font-size:11px;color:var(--muted);line-height:1.8;border-top:1px solid var(--line)}
/* 顶栏 */
.top{height:60px;flex:0 0 60px;border-bottom:1px solid var(--line);display:flex;align-items:center;gap:14px;padding:0 22px;background:var(--bg);position:sticky;top:0;z-index:20}
.hamb{display:none;background:none;border:0;color:var(--ink);font-size:20px}
.ttl{font-weight:600;font-size:15px;white-space:nowrap}
.search{margin:0 auto;width:min(420px,45vw);display:flex;align-items:center;gap:8px;background:var(--card);border:1px solid var(--line);border-radius:8px;padding:0 12px;height:36px;color:var(--muted)}
.search input{flex:1;min-width:0;background:none;border:0;outline:0;color:var(--ink);font-size:13px}
.top-icons{display:flex;align-items:center;gap:10px;font-size:12px;color:var(--muted)}
.avatar{width:30px;height:30px;border-radius:50%;background:#253247;color:#a8c7fa;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:12px}
/* 内容 */
.main{flex:1;min-width:0;padding:24px clamp(16px,3vw,34px) 48px}
.h1{font-size:24px;font-weight:700;letter-spacing:-.02em;margin:0 0 4px}
.sub{color:var(--muted);font-size:13px;margin:0 0 22px}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.stat{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:18px;position:relative;overflow:hidden;min-height:124px}
.stat.b{background:linear-gradient(135deg,#3b82f6,#2563eb);border-color:transparent}
.stat .lab{font-size:12.5px;color:var(--muted)}
.stat.b .lab{color:rgba(255,255,255,.85)}
.stat .num{font-size:30px;font-weight:700;letter-spacing:-.03em;margin-top:10px}
.stat .desc{font-size:11.5px;color:var(--muted);margin-top:8px}
.stat.b .desc{color:rgba(255,255,255,.85)}
.stat .ico{position:absolute;right:16px;top:16px;width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.12);font-size:16px}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:20px;margin-top:18px}
.card h2{font-size:15px;font-weight:700;margin:0 0 14px}
.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:38px;padding:0 16px;border-radius:8px;border:1px solid var(--line);background:var(--card2);color:var(--ink);font-size:13px;font-weight:600}
.btn:hover{border-color:var(--blue)}
.btn.pri{background:var(--blue);border-color:var(--blue);color:#fff}
.btn.pri:hover{background:var(--blue2)}
.btn.sm{min-height:32px;padding:0 12px;font-size:12px}
.btn.danger{color:#fca5a5}
input.f,select.f{height:38px;background:var(--bg);border:1px solid var(--line);border-radius:8px;color:var(--ink);padding:0 12px;outline:0;min-width:0}
input.f:focus,select.f:focus{border-color:var(--blue)}
table{width:100%;border-collapse:collapse;font-size:13px}
th{text-align:left;color:var(--muted);font-size:11.5px;letter-spacing:.06em;font-weight:600;padding:10px 12px;border-bottom:1px solid var(--line)}
td{padding:12px;border-bottom:1px solid #21242a;color:#d9dde4}
tr:last-child td{border-bottom:0}
.badge{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:3px 10px;font-size:11.5px;font-weight:600;background:#1e2a3d;color:#a8c7fa}
.badge.ok{background:#153524;color:#86efac}
.badge.warn{background:#3a2c14;color:#fcd34d}
.badge.noxc{background:#2c1f3d;color:#d8b4fe}
.dot{width:7px;height:7px;border-radius:50%;background:var(--green);display:inline-block}
.empty{color:var(--muted);font-size:13px;padding:26px 12px;text-align:center}
.hint{font-size:12px;color:var(--muted);line-height:1.8}
.msg{margin-top:12px;font-size:12.5px;min-height:18px}
.msg.err{color:#fca5a5}.msg.ok{color:#86efac}
.split{display:grid;grid-template-columns:1fr 360px;gap:16px;margin-top:18px;align-items:start}
.split .card{margin-top:0}
.hide{display:none!important}
/* 落地 / 登录 */
.center{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:radial-gradient(900px 500px at 50% -10%,rgba(59,130,246,.14),transparent 65%)}
.panel{width:min(100%,460px);background:var(--card);border:1px solid var(--line);border-radius:16px;padding:30px}
.big{font-size:clamp(30px,6vw,52px);font-weight:800;letter-spacing:-.05em;margin:10px 0 0}
.big span{color:var(--blue)}
.lede{color:var(--muted);font-size:14px;line-height:1.9;margin:14px 0 22px}
.kicker{font:600 11px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.22em;color:var(--blue);text-transform:uppercase}
.panel .btn{width:100%;min-height:46px;margin-top:8px}
.facts{display:flex;gap:16px;flex-wrap:wrap;margin-top:20px;font-size:12px;color:var(--muted)}
.facts b{color:var(--ink)}
.notice{border-left:3px solid var(--blue);background:rgba(59,130,246,.08);padding:14px 16px;border-radius:0 8px 8px 0;font-size:13px;line-height:1.9;margin-top:18px}
@media(max-width:900px){.grid{grid-template-columns:repeat(2,1fr)}.split{grid-template-columns:1fr}}
@media(max-width:700px){.side{position:fixed;left:0;top:0;height:100vh;transform:translateX(-100%);z-index:40;transition:transform .22s}.side.open{transform:none}.hamb{display:block}.search{display:none}.grid{grid-template-columns:1fr 1fr}.main{padding:18px 14px 40px}.top{padding:0 14px}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;

const ICON = {
  dash:'<path d="M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z"/>',
  domain:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18"/>',
  record:'<path d="M4 5h16v14H4zM4 10h16M9 5v14"/>',
  transfer:'<path d="M7 4 3 8l4 4V9h9a2 2 0 0 1 2 2v1h2v-1a4 4 0 0 0-4-4H7V4Zm10 12 4-4-4-4v3H8a2 2 0 0 0-2 2v1H4v-1a4 4 0 0 1 4-4h9v3Z"/>',
  set:'<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.3 1a7 7 0 0 0-1.7-1L14.6 3H9.4l-.3 2.6a7 7 0 0 0-1.7 1l-2.3-1-2 3.4 2 1.5a7 7 0 0 0 0 2l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 1.7 1l.3 2.6h5.2l.3-2.6a7 7 0 0 0 1.7-1l2.3 1 2-3.4-2-1.5a7 7 0 0 0 .1-1Z"/>',
};
const nav = (on: string) => [
  ['dash','仪表盘','dashboard'],['domain','域名','domains'],['record','解析记录','records'],['transfer','域名转移','transfer'],['set','站点设置','settings'],
].map(([ico,label,key]) => `<button class="navitem${on===key?' on':''}" data-view="${key}"><svg viewBox="0 0 24 24">${(ICON as any)[ico as string]}</svg>${label}</button>`).join('');

function shell(inner: string, opts: any) {
  const u = opts.user;
  return `<div class="shell">
<aside class="side" id="side">
  <div class="brand"><i>N</i> nlocdomain</div>
  <div class="gtitle">仪表盘</div>${nav(opts.view === 'console' ? 'dashboard' : opts.view)}
  <div class="gtitle">互联</div>
  <a class="navitem" href="https://noxc.uk/" target="_blank" rel="noopener"><svg viewBox="0 0 24 24">${ICON.domain}</svg>Noxc 主站 ↗</a>
  <a class="navitem" href="https://docs.noxc.uk" target="_blank" rel="noopener"><svg viewBox="0 0 24 24">${ICON.record}</svg>服务文档 ↗</a>
  <div class="side-foot">nloc.im · 与 Noxc 互联<br>登录使用 Noxc 账号<br>${u ? `<a href="/logout" style="color:var(--blue)">退出登录 →</a>` : ''}</div>
</aside>
<div style="flex:1;min-width:0">
<header class="top"><button class="hamb" id="hamb" aria-label="菜单">☰</button><span class="ttl" id="topTtl">仪表盘</span>
  <div class="search"><span>⌕</span><input id="q" placeholder="搜索功能和选项" aria-label="搜索"></div>
  <div class="top-icons">${u ? `<span class="avatar">${ESC(String(u.email||u.name||'N').charAt(0).toUpperCase())}</span><span>${ESC(u.email||u.name||'')}</span>` : '<a href="/auth/noxc" style="color:var(--blue)">使用 Noxc 账号登录</a>'}</div>
</header>
<main class="main">${inner}</main>
</div></div>`;
}

function homeBody(opts: any) {
  return `<section class="center"><div class="panel" style="width:min(100%,620px);text-align:center">
  <div class="kicker">NLOCDOMAIN · FREE SUBDOMAIN SERVICE</div>
  <div class="big">nloc<span>.im</span></div>
  <p class="lede">免费的 .nloc.im 子域名分发服务，支持 DNS 记录管理与 Noxc 账号登录。平台与 Noxc 互联，原 Noxc 名下的 nloc.im 域名可登录后转移过来。</p>
  <a class="btn pri" href="${opts.user?'/console':'/login'}" style="max-width:280px">${opts.user?'进入控制台':'使用 Noxc 账号登录'}</a>
  <a class="btn" href="https://docs.noxc.uk" style="max-width:280px" target="_blank" rel="noopener">服务文档 ↗</a>
  <div class="facts"><span><b>后缀</b> .nloc.im</span><span><b>登录</b> Noxc OAuth</span><span><b>DNS</b> Spaceship 托管</span></div>
  <div class="notice" style="text-align:left">nloc.im 已转移至 nlocdomain。若你在 Noxc 持有 .nloc.im 域名，需先登录 nlocdomain 账号，再在「域名转移」中完成转移。</div>
</div></section>`;
}

function loginBody(opts: any) {
  return `<section class="center"><div class="panel">
  <div class="kicker">NLOCDOMAIN ACCOUNT</div>
  <div class="big" style="font-size:32px">登录<span> nlocdomain</span></div>
  <p class="lede">本站不设独立密码，统一使用 Noxc 账号登录。首次登录会自动开通 nlocdomain 账号，授权只读取用户资料与域名列表。</p>
  ${opts.loginError ? `<div class="msg err">${ESC(opts.loginError)}</div>` : ''}
  <a class="btn pri" href="/auth/noxc">使用 Noxc 账号登录 →</a>
  <a class="btn" href="https://noxc.uk/" target="_blank" rel="noopener">返回 Noxc 主站</a>
  <div class="hint" style="margin-top:18px">授权范围：user:read、domains:read（只读）。Noxc 不会下发密码或改域名的权限。</div>
</div></section>`;
}

function setupBody(reason: string) {
  return `<section class="center"><div class="panel">
  <div class="kicker">SETUP REQUIRED</div>
  <div class="big" style="font-size:30px">${ESC(reason)}</div>
  <p class="lede">在部署平台的环境变量里填 SUPABASE_URL 与 SUPABASE_SERVICE_ROLE_KEY，然后到「站点设置」填 NOXC_CLIENT_ID / NOXC_CLIENT_SECRET（在 Noxc 的 API 控制台申请接入后获得）。</p>
  <div class="notice">回调地址固定为 SITE_ORIGIN + /auth/noxc/callback，登记应用时须与之一致。</div>
</div></section>`;
}

function consoleBody() {
  return `<div id="vDashboard">
  <h1 class="h1" id="hi">仪表盘</h1><p class="sub" id="hiSub">nloc.im 资源概览</p>
  <div class="grid">
    <div class="stat b"><div class="lab">域名总数</div><div class="num" id="stDomains">0</div><div class="desc">名下全部域名</div><div class="ico">🌐</div></div>
    <div class="stat"><div class="lab">解析记录</div><div class="num" id="stRecords">0</div><div class="desc">全部 DNS 记录</div><div class="ico" style="background:rgba(34,197,94,.14)">📄</div></div>
    <div class="stat"><div class="lab">已转移域名</div><div class="num" id="stTransferred">0</div><div class="desc">来自 Noxc</div><div class="ico" style="background:rgba(168,85,247,.14)">⇄</div></div>
    <div class="stat"><div class="lab">记录类型</div><div class="num" id="stTypes">12</div><div class="desc">Spaceship 清单</div><div class="ico" style="background:rgba(245,158,11,.14)">⚙</div></div>
  </div>
  <div class="card"><h2>快速开始</h2><div class="row">
    <button class="btn pri" data-go="domains">注册子域名</button>
    <button class="btn" data-go="transfer">从 Noxc 转移</button>
    <a class="btn" href="/api/whois?domain=example.${'nloc.im'}" target="_blank" rel="noopener">WHOIS 示例 ↗</a>
  </div><p class="hint" style="margin-top:12px">权威 DNS 由 Spaceship 提供；记录类型按 Spaceship 后台清单，共 12 种。</p></div>
</div>
<div id="vDomains" class="hide">
  <h1 class="h1">域名</h1><p class="sub">注册与管理 .nloc.im 子域名</p>
  <div class="card"><h2>注册子域名</h2><div class="row">
    <input class="f" id="regLabel" placeholder="前缀，例如 myblog" style="flex:1;min-width:160px" maxlength="63">
    <span class="hint">.nloc.im</span><button class="btn pri" id="btnReg">注册</button>
  </div><div class="msg" id="regMsg"></div></div>
  <div class="card"><h2>域名列表</h2><div style="overflow-x:auto"><table><thead><tr><th>域名</th><th>状态</th><th>来源</th><th>注册时间</th><th>操作</th></tr></thead><tbody id="domainRows"></tbody></table></div><div class="empty hide" id="domainEmpty">暂无域名，先注册一个吧</div></div>
</div>
<div id="vRecords" class="hide">
  <h1 class="h1">解析记录</h1><p class="sub">先选域名，再添加或删除记录</p>
  <div class="card"><div class="row"><select class="f" id="recDomain" style="min-width:220px"></select><span class="hint" id="recCount"></span></div></div>
  <div class="split"><div class="card"><h2>记录列表</h2><div style="overflow-x:auto"><table><thead><tr><th>类型</th><th>名称</th><th>值</th><th>TTL</th><th></th></tr></thead><tbody id="recRows"></tbody></table></div><div class="empty hide" id="recEmpty">该域名暂无记录</div></div>
  <div class="card"><h2>添加记录</h2><div class="row" style="flex-direction:column;align-items:stretch;gap:10px">
    <select class="f" id="recType"></select><input class="f" id="recName" placeholder="名称，@ 表示根" value="@">
    <input class="f" id="recValue" placeholder="记录值"><select class="f" id="recTtl"></select>
    <button class="btn pri" id="btnRec">添加记录</button><div class="msg" id="recMsg"></div>
  </div></div></div>
</div>
<div id="vTransfer" class="hide">
  <h1 class="h1">域名转移</h1><p class="sub">把 Noxc 名下的 .nloc.im 域名转移到 nlocdomain</p>
  <div class="card"><h2>转移条件</h2><p class="hint">需要登录 nlocdomain 账号（使用 Noxc 账号登录）。本站会通过 Noxc OAuth 的只读接口核验该域名确实属于当前账号，核验通过即可转入。转移完成后请回 Noxc 控制台释放原域名。</p>
  <div class="row" style="margin-top:16px"><input class="f" id="trFqdn" placeholder="例如 myblog.nloc.im" style="flex:1;min-width:200px"><button class="btn" id="btnPreview">检查可转移性</button><button class="btn pri" id="btnTransfer">确认转移</button></div><div class="msg" id="trMsg"></div></div>
</div>
<div id="vSettings" class="hide">
  <h1 class="h1">站点设置</h1><p class="sub">互联配置（仅管理员可见）</p>
  <div class="card"><h2>Noxc OAuth 与站点地址</h2><div class="row" style="flex-direction:column;align-items:stretch;gap:10px;max-width:460px">
    <label class="hint">Noxc 授权服务器<input class="f" id="setNoxcOrigin" placeholder="https://noxc.uk"></label>
    <label class="hint">本站地址<input class="f" id="setSiteOrigin" placeholder="https://nloc.im"></label>
    <label class="hint">client_id<input class="f" id="setClientId" placeholder="在 Noxc API 控制台申请"></label>
    <label class="hint">client_secret<input class="f" id="setClientSecret" placeholder="留空保持原值，填 clear 清空"></label>
    <button class="btn pri" id="btnSaveSet">保存配置</button><div class="msg" id="setMsg"></div>
  </div></div>
</div>`;
}

const JS = String.raw`
(function(){
  var $ = function(s){return document.querySelector(s)};
  var $$ = function(s){return [].slice.call(document.querySelectorAll(s))};
  var api = function(p,o){return fetch(p,Object.assign({headers:{'content-type':'application/json'}},o||{})).then(function(r){return r.json()})};
  var post = function(p,b){return api(p,{method:'POST',body:JSON.stringify(b||{})})};
  var del = function(p){return api(p,{method:'DELETE'})};
  var domains = [], cfg = null, me = null;
  var TITLES = {dashboard:'仪表盘',domains:'域名',records:'解析记录',transfer:'域名转移',settings:'站点设置'};
  function view(v){
    $$('#vDashboard,#vDomains,#vRecords,#vTransfer,#vSettings').forEach(function(e){e.classList.add('hide')});
    var el = $('#v'+v.charAt(0).toUpperCase()+v.slice(1)); if(el) el.classList.remove('hide');
    $('#topTtl').textContent = TITLES[v]||'仪表盘';
    $$('.navitem[data-view]').forEach(function(b){b.classList.toggle('on',b.dataset.view===v)});
    $('#side').classList.remove('open');
    if(v==='domains') renderDomains();
    if(v==='records') fillDomainSelect();
    if(v==='settings') loadSettings();
    if(v==='transfer' && window.__trFqdn){$('#trFqdn').value=window.__trFqdn; preview()}
    if(history.replaceState) history.replaceState(null,'','#!( '+v+' )'.replace('!( ','').replace(' )',''));
  }
  $$('[data-view]').forEach(function(b){b.addEventListener('click',function(){view(b.dataset.view)})});
  $$('[data-go]').forEach(function(b){b.addEventListener('click',function(){view(b.dataset.go)})});
  if($('#hamb')) $('#hamb').addEventListener('click',function(){$('#side').classList.toggle('open')});
  if($('#q')) $('#q').addEventListener('input',function(){
    var q=this.value.trim().toLowerCase();
    $$('#domainRows tr').forEach(function(r){r.style.display=!q||r.textContent.toLowerCase().indexOf(q)>=0?'':'none'});
  });
  function msg(sel,text,bad){var e=$(sel);e.textContent=text||'';e.className='msg '+(text?(bad?'err':'ok'):'')}
  function fmt(t){try{return new Date(Number(t)).toLocaleDateString('zh-CN')}catch(e){return '-'}}
  function loadCfg(){return api('/api/config').then(function(r){cfg=r;
    if($('#stTypes')) $('#stTypes').textContent=(r.recordTypes||[]).length;
    var t=$('#recType'),c=$('#recTtl');
    if(t) t.innerHTML=(r.recordTypes||[]).map(function(x){return '<option>'+x+'</option>'}).join('');
    if(c) c.innerHTML=(r.ttlChoices||[]).map(function(x){return '<option value="'+x+'"'+(x===3600?' selected':'')+'>'+x+' 秒</option>'}).join('');
  })}
  function loadMe(){return api('/api/me').then(function(r){me=r.user||null;
    if(me&&$('#hi')) $('#hi').textContent=(me.name||'你好')+'，欢迎来到 nlocdomain 控制台';
  })}
  function renderDomains(){
    var tb=$('#domainRows'); if(!tb) return;
    tb.innerHTML=domains.map(function(d){return '<tr><td><b>'+ESC(d.fqdn)+'</b></td><td><span class="badge ok"><span class="dot"></span>'+ESC(d.status)+'</span></td>'+
      '<td><span class="badge'+(d.source==='noxc'?' noxc':'')+'">'+(d.source==='noxc'?'Noxc 转移':'本站注册')+'</span></td><td>'+fmt(d.created_at)+'</td>'+
      '<td><button class="btn sm" data-rec="'+ESC(d.fqdn)+'">记录</button> <button class="btn sm danger" data-del="'+ESC(d.fqdn)+'">释放</button></td></tr>'}).join('');
    $('#domainEmpty').classList.toggle('hide',domains.length>0);
    $$('[data-rec]').forEach(function(b){b.addEventListener('click',function(){view('records');$('#recDomain').value=b.dataset.rec;loadRecords()})});
    $$('[data-del]').forEach(function(b){b.addEventListener('click',function(){
      if(!confirm('释放 '+b.dataset.del+'？该操作不可撤销')) return;
      del('/api/domains/'+encodeURIComponent(b.dataset.del)).then(function(r){refresh();msg('#regMsg',r.success?'已释放':' '+r.error,!r.success)});
    })});
    $('#stDomains').textContent=domains.length;
    var tr=domains.filter(function(d){return d.source==='noxc'}).length;
    if($('#stTransferred')) $('#stTransferred').textContent=tr;
    if($('#recDomain')) $('#recDomain').innerHTML=domains.map(function(d){return '<option value="'+ESC(d.fqdn)+'">'+ESC(d.fqdn)+'</option>'}).join('');
  }
  function refresh(){return api('/api/domains').then(function(r){domains=r.domains||[];renderDomains();
    var fq=$('#recDomain')?$('#recDomain').value:'';
    if(fq) return loadRecords();
  })}
  function loadRecords(){
    var fq=$('#recDomain')?$('#recDomain').value:''; if(!fq){$('#recRows').innerHTML='';return}
    return api('/api/domains/'+encodeURIComponent(fq)+'/records').then(function(r){
      var rows=r.records||[];
      $('#recRows').innerHTML=rows.map(function(x){return '<tr><td><span class="badge">'+ESC(x.type)+'</span></td><td>'+ESC(x.name)+'</td><td style="word-break:break-all">'+ESC(x.value)+'</td><td>'+ESC(x.ttl)+'</td>'+
        '<td><button class="btn sm danger" data-rm="'+x.id+'">删除</button></td></tr>'}).join('');
      $('#recEmpty').classList.toggle('hide',rows.length>0);
      $('#recCount').textContent='共 '+rows.length+' 条记录';
      $('#stRecords').textContent=rows.length;
      $$('[data-rm]').forEach(function(b){b.addEventListener('click',function(){
        del('/api/domains/'+encodeURIComponent(fq)+'/records/'+b.dataset.rm).then(loadRecords);
      })});
    });
  }
  if($('#btnReg')) $('#btnReg').addEventListener('click',function(){
    post('/api/domains',{label:$('#regLabel').value.trim()}).then(function(r){
      msg('#regMsg',r.success?'已注册 '+r.domain:r.error,!r.success);
      if(r.success){$('#regLabel').value='';refresh()}
    });
  });
  if($('#recDomain')) $('#recDomain').addEventListener('change',loadRecords);
  if($('#btnRec')) $('#btnRec').addEventListener('click',function(){
    var fq=$('#recDomain').value; if(!fq){msg('#recMsg','请先选择域名',true);return}
    post('/api/domains/'+encodeURIComponent(fq)+'/records',{type:$('#recType').value,name:$('#recName').value||'@',value:$('#recValue').value,ttl:Number($('#recTtl').value)})
      .then(function(r){msg('#recMsg',r.success?'已添加 '+r.added:r.error,!r.success);if(r.success){$('#recValue').value='';loadRecords()}});
  });
  function preview(){
    var fq=$('#trFqdn').value.trim().toLowerCase();
    if(!fq){msg('#trMsg','请填写要转移的域名',true);return Promise.resolve(null)}
    return api('/api/transfer/preview?fqdn='+encodeURIComponent(fq)).then(function(r){
      msg('#trMsg',r.eligible?('可转移：'+r.fqdn+'（Noxc 账号 '+r.noxcAccount+'）'):r.reason,!r.eligible);
      return r;
    });
  }
  if($('#btnPreview')) $('#btnPreview').addEventListener('click',preview);
  if($('#btnTransfer')) $('#btnTransfer').addEventListener('click',function(){
    preview().then(function(p){
      if(!p||!p.eligible) return;
      post('/api/transfer',{fqdn:$('#trFqdn').value.trim().toLowerCase()}).then(function(r){
        msg('#trMsg',r.success?('转移成功：'+r.transferred+'。'+r.note):r.error,!r.success);
        if(r.success) refresh();
      });
    });
  });
  function loadSettings(){return api('/api/admin/settings').then(function(r){
    if(!r.success){msg('#setMsg',r.error,true);return}
    var s=r.settings;$('#setNoxcOrigin').value=s.noxc_origin||'';$('#setSiteOrigin').value=s.site_origin||'';
    $('#setClientId').value=s.noxc_client_id||'';$('#setClientSecret').value='';
  })}
  if($('#btnSaveSet')) $('#btnSaveSet').addEventListener('click',function(){
    var b={noxc_origin:$('#setNoxcOrigin').value.trim(),site_origin:$('#setSiteOrigin').value.trim(),noxc_client_id:$('#setClientId').value.trim()};
    if($('#setClientSecret').value.trim()) b.noxc_client_secret=$('#setClientSecret').value.trim();
    post('/api/admin/settings',b).then(function(r){msg('#setMsg',r.success?'已保存':r.error,!r.success)});
  });
  Promise.all([loadCfg(),loadMe(),refresh()]).catch(function(){});
  view(window.__view||'dashboard');
})();
`;

export function pageHtml(opts: any): string {
  const view = opts.view || 'home';
  let body: string;
  let boot = '';
  if (view === 'console') { body = shell(consoleBody(), { ...opts, view: 'console' }); boot = `<script>window.__view='${view}';</script>` + '<' + 'script>' + JS + '</' + 'script>'; }
  else if (view === 'transfer') {
    body = shell(consoleBody(), { ...opts, view: 'transfer' });
    boot = `<script>window.__view='transfer';window.__trFqdn=${JSON.stringify(String(opts.fqdn || ''))};</script>` + '<' + 'script>' + JS + '</' + 'script>';
  }
  else if (view === 'login') body = loginBody(opts);
  else if (view === 'setup') body = setupBody(String(opts.setupReason || '尚未配置'));
  else body = homeBody(opts);
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0b0d10"><title>${view==='home'?'nloc.im · nlocdomain':'nlocdomain · '+escTitle(view)}</title>
<link rel="icon" href="https://noxc.uk/favicon.ico">
<style>${CSS}</style></head><body>${body}${boot}</body></html>`;
}
function escTitle(s: string) { return ESC(s); }
