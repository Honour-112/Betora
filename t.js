(function(){
var sid;try{sid=localStorage.getItem('b_sid');if(!sid){sid=Math.random().toString(36).slice(2)+Date.now().toString(36);localStorage.setItem('b_sid',sid)}}catch(e){sid='x'+Math.random().toString(36).slice(2)}
var G={cr:'crash',lm:'mines',sb:'bottle',dr:'dice',cf:'coin',so:'solitaire',ch:'chess'},q=[{t:'visit'}],top=false,seen={};
function cur(){for(var k in G){var e=document.getElementById(k);if(e&&e.classList.contains('on'))return G[k]}return 'lobby'}
var ft=null;
function add(e){q.push(e);if(q.length>=20){clearTimeout(ft);flush()}else{clearTimeout(ft);ft=setTimeout(flush,500)}}
function flush(){if(!q.length)return;var b=JSON.stringify({sid:sid,ev:q.splice(0,50)});
  try{if(!(navigator.sendBeacon&&navigator.sendBeacon('/api/track',new Blob([b],{type:'text/plain'}))))fetch('/api/track',{method:'POST',body:b,keepalive:true})}catch(e){}}
function num(s){return +String(s).replace(/[^\d]/g,'')||0}
var bal=document.getElementById('bal'),last=num(bal.textContent);
document.addEventListener('click',function(e){if(e.target.closest('#reset,#free')){top=true;setTimeout(function(){top=false},300)}},true);
new MutationObserver(function(){var n=num(bal.textContent),d=n-last;last=n;if(!d)return;add(top?{t:'topup',d:d}:{t:'bal',g:cur(),d:d});top=false}).observe(bal,{childList:true,characterData:true,subtree:true});
function watchAll(){Object.keys(G).forEach(function(k){if(seen[k])return;var el=document.getElementById(k);if(!el)return;seen[k]=true;var was=el.classList.contains('on');if(was)add({t:'open',g:G[k]});
  new MutationObserver(function(){var on=el.classList.contains('on');if(on&&!was)add({t:'open',g:G[k]});was=on}).observe(el,{attributes:true,attributeFilter:['class']})})}
watchAll();
var bodyObs=new MutationObserver(function(){watchAll();if(Object.keys(seen).length===Object.keys(G).length)bodyObs.disconnect()});
bodyObs.observe(document.body,{childList:true});
setInterval(flush,5000);addEventListener('pagehide',flush);
document.addEventListener('visibilitychange',function(){if(document.hidden)flush()});
})();
