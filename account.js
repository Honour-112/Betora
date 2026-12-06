(function(){
var $=function(i){return document.getElementById(i)},B=function(){return window.betora};
/* DEMO ONLY: fixed example rates and placeholder addresses. No real funds move on this site. */
var RATE={BTC:95000,SOL:140,USDT:1,USDC:1},DEC={BTC:6,SOL:4,USDT:2,USDC:2},NAME={BTC:'Bitcoin',USDT:'Tether USD',SOL:'Solana',USDC:'USD Coin'},FEE={BTC:.02,USDT:.015,SOL:.015,USDC:.015};
var ADDR={BTC:'DEMO-BTC-ADDRESS-NOT-REAL',USDT:'DEMO-USDT-ADDRESS-NOT-REAL',SOL:'DEMO-SOL-ADDRESS-NOT-REAL',USDC:'DEMO-USDC-ADDRESS-NOT-REAL'};
var dc='BTC',wc='BTC',paused=false;
function money(n){return '$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}
var css=document.createElement('style');css.textContent=
'.ac{display:none;position:fixed;top:0;left:64px;right:0;bottom:0;z-index:45;background:radial-gradient(120% 60% at 50% 0,#1a1440,#0b0a1c 60%,#07070f);overflow:auto;padding:14px}.ac.on{display:block}'+
'.ac-w{max-width:470px;margin:0 auto}.ac-h{display:flex;align-items:center;gap:10px;margin-bottom:12px}'+
'.ac-demo{background:#2a1f05;border:1px solid #6b5014;color:#ffd36b;border-radius:10px;padding:8px 12px;font-size:12px;margin-bottom:12px}'+
'.ac-av{width:54px;height:54px;border-radius:50%;background:linear-gradient(135deg,#ffb020,#e07b00);color:#1a1100;display:grid;place-items:center;font:800 24px Inter,sans-serif}'+
'.ac-who{flex:1;min-width:0}.ac-who b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ac-who small{color:var(--mute)}'+
'.ac-bal{margin:14px 0;font:800 34px Inter,sans-serif}.ac-bal small{display:block;font:500 13px Inter,sans-serif;color:var(--mute)}'+
'.ac-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ac-b{padding:14px;border-radius:10px;font-weight:700;font-size:16px;border:1px solid #a3ff12;color:#a3ff12;background:transparent}.ac-b.p{background:#a3ff12;color:#10200a}'+
'.ac-tiles{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}.ac-t{background:#16162a;border:1px solid #26263d;border-radius:12px;padding:18px 8px;font-weight:700}'+
'.ac-card{background:#14142a;border:1px solid #26263d;border-radius:16px;padding:14px;margin-top:12px}.ac-card h4{font-size:13px;color:var(--mute);margin-bottom:8px;font-weight:600}'+
'.ac-coins{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ac-coins button{padding:12px;border-radius:12px;background:#0e0e1e;border:1px solid #26263d;text-align:left;font-weight:700}.ac-coins button small{display:block;color:var(--mute);font-weight:500}.ac-coins button[aria-pressed=true]{border-color:#a3ff12;background:#16240e}'+
'.ac-in{width:100%;background:#0b0b18;border:1px solid #26263d;border-radius:10px;padding:12px;color:var(--ink);font:600 18px Inter,sans-serif}'+
'.ac-q{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.ac-q button{padding:7px 12px;border-radius:8px;background:#0e0e1e;border:1px solid #26263d}'+
'.ac-addr{margin-top:8px;padding:12px;border-radius:10px;border:1px dashed #6b5014;background:#120e02;word-break:break-all;font:600 13px ui-monospace,Consolas,monospace;color:#ffd36b}'+
'.ac-row{display:flex;justify-content:space-between;gap:8px;padding:6px 0;font-size:14px}.ac-row span:first-child{color:var(--mute)}'+
'.ac-msg{min-height:22px;text-align:center;font-weight:600;margin-top:10px}.ac-msg.w{color:#a3ff12}.ac-msg.l{color:#ff6b78}'+
'.ac-tx{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid #26263d;font-size:14px}.ac-tx:last-child{border:0}.ac-tx small{display:block;color:var(--mute)}'+
'@media(max-width:700px){.ac{left:0;bottom:58px}}';
document.head.appendChild(css);
var ov=document.createElement('div');ov.className='ac';ov.id='ac';ov.setAttribute('aria-label','My account');
function coinBtns(id){return '<div class="ac-coins" id="'+id+'">'+['BTC','USDT','SOL','USDC'].map(function(c,i){return '<button data-c="'+c+'" aria-pressed="'+(i===0)+'">'+NAME[c]+'<small>'+c+'</small></button>'}).join('')+'</div>'}
ov.innerHTML='<div class="ac-w"><div class="ac-h"><button class="btn alt" id="acBack">‹ Back</button><b id="acTitle" style="flex:1;text-align:center;font-size:18px">My account</b><span style="width:70px"></span></div>'+
'<div class="ac-demo">DEMO: play credits only. No real crypto is sent or received, and the addresses shown are placeholders.</div>'+
'<div id="acHome"><div class="ac-h"><div class="ac-av" id="acAv">?</div><div class="ac-who"><b id="acName">—</b><small id="acMail"></small></div><button class="btn alt" id="acOut">Sign out</button></div>'+
'<div class="ac-bal"><small>Total balance</small><span id="acBal">$0.00</span></div><div class="ac-two"><button class="ac-b p" id="acDep">Deposit</button><button class="ac-b" id="acWd">Withdraw</button></div>'+
'<div class="ac-tiles"><button class="ac-t" id="acTx">Transactions</button><button class="ac-t" id="acTop">Reset play credits</button></div></div>'+
'<div id="acDeposit" hidden><div class="ac-card"><h4>1. Select deposit currency</h4>'+coinBtns('acDc')+'</div><div class="ac-card"><h4>2. Amount in USD (min $20)</h4><input class="ac-in" id="acDa" type="number" inputmode="decimal" value="20" min="20" aria-label="Deposit amount in USD"><div class="ac-q"><button data-v="20">$20</button><button data-v="50">$50</button><button data-v="100">$100</button><button data-v="250">$250</button><button data-v="500">$500</button><button data-v="1000">$1,000</button></div><div class="ac-row"><span>Crypto to send (example rate)</span><b id="acDx"></b></div></div>'+
'<div class="ac-card"><h4 id="acDh">Demo address</h4><div class="ac-addr" id="acDad"></div><p class="mute" style="font-size:12px;margin-top:8px">Placeholder only. Nothing is sent. Tapping the button below adds demo credits.</p></div><button class="ac-b p" id="acDgo" style="width:100%;margin-top:12px">Confirm demo deposit</button><div class="ac-msg" id="acDm"></div></div>'+
'<div id="acWithdraw" hidden><div class="ac-card"><h4>1. Withdrawal currency</h4>'+coinBtns('acWc')+'</div><div class="ac-card"><h4>2. Your address</h4><input class="ac-in" id="acWa" type="text" placeholder="Paste your address" autocomplete="off" aria-label="Withdrawal address"></div>'+
'<div class="ac-card"><h4>3. Amount in USD ($10 to $50 per withdrawal)</h4><input class="ac-in" id="acWm" type="number" inputmode="decimal" value="20" min="10" max="50" aria-label="Withdrawal amount in USD"><div class="ac-row"><span>Fee</span><b id="acWf"></b></div><div class="ac-row"><span>You receive</span><b id="acWn"></b></div></div>'+
'<button class="ac-b p" id="acWgo" style="width:100%;margin-top:12px">Request withdrawal</button><div class="ac-msg" id="acWmsg"></div></div>'+
'<div id="acHist" hidden><div class="ac-card" id="acList"></div></div></div>';
document.body.appendChild(ov);
function view(v){['Home','Deposit','Withdraw','Hist'].forEach(function(n){$('ac'+n).hidden=n!==v});$('acTitle').textContent={Home:'My account',Deposit:'Deposit funds',Withdraw:'Withdraw',Hist:'Transactions'}[v];ov.dataset.v=v;
  if(v==='Home')home();if(v==='Deposit')dep();if(v==='Withdraw'){wd();load()}if(v==='Hist')load()}
function home(){var u=window.betoraUser||{};$('acBal').textContent=money(B().bal());var n=u.name||(u.email||'Player').split('@')[0];$('acName').textContent=n;$('acMail').textContent=u.email||'';$('acAv').textContent=n.charAt(0).toUpperCase()}
function api(method,body){return window.betoraUser.token().then(function(t){return fetch('/api/tx',{method:method,headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined})}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error||'Error');return j})})}
function dep(){var usd=+$('acDa').value||0,x=usd/RATE[dc];$('acDx').textContent=(usd>0?'≈ '+x.toFixed(DEC[dc]):'—')+' '+dc;$('acDh').textContent=NAME[dc]+' ('+dc+') demo address';$('acDad').textContent=ADDR[dc]}
function wd(){var usd=+$('acWm').value||0,fee=Math.round(usd*FEE[wc]*100)/100;$('acWf').textContent=money(fee)+' ('+(FEE[wc]*100).toFixed(1)+'%)';$('acWn').textContent=money(Math.max(0,usd-fee));
  $('acWgo').disabled=paused;if(paused){$('acWmsg').className='ac-msg l';$('acWmsg').textContent='Withdrawals are paused right now.'}else if($('acWmsg').textContent==='Withdrawals are paused right now.')$('acWmsg').textContent=''}
function load(){if(!window.betoraUser)return;api('GET').then(function(j){paused=!j.withdrawals;if(ov.dataset.v==='Withdraw')wd();
  $('acList').innerHTML=j.tx.length?j.tx.map(function(t){return '<div class="ac-tx"><div><b>'+(t.type==='deposit'?'Deposit':'Withdrawal')+' · '+t.coin+'</b><small>'+new Date(t.t).toLocaleString()+' · '+t.status+'</small></div><b>'+(t.type==='deposit'?'+':'−')+money(t.usd)+'</b></div>'}).join(''):'<p class="mute">No transactions yet.</p>'}).catch(function(){})}
function pick(id,fn){[].forEach.call($(id).children,function(b){b.onclick=function(){[].forEach.call($(id).children,function(c){c.setAttribute('aria-pressed',c===b)});fn(b.dataset.c)}})}
pick('acDc',function(c){dc=c;dep()});pick('acWc',function(c){wc=c;wd()});
[].forEach.call(ov.querySelectorAll('.ac-q [data-v]'),function(b){b.onclick=function(){$('acDa').value=b.dataset.v;dep()}});
$('acDa').oninput=dep;$('acWm').oninput=wd;
$('acDep').onclick=function(){$('acDm').textContent='';view('Deposit')};$('acWd').onclick=function(){$('acWmsg').textContent='';view('Withdraw')};$('acTx').onclick=function(){view('Hist')};
$('acTop').onclick=function(){B().set(10000);B().toast('Play credits reset to $10,000');home()};
$('acOut').onclick=function(){var s=document.getElementById('authSignOut');if(s)s.click();ov.classList.remove('on')};
$('acBack').onclick=function(){if(ov.dataset.v&&ov.dataset.v!=='Home')view('Home');else ov.classList.remove('on')};
$('acDgo').onclick=function(){var usd=+$('acDa').value,m=$('acDm');if(!(usd>=20)){m.className='ac-msg l';m.textContent='Minimum deposit is $20';return}
  $('acDgo').disabled=true;api('POST',{type:'deposit',coin:dc,usd:usd}).then(function(j){B().set(B().bal()+j.rec.usd);m.className='ac-msg w';m.textContent='Demo deposit added: '+money(j.rec.usd)+' credits.';}).catch(function(e){m.className='ac-msg l';m.textContent=e.message}).then(function(){$('acDgo').disabled=false})};
$('acWgo').onclick=function(){var usd=+$('acWm').value,m=$('acWmsg'),a=$('acWa').value.trim();
  if(!(usd>=10&&usd<=50)){m.className='ac-msg l';m.textContent='Withdrawals are $10 to $50';return}
  if(B().bal()<usd){m.className='ac-msg l';m.textContent='Not enough credits';return}
  if(a.length<10){m.className='ac-msg l';m.textContent='Enter a valid address';return}
  $('acWgo').disabled=true;api('POST',{type:'withdraw',coin:wc,usd:usd,address:a}).then(function(j){B().set(B().bal()-j.rec.usd);m.className='ac-msg w';m.textContent='Request submitted. Fee '+money(j.rec.fee)+', you receive '+money(j.rec.net)+'. (Demo: nothing is sent.)'}).catch(function(e){m.className='ac-msg l';m.textContent=e.message}).then(function(){$('acWgo').disabled=paused})};
function open(){ov.classList.add('on');view('Home')}
document.addEventListener('click',function(e){if(e.target.closest('#accountBtn')&&window.betoraUser){e.stopImmediatePropagation();e.preventDefault();open()}},true);
setInterval(function(){if(ov.classList.contains('on')&&ov.dataset.v==='Home')home()},2000);
})();
