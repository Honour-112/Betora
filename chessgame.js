(function(){
/*CHESS*/
var KN=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]],ORT=[[-1,0],[1,0],[0,-1],[0,1]],DIA=[[-1,-1],[-1,1],[1,-1],[1,1]],VAL=[0,100,320,330,500,900,0],MATE=30000;
var CR=[];for(var q=0;q<64;q++)CR[q]=15;CR[60]=12;CR[4]=3;CR[63]=14;CR[56]=13;CR[7]=11;CR[0]=7;
function sgn(x){return x>0?1:-1}
function setFEN(fen){var p={b:new Array(64).fill(0),t:1,c:0,ep:-1,hm:0,fm:1,k:[0,0]},a=fen.split(' '),i=0,ch,n,M={p:1,n:2,b:3,r:4,q:5,k:6};
  a[0].split('').forEach(function(c){if(c==='/')return;if(c>='1'&&c<='8'){i+=+c;return}var v=M[c.toLowerCase()],s=c===c.toLowerCase()?-1:1;p.b[i]=s*v;if(v===6)p.k[s>0?0:1]=i;i++});
  p.t=a[1]==='b'?-1:1;if(a[2]&&a[2]!=='-'){if(a[2].indexOf('K')>-1)p.c|=1;if(a[2].indexOf('Q')>-1)p.c|=2;if(a[2].indexOf('k')>-1)p.c|=4;if(a[2].indexOf('q')>-1)p.c|=8}
  if(a[3]&&a[3]!=='-')p.ep=(8-+a[3][1])*8+'abcdefgh'.indexOf(a[3][0]);p.hm=+a[4]||0;p.fm=+a[5]||1;return p}
function att(p,sq,by){var b=p.b,r=sq>>3,f=sq&7,i,rr,ff,d,x;
  rr=r+(by>0?1:-1);if(rr>=0&&rr<8){if(f>0&&b[rr*8+f-1]===by)return true;if(f<7&&b[rr*8+f+1]===by)return true}
  for(i=0;i<8;i++){rr=r+KN[i][0];ff=f+KN[i][1];if(rr>=0&&rr<8&&ff>=0&&ff<8&&b[rr*8+ff]===by*2)return true}
  for(rr=r-1;rr<=r+1;rr++)for(ff=f-1;ff<=f+1;ff++)if((rr!==r||ff!==f)&&rr>=0&&rr<8&&ff>=0&&ff<8&&b[rr*8+ff]===by*6)return true;
  for(i=0;i<4;i++){d=ORT[i];rr=r+d[0];ff=f+d[1];while(rr>=0&&rr<8&&ff>=0&&ff<8){x=b[rr*8+ff];if(x){if(x===by*4||x===by*5)return true;break}rr+=d[0];ff+=d[1]}}
  for(i=0;i<4;i++){d=DIA[i];rr=r+d[0];ff=f+d[1];while(rr>=0&&rr<8&&ff>=0&&ff<8){x=b[rr*8+ff];if(x){if(x===by*3||x===by*5)return true;break}rr+=d[0];ff+=d[1]}}
  return false}
function gen(p,caps){var b=p.b,t=p.t,mv=[],i,x,a,r,f,j,rr,ff,to,y,d,k;
  function add(fr,to,pr){if(pr){if(caps)mv.push({f:fr,t:to,p:5});else[5,4,3,2].forEach(function(z){mv.push({f:fr,t:to,p:z})})}else mv.push({f:fr,t:to})}
  for(i=0;i<64;i++){x=b[i];if(!x||sgn(x)!==t)continue;a=x*t;r=i>>3;f=i&7;
    if(a===1){var dir=-t,nr=r+dir,st=t>0?6:1,pr=t>0?0:7;
      if(nr>=0&&nr<8){
        if(!b[nr*8+f]){if(!caps||nr===pr)add(i,nr*8+f,nr===pr);if(!caps&&r===st&&!b[(r+2*dir)*8+f])mv.push({f:i,t:(r+2*dir)*8+f,e:'dp'})}
        for(k=-1;k<=1;k+=2){ff=f+k;if(ff<0||ff>7)continue;to=nr*8+ff;y=b[to];
          if(y&&sgn(y)!==t)add(i,to,nr===pr);else if(to===p.ep)mv.push({f:i,t:to,e:'ep'})}}}
    else if(a===2||a===6){var offs=a===2?KN:ORT.concat(DIA);
      for(j=0;j<offs.length;j++){rr=r+offs[j][0];ff=f+offs[j][1];if(rr<0||rr>7||ff<0||ff>7)continue;to=rr*8+ff;y=b[to];
        if(!y){if(!caps)mv.push({f:i,t:to})}else if(sgn(y)!==t)mv.push({f:i,t:to})}
      if(a===6&&!caps){var h=t>0?60:4;if(i===h&&!att(p,h,-t)){
        if((p.c&(t>0?1:4))&&!b[h+1]&&!b[h+2]&&b[h+3]===t*4&&!att(p,h+1,-t))mv.push({f:i,t:h+2,e:'ck'});
        if((p.c&(t>0?2:8))&&!b[h-1]&&!b[h-2]&&!b[h-3]&&b[h-4]===t*4&&!att(p,h-1,-t))mv.push({f:i,t:h-2,e:'cq'})}}}
    else{var ds=a===3?DIA:a===4?ORT:ORT.concat(DIA);
      for(j=0;j<ds.length;j++){d=ds[j];rr=r+d[0];ff=f+d[1];while(rr>=0&&rr<8&&ff>=0&&ff<8){to=rr*8+ff;y=b[to];
        if(!y){if(!caps)mv.push({f:i,t:to})}else{if(sgn(y)!==t)mv.push({f:i,t:to});break}rr+=d[0];ff+=d[1]}}}}
  return mv}
function make(p,m){var b=p.b,x=b[m.f],cap=b[m.t],t=p.t,a=x*t,u={c:p.c,ep:p.ep,hm:p.hm,x:x,cap:cap,epc:0};
  b[m.t]=x;b[m.f]=0;
  if(m.e==='ep'){var cs=m.t+(t>0?8:-8);u.epc=b[cs];b[cs]=0}
  else if(m.e==='ck'){b[m.t-1]=b[m.t+1];b[m.t+1]=0}else if(m.e==='cq'){b[m.t+1]=b[m.t-2];b[m.t-2]=0}
  if(m.p)b[m.t]=t*m.p;
  if(a===6)p.k[t>0?0:1]=m.t;
  p.c&=CR[m.f]&CR[m.t];p.ep=m.e==='dp'?(m.f+m.t)>>1:-1;p.hm=(a===1||cap)?0:p.hm+1;if(t<0)p.fm++;p.t=-t;return u}
function unmake(p,m,u){var b=p.b;p.t=-p.t;var t=p.t;b[m.f]=u.x;b[m.t]=u.cap;
  if(m.e==='ep'){b[m.t+(t>0?8:-8)]=u.epc}else if(m.e==='ck'){b[m.t+1]=b[m.t-1];b[m.t-1]=0}else if(m.e==='cq'){b[m.t-2]=b[m.t+1];b[m.t+1]=0}
  if(u.x*t===6)p.k[t>0?0:1]=m.f;p.c=u.c;p.ep=u.ep;p.hm=u.hm;if(t<0)p.fm--}
function legal(p){var out=[],ms=gen(p,false),t=p.t,i,u;for(i=0;i<ms.length;i++){u=make(p,ms[i]);if(!att(p,p.k[t>0?0:1],-t))out.push(ms[i]);unmake(p,ms[i],u)}return out}
function inCheck(p){return att(p,p.k[p.t>0?0:1],-p.t)}
function perft(p,d){if(!d)return 1;var ms=gen(p,false),t=p.t,n=0,i,u;for(i=0;i<ms.length;i++){u=make(p,ms[i]);if(!att(p,p.k[t>0?0:1],-t))n+=d===1?1:perft(p,d-1);unmake(p,ms[i],u)}return n}
function evalP(p){var b=p.b,s=0,i,x,a,sg,r,f,adv,cd,v,np=0;
  for(i=0;i<64;i++){x=b[i];if(x){a=x<0?-x:x;if(a>1&&a<6)np+=VAL[a]}}
  var end=np<2200;
  for(i=0;i<64;i++){x=b[i];if(!x)continue;sg=x>0?1:-1;a=x*sg;r=i>>3;f=i&7;adv=sg>0?7-r:r;cd=Math.abs(3.5-f)+Math.abs(3.5-r);v=VAL[a];
    if(a===1)v+=adv*(end?12:7)+((f===3||f===4)?adv*3:0);
    else if(a===2)v+=(5-cd)*10;else if(a===3)v+=(5-cd)*6;else if(a===5)v+=(5-cd)*2;
    else if(a===6)v+=end?(5-cd)*12:(adv===0?20:-adv*25)+((f===6||f===2)&&adv===0?15:0);
    s+=sg*v}
  return p.t*s}
function order(p,ms){var b=p.b;ms.forEach(function(m){var v=b[m.t],s=0;if(v)s=10*VAL[v<0?-v:v]-VAL[Math.abs(b[m.f])]/10;else if(m.e==='ep')s=1000;if(m.p)s+=VAL[m.p];m.s=s});return ms.sort(function(x,y){return y.s-x.s})}
var nodes=0,deadline=0,stopped=false,canStop=false;
function qs(p,alpha,beta){nodes++;var st=evalP(p);if(st>=beta)return st;if(st>alpha)alpha=st;
  var ms=order(p,gen(p,true)),t=p.t,i,u,sc;
  for(i=0;i<ms.length;i++){u=make(p,ms[i]);if(att(p,p.k[t>0?0:1],-t)){unmake(p,ms[i],u);continue}sc=-qs(p,-beta,-alpha);unmake(p,ms[i],u);if(sc>=beta)return sc;if(sc>alpha)alpha=sc}
  return alpha}
function nm(p,d,alpha,beta,ply){
  if(canStop&&(nodes&1023)===0&&Date.now()>deadline)stopped=true;if(stopped)return 0;
  if(d<=0)return qs(p,alpha,beta);nodes++;
  var t=p.t,chk=att(p,p.k[t>0?0:1],-t),ms=order(p,gen(p,false)),lg=0,best=-MATE,i,u,sc;
  for(i=0;i<ms.length;i++){u=make(p,ms[i]);if(att(p,p.k[t>0?0:1],-t)){unmake(p,ms[i],u);continue}lg++;
    sc=-nm(p,d-1,-beta,-alpha,ply+1);unmake(p,ms[i],u);if(stopped)return 0;
    if(sc>best)best=sc;if(sc>alpha)alpha=sc;if(alpha>=beta)break}
  if(!lg)return chk?-MATE+ply:0;return best}
var LV={easy:{d:1,ms:400,noise:110},medium:{d:3,ms:900,noise:10},hard:{d:6,ms:1700,noise:0}};
function think(p,level){var c=LV[level]||LV.medium,ms=order(p,legal(p)),best=ms[0],d,i,u,sc,t=p.t,bs,cur;
  if(ms.length<2)return best;deadline=Date.now()+c.ms;stopped=false;nodes=0;
  for(d=1;d<=c.d;d++){canStop=d>1;bs=-MATE-1;cur=null;var sc2=[];
    for(i=0;i<ms.length;i++){u=make(p,ms[i]);sc=-nm(p,d-1,c.noise?-MATE:-MATE,c.noise?MATE:-bs,1);unmake(p,ms[i],u);if(stopped)break;
      if(c.noise)sc+=(Math.random()-.5)*2*c.noise;if(sc>bs){bs=sc;cur=ms[i]}}
    if(stopped||!cur)break;best=cur;ms.splice(ms.indexOf(cur),1);ms.unshift(cur);if(Math.abs(bs)>MATE-100)break}
  return best}
function key(p){return p.b.join(',')+p.t+p.c+p.ep}
function insuf(p){var n=0,v=0;p.b.forEach(function(x){var a=Math.abs(x);if(a&&a!==6){n++;v=a}});return n===0||(n===1&&(v===2||v===3))}
function status(p,hist){var ms=legal(p),chk=inCheck(p);if(!ms.length)return chk?'mate':'stalemate';if(p.hm>=100)return 'fifty';if(insuf(p))return 'insufficient';
  var k=key(p),n=0;hist.forEach(function(h){if(h===k)n++});if(n>=3)return 'repeat';return chk?'check':'ok'}
/*END*/
if(typeof document==='undefined')return;
var B=function(){return window.betora},$=function(i){return document.getElementById(i)};
var MULT={easy:1.5,medium:2,hard:3},CG=null,level='medium',animInfo=null;
function pieceSvg(x){
  var t=Math.abs(x),w=x>0,f=w?'#fffdf6':'#231d19',s=w?'#231810':'#110c09',d=w?'#231810':'#cbbcae';
  var g='';
  if(t===1)g='<path d="M22.5 9c-2.2 0-4 1.8-4 4 0 .9.3 1.7.8 2.4-2 1.1-3.3 3.2-3.3 5.6 0 2 .9 3.8 2.4 5-3 1.1-5.9 5.5-5.9 10.5h20c0-5-2.9-9.4-5.9-10.5 1.5-1.2 2.4-3 2.4-5 0-2.4-1.3-4.5-3.3-5.6.5-.7.8-1.5.8-2.4 0-2.2-1.8-4-4-4z" fill="'+f+'" stroke="'+s+'" stroke-width="1.6" stroke-linejoin="round"/><path d="M11.5 36.5h22v3h-22z" fill="'+f+'" stroke="'+s+'" stroke-width="1.6" stroke-linejoin="round"/>';
  else if(t===2)g='<path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" fill="'+f+'" stroke="'+s+'" stroke-width="1.6" stroke-linejoin="round"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.04-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.99-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.99 2.5-3c1 0 1 3 1 3" fill="'+f+'" stroke="'+s+'" stroke-width="1.6" stroke-linejoin="round"/><circle cx="15" cy="15.5" r="1.2" fill="'+d+'"/><path d="M12 36.5h26v3H12z" fill="'+f+'" stroke="'+s+'" stroke-width="1.6" stroke-linejoin="round"/>';
  else if(t===3)g='<g fill="'+f+'" stroke="'+s+'" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 36c3.4-1 10.1.4 13.5-2 3.4 2.4 10.1 1 13.5 2 0 0 1.7.5 3 2-.7 1-1.7 1-3 .5-3.4-1-10.1.5-13.5-1-3.4 1.5-10.1 0-13.5 1-1.3.5-2.3.5-3-.5 1.3-1.9 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><circle cx="22.5" cy="8" r="2.5"/></g><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" fill="none" stroke="'+d+'" stroke-width="1.5" stroke-linecap="round"/>';
  else if(t===4)g='<g fill="'+f+'" stroke="'+s+'" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/><path d="M11 14h23" fill="none"/></g><path d="M14 17h17M14 29.5h17" fill="none" stroke="'+d+'" stroke-width="1.2"/>';
  else if(t===5)g='<g fill="'+f+'" stroke="'+s+'" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.3"/><circle cx="14" cy="9" r="2.3"/><circle cx="22.5" cy="8" r="2.3"/><circle cx="31" cy="9" r="2.3"/><circle cx="39" cy="12" r="2.3"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/></g><path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none" stroke="'+d+'" stroke-width="1.2"/>';
  else g='<g fill="'+f+'" stroke="'+s+'" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.6V6M20 8h5" fill="none"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z"/></g><path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0" fill="none" stroke="'+d+'" stroke-width="1.2"/>';
  return '<svg viewBox="0 0 45 45" aria-hidden="true">'+g+'</svg>';
}
var audioCtx=null;
function playTone(cap){
  try{
    var Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;
    if(!audioCtx)audioCtx=new Ctx();if(audioCtx.state==='suspended')audioCtx.resume();
    var o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime;
    o.type='triangle';o.frequency.setValueAtTime(cap?180:260,t);o.frequency.exponentialRampToValueAtTime(cap?75:110,t+0.07);
    g.gain.setValueAtTime(0.14,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.08);
    o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+0.085);
  }catch(e){}
}
var css=document.createElement('style');css.textContent=
'.ch{display:none;position:fixed;top:0;left:64px;right:0;bottom:0;z-index:40;background:radial-gradient(120% 70% at 50% 0,#3a2616,#1b120a 65%,#100a05);overflow:auto;padding:14px}.ch.on{display:block}'+
'html[data-theme=light] .ch{background:radial-gradient(120% 70% at 50% 0,#f5efe6,#e6dacb 65%,#d7c5af);color:#1f160f}'+
'.ch-w{max-width:470px;margin:0 auto}.ch-h{display:flex;align-items:center;gap:8px;margin-bottom:12px}'+
'.ch-card{background:#0009;border:1px solid #6b4423;border-radius:16px;padding:14px;margin-top:10px;color:#f5eadc}.ch-card p{color:#d8c2a6;font-size:13px;margin-top:8px}'+
'.ch-lv{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}.ch-lv button{padding:10px 4px;border-radius:10px;background:#24160c;border:1px solid #6b4423;font-weight:600;line-height:1.25;color:#f5eadc}.ch-lv button small{display:block;opacity:.8;font-weight:500}.ch-lv button[aria-pressed=true]{background:var(--acc);color:#1a1100;border-color:var(--acc)}'+
'.ch-st{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}.ch-st input{flex:1;min-width:110px;background:#120b05;border:1px solid #6b4423;border-radius:10px;padding:10px;color:#fff;font:700 18px Inter,sans-serif;text-align:center}.ch-st button{padding:10px 12px;border-radius:10px;background:#24160c;border:1px solid #6b4423;color:#f5eadc}'+
'.ch-b{display:grid;grid-template-columns:repeat(8,1fr);border:6px solid #3b2616;border-radius:6px;box-shadow:0 10px 30px #000a;overflow:hidden;position:relative}'+
'.ch-s{position:relative;aspect-ratio:1;display:grid;place-items:center;padding:0;border:0;overflow:visible}.ch-s.lt{background:linear-gradient(135deg,#ebd5ae,#dfc090)}.ch-s.dk{background:linear-gradient(135deg,#a97643,#8c5b2f)}'+
'.ch-p{width:100%;height:100%;display:grid;place-items:center;padding:5%;pointer-events:none;will-change:transform}.ch-p svg{width:100%;height:100%;filter:drop-shadow(0 2px 2px rgba(0,0,0,.35))}'+
'.ch-s.mv{z-index:6}'+
'.ch-s.lm{box-shadow:inset 0 0 0 100px rgba(246,206,70,.48)}.ch-s.sel{box-shadow:inset 0 0 0 100px rgba(90,200,90,.42)}.ch-s.ck{box-shadow:inset 0 0 0 100px rgba(225,45,45,.55)}'+
'.ch-s.tgt::after{content:"";position:absolute;width:28%;height:28%;border-radius:50%;background:rgba(0,0,0,.28);pointer-events:none}.ch-s.cap::after{content:"";position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,.3);pointer-events:none}'+
'.ch-c{position:absolute;font:700 10px Inter,sans-serif;color:#5b3a1a;opacity:.8;pointer-events:none}.ch-c.r{top:2px;left:3px}.ch-c.f{bottom:1px;right:3px}'+
'.ch-msg{text-align:center;font-weight:700;margin:10px 0;min-height:24px;color:#f0e0c8}.ch-msg.w{color:#b6f27a}.ch-msg.l{color:#ffb3b3}'+
'html[data-theme=light] .ch-msg{color:#3b2616}html[data-theme=light] .ch-msg.w{color:#15803d}html[data-theme=light] .ch-msg.l{color:#dc2626}'+
'@media(max-width:700px){.ch{left:0;bottom:58px}}';
document.head.appendChild(css);
var ov=document.createElement('div');ov.className='ch';ov.id='ch';ov.setAttribute('aria-label','Chess Stress game');
ov.innerHTML='<div class="ch-w"><div class="ch-h"><button class="btn alt" id="chBack">‹ Back</button><div class="crt">CHESS<b>STRESS</b></div><span style="flex:1"></span><span class="chipb">$<span id="chBal">0</span></span></div>'+
'<div class="ch-card" id="chPre"><b>Play Betora Bot</b><p>You play white and move first. Win by checkmate to get your payout. A draw returns your stake, and a loss or resignation loses it. Pawns promote to a queen.</p><div class="ch-lv" id="chLv"><button data-l="easy" aria-pressed="false">Easy<small>win pays 1.5×</small></button><button data-l="medium" aria-pressed="true">Medium<small>win pays 2×</small></button><button data-l="hard" aria-pressed="false">Hard<small>win pays 3×</small></button></div><div class="ch-st"><button data-v="100">100</button><button data-v="500">500</button><button data-v="1000">1,000</button><input id="chStake" type="number" inputmode="numeric" value="100" min="10" step="10" aria-label="Stake"></div><button class="btn" id="chGo" style="width:100%;margin-top:10px;padding:12px">Start game</button></div>'+
'<div id="chGame" hidden><div class="ch-msg" id="chTop"></div><div class="ch-b" id="chB"></div><button class="btn alt" id="chRes" style="width:100%;margin-top:12px">Resign</button></div><div class="ch-msg" id="chRs"></div></div>';
document.body.appendChild(ov);
function kingSq(){return CG.pos.k[CG.pos.t>0?0:1]}
function slideOffset(sq){
  if(!animInfo)return null;
  if(sq===animInfo.t)return [animInfo.f,animInfo.t];
  if(animInfo.rt!==undefined&&sq===animInfo.rt)return [animInfo.rf,animInfo.rt];
  return null;
}
function render(){var p=CG.pos,h='',i,x,r,f,cls,chk=(CG.st==='check'||CG.st==='mate')?kingSq():-1,slides=[];
  for(i=0;i<64;i++){x=p.b[i];r=i>>3;f=i&7;cls='ch-s '+(((r+f)&1)?'dk':'lt');
    if(CG.last&&(i===CG.last.f||i===CG.last.t))cls+=' lm';if(i===CG.sel)cls+=' sel';if(CG.tg[i])cls+=x?' cap':' tgt';if(i===chk)cls+=' ck';
    var sl=x?slideOffset(i):null,st='';
    if(sl){
      cls+=' mv';
      var df=(sl[0]&7)-(sl[1]&7),dr=(sl[0]>>3)-(sl[1]>>3);
      st=' style="transform:translate('+(df*100)+'%,'+(dr*100)+'%)"';
      slides.push(i);
    }
    h+='<button class="'+cls+'" data-i="'+i+'" aria-label="Square '+'abcdefgh'[f]+(8-r)+'">'+(x?'<span class="ch-p"'+st+'>'+pieceSvg(x)+'</span>':'')+(f===0?'<span class="ch-c r">'+(8-r)+'</span>':'')+(r===7?'<span class="ch-c f">'+'abcdefgh'[f]+'</span>':'')+'</button>'}
  $('chB').innerHTML=h;
  if(slides.length){
    var nodes=$('chB').children;
    void $('chB').offsetWidth;
    requestAnimationFrame(function(){
      slides.forEach(function(idx){
        var el=nodes[idx]&&nodes[idx].querySelector('.ch-p');
        if(el){el.style.transition='transform 240ms cubic-bezier(.22,1,.36,1)';el.style.transform='translate(0,0)'}
      });
    });
  }
  animInfo=null;
  $('chTop').textContent=CG.over?'':CG.thinking?'Betora Bot is thinking…':(CG.st==='check'?'Check! Your move':'Your move')}
function endGame(kind){
  CG.over=true;var n=B(),pay=0,msg,win=false;
  if(kind==='win'){pay=Math.floor(CG.stake*MULT[CG.level]);win=true;msg='Checkmate! You won $'+n.fmt(pay)+'!'}
  else if(kind==='draw'){pay=CG.stake;msg='Draw. Your stake is returned.'}
  else msg=kind==='resign'?'You resigned and lost $'+n.fmt(CG.stake)+'.':'Checkmate. You lost $'+n.fmt(CG.stake)+'.';
  if(pay)n.set(n.bal()+pay);
  var r=$('chRs');r.className='ch-msg '+(win?'w':kind==='draw'?'':'l');r.textContent=msg;
  $('chGame').hidden=true;$('chPre').hidden=false;$('chBal').textContent=n.fmt(n.bal())}
function after(){CG.st=status(CG.pos,CG.hist);
  if(CG.st==='mate'){render();setTimeout(function(){endGame(CG.pos.t===-1?'win':'lose')},420);return}
  if(CG.st==='stalemate'||CG.st==='fifty'||CG.st==='insufficient'||CG.st==='repeat'){render();setTimeout(function(){endGame('draw')},420);return}
  render()}
function play(m){
  var cap=!!CG.pos.b[m.t]||m.e==='ep';
  animInfo={f:m.f,t:m.t};
  if(m.e==='ck'){animInfo.rf=m.t+1;animInfo.rt=m.t-1}
  else if(m.e==='cq'){animInfo.rf=m.t-2;animInfo.rt=m.t+1}
  make(CG.pos,m);CG.hist.push(key(CG.pos));CG.last={f:m.f,t:m.t};CG.sel=-1;CG.tg={};
  playTone(cap);
  after();
  if(!CG.over&&CG.st!=='mate'&&CG.pos.t===-1){
    CG.thinking=true;
    $('chTop').textContent='Betora Bot is thinking…';
    setTimeout(function(){if(CG.over)return;var bm=think(CG.pos,CG.level);CG.thinking=false;if(bm)play(bm)},320);
  }else if(!CG.over&&CG.st!=='mate')CG.legal=legal(CG.pos);
}
$('chB').onclick=function(e){var s=e.target.closest('[data-i]');if(!s||!CG||CG.over||CG.thinking||CG.pos.t!==1)return;
  var i=+s.dataset.i,x=CG.pos.b[i];
  if(CG.sel>=0&&CG.tg[i]){play(CG.tg[i]);return}
  CG.tg={};CG.sel=-1;
  if(x>0){CG.sel=i;CG.legal.forEach(function(m){if(m.f===i&&(!CG.tg[m.t]||m.p===5))CG.tg[m.t]=m})}
  render()};
function start(){var n=B(),s=Math.max(0,Math.floor(+$('chStake').value)||0);
  if(s<10){n.toast('Minimum stake is $10');return}if(n.bal()<s){n.broke();return}
  n.set(n.bal()-s);var p=setFEN('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  CG={pos:p,stake:s,level:level,hist:[key(p)],last:null,sel:-1,tg:{},legal:legal(p),thinking:false,over:false,st:'ok'};animInfo=null;
  $('chRs').textContent='';$('chPre').hidden=true;$('chGame').hidden=false;$('chBal').textContent=n.fmt(n.bal());render()}
$('chGo').onclick=start;
$('chRes').onclick=function(){if(CG&&!CG.over&&confirm('Resign this game? You will lose your stake.'))endGame('resign')};
[].forEach.call($('chLv').children,function(b){b.onclick=function(){level=b.dataset.l;[].forEach.call($('chLv').children,function(c){c.setAttribute('aria-pressed',c===b)})}});
[].forEach.call(document.querySelectorAll('.ch-st [data-v]'),function(b){b.onclick=function(){$('chStake').value=b.dataset.v}});
$('chBack').onclick=function(){if(CG&&!CG.over){if(CG.thinking)return;if(!confirm('Leave now? This counts as resigning and you will lose your stake.'))return;endGame('resign')}ov.classList.remove('on')};
function open(){if(window.betoraRequireAuth&&!window.betoraUser){window.betoraRequireAuth(open);return}ov.classList.add('on');$('chBal').textContent=B().fmt(B().bal())}
window.betoraOpenChess=open;
function show(on){var tr=document.querySelector('#rows .track'),ex=$('chessCard');if(!tr)return;if(!on){if(ex)ex.remove();return}if(ex)return;
  var b=document.createElement('button');b.className='g';b.id='chessCard';
  b.innerHTML='<div class="cv img-cv" style="background:linear-gradient(160deg,#a8743f,#3b2616)"><img src="/assets/games/chess-stress.png" alt="Chess Stress" loading="lazy"></div><div class="pl"><span class="n">'+(120+Math.floor(Math.random()*700))+'</span> playing</div>';
  b.onclick=open;tr.appendChild(b)}
show(true);
})();
