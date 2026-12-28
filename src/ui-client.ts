export const JS = String.raw`
(function(){
 var $=function(s){return document.querySelector(s)}, $$=function(s){return [].slice.call(document.querySelectorAll(s))};
 var api=function(p,o){return fetch(p,Object.assign({headers:{'content-type':'application/json'}},o||{})).then(function(r){return r.json().catch(function(){return {}})})};
 var post=function(p,b){return api(p,{method:'POST',body:JSON.stringify(b||{})})};
 var del=function(p){return api(p,{method:'DELETE'})};
 var E=function(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')};
 var domains=[],cfg=null,me=null,curDrawer='';
 var T={dashboard:'仪表盘',domains:'域名',records:'解析记录',transfer:'域名转移',whois:'WHOIS',settings:'站点设置'};
 var TEN={dashboard:'Dashboard',domains:'Domains',records:'DNS records',transfer:'Transfer',whois:'WHOIS',settings:'Settings'};
 var en=function(){try{return localStorage.getItem('nloc_lang')==='en'}catch(e){return false}};
 function applyLang(){
  var isEn=en();
  $$('[data-en]').forEach(function(e){if(!e.getAttribute('data-zh'))e.setAttribute('data-zh',e.textContent);e.textContent=isEn?e.getAttribute('data-en'):e.getAttribute('data-zh')});
  $$('[data-en-ph]').forEach(function(e){if(!e.getAttribute('data-zh-ph'))e.setAttribute('data-zh-ph',e.getAttribute('placeholder')||'');e.setAttribute('placeholder',isEn?e.getAttribute('data-en-ph'):e.getAttribute('data-zh-ph'))});
  $$('.lang button').forEach(function(b){b.classList.toggle('on',b.dataset.lang===(isEn?'en':'zh'))});
  if($('#topTtl'))$('#topTtl').textContent=isEn?(TEN[window.__view]||'Dashboard'):(T[window.__view]||'仪表盘');
  document.documentElement.lang=isEn?'en':'zh-CN';
 }
 $$('.lang button').forEach(function(b){b.addEventListener('click',function(){try{localStorage.setItem('nloc_lang',b.dataset.lang)}catch(e){};applyLang()})});
 function applyTheme(){var l;try{l=localStorage.getItem('nloc_theme')}catch(e){};document.body.classList.toggle('light',l==='light')}
 if($('#themeBtn'))$('#themeBtn').addEventListener('click',function(){var l=document.body.classList.toggle('light');try{localStorage.setItem('nloc_theme',l?'light':'dark')}catch(e){}});
 applyTheme();applyLang();
 function msg(s,t,bad){var e=$(s);if(!e)return;e.textContent=t||'';e.className='msg '+(t?(bad?'err':'ok'):'')}
 function fmt(t){try{return new Date(Number(t)).toLocaleDateString('zh-CN')}catch(e){return '-'}}
 function badge(s){var cls=s==='active'||s==='approved'?'ok':s==='pending'?'warn':'gray';return '<span class="badge '+cls+'"><span class="dot"></span>'+E(s)+'</span>'}
 function origin(){return location.origin}

 /* ── 落地页查名 ── */
 if($('#lpCheck'))$('#lpCheck').addEventListener('click',function(){
  var l=$('#lpLabel').value.trim().toLowerCase().replace(/\.nloc\.im$/,'');
  if(!l){msg('#lpOut','请填写前缀',true);return}
  api('/api/whois?domain='+encodeURIComponent(l+'.nloc.im')).then(function(r){
   var out=$('#lpOut');
   if(r.error){out.textContent=r.error;out.style.color='#fca5a5';return}
   out.style.color=r.available?'#86efac':'#fcd34d';
   out.textContent=(en()?'':'')+(r.available?(en()?l+'.nloc.im is available — sign in to register':l+'.nloc.im 可以注册 —— 登录后前往控制台'):(en()?l+'.nloc.im is already registered':'该域名已被注册'))+'';
  });
 });
 if($('#lpLabel'))$('#lpLabel').addEventListener('keydown',function(e){if(e.key==='Enter')$('#lpCheck').click()});

 /* 配置在 Noxc 后台「站点设置 → Netloc 互联」完成，本站无 /api/setup 写入口。 */
 /* ── 控制台 ── */
 function view(v){
  var valid=['dashboard','domains','records','transfer','whois','settings'];
  if(valid.indexOf(v)<0)v='dashboard';
  window.__view=v;
  $$('#vDashboard,#vDomains,#vRecords,#vTransfer,#vWhois,#vSettings').forEach(function(e){e.classList.add('hide')});
  var el=$('#v'+v.charAt(0).toUpperCase()+v.slice(1));if(el)el.classList.remove('hide');
  $$('.navitem[data-view]').forEach(function(b){b.classList.toggle('on',b.dataset.view===v)});
  $('#side').classList.remove('open');
  if($('#topTtl'))$('#topTtl').textContent=en()?(TEN[v]||'Dashboard'):(T[v]||'仪表盘');
  if($('#topTtl'))$('#topTtl').setAttribute('data-en',TEN[v]||'Dashboard');
  if(v==='domains')renderDomains();
  if(v==='records')fillDomainSelect();
  if(v==='settings')loadSettings();
  if(v==='transfer'){
   loadCandidates().then(function(r){
    if(window.__trFqdn&&window.__autoTransfer)doTransfer([window.__trFqdn]);
    else if(window.__trFqdn)msg('#trMsg',en()?'Domain from Noxc: ':'来自 Noxc 的域名：'+window.__trFqdn,false);
   });
  }
  try{history.replaceState(null,'','#!( '+v+' )'.replace('!( ','').replace(' )',''))}catch(e){}
  applyLang();
 }
 $$('[data-view]').forEach(function(b){b.addEventListener('click',function(){view(b.dataset.view)})});
 $$('[data-go]').forEach(function(b){b.addEventListener('click',function(){view(b.dataset.go)})});
 if($('#hamb'))$('#hamb').addEventListener('click',function(){$('#side').classList.toggle('open')});
 if($('#q'))$('#q').addEventListener('input',function(){var q=this.value.trim().toLowerCase();
  $$('#domainRows tr').forEach(function(r){r.style.display=!q||r.textContent.toLowerCase().indexOf(q)>=0?'':'none'})});
 if($('#q'))$('#q').addEventListener('keydown',function(e){if(e.key==='Enter'&&this.value.trim()){view('domains');$('#q').value=''}});

 function loadCfg(){return api('/api/config').then(function(r){cfg=r;
  if($('#stTypes'))$('#stTypes').textContent=(r.recordTypes||[]).length;
  var t=$('#recType'),c=$('#recTtl');
  if(t)t.innerHTML=(r.recordTypes||[]).map(function(x){return '<option>'+x+'</option>'}).join('');
  if(c)c.innerHTML=(r.ttlChoices||[]).map(function(x){return '<option value="'+x+'"'+(x===3600?' selected':'')+'>'+x+' s</option>'}).join('');
 })}
 function loadMe(){return api('/api/me').then(function(r){me=r.user||null;
  if(me&&$('#hi')){$('#hi').setAttribute('data-en','Welcome, '+(me.name||'there'));$('#hi').textContent=(me.name||'你好')+'，欢迎回来';applyLang()}})}
 function renderDomains(){
  var tb=$('#domainRows');if(!tb)return;
  tb.innerHTML=domains.map(function(d){return '<tr><td><a class="mono" href="#" data-open="'+E(d.fqdn)+'" style="color:var(--ink);font-weight:600">'+E(d.fqdn)+'</a></td>'+
   '<td>'+badge(d.status)+'</td><td><span class="badge'+(d.source==='noxc'?' noxc':'')+'">'+(d.source==='noxc'?'Noxc 转移':(en()?'Registered here':'本站注册'))+'</span></td>'+
   '<td>'+fmt(d.created_at)+'</td><td>'+fmt(d.expires_at)+'</td>'+
   '<td><button class="btn sm" data-rec="'+E(d.fqdn)+'">记录</button> <button class="btn sm danger" data-del="'+E(d.fqdn)+'">释放</button></td></tr>'}).join('');
  $('#domainEmpty').classList.toggle('hide',domains.length>0);
  if($('#domCount'))$('#domCount').textContent=(en()?'':'共 ')+domains.length+(en()?' domains':' 个域名');
  $$('[data-open]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();openDrawer(a.dataset.open)})});
  $$('[data-rec]').forEach(function(b){b.addEventListener('click',function(){view('records');$('#recDomain').value=b.dataset.rec;loadRecords()})});
  $$('[data-del]').forEach(function(b){b.addEventListener('click',function(){
   if(!confirm((en()?'Release ':'释放 ')+b.dataset.del+'?'))return;
   fetch('/api/domains/'+encodeURIComponent(b.dataset.del),{method:'DELETE',headers:{'Origin':origin()}}).then(function(r){return r.json()}).then(function(r){refresh();msg('#regMsg',r.success?(en()?'Released':'已释放'):r.error,!r.success)})})});
  if($('#stDomains'))$('#stDomains').textContent=domains.length;
  var tr=domains.filter(function(d){return d.source==='noxc'}).length;
  if($('#stTransferred'))$('#stTransferred').textContent=tr;
  if($('#recentRows'))$('#recentRows').innerHTML=domains.slice(0,5).map(function(d){return '<tr><td class="mono">'+E(d.fqdn)+'</td><td>'+badge(d.status)+'</td><td>'+(d.source==='noxc'?'Noxc':'local')+'</td><td>'+fmt(d.created_at)+'</td></tr>'}).join('');
  if($('#recentEmpty'))$('#recentEmpty').classList.toggle('hide',domains.length>0);
  if($('#recDomain'))$('#recDomain').innerHTML=domains.map(function(d){return '<option value="'+E(d.fqdn)+'">'+E(d.fqdn)+'</option>'}).join('');
 }
 function refresh(){return api('/api/domains').then(function(r){domains=r.items||r.domains||[];renderDomains();
  var fq=$('#recDomain')?$('#recDomain').value:'';if(fq)return loadRecords();})}
 function fillDomainSelect(){if(!$('#recDomain'))return;if(!$('#recDomain').value&&domains.length)$('#recDomain').value=domains[0].fqdn;loadRecords()}
 function loadRecords(){
  var fq=$('#recDomain')?$('#recDomain').value:'';if(!fq){if($('#recRows'))$('#recRows').innerHTML='';return}
  return api('/api/domains/'+encodeURIComponent(fq)+'/records').then(function(r){
   var rows=r.records||[];
   if($('#recRows'))$('#recRows').innerHTML=rows.map(function(x){return '<tr><td><span class="badge">'+E(x.type)+'</span></td><td class="mono">'+E(x.name)+'</td>'+
    '<td class="mono" style="word-break:break-all">'+E(x.content||x.value||'')+'</td><td>'+E(x.ttl)+'</td><td><button class="btn sm danger" data-rm="'+x.id+'">×</button></td></tr>'}).join('');
   if($('#recEmpty'))$('#recEmpty').classList.toggle('hide',rows.length>0);
   if($('#recCount'))$('#recCount').textContent=(en()?'':'共 ')+rows.length+(en()?' records':' 条记录');
   if($('#stRecords'))$('#stRecords').textContent=rows.length;
   if(r.dnsNote)msg('#recMsg',r.dnsNote,true);
   $$('[data-rm]').forEach(function(b){b.addEventListener('click',function(){
    fetch('/api/domains/'+encodeURIComponent(fq)+'/records/'+b.dataset.rm,{method:'DELETE',headers:{'Origin':origin()}}).then(loadRecords)})});
  });
 }
 if($('#btnReg'))$('#btnReg').addEventListener('click',function(){
  post('/api/domains',{label:$('#regLabel').value.trim()}).then(function(r){
   msg('#regMsg',r.success?(en()?'Registered ':'已注册 ')+(r.fqdn||r.domain||''):(r.error||r.message||'注册失败'),!r.success);
   if(r.success){$('#regLabel').value='';refresh()}})});
 if($('#recDomain'))$('#recDomain').addEventListener('change',loadRecords);
 if($('#btnRec'))$('#btnRec').addEventListener('click',function(){
  var fq=$('#recDomain').value;if(!fq){msg('#recMsg',en()?'Choose a domain first':'请先选择域名',true);return}
  var p=$('#recPrio')?$('#recPrio').value.trim():'';
  post('/api/domains/'+encodeURIComponent(fq)+'/records',{type:$('#recType').value,name:$('#recName').value||'@',value:$('#recValue').value,ttl:Number($('#recTtl').value),priority:p?Number(p):null})
   .then(function(r){msg('#recMsg',r.success?((en()?'Added ':'已添加 ')+r.added+(r.dnsNote?' · '+r.dnsNote:'')):(r.error||'添加失败'),!r.success);
    if(r.success){$('#recValue').value='';$('#btnRec').disabled=true;setTimeout(function(){$('#btnRec').disabled=false},900);loadRecords()}})});
 /* ── 域名转移：登录后自动列 Noxc 名下域名，勾选即一键转移 ── */
 function loadCandidates(){
  return api('/api/transfer/candidates').then(function(r){
   var items=r.items||[];
   var tb=$('#trRows');
   if(tb)tb.innerHTML=items.map(function(x){
    return '<tr><td><input type="checkbox" data-tr="'+E(x.fqdn)+'"'+(x.transferred?' disabled':'')+' style="width:18px;height:18px"></td>'+
     '<td class="mono">'+E(x.fqdn)+'</td><td>'+badge(x.status)+'</td>'+
     '<td>'+(x.transferred?'<span class="badge ok"><span class="dot"></span>'+(en()?'Transferred':'已转移')+'</span>':'<span class="badge warn"><span class="dot"></span>'+(en()?'Pending':'待转移')+'</span>')+'</td></tr>';
   }).join('');
   if($('#trEmpty'))$('#trEmpty').classList.toggle('hide',items.length>0);
   if($('#ts2'))$('#ts2').classList.toggle('on',items.length>0);
   if(r.account)msg('#trMsg','',false);
   return r;
  });
 }
 function doTransfer(list){
  if(!list.length){msg('#trMsg',en()?'Select at least one domain':'请先勾选域名',true);return Promise.resolve(null)}
  return post('/api/transfer',{fqdns:list}).then(function(r){
   var n=(r.transferred||[]).length;
   msg('#trMsg',r.success?((en()?'Transferred ':'已转移 ')+n+(en()?' domains':' 个域名')+(r.note?' · '+r.note:'')):(r.error||'转移失败'),!r.success);
   if($('#ts3'))$('#ts3').classList.toggle('on',!!r.success&&n>0);
   if(r.success)return Promise.all([loadCandidates(),refresh()]);
  });
 }
 if($('#btnTransferAll'))$('#btnTransferAll').addEventListener('click',function(){
  var sel=$$('[data-tr]').filter(function(x){return x.checked&&!x.disabled}).map(function(x){return x.dataset.tr});
  doTransfer(sel);
 });
 if($('#btnReloadTr'))$('#btnReloadTr').addEventListener('click',loadCandidates);
 if($('#btnWhois'))$('#btnWhois').addEventListener('click',function(){
  var d=$('#wDomain').value.trim().toLowerCase();
  if(!d){msg('#wMsg',en()?'Enter a domain':'请填写域名',true);return}
  api('/api/whois?domain='+encodeURIComponent(d)).then(function(r){
   msg('#wMsg',r.error||'',!!r.error);
   if(r.error){$('#wResult').classList.add('hide');return}
   $('#wResult').classList.remove('hide');
   $('#wBox').innerHTML='<div class="kv"><span>'+(en()?'Domain':'域名')+'</span><b>'+E(r.domain)+'</b></div>'+
    '<div class="kv"><span>'+(en()?'Status':'状态')+'</span><b>'+(r.registered?(en()?'Registered':'已注册'):(en()?'Available':'可注册'))+'</b></div>'+
    (r.registered?'<div class="kv"><span>'+(en()?'Record status':'记录状态')+'</span><b>'+E(r.status)+'</b></div><div class="kv"><span>'+(en()?'Holder':'持有人')+'</span><b>'+E(r.holder||'—')+'</b></div><div class="kv"><span>'+(en()?'Created':'创建于')+'</span><b>'+fmt(r.created_at)+'</b></div>':
     '<div class="alert ok" style="margin-top:14px">'+(en()?'This name is available. Sign in to register it.':'该域名可以注册，登录后在控制台提交。')+'</div>')})});
 if($('#wDomain'))$('#wDomain').addEventListener('keydown',function(e){if(e.key==='Enter')$('#btnWhois').click()});
 function loadSettings(){return api('/api/admin/settings').then(function(r){
  if(!r.success){msg('#setMsg',r.error,true);return}
  var s=r.settings||{};
  var set=function(id,v){if($(id))$(id).value=v==null?'':String(v)};
  set('#setBrand',s.netloc_brand);set('#setEnabled',s.netloc_enabled);set('#setSite',s.netloc_site);
  set('#setClientId',s.netloc_client_id);set('#setClientSecret','');set('#setRedirects',s.netloc_redirect_uris);
  var ready=!!s.netloc_client_secret;
  $('#setStatus').textContent=ready?(en()?'Ready':'已就绪'):(en()?'Setup needed':'待配置');
  $('#setStatus').className='badge '+(ready?'ok':'warn');
  return api('/api/config').then(function(g){
   var appReady=!!(g&&g.oauthAppRegistered);
   $('#setStatus').textContent=appReady?(en()?'Ready':'已就绪'):(en()?'Setup needed':'待配置');
   $('#setStatus').className='badge '+(appReady?'ok':'warn');
   var st=g&&g.storage||{};
   var kv=[[en()?'Brand':'品牌',g&&g.brand],[en()?'Suffix':'后缀','.'+(g&&g.suffix)],['Noxc',g&&g.noxcOrigin],
    ['client_id',g&&g.clientId],['client_secret',ready?'已配置':'待填写'],[en()?'OAuth app':'OAuth 应用',appReady?(en()?'Registered':'已登记'):(en()?'Not registered':'未登记')],['Docs',g&&g.docs],
    ['D1',st.d1?'✓':'—'],['Supabase',st.supabase?'✓':'—'],
    ['Migrated tables',(st.migratedTables||[]).join(', ')||'—'],['Mirror writes',st.mirrorWrites?'on':'off']];
   $('#setBox').innerHTML=kv.map(function(x){return '<div class="kv"><span>'+E(x[0])+'</span><b>'+E(x[1]||'—')+'</b></div>'}).join('')+
    '<div class="alert ok" style="margin-top:14px">'+(en()?'All data travels through the Noxc API into D1 / Supabase. No platform environment variables.':'全部数据经 Noxc API 落在 D1 / Supabase 双源，无需平台环境变量。')+'</div>';
  }).catch(function(){})});}
 if($('#btnSaveSet'))$('#btnSaveSet').addEventListener('click',function(){
  var b={netloc_brand:$('#setBrand').value.trim(),netloc_enabled:$('#setEnabled').value,
    netloc_site:$('#setSite').value.trim(),netloc_client_id:$('#setClientId').value.trim(),
    netloc_redirect_uris:$('#setRedirects').value.trim()};
  var k=$('#setClientSecret').value.trim(); if(k)b.netloc_client_secret=k;
  post('/api/admin/settings',b).then(function(r){msg('#setMsg',r.success?(en()?'Saved':'已保存'):r.error,!r.success);if(r.success){$('#setClientSecret').value='';loadSettings()}})});
 if($('#btnReloadSet'))$('#btnReloadSet').addEventListener('click',function(){loadSettings()});
 /* ── 域名详情抽屉 ── */
 function openDrawer(fq){
  curDrawer=fq;$('#dTitle').textContent=fq;$('#mask').classList.add('on');$('#drawer').classList.add('on');drawerTab('overview')}
 function closeDrawer(){$('#mask').classList.remove('on');$('#drawer').classList.remove('on');curDrawer=''}
 if($('#dClose'))$('#dClose').addEventListener('click',closeDrawer);
 if($('#mask'))$('#mask').addEventListener('click',closeDrawer);
 document.addEventListener('keydown',function(e){if(e.key==='Escape')closeDrawer()});
 $$('#dTabs button').forEach(function(b){b.addEventListener('click',function(){
  $$('#dTabs button').forEach(function(x){x.classList.remove('on')});b.classList.add('on');drawerTab(b.dataset.dt)})});
 function drawerTab(tab){
  var b=$('#dBody');if(!b||!curDrawer)return;
  var d=domains.filter(function(x){return x.fqdn===curDrawer})[0]||{};
  var kv=function(k,v){return '<div class="kv"><span>'+k+'</span><b>'+E(v)+'</b></div>'};
  if(tab==='overview'){
   b.innerHTML='<div class="card" style="margin:0 0 14px;padding:16px"><h2>'+(en()?'Overview':'概览')+'</h2>'+
    kv(en()?'Domain':'域名',d.fqdn||curDrawer)+kv(en()?'Status':'状态',d.status||'—')+
    kv(en()?'Source':'来源',d.source==='noxc'?'Noxc '+(en()?'transfer':'转移'):(en()?'local':'本站注册'))+
    kv(en()?'Created':'注册时间',fmt(d.created_at))+kv(en()?'Expires':'到期',fmt(d.expires_at))+'</div>'+
    '<div class="card" style="margin:0;padding:16px"><h2>'+(en()?'Actions':'操作')+'</h2><div class="row" style="flex-direction:column;align-items:stretch;gap:8px">'+
    '<button class="btn" id="dGoRec">'+(en()?'Manage DNS records':'管理解析记录')+'</button>'+
    (d.source==='noxc'?'':'<button class="btn danger" id="dRelease">'+(en()?'Release domain':'释放域名')+'</button>')+'</div></div>';
   if($('#dGoRec'))$('#dGoRec').addEventListener('click',function(){closeDrawer();view('records');$('#recDomain').value=curDrawer;loadRecords()});
   if($('#dRelease'))$('#dRelease').addEventListener('click',function(){var f=curDrawer;
    fetch('/api/domains/'+encodeURIComponent(f),{method:'DELETE',headers:{'Origin':origin()}}).then(function(){closeDrawer();refresh()})});
  } else if(tab==='dns'){
   api('/api/domains/'+encodeURIComponent(curDrawer)+'/records').then(function(r){
    var rows=r.records||[];
    b.innerHTML='<div class="card" style="margin:0;padding:16px"><h2>'+(en()?'DNS records':'解析记录')+'</h2>'+
     (rows.length?'<table><thead><tr><th>TYPE</th><th>NAME</th><th>VALUE</th><th>TTL</th></tr></thead><tbody>'+
      rows.map(function(x){return '<tr><td><span class="badge">'+E(x.type)+'</span></td><td class="mono">'+E(x.name)+'</td><td class="mono" style="word-break:break-all">'+E(x.value)+'</td><td>'+E(x.ttl)+'</td></tr>'}).join('')+'</tbody></table>':
      '<div class="empty">'+(en()?'No records yet':'暂无记录')+'</div>')+
     '<button class="btn pri" id="dAddRec" style="margin-top:14px">'+(en()?'Manage in console':'去控制台添加')+'</button></div>';
    if($('#dAddRec'))$('#dAddRec').addEventListener('click',function(){var f=curDrawer;closeDrawer();view('records');$('#recDomain').value=f;loadRecords()});
   });
  } else {
   b.innerHTML='<div class="card" style="margin:0;padding:16px"><h2>'+(en()?'Name servers':'名称服务器')+'</h2>'+
    kv(en()?'Provider':'服务商','Spaceship')+kv(en()?'Authoritative':'权威 DNS','Spaceship DNS API')+
    kv(en()?'Record types':'记录类型','12')+'</div>'+
    '<div class="alert" style="margin-top:14px">'+(en()?'Authoritative DNS is hosted by Spaceship. Records in this console are kept in Supabase; publishing to the provider is enabled progressively.':'权威 DNS 由 Spaceship 托管。控制台里的记录存于 Supabase，下发到服务商按后台配置逐步开启。')+'</div>';
  }
 }
 /* 控制台初始化只在有控制台 DOM 时跑；公开页（首页 / WHOIS）不触发登录态请求 */
 if($('#vDashboard')){
  Promise.all([loadCfg(),loadMe(),refresh()]).catch(function(){});
  view(window.__view||'dashboard');
 }
})();
`;


/** 公开页脚本：只做语言切换、主题、落地页查名、WHOIS 查询。
    与控制台 JS 分开，避免在公开页调用需要登录的控制台函数。 */
export const PUBLIC_JS = String.raw`
(function(){
 var $=function(s){return document.querySelector(s)}, $$=function(s){return [].slice.call(document.querySelectorAll(s))};
 var E=function(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')};
 var en=function(){try{return localStorage.getItem('nloc_lang')==='en'}catch(e){return false}};
 var api=function(p){return fetch(p,{headers:{'content-type':'application/json'}}).then(function(r){return r.json().catch(function(){return {}})})};
 function applyLang(){
  var isEn=en();
  $$('[data-en]').forEach(function(e){if(!e.getAttribute('data-zh'))e.setAttribute('data-zh',e.textContent);e.textContent=isEn?e.getAttribute('data-en'):e.getAttribute('data-zh')});
  $$('[data-en-ph]').forEach(function(e){if(!e.getAttribute('data-zh-ph'))e.setAttribute('data-zh-ph',e.getAttribute('placeholder')||'');e.setAttribute('placeholder',isEn?e.getAttribute('data-en-ph'):e.getAttribute('data-zh-ph'))});
  $$('.lang button').forEach(function(b){b.classList.toggle('on',b.dataset.lang===(isEn?'en':'zh'))});
  document.documentElement.lang=isEn?'en':'zh-CN';
 }
 $$('.lang button').forEach(function(b){b.addEventListener('click',function(){try{localStorage.setItem('nloc_lang',b.dataset.lang)}catch(e){};applyLang();if($('#wDomain')&&$('#wDomain').value.trim())lookup()})});
 function applyTheme(){var l;try{l=localStorage.getItem('nloc_theme')}catch(e){};document.body.classList.toggle('light',l==='light')}
 if($('#themeBtn'))$('#themeBtn').addEventListener('click',function(){var l=document.body.classList.toggle('light');try{localStorage.setItem('nloc_theme',l?'light':'dark')}catch(e){}});
 applyTheme();applyLang();
 function msg(s,t,bad){var e=$(s);if(!e)return;e.textContent=t||'';e.className='msg '+(t?(bad?'err':'ok'):'')}
 /* 落地页：查名（与 WHOIS 同一数据源） */
 if($('#lpCheck'))$('#lpCheck').addEventListener('click',function(){
  var l=$('#lpLabel').value.trim().toLowerCase().replace(/\.nloc\.im$/,'');
  if(!l){msg('#lpOut',en()?'Enter a label first':'请填写前缀',true);return}
  api('/api/whois?domain='+encodeURIComponent(l+'.nloc.im')).then(function(r){
   var out=$('#lpOut');
   if(r.error){out.textContent=r.error;out.style.color='#fca5a5';return}
   out.style.color=r.available?'#86efac':'#fcd34d';
   out.textContent=r.available?(en()?l+'.nloc.im is available — sign in to register':l+'.nloc.im 可以注册 —— 登录后前往控制台')
    :(en()?l+'.nloc.im is already registered':'该域名已被注册');
  });
 });
 if($('#lpLabel'))$('#lpLabel').addEventListener('keydown',function(e){if(e.key==='Enter')$('#lpCheck').click()});
 /* WHOIS 独立页：公开只读查询，不要求登录 */
 function lookup(){
  var f=$('#wDomain').value.trim().toLowerCase().replace(/\.$/,'');
  if(!f){msg('#wMsg',en()?'Enter a domain':'请填写域名',true);return}
  if(!/\.nloc\.im$/.test(f))f=f+'.nloc.im';
  if($('#wDomain'))$('#wDomain').value=f;
  msg('#wMsg',en()?'Looking up…':'查询中…');
  api('/api/whois?domain='+encodeURIComponent(f)).then(function(r){
   msg('#wMsg','');
   var box=$('#wOut');if(!box)return;
   if(r.error||r.success===false){box.innerHTML='<div class="alert">'+E(r.error||'查询失败')+'</div>';return}
   var rows=[];
   rows.push([en()?'Domain':'域名',E(r.domain||f)]);
   rows.push([en()?'Status':'状态',r.available
     ? '<span class="badge ok"><span class="dot"></span>'+(en()?'Available':'可注册')+'</span>'
     : '<span class="badge warn"><span class="dot"></span>'+E(r.status||'registered')+'</span>']);
   if(!r.available){
    rows.push([en()?'Holder':'持有人',E(r.holder||'—')]);
    if(r.created_at)rows.push([en()?'Registered at':'注册时间',E(new Date(Number(r.created_at)).toLocaleString())]);
   }
   box.innerHTML='<div class="card" style="margin-top:18px"><div class="cardhead"><h2>'+(en()?'Lookup result':'查询结果')+'</h2></div>'+
    rows.map(function(x){return '<div class="kv"><span>'+x[0]+'</span><b>'+x[1]+'</b></div>'}).join('')+
    (r.available?'<div class="alert ok" style="margin-top:14px">'+(en()?'This name is available. Sign in to register it.':'该域名可以注册，登录后在控制台提交。')+'</div>':'')+
    '</div>';
  }).catch(function(){msg('#wMsg',en()?'Lookup failed':'查询失败',true)});
 }
 if($('#wBtn'))$('#wBtn').addEventListener('click',lookup);
 if($('#btnWhois'))$('#btnWhois').addEventListener('click',lookup);
 if($('#wDomain'))$('#wDomain').addEventListener('keydown',function(e){if(e.key==='Enter')lookup()});
 if($('#wDomain')&&$('#wDomain').value.trim())lookup();
})();
`;
