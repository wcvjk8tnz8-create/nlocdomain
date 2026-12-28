export const CSS = String.raw`/* Netloc · HiDNS Manager 风格深色控制台 */
:root{
  --bg:#0b0d10;--side:#141619;--card:#17191d;--card2:#1d2025;--card3:#22262c;
  --line:#2a2e35;--line2:#22262c;--ink:#f2f4f7;--body:#c7ccd5;--muted:#8b929e;
  --blue:#3b82f6;--blue2:#2563eb;--blueSoft:rgba(59,130,246,.12);
  --green:#22c55e;--amber:#f59e0b;--red:#ef4444;--purple:#a855f7;--r:10px;
  --mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}button,input,select,textarea{font:inherit}button{cursor:pointer}
::-webkit-scrollbar{width:8px;height:8px}::-webkit-scrollbar-thumb{background:#333941;border-radius:8px}
/* 布局 */
.shell{display:flex;min-height:100vh}
.side{width:230px;flex:0 0 230px;background:var(--side);border-right:1px solid var(--line);display:flex;flex-direction:column;padding:14px 12px;position:sticky;top:0;height:100vh;overflow-y:auto;z-index:30}
.brand{display:flex;align-items:center;gap:10px;padding:6px 10px 16px;font-weight:700;font-size:17px;letter-spacing:-.02em}
.brand i{display:inline-flex;width:30px;height:30px;border-radius:9px;background:linear-gradient(135deg,var(--blue),var(--blue2));align-items:center;justify-content:center;font-style:normal;font-size:14px;color:#fff;font-weight:800}
.brand small{display:block;font:500 9.5px/1.4 var(--mono);letter-spacing:.16em;color:var(--muted);margin-top:1px}
.gtitle{font:600 10.5px/1.4 var(--mono);letter-spacing:.14em;color:var(--muted);padding:16px 12px 6px;text-transform:uppercase}
.navitem{display:flex;align-items:center;gap:10px;min-height:40px;padding:0 12px;border-radius:8px;color:var(--body);font-size:13.5px;border:0;background:none;width:100%;text-align:left;margin-bottom:2px}
.navitem:hover{background:var(--card2);color:#fff}
.navitem.on{background:var(--blue);color:#fff;font-weight:600;box-shadow:0 4px 14px rgba(59,130,246,.28)}
.navitem svg{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8}
.navitem .n{margin-left:auto;font:600 11px/1 var(--mono);opacity:.75}
.side-foot{margin-top:auto;padding:14px 12px 4px;font-size:11px;color:var(--muted);line-height:1.9;border-top:1px solid var(--line)}
.side-foot b{color:var(--body);font-weight:600}
/* 顶栏 */
.top{height:60px;border-bottom:1px solid var(--line);display:flex;align-items:center;gap:14px;padding:0 22px;background:var(--bg);position:sticky;top:0;z-index:20}
.hamb{display:none;background:none;border:0;color:var(--ink);font-size:20px;min-height:44px;min-width:44px}
.crumb{font-weight:600;font-size:14px;white-space:nowrap}
.crumb span{color:var(--muted);font-weight:400;margin:0 6px}
.search{margin:0 auto;width:min(400px,42vw);display:flex;align-items:center;gap:8px;background:var(--card);border:1px solid var(--line);border-radius:8px;padding:0 12px;height:36px;color:var(--muted)}
.search input{flex:1;min-width:0;background:none;border:0;outline:0;color:var(--ink);font-size:13px}
.top-icons{display:flex;align-items:center;gap:12px;font-size:12px;color:var(--muted)}
.top-icons .ibtn{width:34px;height:34px;border-radius:8px;background:var(--card);border:1px solid var(--line);color:var(--body);display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px}
.lang{display:flex;gap:2px;border:1px solid var(--line);border-radius:8px;padding:3px}
.lang button{font:600 11.5px/1 var(--mono);color:var(--muted);padding:0 9px;border:0;border-radius:6px;background:none;min-height:30px;min-width:38px}
.lang button.on{background:var(--card3);color:var(--ink)}
.avatar{width:30px;height:30px;border-radius:50%;background:#253247;color:#a8c7fa;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:12px}
/* 内容 */
.main{flex:1;min-width:0;padding:24px clamp(16px,3vw,34px) 48px}
.h1{font-size:23px;font-weight:700;letter-spacing:-.02em;margin:0 0 4px}
.sub{color:var(--muted);font-size:13px;margin:0 0 22px}
.grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.grid2c{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}
.stat{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:18px;position:relative;overflow:hidden;min-height:124px}
.stat.b{background:linear-gradient(135deg,#3b82f6,#2563eb);border-color:transparent}
.stat .lab{font-size:12.5px;color:var(--muted)}.stat.b .lab{color:rgba(255,255,255,.85)}
.stat .num{font-size:30px;font-weight:700;letter-spacing:-.03em;margin-top:10px;font-family:var(--mono)}
.stat .desc{font-size:11.5px;color:var(--muted);margin-top:8px}.stat.b .desc{color:rgba(255,255,255,.85)}
.stat .ico{position:absolute;right:15px;top:15px;width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.1);font-size:17px}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:20px;margin-top:18px}
.card:first-child{margin-top:0}
.card h2{font-size:14.5px;font-weight:700;margin:0 0 14px;display:flex;align-items:center;gap:8px}
.card h2 .tag{font:600 10.5px/1 var(--mono);letter-spacing:.1em;color:var(--blue);background:var(--blueSoft);border-radius:5px;padding:4px 7px}
.cardhead{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px}
.cardhead h2{margin:0}
.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:38px;padding:0 15px;border-radius:8px;border:1px solid var(--line);background:var(--card2);color:var(--ink);font-size:13px;font-weight:600}
.btn:hover{border-color:var(--blue);background:var(--card3)}
.btn.pri{background:var(--blue);border-color:var(--blue);color:#fff}.btn.pri:hover{background:var(--blue2)}
.btn.sm{min-height:32px;padding:0 11px;font-size:12px}
.btn.danger{color:#fca5a5}.btn.danger:hover{border-color:var(--red)}
.btn:disabled{opacity:.5;cursor:not-allowed}
input.f,select.f,textarea.f{height:38px;background:var(--bg);border:1px solid var(--line);border-radius:8px;color:var(--ink);padding:0 12px;outline:0;min-width:0}
textarea.f{height:auto;padding:10px 12px;resize:vertical}
input.f:focus,select.f:focus,textarea.f:focus{border-color:var(--blue)}
label.f{display:flex;flex-direction:column;gap:6px;font-size:12px;color:var(--muted)}
label.f .f{width:100%}
table{width:100%;border-collapse:collapse;font-size:13px}
th{text-align:left;color:var(--muted);font:600 11.5px/1.4 var(--mono);letter-spacing:.06em;padding:10px 12px;border-bottom:1px solid var(--line);white-space:nowrap}
td{padding:12px;border-bottom:1px solid var(--line2);color:var(--body)}
tr:last-child td{border-bottom:0}tbody tr:hover td{background:rgba(255,255,255,.018)}
.mono{font-family:var(--mono)}
.badge{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:3px 10px;font-size:11.5px;font-weight:600;background:#1e2a3d;color:#a8c7fa}
.badge.ok{background:#153524;color:#86efac}.badge.warn{background:#3a2c14;color:#fcd34d}
.badge.noxc{background:#2c1f3d;color:#d8b4fe}.badge.gray{background:#252a31;color:var(--muted)}
.dot{width:7px;height:7px;border-radius:50%;background:var(--green);display:inline-block}
.empty{color:var(--muted);font-size:13px;padding:28px 12px;text-align:center}
.hint{font-size:12px;color:var(--muted);line-height:1.85}
.msg{margin-top:12px;font-size:12.5px;min-height:18px;line-height:1.7}
.msg.err{color:#fca5a5}.msg.ok{color:#86efac}
.split{display:grid;grid-template-columns:1fr 360px;gap:16px;margin-top:0;align-items:start}
.split>.card{margin-top:0}
.hide{display:none!important}
.alert{border-left:3px solid var(--blue);background:var(--blueSoft);padding:14px 16px;border-radius:0 8px 8px 0;font-size:12.5px;line-height:1.9;color:var(--body)}
.alert.warn{border-color:var(--amber);background:rgba(245,158,11,.08)}
.alert.ok{border-color:var(--green);background:rgba(34,197,94,.08)}
.alert b{color:var(--ink)}
/* 抽屉 */
.mask{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:50;opacity:0;pointer-events:none;transition:opacity .2s}
.mask.on{opacity:1;pointer-events:auto}
.drawer{position:fixed;right:0;top:0;bottom:0;width:min(440px,100%);background:var(--side);border-left:1px solid var(--line);z-index:51;transform:translateX(100%);transition:transform .24s cubic-bezier(.22,1,.36,1);display:flex;flex-direction:column}
.drawer.on{transform:none}
.dhead{display:flex;align-items:center;gap:12px;padding:16px 20px;border-bottom:1px solid var(--line)}
.dhead h3{font-size:15px;font-weight:700;margin:0;flex:1;word-break:break-all;font-family:var(--mono)}
.x{width:36px;height:36px;min-height:44px;min-width:44px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--body);font-size:18px}
.dbody{flex:1;overflow-y:auto;padding:18px 20px 30px}
.tabs2{display:flex;gap:4px;border-bottom:1px solid var(--line);padding:0 20px;flex-wrap:wrap}
.tabs2 button{border:0;background:none;color:var(--muted);font-size:12.5px;font-weight:600;padding:12px 10px;border-bottom:2px solid transparent;min-height:44px}
.tabs2 button.on{color:var(--blue);border-color:var(--blue)}
.kv{display:flex;justify-content:space-between;gap:14px;padding:10px 0;border-bottom:1px solid var(--line2);font-size:12.5px}
.kv span{color:var(--muted)}.kv b{font-weight:600;font-family:var(--mono);word-break:break-all;text-align:right}
/* 特性卡 / 落地页 */
.lp-top{height:64px;border-bottom:1px solid var(--line);display:flex;align-items:center;gap:22px;padding:0 clamp(18px,5vw,60px);position:sticky;top:0;background:rgba(11,13,16,.88);backdrop-filter:blur(14px);z-index:20}
.lp-nav{display:flex;gap:22px;margin-left:auto;font-size:13.5px;font-weight:600;color:var(--body);flex-wrap:wrap}
.lp-nav a:hover,.lp-nav a.on{color:var(--blue)}
.wrap{width:min(100% - 40px,1080px);margin-inline:auto}
.hero{padding:clamp(60px,9vw,120px) 0 clamp(48px,7vw,84px);text-align:center;position:relative}
.hero:before{content:"";position:absolute;inset:auto 0 0;height:520px;background:radial-gradient(700px 320px at 50% 0,rgba(59,130,246,.16),transparent 70%);pointer-events:none}
.kicker{font:600 11.5px/1.4 var(--mono);letter-spacing:.22em;color:var(--blue);text-transform:uppercase}
.big{font:800 clamp(48px,10vw,108px)/1.05 var(--mono);letter-spacing:-.055em;margin:20px 0 0}
.big span{color:var(--blue)}
.lede{max-width:680px;margin:18px auto 0;font-size:15px;line-height:1.9;color:var(--body)}
.pills{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:22px}
.pill{border:1px solid var(--line);border-radius:999px;padding:6px 15px;font-size:12px;color:var(--muted);background:var(--card)}
.pill b{color:var(--ink)}
.checker{width:min(100%,720px);margin:34px auto 0;display:flex;background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.35)}
.checker input{flex:1;min-width:0;height:58px;border:0;outline:0;background:transparent;color:var(--ink);font:600 17px/1 var(--mono);padding:0 20px}
.checker .sfx{display:flex;align-items:center;padding:0 16px;border-left:1px solid var(--line);font:600 15px/1 var(--mono);color:var(--blue);white-space:nowrap}
.checker button{border:0;background:var(--blue);color:#fff;font-weight:700;padding:0 clamp(18px,3vw,36px);font-size:14px}
.checker button:hover{background:var(--blue2)}
.checkout{margin-top:14px;font-size:12.5px;color:var(--muted);min-height:20px}
.feat{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:22px;min-height:170px}
.feat .fi{width:40px;height:40px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:var(--blueSoft);font-size:19px;margin-bottom:14px}
.feat h3{font-size:14.5px;font-weight:700;margin:0 0 8px}
.feat p{font-size:12.5px;line-height:1.85;color:var(--muted);margin:0}
.sec{padding:clamp(46px,7vw,80px) 0;border-top:1px solid var(--line)}
.sec h2{font-size:clamp(20px,3vw,30px);font-weight:700;letter-spacing:-.025em;margin:8px 0 10px}
.sec .sdesc{color:var(--muted);font-size:13.5px;margin:0 0 28px;line-height:1.8}
.metrics{display:grid;grid-template-columns:repeat(4,1fr);border:1px solid var(--line);border-radius:12px;overflow:hidden}
.metric{padding:22px;border-right:1px solid var(--line);background:var(--card)}
.metric:last-child{border-right:0}
.metric small{display:block;font:600 10.5px/1.4 var(--mono);letter-spacing:.14em;color:var(--muted);text-transform:uppercase}
.metric b{display:block;font:700 26px/1.3 var(--mono);margin-top:8px}
.lp-foot{border-top:1px solid var(--line);padding:44px 0 50px}
.lp-foot .row{justify-content:center;gap:24px;font-size:13px;color:var(--body)}
.lp-foot a:hover{color:var(--blue)}
.roots{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:22px}
.roots span{font:500 11.5px/1 var(--mono);color:var(--muted);border:1px solid var(--line);border-radius:999px;padding:7px 14px}
.roots span.cur{border-color:var(--blue);color:var(--blue);font-weight:700}
.copyright{text-align:center;margin-top:24px;font:500 11px/1.8 var(--mono);color:var(--muted)}
/* 登录 / 向导 */
.center{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:radial-gradient(900px 500px at 50% -10%,rgba(59,130,246,.14),transparent 65%)}
.panel{width:min(100%,560px);background:var(--card);border:1px solid var(--line);border-radius:16px;padding:30px}
.panel.narrow{width:min(100%,440px)}
.panel .big{font-size:38px;margin:12px 0 0}
.panel .lede{font-size:13.5px;margin:14px 0 22px}
.panel .btn{width:100%;min-height:46px;margin-top:8px}
.steps{display:flex;gap:8px;margin:0 0 20px;flex-wrap:wrap}
.step{flex:1;min-width:110px;border:1px solid var(--line);border-radius:8px;padding:10px 12px;font-size:11.5px;color:var(--muted)}
.step.on{border-color:var(--blue);background:var(--blueSoft);color:var(--ink)}
.step b{display:block;font:600 11px/1.6 var(--mono);letter-spacing:.1em;color:var(--blue);margin-bottom:2px}
@media(max-width:1000px){.grid4{grid-template-columns:repeat(2,1fr)}.metrics{grid-template-columns:repeat(2,1fr)}.metric:nth-child(2){border-right:0}.metric:nth-child(-n+2){border-bottom:1px solid var(--line)}}
@media(max-width:900px){.grid3{grid-template-columns:repeat(2,1fr)}.split{grid-template-columns:1fr}}
@media(max-width:700px){
 .side{position:fixed;left:0;top:0;height:100vh;transform:translateX(-100%);transition:transform .22s}.side.open{transform:none}
 .hamb{display:block}.search{display:none}.grid4,.grid3,.grid2c{grid-template-columns:1fr 1fr}
 .main{padding:18px 14px 40px}.top{padding:0 14px}.lp-nav{display:none}
 .wrap{width:min(100% - 30px,1080px)}.metrics{grid-template-columns:1fr 1fr}
 .checker{flex-wrap:wrap}.checker input{width:100%;flex:1 0 100%;height:52px;border-bottom:1px solid var(--line)}.checker .sfx{height:46px;border-left:0}.checker button{height:46px;flex:1}
 .drawer{width:100%}
}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
body.light{--bg:#f6f8fb;--side:#fff;--card:#fff;--card2:#f1f4f9;--card3:#e9eef6;--line:#e2e8f0;--line2:#eef2f7;--ink:#111827;--body:#475569;--muted:#7b8798}
body.light .side-foot,body.light .search{background:transparent}
`;
