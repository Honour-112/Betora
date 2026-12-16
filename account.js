(function(){
var $=function(i){return document.getElementById(i)},B=function(){return window.betora};

var COINS={
  BTC:{
    code:'BTC',
    name:'Bitcoin',
    sub:'BTC',
    rate:95000,
    dec:6,
    fee:.02,
    network:'Taproot Bitcoin Network',
    warn:'Send BTC Only',
    addr:'bc1prqfwgd6gemvk987jsku288yuwnkrplhcp8j6vpze25jtjt4v9c4sudqls6'
  },
  ETH:{
    code:'ETH',
    name:'Ethereum',
    sub:'ETH',
    rate:3200,
    dec:5,
    fee:.015,
    network:'Ethereum (ERC-20) Network',
    warn:'Send ETH Only',
    addr:'0xd75dbed86d1e217a2e8daa7e2c7b88e168cefe46'
  },
  SOL:{
    code:'SOL',
    name:'Solana',
    sub:'SOL',
    rate:140,
    dec:4,
    fee:.015,
    network:'Solana Network',
    warn:'Send SOL Only',
    addr:'FJ7BHeAzq8brLPfTajEH1pr8wDETx1WBhCaUELt36zr7'
  },
  STABLE:{
    code:'USDC / USDT',
    name:'Stablecoins',
    sub:'USDC • USDT',
    rate:1,
    dec:2,
    fee:.015,
    network:'Stablecoins Network',
    warn:'Send USDC / USDT Only',
    addr:'jziK6fSoaHExtxdHAyFUehv2i5HJfBHxYat939qL4Ko'
  }
};
var DEP_ORDER=['BTC','ETH','SOL','STABLE'];
var WD_ORDER=['BTC','ETH','SOL','STABLE'];
var dc='BTC',wc='BTC',paused=false,hasWithdrawn=false;
function wdKey(){var u=window.betoraUser||{};return 'betora_wd_'+(u.email||'p')}
function syncLocalWd(){try{if(localStorage.getItem(wdKey())==='1')hasWithdrawn=true}catch(e){}}
function markWdDone(){hasWithdrawn=true;try{localStorage.setItem(wdKey(),'1')}catch(e){}}
function minWd(){return hasWithdrawn?20:50}

function money(n){return '$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}

function coinIcon(c){
  if(c==='BTC')return '<span class="ac-ico btc" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M14.8 11.4c1-.5 1.6-1.3 1.4-2.6-.2-1.7-1.6-2.4-3.4-2.6V4h-1.4v2.1h-1.1V4H8.9v2.1H6.5v1.5h1c.6 0 .8.3.8.7v7.4c0 .4-.2.6-.7.6h-1V18h2.3v2h1.4v-2h1.1v2h1.4v-2c2.3-.1 3.9-.8 4.1-3 .2-1.6-.6-2.7-2.1-3.6zm-4.5-3.8c1.1 0 3-.2 3 1.3 0 1.4-1.9 1.3-3 1.3V7.6zm0 8.8v-3c1.3 0 3.6-.3 3.6 1.5 0 1.7-2.3 1.5-3.6 1.5z"/></svg></span>';
  if(c==='ETH')return '<span class="ac-ico eth" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 2.5L6.2 12.1 12 15.5l5.8-3.4L12 2.5zm0 14.3L6.2 13.4 12 21.5l5.8-8.1-5.8 3.4z"/></svg></span>';
  if(c==='SOL')return '<span class="ac-ico sol" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M5.5 15.8h11.3l1.7-1.8H7.2l-1.7 1.8zm0-4.9h11.3l1.7 1.8H7.2l-1.7-1.8zm13-3.1H7.2L5.5 6h11.3l1.7 1.8z" fill="url(#acSolG)"/></svg></span>';
  return '<span class="ac-ico stb" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><circle cx="9" cy="11" r="6" fill="#2775CA"/><text x="9" y="13.5" text-anchor="middle" fill="#fff" font-size="8" font-weight="700" font-family="Inter,sans-serif">$</text><circle cx="15.5" cy="13" r="6" fill="#26A17B" stroke="#111215" stroke-width="1.2"/><text x="15.5" y="15.5" text-anchor="middle" fill="#fff" font-size="7.5" font-weight="700" font-family="Inter,sans-serif">₮</text></svg></span>';
}

/* Self-contained ISO/IEC 18004 QR code generator (Versions 1-9, EC Level M, Byte mode) */
var qrSvg=(function(){
  var EXP=new Array(512),LOG=new Array(256),x=1;
  for(var i=0;i<255;i++){EXP[i]=x;EXP[i+255]=x;LOG[x]=i;x<<=1;if(x&256)x^=0x11d}
  function mul(a,b){return a&&b?EXP[LOG[a]+LOG[b]]:0}
  function rsGen(deg){
    var p=[1];
    for(var i=0;i<deg;i++){
      var np=new Array(p.length+1).fill(0);
      for(var j=0;j<p.length;j++){np[j]^=p[j];np[j+1]^=mul(p[j],EXP[i])}
      p=np;
    }
    return p;
  }
  function rsRem(data,ecLen){
    var g=rsGen(ecLen),res=data.slice();
    for(var k=0;k<ecLen;k++)res.push(0);
    for(var i=0;i<data.length;i++){
      var f=res[i];if(!f)continue;
      for(var j=0;j<g.length;j++)res[i+j]^=mul(g[j],f);
    }
    return res.slice(data.length);
  }
  /* [ecPerBlock, b1, d1, b2, d2, remBits, alignCoords] */
  var SPEC=[null,
    [10,1,16,0,0,0,[]],
    [16,1,28,0,0,7,[6,18]],
    [26,1,44,0,0,7,[6,22]],
    [18,2,32,0,0,7,[6,26]],
    [24,2,43,0,0,7,[6,30]],
    [16,4,27,0,0,7,[6,34]],
    [18,4,31,0,0,0,[6,22,38]],
    [22,2,38,2,39,0,[6,24,42]],
    [22,3,36,2,37,0,[6,26,46]]
  ];
  function bchFormat(d){
    var v=d<<10;
    for(var i=4;i>=0;i--)if((v>>(i+10))&1)v^=0x537<<i;
    return((d<<10)|v)^0x5412;
  }
  function bchVer(ver){
    var v=ver<<12;
    for(var i=5;i>=0;i--)if((v>>(i+12))&1)v^=0x1f25<<i;
    return(ver<<12)|v;
  }
  function build(text){
    var bytes=[];
    for(var i=0;i<text.length;i++)bytes.push(text.charCodeAt(i)&255);
    var ver=1;
    for(;ver<SPEC.length;ver++){
      var sp=SPEC[ver],cap=sp[1]*sp[2]+sp[3]*sp[4];
      if(bytes.length+2<=cap)break;
    }
    if(ver>=SPEC.length)ver=SPEC.length-1;
    var sp=SPEC[ver],ecLen=sp[0],b1=sp[1],d1=sp[2],b2=sp[3],d2=sp[4],rem=sp[5],align=sp[6];
    var totalData=b1*d1+b2*d2;

    var bits=[];
    function pushBits(val,len){for(var i=len-1;i>=0;i--)bits.push((val>>i)&1)}
    pushBits(4,4);
    pushBits(bytes.length,8);
    for(var i=0;i<bytes.length;i++)pushBits(bytes[i],8);
    var term=Math.min(4,totalData*8-bits.length);
    pushBits(0,term);
    while(bits.length%8)bits.push(0);
    var cw=[];
    for(var i=0;i<bits.length;i+=8){
      var v=0;for(var j=0;j<8;j++)v=(v<<1)|bits[i+j];cw.push(v);
    }
    var pad=0;
    while(cw.length<totalData){cw.push(pad%2===0?0xec:0x11);pad++}

    var blocks=[],ecs=[],pos=0;
    for(var b=0;b<b1+b2;b++){
      var len=b<b1?d1:d2,blk=cw.slice(pos,pos+len);pos+=len;
      blocks.push(blk);ecs.push(rsRem(blk,ecLen));
    }
    var finalCw=[],maxD=Math.max(d1,d2);
    for(var i=0;i<maxD;i++)for(var b=0;b<blocks.length;b++)if(i<blocks[b].length)finalCw.push(blocks[b][i]);
    for(var i=0;i<ecLen;i++)for(var b=0;b<ecs.length;b++)finalCw.push(ecs[b][i]);
    var stream=[];
    for(var i=0;i<finalCw.length;i++)for(var j=7;j>=0;j--)stream.push((finalCw[i]>>j)&1);
    for(var i=0;i<rem;i++)stream.push(0);

    var n=ver*4+17,m=[],fn=[];
    for(var r=0;r<n;r++){m.push(new Array(n).fill(0));fn.push(new Array(n).fill(false))}
    function setFn(r,c,v){if(r>=0&&r<n&&c>=0&&c<n){m[r][c]=v?1:0;fn[r][c]=true}}
    function finder(r0,c0){
      for(var dr=-1;dr<=7;dr++)for(var dc=-1;dc<=7;dc++){
        var r=r0+dr,c=c0+dc;if(r<0||r>=n||c<0||c>=n)continue;
        var in7=dr>=0&&dr<=6&&dc>=0&&dc<=6;
        var dark=in7&&(dr===0||dr===6||dc===0||dc===6||(dr>=2&&dr<=4&&dc>=2&&dc<=4));
        setFn(r,c,dark);
      }
    }
    finder(0,0);finder(0,n-7);finder(n-7,0);
    for(var i=8;i<n-8;i++){setFn(6,i,i%2===0);setFn(i,6,i%2===0)}
    for(var a=0;a<align.length;a++)for(var b=0;b<align.length;b++){
      var ar=align[a],ac=align[b];
      if((ar<9&&ac<9)||(ar<9&&ac>n-10)||(ar>n-10&&ac<9))continue;
      for(var dr=-2;dr<=2;dr++)for(var dc=-2;dc<=2;dc++){
        setFn(ar+dr,ac+dc,Math.max(Math.abs(dr),Math.abs(dc))!==1);
      }
    }
    setFn(4*ver+9,8,1);
    for(var i=0;i<9;i++){if(i!==6){setFn(8,i,0);setFn(i,8,0)}}
    for(var i=0;i<8;i++){setFn(8,n-1-i,0);if(i<7)setFn(n-1-i,8,0)}
    if(ver>=7){
      var vb=bchVer(ver);
      for(var i=0;i<18;i++){
        var bit=(vb>>i)&1,a=Math.floor(i/3),b=i%3;
        setFn(a,n-11+b,bit);setFn(n-11+b,a,bit);
      }
    }

    var idx=0,up=true;
    for(var col=n-1;col>0;col-=2){
      if(col===6)col--;
      for(var rowStep=0;rowStep<n;rowStep++){
        var r=up?n-1-rowStep:rowStep;
        for(var d=0;d<2;d++){
          var c=col-d;
          if(!fn[r][c]){m[r][c]=idx<stream.length?stream[idx++]:0}
        }
      }
      up=!up;
    }

    function maskBit(k,r,c){
      if(k===0)return(r+c)%2===0;
      if(k===1)return r%2===0;
      if(k===2)return c%3===0;
      if(k===3)return(r+c)%3===0;
      if(k===4)return(Math.floor(r/2)+Math.floor(c/3))%2===0;
      if(k===5)return((r*c)%2+(r*c)%3)===0;
      if(k===6)return((r*c)%2+(r*c)%3)%2===0;
      return((r+c)%2+(r*c)%3)%2===0;
    }
    function applyFormat(grid,mask){
      var fb=bchFormat((0<<3)|mask);
      for(var i=0;i<15;i++){
        var bit=(fb>>i)&1;
        if(i<6)grid[i][8]=bit;
        else if(i===6)grid[7][8]=bit;
        else if(i===7)grid[8][8]=bit;
        else if(i===8)grid[8][7]=bit;
        else grid[8][14-i]=bit;
        if(i<8)grid[8][n-1-i]=bit;
        else grid[n-15+i][8]=bit;
      }
    }
    function score(g){
      var pen=0,dark=0;
      for(var r=0;r<n;r++){
        var runR=1,runC=1;
        for(var c=0;c<n;c++){
          dark+=g[r][c];
          if(c>0){if(g[r][c]===g[r][c-1])runR++;else{if(runR>=5)pen+=runR-2;runR=1}
            if(g[c][r]===g[c-1][r])runC++;else{if(runC>=5)pen+=runC-2;runC=1}}
          if(r<n-1&&c<n-1){var s=g[r][c]+g[r][c+1]+g[r+1][c]+g[r+1][c+1];if(s===0||s===4)pen+=3}
        }
        if(runR>=5)pen+=runR-2;if(runC>=5)pen+=runC-2;
      }
      for(var r=0;r<n;r++)for(var c=0;c<=n-11;c++){
        var a='',b='';
        for(var k=0;k<11;k++){a+=g[r][c+k];b+=g[c+k][r]}
        if(a==='10111010000'||a==='00001011101')pen+=40;
        if(b==='10111010000'||b==='00001011101')pen+=40;
      }
      var pct=Math.abs(dark*100/(n*n)-50);
      return pen+Math.floor(pct/5)*10;
    }

    var best=null,bestPen=1e9;
    for(var k=0;k<8;k++){
      var g=m.map(function(row,r){return row.map(function(v,c){return fn[r][c]?v:(maskBit(k,r,c)?v^1:v)})});
      applyFormat(g,k);
      var p=score(g);
      if(p<bestPen){bestPen=p;best=g}
    }
    return best;
  }
  return function(text){
    var g=build(text),n=g.length,q=2,sz=n+q*2,d='';
    for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(g[r][c])d+='M'+(c+q)+','+(r+q)+'h1v1h-1z';
    return '<svg viewBox="0 0 '+sz+' '+sz+'" shape-rendering="crispEdges" role="img" aria-label="Deposit QR code"><rect width="'+sz+'" height="'+sz+'" fill="#fff"/><path d="'+d+'" fill="#0a0b0e"/></svg>';
  };
})();

var css=document.createElement('style');css.textContent=
'.ac{display:none;position:fixed;top:0;left:64px;right:0;bottom:0;z-index:45;background:radial-gradient(120% 60% at 50% 0,#191a20,var(--bg,#09090b) 60%,var(--bg,#09090b));overflow:auto;padding:16px 14px 36px;color:var(--ink,#f4f4f6)}.ac.on{display:block}'+
'.ac-w{max-width:480px;margin:0 auto}.ac-h{display:flex;align-items:center;gap:10px;margin-bottom:14px}'+
'.ac-av{width:54px;height:54px;border-radius:50%;background:linear-gradient(135deg,#ffb020,#e07b00);color:#1a1100;display:grid;place-items:center;font:800 24px Inter,sans-serif;flex:none}'+
'.ac-who{flex:1;min-width:0}.ac-who b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ac-who small{color:var(--mute,#8d8d98)}'+
'.ac-bal{margin:16px 0;font:800 34px Inter,sans-serif}.ac-bal small{display:block;font:500 13px Inter,sans-serif;color:var(--mute,#8d8d98)}'+
'.ac-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}'+
'.ac-b{padding:13px 14px;border-radius:10px;font-weight:700;font-size:15px;border:1px solid var(--line,#26272e);color:var(--ink,#f4f4f6);background:var(--panel,#16171a);transition:filter .15s,border-color .15s}'+
'.ac-b:hover{border-color:#3a3c46}'+
'.ac-b.p{background:var(--acc,#ffb020);color:#1a1100;border-color:var(--acc,#ffb020)}'+
'.ac-b.p:hover{filter:brightness(1.06)}'+
'.ac-tiles{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}'+
'.ac-t{background:var(--panel,#16171a);border:1px solid var(--line,#26272e);border-radius:12px;padding:18px 8px;font-weight:700;color:var(--ink,#f4f4f6)}'+
'.ac-t:hover{background:#1b1c20}'+
'.ac-card{background:var(--panel,#16171a);border:1px solid var(--line,#26272e);border-radius:16px;padding:14px;margin-top:12px}'+
'.ac-card h4{font-size:13px;color:var(--mute,#8d8d98);margin-bottom:8px;font-weight:600}'+
'.ac-coins{display:grid;grid-template-columns:1fr 1fr;gap:8px}'+
'.ac-coins button{display:flex;align-items:center;gap:10px;padding:11px 12px;border-radius:12px;background:#0e0f12;border:1px solid var(--line,#26272e);text-align:left;font-weight:700;transition:border-color .15s,background .15s}'+
'.ac-coins button span.ac-ct{min-width:0;flex:1}'+
'.ac-coins button strong{display:block;font-size:13.5px;line-height:1.2;color:var(--ink,#f4f4f6)}'+
'.ac-coins button small{display:block;color:var(--mute,#8d8d98);font-weight:500;font-size:11.5px;margin-top:2px}'+
'.ac-coins button[aria-pressed=true]{border-color:var(--acc,#ffb020);background:#241c0d}'+
'.ac-ico{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;flex:none;color:#fff}'+
'.ac-ico.btc{background:#f7931a}.ac-ico.eth{background:#627eea}.ac-ico.sol{background:#15161c;border:1px solid #353844}.ac-ico.stb{background:transparent;width:32px}'+
'.ac-in{width:100%;background:#0e0f12;border:1px solid var(--line,#26272e);border-radius:10px;padding:12px;color:var(--ink,#f4f4f6);font:600 18px Inter,sans-serif}'+
'.ac-q{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}'+
'.ac-q button{padding:7px 12px;border-radius:8px;background:#0e0f12;border:1px solid var(--line,#26272e);font-weight:600;font-size:12.5px;color:var(--ink,#f4f4f6)}'+
'.ac-row{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;font-size:14px}.ac-row span:first-child{color:var(--mute,#8d8d98)}'+
'.ac-msg{min-height:22px;text-align:center;font-weight:600;margin-top:10px}.ac-msg.w{color:#2ecc71}.ac-msg.l{color:#ff6b78}'+
'.ac-tx{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid var(--line,#26272e);font-size:14px}.ac-tx:last-child{border:0}.ac-tx small{display:block;color:var(--mute,#8d8d98)}'+
'.ac-note{background:#211908;border:1px solid #593e0a;color:#ffd36b;border-radius:12px;padding:10px 12px;font-size:12.5px;line-height:1.45;margin-top:0;margin-bottom:12px}'+

/* Deposit Funds panel matching reference layout + homepage palette */
'.dp-shell{background:var(--panel,#16171a);border:1px solid var(--line,#26272e);border-radius:20px;padding:18px;box-shadow:0 18px 50px rgba(0,0,0,.45),inset 0 1px 0 rgba(0,230,118,.12)}'+
'.dp-top{display:flex;align-items:center;gap:12px;margin-bottom:14px}'+
'.dp-badge{width:40px;height:40px;border-radius:12px;background:#0d2116;border:1px solid #1b4d32;color:#00e676;display:grid;place-items:center;font:800 18px Inter,sans-serif;flex:none}'+
'.dp-top h3{font:800 19px/1.15 Inter,sans-serif;color:var(--ink,#f4f4f6)}'+
'.dp-top p{font-size:12px;color:var(--mute,#8d8d98);margin-top:2px}'+
'.dp-x{margin-left:auto;width:34px;height:34px;border-radius:10px;background:#1d1f24;border:1px solid var(--line,#26272e);color:#00e676;font-size:16px;display:grid;place-items:center}'+
'.dp-pill{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-radius:12px;background:#101114;border:1px solid var(--line,#26272e);margin-bottom:16px;font-size:12.5px}'+
'.dp-pill b{color:#00e676;display:flex;align-items:center;gap:6px;font-weight:700}'+
'.dp-pill span{color:var(--mute,#8d8d98);font-weight:500}'+
'.dp-sec{margin-bottom:16px}'+
'.dp-sh{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;font-size:12.5px}'+
'.dp-sh label{font-weight:700;color:var(--ink,#f4f4f6)}'+
'.dp-rate{color:var(--mute,#8d8d98);font-family:ui-monospace,Consolas,monospace;font-size:11.5px}'+
'.dp-min{color:#00e676;font-weight:600;font-size:11.5px;text-align:right}'+
'#acDeposit .ac-coins button[aria-pressed=true]{border-color:#00e676;background:#0d2116;box-shadow:0 0 0 1px rgba(0,230,118,.25)}'+
'.dp-amt{display:flex;align-items:stretch;background:#0e0f12;border:1px solid var(--line,#26272e);border-radius:12px;overflow:hidden}'+
'.dp-pre{display:grid;place-items:center;padding:0 14px;background:#131519;border-right:1px solid var(--line,#26272e);color:#00e676;font:800 17px Inter,sans-serif}'+
'.dp-amt input{flex:1;min-width:60px;background:none;border:0;color:var(--ink,#f4f4f6);font:700 18px Inter,sans-serif;padding:11px 12px;outline:none}'+
'.dp-conv{display:flex;flex-direction:column;justify-content:center;align-items:flex-end;padding:6px 12px;text-align:right;white-space:nowrap}'+
'.dp-conv small{font-size:11px;color:var(--mute,#8d8d98)}'+
'.dp-conv b{font-size:13px;color:#00e676;font-family:ui-monospace,Consolas,monospace}'+
'#acDeposit .ac-q button.on{background:#00e676;color:#061a0e;border-color:#00e676;font-weight:800}'+
'.dp-qrbox{background:#101114;border:1px solid var(--line,#26272e);border-radius:16px;padding:14px}'+
'.dp-qrh{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}'+
'.dp-qrl{display:flex;align-items:center;gap:9px;min-width:0}'+
'.dp-qrl b{font:700 12.5px/1.2 ui-monospace,Consolas,monospace;color:var(--ink,#f4f4f6);letter-spacing:.3px}'+
'.dp-net{padding:5px 10px;border-radius:999px;border:1px solid #1b4d32;background:#0b1c12;color:#00e676;font-size:11px;font-weight:600;text-align:right;line-height:1.25}'+
'.dp-qrin{background:#0a0b0d;border:1px solid #1f2128;border-radius:14px;padding:16px 12px 12px}'+
'.dp-qrwrap{width:176px;margin:0 auto 14px;background:#fff;border-radius:16px;padding:10px 10px 8px;box-shadow:0 8px 24px rgba(0,0,0,.45)}'+
'.dp-qrwrap svg{display:block;width:100%;height:auto;border-radius:6px}'+
'.dp-scan{display:flex;align-items:center;justify-content:center;gap:5px;margin-top:6px;color:#111318;font:800 9.5px/1 Inter,sans-serif;letter-spacing:.6px}'+
'.dp-adrow{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}'+
'.dp-adrow span{font:700 11px ui-monospace,Consolas,monospace;color:var(--mute,#8d8d98)}'+
'.dp-warn{padding:3px 9px;border-radius:6px;background:#261b05;border:1px solid #593e0a;color:#ffb020;font-size:11px;font-weight:700}'+
'.dp-cpbox{display:flex;align-items:stretch;gap:8px}'+
'.dp-addr{flex:1;min-width:0;background:#111216;border:1px solid var(--line,#26272e);border-radius:10px;padding:10px 11px;word-break:break-all;font:600 12px/1.35 ui-monospace,Consolas,monospace;color:var(--ink,#f4f4f6)}'+
'.dp-copy{padding:0 14px;border-radius:10px;background:#00e676;color:#061a0e;font:800 12.5px Inter,sans-serif;display:flex;align-items:center;gap:6px;white-space:nowrap;flex:none}'+
'.dp-copy:hover{filter:brightness(1.07)}'+
'.dp-go{width:100%;margin-top:12px;padding:13px;border-radius:12px;background:#00e676;color:#061a0e;font:800 15px Inter,sans-serif}'+
'.dp-go:hover{filter:brightness(1.07)}.dp-go:disabled{opacity:.5}'+
'html[data-theme=light] .ac{background:radial-gradient(120% 60% at 50% 0,#ffffff,var(--bg,#f3f4f8) 60%,var(--bg,#f3f4f8))}'+
'html[data-theme=light] .ac-t:hover{background:#eef1f6}'+
'html[data-theme=light] .ac-coins button,html[data-theme=light] .ac-in,html[data-theme=light] .ac-q button,html[data-theme=light] .dp-amt,html[data-theme=light] .dp-addr{background:#f7f8fb}'+
'html[data-theme=light] .ac-coins button[aria-pressed=true]{background:#fff7e6}'+
'html[data-theme=light] .dp-shell{box-shadow:0 14px 40px rgba(0,0,0,.08)}'+
'html[data-theme=light] .dp-badge,html[data-theme=light] .dp-net,html[data-theme=light] #acDeposit .ac-coins button[aria-pressed=true]{background:#e8f9ef;color:#0a6b35;border-color:#7adca6}'+
'html[data-theme=light] .dp-pill,html[data-theme=light] .dp-qrbox,html[data-theme=light] .dp-pre{background:#eef2f7}'+
'html[data-theme=light] .dp-pill b,html[data-theme=light] .dp-min,html[data-theme=light] .dp-conv b{color:#0f8c46}'+
'html[data-theme=light] .dp-qrin{background:#f6f8fb;border-color:#dde1ea}'+
'html[data-theme=light] .dp-x{background:#eef1f6;color:#0f8c46}'+
'html[data-theme=light] .dp-warn{background:#fff7e6;border-color:#f5c26b;color:#9a5b00}'+
'html[data-theme=light] .ac-note{background:#fff8eb;border-color:#f5c26b;color:#7a4b00}'+
'@media(max-width:700px){.ac{left:0;bottom:58px;padding:12px 10px 28px}}'+
'@media(max-width:420px){.ac-coins{grid-template-columns:1fr}.dp-shell{padding:14px}.dp-pill,.dp-qrh,.dp-adrow{flex-wrap:wrap}.dp-qrwrap{width:154px}.dp-cpbox{flex-direction:column}.dp-copy{justify-content:center;padding:10px}}';
document.head.appendChild(css);

var ov=document.createElement('div');ov.className='ac';ov.id='ac';ov.setAttribute('aria-label','My account');
function coinBtns(id,list){
  return '<div class="ac-coins" id="'+id+'">'+list.map(function(c,i){
    var m=COINS[c];
    return '<button type="button" data-c="'+c+'" aria-pressed="'+(i===0)+'">'+coinIcon(c)+'<span class="ac-ct"><strong>'+m.name+'</strong><small>'+m.sub+'</small></span></button>';
  }).join('')+'</div>';
}

ov.innerHTML='<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="acSolG" x1="5" y1="6" x2="19" y2="18" gradientUnits="userSpaceOnUse"><stop stop-color="#00FFA3"/><stop offset="1" stop-color="#DC1FFF"/></linearGradient></defs></svg><div class="ac-w">'+
  '<div class="ac-h"><button class="btn alt" id="acBack">‹ Back</button><b id="acTitle" style="flex:1;text-align:center;font-size:18px">My account</b><span style="width:70px"></span></div>'+
  '<div id="acHome">'+
    '<div class="ac-card" style="margin-top:0">'+
      '<div class="ac-h" style="margin-bottom:0"><div class="ac-av" id="acAv">?</div><div class="ac-who"><b id="acName">—</b><small id="acMail"></small></div><button class="btn alt" id="acOut">Sign out</button></div>'+
      '<div class="ac-bal"><small>Total balance</small><span id="acBal">$0.00</span></div>'+
      '<div class="ac-two"><button class="ac-b p" id="acDep">Deposit</button><button class="ac-b" id="acWd">Withdraw</button></div>'+
    '</div>'+
    '<div class="ac-tiles"><button class="ac-t" id="acTx">Transactions</button><button class="ac-t" id="acTop">Reset play credits</button></div>'+
  '</div>'+
  '<div id="acDeposit" hidden>'+
    '<div class="dp-shell">'+
      '<div class="dp-top">'+
        '<div class="dp-badge">₮</div>'+
        '<div><h3>Deposit Funds</h3><p>Crypto Deposit &amp; Blockchain Settlement</p></div>'+
        '<button type="button" class="dp-x" id="acDxClose" aria-label="Close deposit">✕</button>'+
      '</div>'+
      '<div class="dp-pill"><b><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>Multi-Crypto Deposit (Global)</b><span>Min: $20.00 USD</span></div>'+
      '<div class="dp-sec">'+
        '<div class="dp-sh"><label>1. Select Deposit Currency</label><span class="dp-rate" id="acDrate"></span></div>'+
        coinBtns('acDc',DEP_ORDER)+
      '</div>'+
      '<div class="dp-sec">'+
        '<div class="dp-sh"><label for="acDa">2. Enter Deposit Amount in USD</label><span class="dp-min">Min: $20.00 ($20.00)</span></div>'+
        '<div class="dp-amt"><span class="dp-pre">$</span><input id="acDa" type="number" inputmode="decimal" value="20" min="20" aria-label="Deposit amount in USD"><div class="dp-conv"><small>Crypto to Send:</small><b id="acDx"></b></div></div>'+
        '<div class="ac-q" id="acDq"><button type="button" data-v="20" class="on">$20</button><button type="button" data-v="50">$50</button><button type="button" data-v="100">$100</button><button type="button" data-v="250">$250</button><button type="button" data-v="500">$500</button><button type="button" data-v="1000">$1,000</button></div>'+
      '</div>'+
      '<div class="dp-qrbox">'+
        '<div class="dp-qrh"><div class="dp-qrl" id="acDico"><span id="acDh">BTC (BTC) ADDRESS</span></div><div class="dp-net" id="acDnet"></div></div>'+
        '<div class="dp-qrin">'+
          '<div class="dp-qrwrap"><div id="acDqr"></div><div class="dp-scan"><svg viewBox="0 0 16 16" width="11" height="11" fill="currentColor"><path d="M1 1h5v5H1V1zm1 1v3h3V2H2zm8-1h5v5h-5V1zm1 1v3h3V2h-3zM1 10h5v5H1v-5zm1 1v3h3v-3H2zm9-1h1v2h-1v-2zm2 0h2v1h-2v-1zm-2 3h2v2h-2v-2zm3-1h1v3h-1v-3z"/></svg>SCAN WITH WALLET</div></div>'+
          '<div class="dp-adrow"><span id="acDlbl">DEPOSIT ADDRESS (BTC)</span><span class="dp-warn" id="acDwarn"></span></div>'+
          '<div class="dp-cpbox"><div class="dp-addr" id="acDad"></div><button type="button" class="dp-copy" id="acDcopy"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>COPY</span></button></div>'+
        '</div>'+
      '</div>'+
      '<button type="button" class="dp-go" id="acDgo">I\'ve Sent the Deposit</button>'+
      '<div class="ac-msg" id="acDm"></div>'+
    '</div>'+
  '</div>'+
  '<div id="acWithdraw" hidden>'+
    '<div class="ac-note"><strong>Withdrawal policy:</strong> Minimum withdrawal is <b>$50.00</b> for your first withdrawal and <b>$20.00</b> for subsequent withdrawals, due to frequent withdrawal requests from users.</div>'+
    '<div class="ac-card"><h4>1. Withdrawal currency</h4>'+coinBtns('acWc',WD_ORDER)+'</div>'+
    '<div class="ac-card"><h4>2. Your address</h4><input class="ac-in" id="acWa" type="text" placeholder="Paste your address" autocomplete="off" aria-label="Withdrawal address"></div>'+
    '<div class="ac-card"><h4 id="acWh">3. Amount in USD (min $50.00 first withdrawal)</h4><input class="ac-in" id="acWm" type="number" inputmode="decimal" value="50" min="50" aria-label="Withdrawal amount in USD"><div class="ac-row"><span>Minimum required</span><b id="acWmin">$50.00</b></div><div class="ac-row"><span>Fee</span><b id="acWf"></b></div><div class="ac-row"><span>You receive</span><b id="acWn"></b></div></div>'+
    '<button class="ac-b p" id="acWgo" style="width:100%;margin-top:12px">Request withdrawal</button><div class="ac-msg" id="acWmsg"></div>'+
  '</div>'+
  '<div id="acHist" hidden><div class="ac-card" id="acList"></div></div>'+
'</div>';
document.body.appendChild(ov);

function view(v){
  ['Home','Deposit','Withdraw','Hist'].forEach(function(n){$('ac'+n).hidden=n!==v});
  $('acTitle').textContent={Home:'My account',Deposit:'Deposit funds',Withdraw:'Withdraw',Hist:'Transactions'}[v];
  ov.dataset.v=v;
  if(v==='Home')home();
  if(v==='Deposit')dep();
  if(v==='Withdraw'){syncLocalWd();if(+$('acWm').value<minWd())$('acWm').value=minWd();wd();load()}
  if(v==='Hist')load();
}
function syncReset(){
  var off=!!(window.betoraCfg&&window.betoraCfg.reset===false);
  $('acTop').hidden=off;
  $('acTx').style.gridColumn=off?'1 / -1':'';
}
window.addEventListener('betora-cfg',syncReset);
function home(){
  syncReset();
  var u=window.betoraUser||{};
  $('acBal').textContent=money(B().bal());
  var n=u.name||(u.email||'Player').split('@')[0];
  $('acName').textContent=n;$('acMail').textContent=u.email||'';$('acAv').textContent=n.charAt(0).toUpperCase();
}
function api(method,body){
  return window.betoraUser.token().then(function(t){
    return fetch('/api/tx',{method:method,headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  }).then(function(r){
    var ct=r.headers.get('content-type')||'';
    if(ct.indexOf('application/json')===-1){
      if(!r.ok)throw new Error('Deposit request saved locally. Send funds to the wallet address above.');
      return {};
    }
    return r.json().then(function(j){if(!r.ok)throw new Error(j.error||'Error');return j});
  });
}

var lastQr='';
function dep(){
  var m=COINS[dc],usd=+$('acDa').value||0,x=usd/m.rate;
  var sym=dc==='STABLE'?'USDC/USDT':m.code;
  $('acDrate').textContent='1 '+(dc==='STABLE'?'USDC':m.code)+' ≈ '+money(m.rate);
  $('acDx').textContent=(usd>0?'≈ '+x.toFixed(m.dec):'—')+' '+sym;
  $('acDico').innerHTML=coinIcon(dc)+'<b>'+m.name.toUpperCase()+' ('+sym+')<br>ADDRESS</b>';
  $('acDnet').textContent=m.network;
  $('acDlbl').textContent='DEPOSIT ADDRESS ('+sym+')';
  $('acDwarn').textContent=m.warn;
  $('acDad').textContent=m.addr;
  if(lastQr!==dc){
    $('acDqr').innerHTML=qrSvg(m.addr);
    lastQr=dc;
  }
  [].forEach.call($('acDq').children,function(b){b.classList.toggle('on',+b.dataset.v===usd)});
}
function wd(){
  var m=COINS[wc],min=minWd(),usd=+$('acWm').value||0,fee=Math.round(usd*m.fee*100)/100,bal=B().bal();
  $('acWh').textContent='3. Amount in USD (min '+money(min)+(hasWithdrawn?' subsequent withdrawal)':' first withdrawal)');
  $('acWm').min=min;
  $('acWmin').textContent=money(min)+(hasWithdrawn?' (Subsequent)':' (First withdrawal)');
  $('acWf').textContent=money(fee)+' ('+(m.fee*100).toFixed(1)+'%)';
  $('acWn').textContent=money(Math.max(0,usd-fee));
  var low=bal<min;
  $('acWgo').disabled=paused||low;
  if(paused){$('acWmsg').className='ac-msg l';$('acWmsg').textContent='Withdrawals are paused right now.'}
  else if(low){$('acWmsg').className='ac-msg l';$('acWmsg').textContent='You need at least '+money(min)+' in your balance '+(hasWithdrawn?'for subsequent withdrawals':'for your first withdrawal')+' (current: '+money(bal)+').'}
  else if($('acWmsg').textContent==='Withdrawals are paused right now.'||$('acWmsg').textContent.indexOf('You need at least ')===0)$('acWmsg').textContent='';
}
function load(){
  if(!window.betoraUser)return;
  api('GET').then(function(j){
    paused=!j.withdrawals;
    if(j.hasWithdrawn||(j.tx&&j.tx.some(function(t){return t.type==='withdraw'})))markWdDone();
    if(ov.dataset.v==='Withdraw'){if(+$('acWm').value<minWd())$('acWm').value=minWd();wd()}
    $('acList').innerHTML=j.tx&&j.tx.length?j.tx.map(function(t){
      return '<div class="ac-tx"><div><b>'+(t.type==='deposit'?'Deposit':'Withdrawal')+' · '+t.coin+'</b><small>'+new Date(t.t).toLocaleString()+' · '+t.status+'</small></div><b>'+(t.type==='deposit'?'+':'−')+money(t.usd)+'</b></div>';
    }).join(''):'<p class="mute">No transactions yet.</p>';
  }).catch(function(){
    $('acList').innerHTML='<p class="mute">No transactions yet.</p>';
  });
}

function pick(id,fn){
  [].forEach.call($(id).children,function(b){
    b.onclick=function(){
      [].forEach.call($(id).children,function(c){c.setAttribute('aria-pressed',c===b)});
      fn(b.dataset.c);
    };
  });
}
pick('acDc',function(c){dc=c;dep()});
pick('acWc',function(c){wc=c;wd()});
[].forEach.call(ov.querySelectorAll('.ac-q [data-v]'),function(b){
  b.onclick=function(){$('acDa').value=b.dataset.v;dep()};
});
$('acDa').oninput=dep;$('acWm').oninput=wd;
$('acDep').onclick=function(){$('acDm').textContent='';view('Deposit')};
$('acWd').onclick=function(){$('acWmsg').textContent='';view('Withdraw')};
$('acTx').onclick=function(){view('Hist')};
$('acTop').onclick=function(){if(window.betoraCfg&&window.betoraCfg.reset===false)return;B().set(10000);B().toast('Play credits reset to $10,000');home()};
$('acOut').onclick=function(){var s=document.getElementById('authSignOut');if(s)s.click();ov.classList.remove('on')};
$('acBack').onclick=function(){if(ov.dataset.v&&ov.dataset.v!=='Home')view('Home');else ov.classList.remove('on')};
$('acDxClose').onclick=function(){view('Home')};

function copyAddr(){
  var txt=COINS[dc].addr,btn=$('acDcopy'),sp=btn.querySelector('span');
  function done(){
    sp.textContent='COPIED';
    if(B()&&B().toast)B().toast('Deposit address copied');
    setTimeout(function(){sp.textContent='COPY'},1800);
  }
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(txt).then(done).catch(fallback);
  }else fallback();
  function fallback(){
    var ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';
    document.body.appendChild(ta);ta.select();try{document.execCommand('copy');done()}catch(e){}
    document.body.removeChild(ta);
  }
}
$('acDcopy').onclick=copyAddr;

$('acDgo').onclick=function(){
  var usd=+$('acDa').value,m=$('acDm');
  if(!(usd>=20)){m.className='ac-msg l';m.textContent='Minimum deposit is $20';return}
  $('acDgo').disabled=true;
  api('POST',{type:'deposit',coin:dc,usd:usd}).then(function(j){
    if(j&&j.rec&&j.rec.credited&&typeof j.rec.usd==='number'){
      B().set(B().bal()+j.rec.usd);
      m.className='ac-msg w';m.textContent='Deposit credited: '+money(j.rec.usd)+'.';
    }else{
      m.className='ac-msg w';m.textContent='Deposit recorded! Send '+$('acDx').textContent.replace('≈ ','')+' to the address above. Credits are added after confirmation.';
    }
  }).catch(function(e){
    m.className='ac-msg l';m.textContent=(e&&e.message)||'Could not submit deposit request. Please try again.';
  }).then(function(){$('acDgo').disabled=false});
};

$('acWgo').onclick=function(){
  var usd=+$('acWm').value,m=$('acWmsg'),a=$('acWa').value.trim(),min=minWd();
  if(paused){m.className='ac-msg l';m.textContent='Withdrawals are paused right now.';return}
  if(B().bal()<min){m.className='ac-msg l';m.textContent='You need at least '+money(min)+' in your balance '+(hasWithdrawn?'for subsequent withdrawals':'for your first withdrawal');return}
  if(!(usd>=min)){m.className='ac-msg l';m.textContent='Minimum withdrawal is '+money(min)+(hasWithdrawn?' for subsequent withdrawals':' for your first withdrawal');return}
  if(B().bal()<usd){m.className='ac-msg l';m.textContent='Not enough credits';return}
  if(a.length<10){m.className='ac-msg l';m.textContent='Enter a valid address';return}
  $('acWgo').disabled=true;
  Promise.resolve(window.betoraFlushWallet&&window.betoraFlushWallet()).then(function(){
    return api('POST',{type:'withdraw',coin:wc,usd:usd,address:a});
  }).then(function(j){
    markWdDone();
    if(j&&j.rec){
      B().set(B().bal()-j.rec.usd);
      m.className='ac-msg w';m.textContent='Request submitted. Fee '+money(j.rec.fee)+', you receive '+money(j.rec.net)+'.';
    }else{
      m.className='ac-msg w';m.textContent='Withdrawal request submitted.';
    }
    wd();
  }).catch(function(e){m.className='ac-msg l';m.textContent=e.message}).then(function(){$('acWgo').disabled=paused||B().bal()<minWd()});
};

function open(startView){syncReset();ov.classList.add('on');view(startView||'Home')}
window.betoraOpenDeposit=function(){
  if(window.betoraUser){$('acDm').textContent='';open('Deposit');return}
  if(window.betoraRequireAuth)window.betoraRequireAuth(function(){$('acDm').textContent='';open('Deposit')});
};
document.addEventListener('click',function(e){if(e.target.closest('#accountBtn')&&window.betoraUser){e.stopImmediatePropagation();e.preventDefault();open('Home')}},true);
setInterval(function(){if(ov.classList.contains('on')&&ov.dataset.v==='Home')home()},2000);
})();
