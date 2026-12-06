(function(){
/*LOGIC*/
var SU=['♠','♥','♦','♣'],RK=['','A','2','3','4','5','6','7','8','9','10','J','Q','K'],G=null;
var BOT_ACTIONS=100,BOT_SLIP=0.14;
function red(c){return c.s===1||c.s===2}
function deal(){var d=[],s,r,i,j,t;for(s=0;s<4;s++)for(r=1;r<=13;r++)d.push({s:s,r:r,up:false});
  for(i=51;i>0;i--){j=Math.floor(Math.random()*(i+1));t=d[i];d[i]=d[j];d[j]=t}
  var tab=[];for(i=0;i<7;i++){tab.push(d.splice(0,i+1));tab[i][i].up=true}
  return{stock:d,waste:[],found:[[],[],[],[]],tab:tab}}
function score(g){g=g||G;return g.found.reduce(function(a,f){return a+f.length},0)}
function canTab(c,pile){var t=pile[pile.length-1];return t?(t.up&&red(t)!==red(c)&&t.r===c.r+1):c.r===13}
function flip(i){var p=G.tab[i],t=p[p.length-1];if(t&&!t.up)t.up=true}
function fnd(c){var f=G.found[c.s];return f.length?f[f.length-1].r===c.r-1:c.r===1}
function clickCard(k){
  if(k.charAt(0)==='f')return;
  if(k==='s'){if(G.stock.length){var c=G.stock.pop();c.up=true;G.waste.push(c)}else{while(G.waste.length){var x=G.waste.pop();x.up=false;G.stock.push(x)}}return}
  var p=k.split(':'),src,idx,card,i;
  if(k==='w'){src=G.waste;idx=src.length-1}else{src=G.tab[+p[1]];idx=+p[2]}
  card=src[idx];if(!card||!card.up)return;
  if(idx===src.length-1&&fnd(card)){src.pop();G.found[card.s].push(card);if(k!=='w')flip(+p[1]);return}
  for(i=0;i<7;i++){
    if(k!=='w'&&i===+p[1])continue;
    var dst=G.tab[i];
    if(!canTab(card,dst))continue;
    if(card.r===13&&!dst.length&&k!=='w'&&idx===0)continue;
    src.splice(idx).forEach(function(c){dst.push(c)});
    if(k!=='w')flip(+p[1]);return}
}
function firstUp(p){for(var i=0;i<p.length;i++)if(p[i].up)return i;return -1}
function botMove(){ /* returns 0 nothing, 1 move, 2 draw */
  var i,j,c,p,s;
  for(i=0;i<7;i++){p=G.tab[i];c=p[p.length-1];if(c&&c.up&&fnd(c)){p.pop();G.found[c.s].push(c);flip(i);return 1}}
  var w=G.waste[G.waste.length-1];if(w&&fnd(w)){G.waste.pop();G.found[w.s].push(w);return 1}
  for(i=0;i<7;i++){p=G.tab[i];s=firstUp(p);if(s>0){c=p[s];
    for(j=0;j<7;j++)if(j!==i&&canTab(c,G.tab[j])){p.splice(s).forEach(function(x){G.tab[j].push(x)});flip(i);return 1}}}
  if(w){for(j=0;j<7;j++)if(canTab(w,G.tab[j])){G.waste.pop();G.tab[j].push(w);return 1}}
  if(G.stock.length||G.waste.length){clickCard('s');return 2}
  return 0}
function botRun(init){
  var save=G,snaps,since=0,n,r;G=JSON.parse(init);snaps=[JSON.stringify(G)];
  for(n=0;n<BOT_ACTIONS;n++){
    if(Math.random()<BOT_SLIP&&(G.stock.length||G.waste.length)){clickCard('s');r=2}else r=botMove();
    if(!r)break;since=r===2?since+1:0;snaps.push(JSON.stringify(G));
    if(since>G.stock.length+G.waste.length+2)break}
  var out={snaps:snaps,score:score(G)};G=save;return out}
/*END*/
if(typeof document==='undefined')return;
var B=function(){return window.betora},$=function(i){return document.getElementById(i)};
var PIPS={1:[[50,70]],2:[[50,28],[50,112]],3:[[50,28],[50,70],[50,112]],4:[[30,28],[70,28],[30,112],[70,112]],5:[[30,28],[70,28],[50,70],[30,112],[70,112]],6:[[30,28],[70,28],[30,70],[70,70],[30,112],[70,112]],7:[[30,28],[70,28],[50,49],[30,70],[70,70],[30,112],[70,112]],8:[[30,28],[70,28],[50,49],[30,70],[70,70],[50,91],[30,112],[70,112]],9:[[30,28],[70,28],[30,59],[70,59],[50,70],[30,81],[70,81],[30,112],[70,112]],10:[[30,28],[70,28],[50,43],[30,59],[70,59],[30,81],[70,81],[50,97],[30,112],[70,112]]};
function fig(r,col){var g='<path d="M32 70 Q32 57 50 57 Q68 57 68 70Z" fill="'+col+'"/><path d="M44 57 L50 64 L56 57Z" fill="#fff"/><circle cx="50" cy="49" r="8" fill="#f6d5b0" stroke="#333" stroke-width=".8"/><circle cx="47" cy="49" r=".9" fill="#222"/><circle cx="53" cy="49" r=".9" fill="#222"/><path d="M47 53 Q50 55 53 53" stroke="#a33" fill="none" stroke-width=".8"/>';
  if(r===13)g+='<path d="M40 43 L41 30 L46 36 L50 28 L54 36 L59 30 L60 43Z" fill="#e6b422" stroke="#8a6a00" stroke-width=".8"/>';
  else if(r===12)g+='<path d="M41 43 L41 34 L45 39 L50 32 L55 39 L59 34 L59 43Z" fill="#e6b422" stroke="#8a6a00" stroke-width=".8"/><circle cx="41" cy="33" r="1.6" fill="#e6b422"/><circle cx="50" cy="31" r="1.6" fill="#e6b422"/><circle cx="59" cy="33" r="1.6" fill="#e6b422"/>';
  else g+='<path d="M39 43 Q50 27 61 43Z" fill="'+col+'" stroke="#333" stroke-width=".6"/><path d="M58 36 Q69 31 66 23" stroke="#e6b422" fill="none" stroke-width="2"/>';
  return g}
function face(c){var col=red(c)?'#c8102e':'#15151a',s=SU[c.s],r=RK[c.r],fs=r==='10'?14:17,
  idx='<text x="8" y="17" font-size="'+fs+'" font-weight="700" fill="'+col+'" font-family="Georgia,serif">'+r+'</text><text x="8" y="31" font-size="14" fill="'+col+'">'+s+'</text>',
  h='<svg viewBox="0 0 100 140" role="img" aria-label="'+r+' of '+s+'"><rect x=".5" y=".5" width="99" height="139" rx="9" fill="#fff" stroke="#0003"/>'+idx+'<g transform="rotate(180 50 70)">'+idx+'</g>',i;
  if(c.r<=10){var sz=c.r===1?62:24;PIPS[c.r].forEach(function(q){h+='<text x="'+q[0]+'" y="'+q[1]+'" font-size="'+sz+'" text-anchor="middle" dominant-baseline="central" fill="'+col+'"'+(q[1]>70?' transform="rotate(180 '+q[0]+' '+q[1]+')"':'')+'>'+s+'</text>'})}
  else h+='<rect x="24" y="24" width="52" height="92" fill="#fdf6e3" stroke="'+col+'" stroke-width="1.2"/><g>'+fig(c.r,col)+'</g><g transform="rotate(180 50 70)">'+fig(c.r,col)+'</g><line x1="24" y1="70" x2="76" y2="70" stroke="'+col+'" stroke-width=".6"/>';
  return h+'</svg>'}
var css=document.createElement('style');css.textContent=
'.so{display:none;position:fixed;top:0;left:64px;right:0;bottom:0;z-index:40;background:radial-gradient(120% 70% at 50% 0,#14532d,#052e1a 60%,#031a10);overflow:auto;padding:14px}.so.on{display:block}'+
'.so-w{max-width:470px;margin:0 auto}.so-h{display:flex;align-items:center;gap:8px;margin-bottom:12px}'+
'.so-card{background:#0008;border:1px solid #1f6b3f;border-radius:16px;padding:14px;margin-top:10px}.so-card p{color:#b9dcc6;font-size:13px;margin-top:8px}'+
'.so-stake{display:flex;gap:8px;margin-top:10px}.so-stake input{flex:1;background:#031a10;border:1px solid #1f6b3f;border-radius:10px;padding:10px;color:#fff;font:700 18px Inter,sans-serif;text-align:center;min-width:0}'+
'.so-stake button{padding:0 12px;border-radius:10px;background:#0a3a22;border:1px solid #1f6b3f}'+
'.so-info{display:flex;justify-content:space-between;color:#d6f0de;font-weight:600;margin:6px 2px;font-size:14px}'+
'.so-top,.so-tab{display:grid;grid-template-columns:repeat(7,1fr);gap:clamp(3px,1.2vw,6px);margin-bottom:10px;align-items:start}'+
'.so-c{display:block;width:100%;aspect-ratio:5/7;border-radius:7px;padding:0;background:transparent;border:0;position:relative;overflow:hidden;box-shadow:0 1px 2px #0006}.so-c svg{width:100%;height:100%;display:block}'+
'.so-c.d{background:repeating-linear-gradient(45deg,#1d4ed8,#1d4ed8 4px,#1e40af 4px,#1e40af 8px);border:3px solid #fff}'+
'.so-c.e{background:#0003;border:1px dashed #1f6b3f;color:#3d8a5c;display:flex;justify-content:center;align-items:center;box-shadow:none}'+
'.so-res{text-align:center;font-weight:700;margin-top:12px;min-height:24px}.so-res.w{color:#b6f27a}.so-res.l{color:#ffb3b3}'+
'@media(max-width:700px){.so{left:0;bottom:58px}}';
document.head.appendChild(css);
var ov=document.createElement('div');ov.className='so';ov.id='so';ov.setAttribute('aria-label','Solitaire Race game');
ov.innerHTML='<div class="so-w"><div class="so-h"><button class="btn alt" id="soBack">‹ Back</button><div class="crt">SOLITAIRE<b>RACE</b></div><span style="flex:1"></span><span class="chipb">₦<span id="soBal">0</span></span></div>'+
'<div class="so-card" id="soPre"><b>Beat Betora Bot</b><p>You get 3 minutes on a shuffled deck. Then Betora Bot, an automated player, plays the same deal. Whoever moves more cards to the top piles wins: 2× your stake, and a tie returns it. Tap a card to move it; tap the deck to draw.</p><div class="so-stake"><button data-v="100">100</button><button data-v="500">500</button><button data-v="1000">1,000</button><input id="soStake" type="number" inputmode="numeric" value="100" min="10" step="10" aria-label="Stake"></div><button class="btn" id="soGo" style="width:100%;margin-top:10px;padding:12px">Deal &amp; start</button></div>'+
'<div id="soGame" hidden><div class="so-info"><span id="soL">You: <b id="soSc">0</b></span><span id="soT">3:00</span><span id="soR">Betora Bot plays next</span></div><div id="soBoard"></div><button class="btn alt" id="soFin" style="width:100%;margin-top:8px">Finish round</button></div><div class="so-res" id="soRes"></div></div>';
document.body.appendChild(ov);
function cardH(c,k,off){return c.up?'<button class="so-c" data-k="'+k+'" style="margin-top:'+off+'">'+face(c)+'</button>':'<button class="so-c d" data-k="'+k+'" style="margin-top:'+off+'" aria-label="Face-down card"></button>'}
function render(g){var h='<div class="so-top"><div>'+(g.stock.length?'<button class="so-c d" data-k="s" aria-label="Draw"></button>':'<button class="so-c e" data-k="s" aria-label="Recycle">↺</button>')+'</div><div>'+(g.waste.length?cardH(g.waste[g.waste.length-1],'w','0'):'<div class="so-c e"></div>')+'</div><div></div>'+
  g.found.map(function(f,i){var t=f[f.length-1];return '<div>'+(t?cardH(t,'f:'+i,'0'):'<div class="so-c e">'+SU[i]+'</div>')+'</div>'}).join('')+'</div>'+
  '<div class="so-tab">'+g.tab.map(function(p,i){return '<div>'+(p.length?p.map(function(c,j){var q=p[j-1];return cardH(c,'t:'+i+':'+j,!q?'0':(q.up?'-105%':'-122%'))}).join(''):'<div class="so-c e"></div>')+'</div>'}).join('')+'</div>';
  $('soBoard').innerHTML=h}
function tick(){var m=Math.floor(G.left/60),s=G.left%60;$('soT').textContent=m+':'+(s<10?'0':'')+s}
function end(){
  var n=B(),me=G.me,bot=G.botScore,pay=me>bot?2*G.stake:me===bot?G.stake:0,r=$('soRes');
  if(pay)n.set(n.bal()+pay);
  r.className='so-res '+(me>bot?'w':'l');
  r.textContent=(me>bot?'You won ₦'+n.fmt(pay)+'! ':me===bot?'Tie. Your stake is returned. ':'You lost ₦'+n.fmt(G.stake)+'. ')+'You: '+me+' cards, Betora Bot: '+bot+'.';
  $('soGame').hidden=true;$('soPre').hidden=false;$('soBal').textContent=n.fmt(n.bal());G.busy=false;G.over=true}
function finish(){
  if(!G||G.done)return;G.done=true;clearInterval(G.iv);G.me=score();G.busy=true;
  $('soFin').disabled=true;$('soT').textContent='Betora Bot is playing…';$('soR').textContent='Betora Bot: 0';
  var run=botRun(G.init),i=0;G.botScore=run.score;
  var iv=setInterval(function(){
    var st=JSON.parse(run.snaps[i]);render(st);$('soR').textContent='Betora Bot: '+score(st);
    if(++i>=run.snaps.length){clearInterval(iv);setTimeout(end,700)}},150)}
function start(){
  var n=B(),s=Math.max(0,Math.floor(+$('soStake').value)||0);
  if(s<10){n.toast('Minimum stake is ₦10');return}
  if(n.bal()<s){n.broke();return}
  n.set(n.bal()-s);G=deal();G.init=JSON.stringify(G);G.stake=s;G.left=180;G.done=false;G.over=false;G.busy=false;
  $('soRes').textContent='';$('soPre').hidden=true;$('soGame').hidden=false;$('soFin').disabled=false;$('soR').textContent='Betora Bot plays next';$('soBal').textContent=n.fmt(n.bal());
  render(G);$('soSc').textContent=0;tick();G.iv=setInterval(function(){G.left--;tick();if(G.left<=0)finish()},1000)}
$('soBoard').onclick=function(e){var b=e.target.closest('[data-k]');if(!b||!G||G.done)return;clickCard(b.dataset.k);render(G);$('soSc').textContent=score()};
$('soGo').onclick=start;$('soFin').onclick=finish;
[].forEach.call(document.querySelectorAll('.so-stake [data-v]'),function(b){b.onclick=function(){$('soStake').value=b.dataset.v}});
$('soBack').onclick=function(){if(G&&G.busy){B().toast('Round in progress');return}if(G&&!G.done){if(!confirm('Leave now? Your round ends with your current score.'))return;finish();return}ov.classList.remove('on')};
function open(){ov.classList.add('on');$('soBal').textContent=B().fmt(B().bal());$('soPre').hidden=!!(G&&!G.over&&G.done===false)||!!(G&&G.busy)}
function show(on){var tr=document.querySelector('#rows .track'),ex=$('solCard');if(!tr)return;if(!on){if(ex)ex.remove();return}if(ex)return;
  var b=document.createElement('button');b.className='g';b.id='solCard';
  b.innerHTML='<div class="cv" style="background:linear-gradient(160deg,#16a34a,#064e3b)"><span class="pv">Betora Originals</span><div class="tt">Solitaire<br>Race</div><div class="gl">🃏</div></div><div class="pl"><span class="n">Beta</span></div>';
  b.onclick=open;tr.appendChild(b)}
function feat(){var u=window.betoraUser;(u?u.token():Promise.resolve(null)).then(function(t){return fetch('/api/features',{headers:t?{Authorization:'Bearer '+t}:{}})}).then(function(r){return r.json()}).then(function(j){window.betoraFeatures=j;window.dispatchEvent(new Event('betora-features'));show(!!j.solitaire)}).catch(function(){show(false)})}
window.addEventListener('betora-auth',feat);feat();setInterval(feat,60000);
})();
