(function(){
var el=document.getElementById('livescores');if(!el)return;
var css=document.createElement('style');css.textContent=
'.ls-q{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:8px 12px;color:var(--ink);font:inherit;width:min(240px,50vw)}'+
'.ls-box{background:var(--panel);border:1px solid var(--line);border-radius:14px;overflow:hidden}'+
'.ls-sec{padding:10px 14px;font-weight:700;background:#1b1c20;border-bottom:1px solid var(--line);display:flex;gap:8px;align-items:center}'+
'.ls-lg{padding:7px 14px;font-size:12px;color:var(--mute);background:#101114;border-bottom:1px solid var(--line)}'+
'.ls-m{display:grid;grid-template-columns:56px 1fr 56px 1fr;gap:8px;align-items:center;padding:9px 14px;border-bottom:1px solid var(--line)}'+
'.ls-m:last-child{border-bottom:0}.ls-h{text-align:right}.ls-s{text-align:center;font-size:16px}'+
'.ls-t{color:var(--mute);font-size:12px}.ls-m.lv .ls-t{color:var(--ok);font-weight:700}.ls-m.lv .ls-s{color:var(--ok)}'+
'.ls-h,.ls-a{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
'.ls-tg{margin-right:6px}.ls-tg[aria-pressed=true]{background:var(--acc);color:#1a1100;border-color:var(--acc);font-weight:700}.ls-dot{width:8px;height:8px;border-radius:50%;background:var(--ok)}.ls-msg{padding:22px;color:var(--mute);text-align:center}'+
'html[data-theme=light] .ls-sec{background:#eef1f6}html[data-theme=light] .ls-lg{background:#f7f8fb}'+
'@media(max-width:600px){.ls-q{width:100%;margin-top:4px}}'+
'@media(max-width:480px){.ls-m{grid-template-columns:44px 1fr 48px 1fr;padding:9px 10px}}';
document.head.appendChild(css);
el.innerHTML='<div class="rh"><span class="ic">⚽</span><h2>Livescores</h2><span style="flex:1"></span><button class="chipb ls-tg" id="lsT" aria-pressed="true">Top matches</button><button class="chipb ls-tg" id="lsA" aria-pressed="false">All matches</button><input class="ls-q" id="lsq" type="search" placeholder="Search team or league" aria-label="Search team or league"></div><div class="ls-box" id="lsb"><div class="ls-msg">Loading scores…</div></div><p class="more" id="lsn" style="margin-top:8px;font-size:12px"></p>';
var LIVE={'1H':1,HT:1,'2H':1,ET:1,BT:1,P:1,SUSP:1,INT:1,LIVE:1},DONE={FT:1,AET:1,PEN:1},data=[],all=false,box=document.getElementById('lsb'),q=document.getElementById('lsq');
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function lab(m){if(LIVE[m.s])return m.s==='HT'?'HT':(m.e||'')+"'";if(DONE[m.s])return 'FT';
  if(m.s==='NS'||m.s==='TBD')return new Date(m.t*1000).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});return m.s}
function row(m){var sc=(LIVE[m.s]||DONE[m.s])?esc(m.x)+' - '+esc(m.y):'vs';
  return '<div class="ls-m'+(LIVE[m.s]?' lv':'')+'"><span class="ls-t">'+esc(lab(m))+'</span><span class="ls-h">'+esc(m.h)+'</span><b class="ls-s">'+sc+'</b><span class="ls-a">'+esc(m.a)+'</span></div>'}
function sec(title,list,live){if(!list.length)return '';var cap=list.slice(0,60),h='<div class="ls-sec">'+(live?'<i class="ls-dot"></i>':'')+esc(title)+' ('+list.length+')</div>',lg='';
  cap.forEach(function(m){var k=(m.c?m.c+' · ':'')+m.l;if(k!==lg){h+='<div class="ls-lg">'+esc(k)+'</div>';lg=k}h+=row(m)});
  return h+(list.length>60?'<div class="ls-lg">Showing first 60. Use search to find a match.</div>':'')}
function draw(){var t=q.value.trim().toLowerCase(),l=data.filter(function(m){return(all||m.f)&&(!t||(m.h+' '+m.a+' '+m.l+' '+m.c).toLowerCase().indexOf(t)>-1)});
  function by(f,d){return l.filter(f).sort(function(a,b){return d*(a.t-b.t)||(a.l>b.l?1:-1)})}
  var lv=by(function(m){return LIVE[m.s]},1),up=by(function(m){return m.s==='NS'||m.s==='TBD'},1),fin=by(function(m){return DONE[m.s]},-1);
  box.innerHTML=(sec('Live now',lv,1)+sec('Upcoming today',up)+sec('Finished',fin))||'<div class="ls-msg">'+(data.length?(all?'No matches found.':'No top matches right now. Tap All matches to see everything.'):'No matches today.')+'</div>'}
function load(){fetch('/api/scores').then(function(r){return r.json()}).then(function(j){
  if(j.error){if(!data.length)box.innerHTML='<div class="ls-msg">'+esc(j.error)+'</div>';return}
  data=j.m||[];draw();document.getElementById('lsn').textContent='Updated '+new Date(j.at).toLocaleTimeString()+(j.stale?' (showing last saved scores)':'')+' · Times are in your local time.'})
  .catch(function(){if(!data.length)box.innerHTML='<div class="ls-msg">Could not load scores.</div>'})}
function tg(a){all=a;document.getElementById('lsT').setAttribute('aria-pressed',!a);document.getElementById('lsA').setAttribute('aria-pressed',a);draw()}
document.getElementById('lsT').onclick=function(){tg(false)};document.getElementById('lsA').onclick=function(){tg(true)};
q.oninput=draw;load();setInterval(function(){if(!document.hidden)load()},60000);
})();

(function(){
function cfg(){fetch('/api/config').then(function(r){return r.json()}).then(function(j){window.betoraCfg=j;window.dispatchEvent(new Event('betora-cfg'))}).catch(function(){})}
cfg();setInterval(cfg,60000);
var live=document.getElementById('navLive'),cas=document.getElementById('navCasino');if(!live||!cas)return;
function closeGames(){['crback','lmback','sbback','drback','cfback'].forEach(function(id){var b=document.getElementById(id);if(b&&b.offsetParent!==null)b.click()})}
function go(el,btn){if(!el)return;el.style.scrollMarginTop='76px';closeGames();setTimeout(function(){el.scrollIntoView({behavior:'smooth',block:'start'})},60);[live,cas].forEach(function(b){b.classList.toggle('on',b===btn)})}
live.onclick=function(){go(document.getElementById('livescores'),live)};
cas.onclick=function(){go(document.getElementById('rows'),cas)};
})();
