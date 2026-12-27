/* Audit Exchange: every stat in _data/stats.yml is a market with its own tank. Everything is visible, nothing needs a click.
   _data/exchange.yml picks the view: markets, or book (the same markets next to an order book of findings) */
(function(){
  var root=document.getElementById("exRoot");if(!root)return;
  var data=JSON.parse(document.getElementById("exData").textContent),stats=data.stats||[],reports=data.reports||[];if(!stats.length)return;
  var MODE=root.dataset.mode=root.dataset.mode==="book"?"book":"markets",N=60,PW=186,Y0=8,Y1=64,C=[];
  var COL={accent:"var(--stx-accent)",up:"var(--stx-up)",down:"var(--stx-down)",flat:"var(--stx-flat)",none:"transparent"};
  var ICON={"VULN":'<rect x="7.5" y="8" width="9" height="12" rx="4.5"/><path d="M9 8a3 3 0 0 1 6 0M7.5 12h-4M7.5 16l-3.5 2.500M7.5 10l-3-3M16.5 12h4M16.5 16l3.5 2.500M16.5 10l3-3M12 12v8"/>',
    "H+C":'<path d="M12 3.5 21.5 20h-19zM12 10v4.500M12 17.200v.1"/>',"LOC":'<path d="M8.5 7 3 12l5.5 5M15.5 7l5.5 5-5.5 5M13.5 4.500l-3 15"/>',"TVL":'<rect x="4.5" y="10.5" width="15" height="10.5" rx="3"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3M12 14.500v2.5"/>'};
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  function rnd(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  function smooth(P){var d="M"+P[0][0].toFixed(1)+","+P[0][1].toFixed(1);
    for(var k=0;k<P.length-1;k++){var a=P[k-1]||P[k],b=P[k],c=P[k+1],e=P[k+2]||c;
      d+=" C"+(b[0]+(c[0]-a[0])/6).toFixed(1)+","+(b[1]+(c[1]-a[1])/6).toFixed(1)+" "+(c[0]-(e[0]-b[0])/6).toFixed(1)+","+(c[1]-(e[1]-b[1])/6).toFixed(1)+" "+c[0].toFixed(1)+","+c[1].toFixed(1)}
    return d}
  function chart(s,si){
    var t=s.trend&&s.trend.length>1?s.trend:[0,0],R=rnd(si*977+13),rg=Math.max.apply(0,t)-Math.min.apply(0,t)||1,v=[],k;
    for(k=0;k<N;k++){var p=k/(N-1)*(t.length-1),lo=Math.floor(p),hi=Math.min(lo+1,t.length-1);v.push(t[lo]+(t[hi]-t[lo])*(p-lo)+(k===N-1?0:(R()-.5)*rg*.09))}
    var mn=Math.min.apply(0,v),mx=Math.max.apply(0,v),val=String(s.value),pre=(val.match(/^[^0-9]*/)||[""])[0],suf=val.replace(/^[^0-9]*[0-9.,]+/,"").replace("+","");
    function y(z){return Y0+(1-(z-mn)/(mx-mn||1))*(Y1-Y0)}
    function fmt(z){return pre+Math.max(0,Math.round(z))+suf}
    var P=v.map(function(z,k){return[k/(N-1)*PW,y(z)]}),d=smooth(P),e=P[N-1],in_="",g;
    C[si]={v:v,P:P,fmt:fmt};
    for(g=12;g<=60;g+=24)in_+='<line class="stx-tc-grid" x1="0" x2="'+PW+'" y1="'+g+'" y2="'+g+'"/>';
    for(k=0;k<30;k++){var h2=3+Math.min(1,Math.abs(v[Math.min(N-1,k*2+2)]-v[k*2])/(mx-mn||1)*5+R()*.25)*12;in_+='<rect class="stx-tc-vol" x="'+(k*PW/30+.6).toFixed(1)+'" y="'+(84-h2).toFixed(1)+'" width="'+(PW/30-1.8).toFixed(1)+'" height="'+h2.toFixed(1)+'" rx=".6"/>'}
    return '<div class="stx-tc done" data-w="'+PW/200+'"><svg class="stx-tcs" viewBox="0 0 200 84" preserveAspectRatio="none" aria-hidden="true"><path class="stx-tc-area" d="'+d+" L"+PW+',84 L0,84 Z"/><path class="stx-tc-line" d="'+d+'"/>'+in_+'<line class="stx-tc-cross" y1="2" y2="84"/></svg><span class="stx-tc-dot" style="left:'+e[0]/2+"%;top:"+e[1]/84*100+'%"></span><span class="stx-tc-hd"></span><span class="stx-tc-tip"></span><div class="stx-tc-hit"></div></div>'}
  function change(s){var c=String(s.change||""),d=s.direction||"flat";if(!c)return "";if(!/\d/.test(c))c=c.replace("+","");return '<span class="mk-ch '+d+'">'+(d==="flat"?"":'<svg viewBox="0 0 10 10" aria-hidden="true"><path d="'+(d==="down"?"M1 2.500h8L5 8.500z":"M1 7.500h8L5 1.500z")+'"/></svg>')+esc(c)+'</span>'}
  function meter(s){var m=s.meter,h="";if(!m)return h;h='<div class="mk-m"><p><span>'+esc(m.label)+'</span><b>'+(m.chips?m.chips.map(esc).join(", "):esc(m.text))+'</b></p>';
    if(m.bar)h+='<div class="stx-bar">'+m.bar.map(function(g){var c=g.colour||g.color;return '<span class="stx-seg" style="flex:'+(+g.size||0)+' 1 0;background:'+esc(COL[c]||c||COL.accent)+'"></span>'}).join("")+'</div>';
    return h+'</div>'}
  function kv(s){return '<dl class="mk-d">'+(s.details||[]).map(function(x){return '<div><dt>'+esc(x.label)+'</dt><dd>'+esc(x.value)+'</dd></div>'}).join("")+'</dl>'}
  var h='<header class="mk-head"><h3>Audit Exchange</h3><span class="mk-open">Open for audits</span><time id="mkClock"></time></header><div class="mk-body"><div class="mk-grid" id="stxCards">'
    +stats.map(function(s,i){return '<article class="mk" style="--stx-accent:'+esc(s.accent)+'"><div class="mk-top"><i class="mk-coin"><svg viewBox="0 0 24 24" aria-hidden="true">'+(ICON[s.sym]||'<circle cx="12" cy="12" r="6"/>')+'</svg></i><b>'+esc(s.sym)+'<small>/DFB</small></b>'+change(s)+'</div>'
      +'<div class="mk-price"><strong>'+esc(s.value)+'</strong><span>'+esc(s.label)+'</span></div>'+chart(s,i)+'<div class="mk-info">'+meter(s)+kv(s)+'</div></article>'}).join("")+'</div>';
  if(MODE==="book"){
    var num=function(x){return parseInt(String(x).replace(/\D/g,""),10)||0},by={};stats.forEach(function(s){by[s.sym]=s});
    var all=by.VULN?num(by.VULN.value):0,bar=by["H+C"]&&by["H+C"].meter&&by["H+C"].meter.bar||[],cr=bar[0]?+bar[0].size:0,hi=bar[1]?+bar[1].size:0,rest=Math.max(0,all-cr-hi),big=Math.max(cr,hi,rest)||1;
    h+='<aside class="mk-side"><h4>Findings book</h4><table class="mk-book"><thead><tr><th>Severity</th><th>Found</th><th>Share</th></tr></thead><tbody>'+[["Critical",cr,"#ff6b6a"],["High",hi,"#ffb65c"],["Medium and low",rest,"#58bdf2"]].map(function(x){return '<tr style="--c:'+x[2]+';--w:'+(x[1]/big*100).toFixed(1)+'%"><td>'+x[0]+'</td><td>'+x[1]+(x[0].length>8&&/\+/.test(by.VULN.value)?"+":"")+'</td><td>'+Math.round(x[1]/(all||1)*100)+'%</td></tr>'}).join("")+'</tbody></table>'
      +'<h4>Latest reports '+(data.note?'<small>'+esc(data.note)+'</small>':'')+'</h4><ul class="mk-feed">'+reports.slice(0,5).map(function(r){return '<li data-s="'+esc(r.s)+'"><time>'+esc(r.d)+'</time><span>'+esc(r.n)+'</span><b>'+esc(r.s)+'</b></li>'}).join("")+'</ul></aside>'}
  root.innerHTML=h+'</div>';
  root.querySelectorAll(".mk").forEach(function(el,si){
    var box=el.querySelector(".stx-tc"),hit=box.querySelector(".stx-tc-hit"),cross=box.querySelector(".stx-tc-cross"),hd=box.querySelector(".stx-tc-hd"),tip=box.querySelector(".stx-tc-tip"),c=C[si];
    function off(){box.classList.remove("hov")}
    hit.addEventListener("pointermove",function(e){var r=box.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*200;if(x<0||x>PW){off();return}
      var i=Math.max(0,Math.min(N-1,Math.round(x/PW*(N-1)))),p=c.P[i];cross.setAttribute("x1",p[0]);cross.setAttribute("x2",p[0]);
      hd.style.left=tip.style.left=p[0]/2+"%";hd.style.top=tip.style.top=p[1]/84*100+"%";tip.textContent=c.fmt(c.v[i]);box.classList.add("hov")});
    hit.addEventListener("pointerleave",off);hit.addEventListener("pointercancel",off)});
  var ck=document.getElementById("mkClock");function tick(){if(ck.isConnected){ck.textContent=new Date().toISOString().slice(11,19)+" UTC";setTimeout(tick,1000-Date.now()%1000)}}tick();
})();
