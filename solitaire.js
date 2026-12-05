(function(){
/*LOGIC*/
var SU=['♠','♥','♦','♣'],RK=['','A','2','3','4','5','6','7','8','9','10','J','Q','K'],G=null;
function red(c){return c.s===1||c.s===2}
function deal(){var d=[],s,r,i,j,t;for(s=0;s<4;s++)for(r=1;r<=13;r++)d.push({s:s,r:r,up:false});
  for(i=51;i>0;i--){j=Math.floor(Math.random()*(i+1));t=d[i];d[i]=d[j];d[j]=t}
  var tab=[];for(i=0;i<7;i++){tab.push(d.splice(0,i+1));tab[i][i].up=true}
  return{stock:d,waste:[],found:[[],[],[],[]],tab:tab}}
function score(){return G.found.reduce(function(a,f){return a+f.length},0)}
function canTab(c,pile){var t=pile[pile.length-1];return t?(t.up&&red(t)!==red(c)&&t.r===c.r+1):c.r===13}
function flip(i){var p=G.tab[i],t=p[p.length-1];if(t&&!t.up)t.up=true}
function clickCard(k){
  if(k.charAt(0)==='f')return;
  if(k==='s'){if(G.stock.length){var c=G.stock.pop();c.up=true;G.waste.push(c)}else{while(G.waste.length){var x=G.waste.pop();x.up=false;G.stock.push(x)}}return}
  var p=k.split(':'),src,idx,card,i;
  if(k==='w'){src=G.waste;idx=src.length-1}else{src=G.tab[+p[1]];idx=+p[2]}
  card=src[idx];if(!card||!card.up)return;
  var f=G.found[card.s];
  if(idx===src.length-1&&(f.length?f[f.length-1].r===card.r-1:card.r===1)){src.pop();f.push(card);if(k!=='w')flip(+p[1]);return}
  for(i=0;i<7;i++){
    if(k!=='w'&&i===+p[1])continue;
    var dst=G.tab[i];
    if(!canTab(card,dst))continue;
    if(card.r===13&&!dst.length&&k!=='w'&&idx===0)continue;
    src.splice(idx).forEach(function(c){dst.push(c)});
    if(k!=='w')flip(+p[1]);return}
}
function gauss(){var u=1-Math.random(),v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
function cpuScore(){return Math.max(0,Math.min(40,Math.round(14+6*gauss())))}
/*END*/
if(typeof document==='undefined')return;
var B=function(){return window.betora},$=function(i){return document.getElementById(i)};
var css=document.createElement('style');css.textContent=
'.so{display:none;position:fixed;top:0;left:64px;right:0;bottom:0;z-index:40;background:radial-gradient(120% 70% at 50% 0,#14532d,#052e1a 60%,#031a10);overflow:auto;padding:14px}.so.on{display:block}'+
'.so-w{max-width:470px;margin:0 auto}.so-h{display:flex;align-items:center;gap:8px;margin-bottom:12px}'+
'.so-card{background:#0008;border:1px solid #1f6b3f;border-radius:16px;padding:14px;margin-top:10px}.so-card p{color:#b9dcc6;font-size:13px;margin-top:8px}'+
'.so-stake{display:flex;gap:8px;margin-top:10px}.so-stake input{flex:1;background:#031a10;border:1px solid #1f6b3f;border-radius:10px;padding:10px;color:#fff;font:700 18px Inter,sans-serif;text-align:center;min-width:0}'+
'.so-stake button{padding:0 12px;border-radius:10px;background:#0a3a22;border:1px solid #1f6b3f}'+
'.so-info{display:flex;justify-content:space-between;color:#d6f0de;font-weight:600;margin:6px 2px}'+
'.so-top,.so-tab{display:grid;grid-template-columns:repeat(7,1fr);gap:clamp(3px,1.2vw,6px);margin-bottom:10px;align-items:start}'+
'.so-c{display:flex;align-items:flex-start;gap:2px;width:100%;aspect-ratio:5/7;border-radius:7px;padding:3px 4px;background:#f4f4f6;border:1px solid #0004;font-size:clamp(11px,3.4vw,16px);line-height:1.1;position:relative;text-align:left}'+
'.so-c.r{color:#d92d2d}.so-c.b{color:#15151a}.so-c.d{background:repeating-linear-gradient(45deg,#1d4ed8,#1d4ed8 4px,#1e3a8a 4px,#1e3a8a 8px);border-color:#fff8}'+
'.so-c.e{background:#0003;border:1px dashed #1f6b3f;color:#3d8a5c;justify-content:center;align-items:center}'+
'.so-res{text-align:center;font-weight:700;margin-top:12px;min-height:24px}.so-res.w{color:#b6f27a}.so-res.l{color:#ffb3b3}'+
'@media(max-width:700px){.so{left:0;bottom:58px}}';
document.head.appendChild(css);
var ov=document.createElement('div');ov.className='so';ov.id='so';ov.setAttribute('aria-label','Solitaire Race game');
ov.innerHTML='<div class="so-w"><div class="so-h"><button class="btn alt" id="soBack">‹ Back</button><div class="crt">SOLITAIRE<b>RACE</b></div><span style="flex:1"></span><span class="chipb">₦<span id="soBal">0</span></span></div>'+
'<div class="so-card" id="soPre"><b>Beat the computer</b><p>You and the computer each get 3 minutes. Whoever moves more cards to the top piles wins. A win pays 2× your stake, a tie returns it. Tap a card to move it; tap the deck to draw.</p><div class="so-stake"><button data-v="100">100</button><button data-v="500">500</button><button data-v="1000">1,000</button><input id="soStake" type="number" inputmode="numeric" value="100" min="10" step="10" aria-label="Stake"></div><button class="btn" id="soGo" style="width:100%;margin-top:10px;padding:12px">Deal &amp; start</button></div>'+
'<div id="soGame" hidden><div class="so-info"><span>You: <b id="soSc">0</b></span><span id="soT">3:00</span><span>vs Computer</span></div><div id="soBoard"></div><button class="btn alt" id="soFin" style="width:100%;margin-top:8px">Finish round</button></div><div class="so-res" id="soRes"></div></div>';
document.body.appendChild(ov);
function render(){var h='<div class="so-top"><div>'+(G.stock.length?'<button class="so-c d" data-k="s" aria-label="Draw"></button>':'<button class="so-c e" data-k="s" aria-label="Recycle">↺</button>')+'</div><div>'+(G.waste.length?cardH(G.waste[G.waste.length-1],'w','0'):'<div class="so-c e"></div>')+'</div><div></div>'+
  G.found.map(function(f,i){var t=f[f.length-1];return '<div>'+(t?cardH(t,'f:'+i,'0'):'<div class="so-c e">'+SU[i]+'</div>')+'</div>'}).join('')+'</div>'+
  '<div class="so-tab">'+G.tab.map(function(p,i){return '<div>'+(p.length?p.map(function(c,j){var q=p[j-1];return cardH(c,'t:'+i+':'+j,!q?'0':(q.up?'-105%':'-122%'))}).join(''):'<div class="so-c e"></div>')+'</div>'}).join('')+'</div>';
  $('soBoard').innerHTML=h;$('soSc').textContent=score()}
function cardH(c,k,off){return '<button class="so-c '+(c.up?(red(c)?'r':'b'):'d')+'" data-k="'+k+'" style="margin-top:'+off+'">'+(c.up?'<b>'+RK[c.r]+'</b><i style="font-style:normal">'+SU[c.s]+'</i>':'')+'</button>'}
function tick(){var m=Math.floor(G.left/60),s=G.left%60;$('soT').textContent=m+':'+(s<10?'0':'')+s}
function finish(){
  if(!G||G.done)return;G.done=true;clearInterval(G.iv);
  var me=score(),cpu=G.cpu,n=B(),r=$('soRes'),pay=me>cpu?2*G.stake:me===cpu?G.stake:0;
  if(pay)n.set(n.bal()+pay);
  r.className='so-res '+(me>cpu?'w':'l');
  r.textContent=(me>cpu?'You won ₦'+n.fmt(pay)+'! ':me===cpu?'Tie. Your stake is returned. ':'You lost ₦'+n.fmt(G.stake)+'. ')+'You: '+me+' cards, Computer: '+cpu+'.';
  $('soGame').hidden=true;$('soPre').hidden=false;$('soBal').textContent=n.fmt(n.bal());
}
function start(){
  var n=B(),s=Math.max(0,Math.floor(+$('soStake').value)||0);
  if(s<10){n.toast('Minimum stake is ₦10');return}
  if(n.bal()<s){n.broke();return}
  n.set(n.bal()-s);G=deal();G.stake=s;G.cpu=cpuScore();G.left=180;G.done=false;
  $('soRes').textContent='';$('soPre').hidden=true;$('soGame').hidden=false;$('soBal').textContent=n.fmt(n.bal());
  render();tick();G.iv=setInterval(function(){G.left--;tick();if(G.left<=0)finish()},1000);
}
$('soBoard').onclick=function(e){var b=e.target.closest('[data-k]');if(!b||!G||G.done)return;clickCard(b.dataset.k);render()};
$('soGo').onclick=start;$('soFin').onclick=finish;
[].forEach.call(document.querySelectorAll('.so-stake [data-v]'),function(b){b.onclick=function(){$('soStake').value=b.dataset.v}});
$('soBack').onclick=function(){if(G&&!G.done){if(!confirm('Leave now? Your round ends with your current score.'))return;finish()}ov.classList.remove('on')};
function open(){ov.classList.add('on');$('soBal').textContent=B().fmt(B().bal());$('soPre').hidden=!!(G&&!G.done);}
function show(on){var tr=document.querySelector('#rows .track'),ex=$('solCard');if(!tr)return;if(!on){if(ex)ex.remove();return}if(ex)return;
  var b=document.createElement('button');b.className='g';b.id='solCard';
  b.innerHTML='<div class="cv" style="background:linear-gradient(160deg,#16a34a,#064e3b)"><span class="pv">Betora Originals</span><div class="tt">Solitaire<br>Race</div><div class="gl">🃏</div></div><div class="pl"><span class="n">Beta</span></div>';
  b.onclick=open;tr.appendChild(b)}
function feat(){var u=window.betoraUser;(u?u.token():Promise.resolve(null)).then(function(t){return fetch('/api/features',{headers:t?{Authorization:'Bearer '+t}:{}})}).then(function(r){return r.json()}).then(function(j){show(!!j.solitaire)}).catch(function(){show(false)})}
window.addEventListener('betora-auth',feat);feat();setInterval(feat,60000);
})();
