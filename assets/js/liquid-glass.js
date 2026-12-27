/* DeFiBreacher liquid glass: draws the slow light behind the page and bends it inside the glass panes.
   No library. If WebGL is missing the page falls back to plain CSS glass (html.lg-off). */
(function () {
  var root = document.documentElement;
  var REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* small phones: no globe, the logos are plain sharp pictures in glass beads (liquid-glass.css, section 37) */
  if (innerWidth < 600) root.classList.add('lg-grid');

  /* ---- hire button in the top bar: opens the Hire Me box ---- */
  var sw = document.getElementById('theme-switcher');
  if (sw) {
    var hire = document.createElement('button');
    hire.type = 'button'; hire.className = 'lg-hire'; hire.textContent = 'Hire me';
    sw.parentNode.insertBefore(hire, sw);
    hire.addEventListener('click', function () {
      var word = document.querySelector('[data-key="business"]'), box = document.getElementById('popup-business');
      if (!word || !box) { var home = document.querySelector('#sidebar .site-title'); location.href = (home ? home.getAttribute('href').split('#')[0] : '/') + '#hire-me'; return; }      /* other pages: go to the box on the home page */
      if (!box.classList.contains('visible')) word.click();
      box.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'center' });
    });
  }

  if (location.hash === '#hire-me' && document.querySelector('.lg-hire')) window.addEventListener('load', function () { setTimeout(function () { document.querySelector('.lg-hire').click(); }, 500); });

  /* ---- logo: on the page it links to, a click scrolls up instead of loading the page again ---- */
  (function () {
    var a = document.getElementById('avatar'); if (!a) return;
    a.addEventListener('click', function (e) { if (a.pathname === location.pathname && a.host === location.host && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); window.scrollTo({ top: 0, behavior: REDUCE ? 'auto' : 'smooth' }); } });
  })();

  /* ---- name: now and then a few glass letters melt and come back cursed for a moment; on hover the melting runs through the whole name ---- */
  (function () {
    var gx = document.getElementById('dfb-gx'); if (!gx) return; var N = Array.from('DeFiBreacher'), CUR = { D: 'Đ₫', e: 'ɘ€Ə', F: 'Ƒ₣', i: 'ï¡!', B: 'ß฿', r: 'ɍя', a: 'ą@Δ', c: 'ç¢', h: 'ħ#' }, busy = 0;
    var d = document.createElement('div'); d.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="nm-goo" x="-10%" y="-30%" width="120%" height="170%" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 26 -9"/></filter></svg>'; document.body.appendChild(d);
    gx.className = 'nm'; gx.textContent = '';
    var list = N.map(function (ch, i) { var e = document.createElement('i'); e.innerHTML = '<b>' + ch + '</b><u aria-hidden="true"></u>'; e.style.setProperty('--c', i < 2 ? 'var(--dfb-brand-1)' : i < 4 ? 'var(--dfb-brand-2)' : 'color-mix(in srgb,var(--dfb-brand-3) 88%,var(--dfb-accent-2))'); gx.appendChild(e); return { e: e, ch: ch }; });
    function pick(s) { s = Array.from(s); return s[Math.floor(Math.random() * s.length)]; }
    function melt(some, gap) {
      if (busy || REDUCE) return; busy = 1; gx.classList.add('on'); some.forEach(function (l, k) { l.e.lastChild.textContent = pick(CUR[l.ch]); l.e.style.setProperty('--w', k * gap + 's'); l.e.classList.add('go'); });
      setTimeout(function () { some.forEach(function (l) { l.e.classList.remove('go'); }); gx.classList.remove('on'); busy = 0; }, 1750 + some.length * gap * 1000);
    }
    (function tick() { if (!document.hidden && gx.offsetWidth) melt(list.slice().sort(function () { return Math.random() - .5; }).slice(0, 1 + Math.floor(Math.random() * 3)), .16); setTimeout(tick, 2900 + Math.random() * 1800); })();
    gx.parentNode.addEventListener('mouseenter', function () { melt(list, .05); });
  })();

  /* ---- background + glass panes ---- */
  var cv = document.createElement('canvas'); cv.id = 'lg-gl'; cv.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(cv, document.body.firstChild);
  var gl = cv.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'low-power' });
  if (!gl) { cv.remove(); root.classList.add('lg-off'); return; }

  /* Phones and tablets allow only 8 WebGL canvases at a time and switch off the oldest one when there are more (that was the page background).
     So there a canvas that is far off the screen gives its place back, and is built again shortly before it comes into view.
     c: canvas, g: its context, near: the element to watch, make: builds everything on the context again */
  var PHONE = matchMedia('(pointer:coarse)').matches || innerWidth < 850;
  document.addEventListener('webglcontextlost', function (e) { e.target.style.visibility = 'hidden'; }, true);      /* never show the browser's broken picture */
  document.addEventListener('webglcontextrestored', function (e) { e.target.style.visibility = ''; }, true);
  function nap(c, g, near, make) {
    var x = PHONE && 'IntersectionObserver' in window && g.getExtension('WEBGL_lose_context'), want = true, down = false; if (!x) return;
    function go() { if (want && down) x.restoreContext(); else if (!want && !down && !g.isContextLost()) { c.nap = true; x.loseContext(); } }
    c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (!c.nap) return; down = true; setTimeout(go, 0); });
    c.addEventListener('webglcontextrestored', function () { if (!c.nap) return; down = false; try { make(); } catch (e) { if (window.console) console.warn('glass canvas not rebuilt:', e.message); } c.nap = false; go(); });
    new IntersectionObserver(function (e) { want = e[e.length - 1].isIntersecting; go(); }, { rootMargin: '300px 0px' }).observe(near);
  }
  window.dfbNap = nap;
  window.addEventListener('pageshow', function (e) { if (e.persisted) setTimeout(function () { if (gl.isContextLost()) location.reload(); }, 400); });      /* back button: the background was given to another page */

  /* shapes and glass edge shared by the page canvas and the topbar canvas */
  var HEAD = ['#ifdef GL_FRAGMENT_PRECISION_HIGH', 'precision highp float;', '#else', 'precision mediump float;', '#endif', 'uniform float T,G;'].join('\n');
  var SHAPES = [
    'uniform vec4 TL,TR,BP,BT,MN,MP,MT;uniform vec3 TG;uniform vec2 MX;uniform float TK;',
    'float bx(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return min(max(d.x,d.y),0.)+length(max(d,0.))-r;}',
    'float sm(float a,float b,float k){float m=max(k-abs(a-b),0.)/k;return min(a,b)-m*m*m*k*.1667;}',
    /* topbar: two pills that melt into one bar, plus the soft bulge towards the mouse */
    'float fT(vec2 p){float d=sm(bx(p-TL.xy,TL.zw,TL.w),bx(p-TR.xy,TR.zw,TR.w),TK);if(TG.z>1.)d=sm(d,length(p-TG.xy)-TG.z,36.);return d;}',
    'float fB(vec2 p){float k=2.+min(abs(BP.x-BT.x)*.55,46.);return sm(bx(p-BP.xy,BP.zw,BP.w),bx(p-BT.xy,BT.zw,BT.w),k);}',          /* drop inside the bar */
    'float fM(vec2 p){return bx(p-MN.xy,MN.zw,MX.x);}',                                                                              /* theme menu */
    'float fO(vec2 p){float k=2.+min(length(MP.xy-MT.xy)*.4,40.);return sm(bx(p-MP.xy,MP.zw,19.),bx(p-MT.xy,MT.zw,19.),k);}',        /* drop inside the menu */
    '#define GR(F) normalize(vec2(F(p+vec2(.8,0.))-F(p-vec2(.8,0.)),F(p+vec2(0.,.8))-F(p-vec2(0.,.8)))+1e-5)',
    'vec2 lens(float d,vec2 n,float W,float S,float gain,inout vec3 add){float k=clamp(1.+d/W,0.,1.);float b=1.-sqrt(max(1.-k*k,0.));',
    ' vec2 l=normalize(vec2(-.62+.18*sin(T*.21),-.78));float sp=pow(abs(dot(n,l)),4.);',
    ' float rim=smoothstep(2.3,.6,-d)*smoothstep(-.1,.6,-d);float glow=smoothstep(W*.8,0.,-d);',
    ' add+=vec3(.93,.99,1.)*gain*(rim*(.16+.95*sp)+glow*glow*.16*sp);',
    ' return -n*b*W*S*G;}'
  ].join('\n');
  /* topbar canvas: sits above the page, so the light on the glass stays visible while content scrolls under it */
  var TOP = HEAD + '\n' + SHAPES + '\n' + [
    'uniform vec2 O;uniform float Q,HH;uniform vec3 L1;',
    'void main(){vec2 p=O+vec2(gl_FragCoord.x,HH-gl_FragCoord.y)/Q;vec3 add=vec3(0.);float a=0.;float b=fT(p);float m=MN.w>1.&&MX.x>1.?fM(p):999.;float d=m<900.?sm(b,m,MX.y):b;',
    ' if(d<0.){vec2 e=vec2(.8,0.);',
    '  vec2 n=normalize(vec2(sm(fT(p+e.xy),m<900.?fM(p+e.xy):999.,MX.y)-sm(fT(p-e.xy),m<900.?fM(p-e.xy):999.,MX.y),sm(fT(p+e.yx),m<900.?fM(p+e.yx):999.,MX.y)-sm(fT(p-e.yx),m<900.?fM(p-e.yx):999.,MX.y))+1e-5);',
    '  lens(d,n,25.,1.7,1.,add);add+=vec3(.02,.028,.032);',
    '  if(b<0.&&BP.w>4.){float f=fB(p);if(f<0.){vec2 g=GR(fB);lens(f,g,13.,2.6,1.05,add);add+=vec3(.045,.055,.06);}else a+=.16*exp(-f/7.);}',
    '  if(m<0.&&MP.w>4.){float f=fO(p);if(f<0.){vec2 g=GR(fO);lens(f,g,15.,2.6,1.05,add);add+=vec3(.045,.055,.06);}else a+=.20*exp(-f/9.);}}',
    ' else{a=.36*exp(-d/15.);add+=L1*.10*exp(-d/9.)*smoothstep(-.3,1.,(p.y-TL.y)/TL.w);}',
    ' gl_FragColor=vec4(add,clamp(a,0.,1.))*G;}'
  ].join('\n');

  var SCN = [
    HEAD, 'uniform vec2 R,D;uniform vec3 B,L1,L2,L3,L4;',
    /* BACKGROUND: one slow liquid surface. h() is its height, the colour follows the height, the slope catches light,
       and folds run across it so every glass edge has something to bend.
       It is soft, so it is drawn small (SCN) and the glass bends that picture: far cheaper than computing it for every pixel */
    'float h(vec2 q){float a=1.5*sin(q.y*1.55+T*.050)+.8*sin(q.x*1.2-T*.041);float b=1.2*sin(q.x*1.75-T*.046+a*.45);',
    ' return .50*sin(q.x*1.35+q.y*2.1+a+T*.035)+.31*sin(q.y*2.7-q.x*2.2+b)+.19*sin(q.x*3.3+q.y*1.1+a*.8-b*.6);}',
    'vec3 scene(vec2 p){vec2 u=p/R;float as=R.x/R.y;vec2 q=vec2(u.x*as,u.y)*.92;',
    ' float v=h(q);vec2 g=vec2(h(q+vec2(.012,0.))-v,h(q+vec2(0.,.012))-v)/.012;',
    ' float w=v*6.4+T*.045;float fold=sin(w)+.28*sin(w*2.3+1.1);vec2 fg=g*(cos(w)*6.4+.28*2.3*6.4*cos(w*2.3+1.1));',
    ' float tone=clamp(u.x*.72+u.y*.38+.16*v,0.,1.2);',
    ' vec3 hue=mix(mix(L2,L3,smoothstep(.05,.62,tone)),L4,smoothstep(.55,1.08,tone));',
    ' vec3 n=normalize(vec3(-fg*.085,1.));vec3 l=normalize(vec3(-.50,-.66,.56));float df=max(dot(n,l),0.);float sp=pow(max(dot(n,normalize(l+vec3(0.,0.,1.))),0.),46.);',
    ' float body=smoothstep(-1.25,1.2,fold);',
    ' vec3 c=mix(B*.80,hue,.10+.52*body*(.35+.9*df));',
    ' c+=mix(hue,vec3(1.),.35)*sp*(.44)*smoothstep(-.6,.9,fold);',
    ' c+=L1*pow(1.-n.z,2.)*.20*body*.85;',
    ' return c*.84;}',      /* how bright the whole background is */

    'void main(){vec2 u=gl_FragCoord.xy/D;vec3 c=scene(vec2(u.x,1.-u.y)*R);float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(c+(n-.5)/255.,1.);}'
  ].join('\n');
  var FS = [
    HEAD, 'uniform vec2 R;uniform float Q;uniform vec3 B,L1,L2,L3,L4;',
    'uniform vec4 SB,DK,PL,RP;uniform vec2 PH;uniform vec3 DB,AV,EB;',

    'uniform sampler2D S;vec3 scene(vec2 p){vec2 u=clamp(p/R,.002,.998);return texture2D(S,vec2(u.x,1.-u.y)).rgb;}',
    SHAPES,
    'float fS(vec2 p){float d=bx(p-SB.xy,SB.zw,36.);if(EB.z>1.)d=sm(d,length(p-EB.xy)-EB.z,70.);return d;}',     /* pane, bulges to the mouse */
    'float fP(vec2 p){float e=min(abs(PL.y-PL.z)/110.,1.);',                                                       /* menu drop: head + tail that melt together */
    ' float a=bx(p-vec2(PL.x,PL.y),vec2(PL.w*(1.-.05*e)*PH.y,PH.x),PH.x);float t=PH.x*(1.-.42*e);float b=bx(p-vec2(PL.x,PL.z),vec2(PL.w*(1.-.30*e),t),t);return sm(a,b,34.+46.*e);}',
    'float fD(vec2 p){float d=bx(p-DK.xy,DK.zw,DK.w);return sm(d,length(p-DB.xy)-DB.z,26.);}',                     /* dock with a drop that rises */
    'float fA(vec2 p){return length(p-AV.xy)-AV.z;}',

    'float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}',
    'void main(){vec2 p=p_();vec3 c;vec3 add=vec3(0.);vec2 o=vec2(0.);float ink=0.,deep=0.;bool in_=false;',
    ' if(SB.z>1.&&p.x<SB.x+SB.z+60.){float d=fS(p);',
    '  if(d<0.){in_=true;vec2 n=GR(fS);o+=lens(d,n,46.,1.75,1.,add);o-=(p-SB.xy)*.07;ink=.12;add+=vec3(.022,.030,.034);',
    '   float e=fP(p);if(e<0.){vec2 m=GR(fP);o+=lens(e,m,13.,2.6,1.05,add);o-=(p-vec2(PL.x,PL.y))*.10;ink-=.02;add+=vec3(.045,.055,.06);}else ink+=.10*exp(-e/9.);',
    '   e=fD(p);if(e<0.){vec2 m=GR(fD);o+=lens(e,m,13.,2.4,.9,add);ink-=.10;add+=vec3(.045,.055,.06);}else ink+=.08*exp(-e/9.);',
    '   e=fA(p);if(e<0.){vec2 m=GR(fA);o+=lens(e,m,26.,2.2,.25,add);ink-=.12;add+=vec3(.03);}else ink+=.12*exp(-e/10.);}',
    '  else{vec2 n=GR(fS);vec2 l=normalize(vec2(-.62+.18*sin(T*.21),-.78));deep=.42*exp(-d/20.);add+=mix(L1,L3,.5)*.26*exp(-d/11.)*pow(max(dot(n,-l),0.),2.);}}',
    /* topbar: here only the bending, its light is drawn by the topbar canvas */
    ' if(TL.z>1.&&!in_&&p.y<TL.y+130.){float d=fT(p);if(d<0.){in_=true;vec2 n=GR(fT);o+=lens(d,n,25.,1.7,0.,add);ink=.10;',
    '  if(BP.w>4.){float e=fB(p);if(e<0.){vec2 m=GR(fB);o+=lens(e,m,13.,2.8,0.,add);o-=(p-BP.xy)*vec2(.05,.14);ink-=.06;}}}}',
    /* ripple from a press */
    ' if(in_&&RP.w>.002){vec2 v=p-RP.xy;float r=length(v);float x=r-RP.z;o+=v/max(r,1.)*sin(x*.16)*exp(-x*x/900.)*RP.w*34.;}',
    ' if(in_){float L=dot(o,o);if(L>4.){c=vec3(scene(p+o*.90).r,scene(p+o).g,scene(p+o*1.12).b);}else c=scene(p+o);',
    '  float lu=dot(c,vec3(.3,.6,.1));ink+=.70*smoothstep(.26,.58,lu);c=mix(c,B*.75,clamp(ink,0.,.8));}',            /* adaptive tint: brighter light behind = darker glass */
    ' else c=scene(p)*(1.-deep);',
    ' c+=add+(hash(gl_FragCoord.xy)-.5)/150.;gl_FragColor=vec4(c,1.);}'
  ].join('\n').replace(/p_\(\)/g, 'vec2(gl_FragCoord.x,Q-gl_FragCoord.y)*R.y/Q');

  var P, SHU = ['TL', 'TR', 'BP', 'BT', 'MN', 'MP', 'MT', 'TG', 'MX'], U = ['R', 'G', 'T', 'Q', 'TK', 'B', 'L1', 'L2', 'L3', 'L4', 'SB', 'DK', 'PL', 'RP', 'PH', 'DB', 'AV', 'EB'];
  function program(g, fs, names) {
    function sh(t, s) { var o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; }
    var pr = g.createProgram(), loc = {};
    g.attachShader(pr, sh(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    g.attachShader(pr, sh(g.FRAGMENT_SHADER, fs)); g.bindAttribLocation(pr, 0, 'a'); g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error('link');
    g.useProgram(pr); names.forEach(function (u) { loc[u] = g.getUniformLocation(pr, u); });
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    return loc;
  }
  var PS, prS, prM, bg, bgT, bw = 0, bh = 0;
  function build() {
    PS = program(gl, SCN, ['R', 'D', 'T', 'B', 'L1', 'L2', 'L3', 'L4']); prS = gl.getParameter(gl.CURRENT_PROGRAM);
    P = program(gl, FS, U.concat(SHU)); prM = gl.getParameter(gl.CURRENT_PROGRAM);
    bgT = gl.createTexture(); bg = gl.createFramebuffer(); bw = 0; gl.bindTexture(gl.TEXTURE_2D, bgT);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (a) { gl.texParameteri(gl.TEXTURE_2D, a[0], a[1]); });
  }
  function backdrop(now) {     /* the liquid background, small */
    var w = Math.max(2, Math.ceil(W / 6)), h = Math.max(2, Math.ceil(H / 6));
    gl.bindFramebuffer(gl.FRAMEBUFFER, bg);
    if (w !== bw || h !== bh) { bw = w; bh = h; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, bgT, 0); }
    gl.useProgram(prS); gl.viewport(0, 0, w, h); gl.uniform2f(PS.R, W, H); gl.uniform2f(PS.D, w, h); gl.uniform1f(PS.T, REDUCE ? 20 : now / 1000 + 20);
    ['B', 'L1', 'L2', 'L3', 'L4'].forEach(function (u, k) { gl.uniform3fv(PS[u], cur.slice(k * 3, k * 3 + 3)); });
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(prM); gl.viewport(0, 0, cv.width, cv.height);
  }
  try { build(); } catch (e) { if (window.console) console.warn('liquid glass off:', e.message); cv.remove(); root.classList.add('lg-off'); return; }
  root.classList.add('lg-on');

  /* colours come from the active theme and fade when it changes */
  var probe = document.createElement('span'); probe.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden'; document.body.appendChild(probe);
  function rgb(v) { probe.style.color = ''; probe.style.color = 'var(' + v + ')'; var c = getComputedStyle(probe).color, m = c.replace('srgb', '').match(/[\d.]+/g) || [0, 0, 0], k = c.indexOf('color(') === 0 ? 1 : 255; return [m[0] / k, m[1] / k, m[2] / k]; }
  function theme() { return [].concat(rgb('--dfb-bg'), rgb('--lg-1'), rgb('--lg-2'), rgb('--lg-3'), rgb('--lg-4')); }
  var to = theme(), cur = to.slice();
  new MutationObserver(function () { to = theme(); if (REDUCE) { cur = to.slice(); draw(0); } }).observe(root, { attributes: true, attributeFilter: ['data-dfb-theme'] });

  var level = 0, W = 0, H = 0, q = Math.min(window.devicePixelRatio || 1, 1.25);
  function size() { W = cv.clientWidth || window.innerWidth; H = cv.clientHeight || window.innerHeight;      /* the real drawn size: a scrollbar takes some of the window */
    q = Math.min(window.devicePixelRatio || 1, (PHONE ? [1.75, 1.25, 1, .8] : [1.25, 1, .8, .6])[level], Math.sqrt(5.5e6 / (W * H))); cv.width = Math.round(W * q); cv.height = Math.round(H * q); gl.viewport(0, 0, cv.width, cv.height); if (REDUCE) draw(0); }

  /* ---- springs: everything liquid moves on these ---- */
  function Spring(k, c) { this.x = null; this.v = 0; this.k = k; this.c = c; }
  var stir = 0;      /* how much is moving right now */
  var drop = new Spring(170, 25), lastLi = null;
  Spring.prototype.to = function (t, dt) {
    if (this.x === null || REDUCE) { this.x = t; this.v = 0; return this.x; }
    for (var i = 0; i < 2; i++) { this.v += ((t - this.x) * this.k - this.v * this.c) * dt / 2; this.x += this.v * dt / 2; }
    if (Math.abs(this.v) > .02) stir = 1;
    return this.x;
  };
  var head = new Spring(330, 24), tail = new Spring(125, 17), squash = new Spring(420, 20), dropX = new Spring(300, 24), dropR = new Spring(300, 17), bulge = new Spring(150, 13), mouseY = new Spring(210, 22), eb = { i: 0 }, form = new Spring(26, 7); form.x = 0;

  var side = document.getElementById('sidebar'), bar = document.getElementById('topbar');
  var items = side ? [].slice.call(side.querySelectorAll('li.nav-item')) : [];
  var dock = side && side.querySelector('.sidebar-bottom'), icons = dock ? [].slice.call(dock.querySelectorAll('a,#mode-toggle')) : [], face = document.getElementById('avatar');
  var mx = -999, my = -999, over = null, moved = 0, lastX = null, lastY = null, press = 0, rip = { x: 0, y: 0, t: 9 };
  window.addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') { if (Math.abs(e.clientX - mx) + Math.abs(e.clientY - my) > 1) moved = performance.now(); mx = e.clientX; my = e.clientY; } }, { passive: true });
  /* the pointer is gone: every shape goes back to rest. Browsers do not always report it, so there are several ways to notice */
  function gone() { mx = my = -999; if (!(over && over.contains(document.activeElement))) over = null; press = 0; if (tb) { tb.over = null; tb.opt = null; } if (cd) { cd.list.forEach(function (k) { k.inside = false; k.over = null; }); cd.awake = performance.now() + 700; } }
  root.addEventListener('pointerleave', gone); root.addEventListener('mouseleave', gone);
  document.addEventListener('mouseout', function (e) { if (!e.relatedTarget) gone(); });
  window.addEventListener('blur', gone); document.addEventListener('visibilitychange', gone);
  items.forEach(function (li) {
    li.addEventListener('mouseenter', function () { over = li; }); li.addEventListener('mouseleave', function () { if (over === li) over = null; });
    li.addEventListener('focusin', function () { over = li; }); li.addEventListener('focusout', function () { if (over === li) over = null; });
  });
  window.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('#sidebar,#topbar')) { rip = { x: e.clientX, y: e.clientY, t: 0 }; press = 1; } }, { passive: true });
  ['pointerup', 'pointercancel', 'blur'].forEach(function (ev) { window.addEventListener(ev, function () { press = 0; }, { passive: true }); });

  function put(u, a) { gl['uniform' + a.length + 'fv'](P[u], a); }
  function box(el) { var r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2, r.height / 2]; }
  function zoom(el, s) { s = s < 1.004 ? 1 : s; if (el._z !== s) { el._z = s; el.style.transform = s === 1 ? '' : 'scale(' + s.toFixed(3) + ')'; } }

  /* ==== TOP BAR ==== */
  var tb = null;
  function initTop() {
    if (!bar) return;
    var c = document.createElement('canvas'), g; c.className = 'lg-top'; c.setAttribute('aria-hidden', 'true');
    g = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    if (!g) return;
    var loc; try { loc = program(g, TOP, ['T', 'G', 'O', 'Q', 'HH', 'TK', 'L1'].concat(SHU)); } catch (e) { if (window.console) console.warn('liquid topbar off:', e.message); return; }
    function el(cls) { var d = document.createElement('div'); d.className = cls; d.setAttribute('aria-hidden', 'true'); bar.appendChild(d); return d; }
    tb = { c: c, g: g, loc: loc, bk: [el('lg-bk'), el('lg-bk'), el('lg-bk lg-bk-menu')], over: null, opt: null, w: 0, h: 0,
      split: new Spring(95, 15), x: new Spring(300, 23), t: new Spring(120, 17), w2: new Spring(260, 22), grow: new Spring(330, 19), sq: new Spring(420, 20), bul: new Spring(150, 13), bx: new Spring(210, 22),
      ow: new Spring(230, 21), oh: new Spring(165, 17), ox: new Spring(260, 22), oy: new Spring(260, 22), tx: new Spring(110, 17), ty: new Spring(110, 17) };
    tb.grow.x = -1; bar.appendChild(c);
    c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); root.classList.remove('lg-bar'); tb = null; });
    tb.wrap = document.getElementById('topbar-wrapper'); tb.sw = document.getElementById('theme-switcher'); tb.menu = document.getElementById('theme-dropdown'); tb.btn = document.getElementById('theme-btn');
    tb.items = [].slice.call(bar.querySelectorAll('.cht-name,.cht-badge,.cht-avail,.lg-hire,#theme-btn,#sidebar-trigger'));
    tb.items.forEach(function (e) {
      e.addEventListener('mouseenter', function () { tb && (tb.over = e); }); e.addEventListener('mouseleave', function () { if (tb && tb.over === e) tb.over = null; });
      e.addEventListener('focus', function () { if (tb && e.matches(':focus-visible')) tb.over = e; }); e.addEventListener('blur', function () { if (tb && tb.over === e) tb.over = null; });
    });
    if (tb.menu) {
      tb.menu.addEventListener('mouseover', function (e) { var o = e.target.closest('.theme-option'); if (o && tb) tb.opt = o; });
      tb.menu.addEventListener('focusin', function (e) { var o = e.target.closest('.theme-option'); if (o && tb) tb.opt = o; });
      tb.menu.addEventListener('mouseleave', function () { if (tb) tb.opt = null; });
    }
    root.classList.add('lg-bar');
  }

  /* Chrome and Edge can bend the real page under the glass: an SVG displacement map used as backdrop-filter. Other browsers get the blur only. */
  var CHROMIUM = !!(navigator.userAgentData && navigator.userAgentData.brands.some(function (b) { return b.brand === 'Chromium'; })), defs = null;
  function bend(i, w, h, r) {
    if (!CHROMIUM) return '';
    var key = w + 'x' + h, id = 'lg-bend-' + i, NS = 'http://www.w3.org/2000/svg';
    if (!defs) { defs = document.createElementNS(NS, 'svg'); defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.setAttribute('aria-hidden', 'true'); defs.style.position = 'absolute'; document.body.appendChild(defs); }
    var f = defs.querySelector('#' + id);
    if (!f || f._k !== key) {
      var m = document.createElement('canvas'), x = m.getContext('2d'), im, X, Y, B = Math.min(26, h / 2), S = 64; m.width = w; m.height = h; im = x.createImageData(w, h);
      for (Y = 0; Y < h; Y++) for (X = 0; X < w; X++) {
        var px = X + .5 - w / 2, py = Y + .5 - h / 2, dx = Math.abs(px) - w / 2 + r, dy = Math.abs(py) - h / 2 + r, nx, ny, d;
        if (dx > 0 && dy > 0) { var L = Math.hypot(dx, dy) || 1; d = L - r; nx = dx / L; ny = dy / L; } else if (dx > dy) { d = dx - r; nx = 1; ny = 0; } else { d = dy - r; nx = 0; ny = 1; }
        var k = Math.max(0, Math.min(1, 1 + d / B)), b = 1 - Math.sqrt(Math.max(0, 1 - k * k)), o = (Y * w + X) * 4;
        im.data[o] = 127.5 - 127 * b * nx * (px < 0 ? -1 : 1); im.data[o + 1] = 127.5 - 127 * b * ny * (py < 0 ? -1 : 1); im.data[o + 2] = 128; im.data[o + 3] = 255;
      }
      x.putImageData(im, 0, 0); if (f) f.remove();
      f = document.createElementNS(NS, 'filter'); f.id = id; f._k = key;
      [['filterUnits', 'userSpaceOnUse'], ['x', 0], ['y', 0], ['width', w], ['height', h], ['color-interpolation-filters', 'sRGB']].forEach(function (a) { f.setAttribute(a[0], a[1]); });
      var fi = document.createElementNS(NS, 'feImage'), fd = document.createElementNS(NS, 'feDisplacementMap');
      [['href', m.toDataURL()], ['x', 0], ['y', 0], ['width', w], ['height', h], ['result', 'm'], ['preserveAspectRatio', 'none']].forEach(function (a) { fi.setAttribute(a[0], a[1]); });
      [['in', 'SourceGraphic'], ['in2', 'm'], ['scale', S], ['xChannelSelector', 'R'], ['yChannelSelector', 'G']].forEach(function (a) { fd.setAttribute(a[0], a[1]); });
      f.appendChild(fi); f.appendChild(fd); defs.appendChild(f);
    }
    return ' url(#' + id + ')';
  }
  function back(i, on, r, o, rad, still, blur) {      /* one piece of the page seen through the glass */
    var d = tb.bk[i]; if (!on) { if (d._s !== '') { d._s = ''; d.style.display = 'none'; } return; }
    var w = Math.round(r[2] * 2), h = Math.round(r[3] * 2), s = [r[0] - r[2] - o[0], r[1] - r[3] - o[1], w, h, rad].map(function (v) { return Math.round(v * 2) / 2; }).join() + still;
    if (d._s === s) return; d._s = s; d.style.cssText = 'display:block;left:' + (r[0] - r[2] - o[0]) + 'px;top:' + (r[1] - r[3] - o[1]) + 'px;width:' + w + 'px;height:' + h + 'px;border-radius:' + rad + 'px';
    d.style.backdropFilter = d.style.webkitBackdropFilter = 'blur(' + blur + 'px) saturate(165%)' + (still && level < 2 && !PHONE ? bend(i, w, h, Math.min(rad, h / 2)) : '');
  }
  function warm() {      /* first scroll must not wait for this */
    if (!tb || !CHROMIUM || level > 1) return;
    var hh = W > 480 ? 24 : 23, b = box(bar), l = b[0] - b[2], rt = b[0] + b[2], le = l, rs = rt;
    tb.items.forEach(function (e) { if (!e.offsetWidth) return; var c = box(e), hw = e.offsetWidth / 2; if (e.matches('.cht-name,.cht-badge,.cht-avail')) le = Math.max(le, c[0] + hw + 18); else rs = Math.min(rs, c[0] - hw - 9); });
    if (rs - le > 150) { bend(0, Math.round(le - l), hh * 2, hh); setTimeout(function () { bend(1, Math.round(rt - rs), hh * 2, hh); }, 60); } else bend(0, Math.round(rt - l), hh * 2, hh);
    setTimeout(function () { if (tb && tb.menu) bend(2, tb.menu.offsetWidth, tb.menu.offsetHeight, 28); }, 160);
  }
  function mix(a, b, t) { return a + (b - a) * t; }

  function topbar(now, dt) {
    if (!tb) { ['TL', 'TR', 'BP', 'BT', 'MN', 'MP', 'MT'].forEach(function (u) { put(u, [0, 0, 0, 0]); }); if (bar) { var z = box(bar); put('TL', z); put('TR', z); } put('TG', [0, 0, 0]); put('MX', [0, 1]); gl.uniform1f(P.TK, 1); return; }
    var b = box(bar), x0 = b[0] - b[2], x1 = b[0] + b[2], hh = b[3], cy = b[1], i, V = {}, tk = 1;
    var shown = tb.items.filter(function (e) { return e.offsetWidth > 0; }), rects = shown.map(box);
    var scrolled = tb.wrap.classList.contains('tb-scrolled'), open = !!(tb.sw && tb.sw.classList.contains('open'));

    /* scrolling: the bar pulls apart into two drops, one per group; at the top it melts back into one bar */
    var lEnd = x0, rStart = x1;
    shown.forEach(function (e, k) { var c = rects[k], hw = e.offsetWidth / 2; if (e.matches('.cht-name,.cht-badge,.cht-avail')) lEnd = Math.max(lEnd, c[0] + hw + 18); else rStart = Math.min(rStart, c[0] - hw - 9); });
    var can = rStart - lEnd > (W < 600 ? 34 : 150), s = Math.max(0, tb.split.to(scrolled && can ? 1 : 0, dt)), le = mix(x1, lEnd, s), rs = mix(x0, rStart, s), gap = rs - le;
    tk = gap < 0 ? 1 + 52 * Math.max(0, 1 + gap / 70) : 1 + 52 * Math.max(0, 1 - gap / 190);
    V.TL = [(x0 + le) / 2, cy, (le - x0) / 2, hh]; V.TR = [(rs + x1) / 2, cy, (x1 - rs) / 2, hh];

    /* the lower edge leans to the mouse, then relaxes */
    var by = cy + hh, inside = mx > x0 + 50 && mx < x1 - 50 && !(s > .5 && mx > le - 40 && mx < rs + 40);
    var bz = tb.bul.to(!open && inside && performance.now() - moved < 450 ? my > cy + 12 ? Math.max(0, 1 - Math.abs(my - by - 6) / 34) : 0 : 0, dt);
    V.TG = [tb.bx.to(inside ? (tb.lx = mx) : (tb.lx || b[0]), dt), by - 20 + 13 * bz, bz > .05 ? 24 * bz : 0];

    /* one drop glides over the buttons and enlarges what is under it */
    var it = open ? tb.btn : tb.over; if (it && !(it.offsetWidth > 0)) it = null;
    if (it) { var c0 = box(it), pad = it.matches('.cht-name') ? 14 : 5; if (tb.grow.x < -.5) { tb.x.x = tb.t.x = c0[0]; tb.x.v = tb.t.v = 0; tb.w2.x = it.offsetWidth / 2; } tb.at = [c0[0], it.offsetWidth / 2 + pad]; }
    var gr = tb.grow.to(it ? 1 : -1, dt), at = tb.at || [b[0], 20], hx = tb.x.to(at[0], dt), reach = 20 + at[1], tx = tb.t.x = Math.max(hx - reach, Math.min(hx + reach, tb.t.to(at[0], dt))), hw = tb.w2.to(at[1], dt), sq = tb.sq.to(press && it ? .93 : 1, dt);
    var dh = Math.max(0, gr) * (hh - 4.5) * (2 - sq), e = Math.min(Math.abs(hx - tx) / 110, 1);
    V.BP = [hx, cy, Math.max(dh, hw * Math.min(1, .55 + .45 * gr) * sq), dh * (1 - .06 * e)]; V.BT = [tx, cy, Math.max(dh * .6, hw * (1 - .34 * e)), dh * (1 - .4 * e)];
    var lim0 = x0 + 4, lim1 = x1 - 4, bw = V.BP[2]; V.BP[0] = Math.max(lim0 + bw, Math.min(lim1 - bw, hx));

    /* theme menu: the button's glass flows down and becomes the panel */
    var mn = tb.menu, ow = tb.ow.to(open ? 1 : 0, dt), oh = tb.oh.to(open ? 1 : 0, dt), live = open || oh > .012 || ow > .012;
    V.MN = [0, 0, 0, 0]; V.MX = [0, 1]; V.MP = V.MT = [0, 0, 0, 0];
    if (mn && live) {
      var B0 = box(tb.btn), sr = tb.sw.getBoundingClientRect(), pw = mn.offsetWidth / 2, ph = mn.offsetHeight / 2, px = sr.left + mn.offsetLeft + pw, py = sr.top + mn.offsetTop + ph;
      var cw = Math.max(0, ow), ch = Math.max(0, oh), topY = mix(B0[1] - B0[3], py - ph, ch), botY = mix(B0[1] + B0[3], py + ph, ch), hw2 = mix(B0[2], pw, cw), rgt = mix(B0[0] + B0[2], px + pw, cw);
      V.MN = [rgt - hw2, (topY + botY) / 2, hw2, (botY - topY) / 2]; V.MX = [Math.min(mix(19, 28, ch), V.MN[3], hw2), 1 + 58 * Math.max(0, Math.min(1, ch * 3)) * Math.max(0, 1 - Math.max(0, ch - .45) / .5)];
      var m = V.MN, l = px - pw, t = py - ph;
      mn.style.clipPath = Math.abs(1 - ch) < .002 && Math.abs(1 - cw) < .002 ? 'none' : 'inset(' + (m[1] - m[3] - t).toFixed(1) + 'px ' + (l + 2 * pw - m[0] - m[2]).toFixed(1) + 'px ' + (t + 2 * ph - m[1] - m[3]).toFixed(1) + 'px ' + (m[0] - m[2] - l).toFixed(1) + 'px round ' + V.MX[0].toFixed(1) + 'px)';
      var o = tb.opt || mn.querySelector('.theme-option.active');
      if (o) {
        var gx = mn.getBoundingClientRect(), oc = box(o), ohw = o.offsetWidth / 2 + 3, ohh = o.offsetHeight / 2 + 3;
        if (ch < .3 && open) { tb.ox.x = tb.tx.x = oc[0]; tb.oy.x = tb.ty.x = oc[1]; tb.ox.v = tb.oy.v = tb.tx.v = tb.ty.v = 0; }
        var ax = tb.ox.to(oc[0], dt), ay = tb.oy.to(oc[1], dt), bx2 = tb.tx.to(oc[0], dt), by2 = tb.ty.to(oc[1], dt), ap = Math.max(0, Math.min(1, (ch - .55) / .4)) * (tb.opt && press ? .97 : 1), te = Math.min(Math.hypot(ax - bx2, ay - by2) / 140, 1);
        V.MP = [ax, ay, ohw * ap, ohh * ap]; V.MT = [bx2, by2, ohw * ap * (1 - .3 * te), ohh * ap * (1 - .3 * te)];
        [].forEach.call(mn.querySelectorAll('.theme-option'), function (q) { var n = box(q); zoom(q.firstElementChild, 1 + .045 * Math.exp(-(Math.pow((n[0] - ax) / 60, 2) + Math.pow((n[1] - ay) / 45, 2)))); });
      }
    } else if (mn && mn.style.clipPath !== 'inset(0 0 100% 100%)') { mn.style.clipPath = 'inset(0 0 100% 100%)'; }

    var settled = Math.abs(tb.split.v) < .02 && Math.abs(s - Math.round(s)) < .004, org = [x0, cy - hh];
    back(0, scrolled || s > .02, V.TL, org, hh, settled, 3.5); back(1, (scrolled || s > .02) && gap > -60, V.TR, org, hh, settled, 3.5);
    back(2, live && mn, V.MN, org, V.MX[0], open && Math.abs(tb.oh.v) < .02 && Math.abs(1 - oh) < .004, 13);
    for (i = 0; i < shown.length; i++) zoom(shown[i], 1 + (shown[i].matches('.lg-hire,#theme-btn') ? .045 : .075) * Math.max(0, Math.min(1, gr)) * Math.exp(-Math.pow((rects[i][0] - hx) / 34, 2)));

    /* draw the light */
    var ml = Math.min(24, x0), mr = Math.min(24, W - x1), g = tb.g, L = tb.loc, dq = Math.min(window.devicePixelRatio || 1, [2, 1.5, 1.25, 1][level]), cw2 = 2 * b[2] + ml + mr, ch2 = Math.ceil(live && mn ? Math.max(by, V.MN[1] + V.MN[3]) + 46 : by + 34);
    if (live && mn) ch2 = Math.max(ch2, Math.ceil(py + ph + 46));
    var pxw = Math.round(cw2 * dq), pxh = Math.round(ch2 * dq);
    if (tb.c.width !== pxw || tb.c.height !== pxh) { tb.c.width = pxw; tb.c.height = pxh; tb.c.style.width = cw2 + 'px'; tb.c.style.height = ch2 + 'px'; g.viewport(0, 0, pxw, pxh); }
    var pos = (-ml) + ',' + (-(cy - hh)); if (tb.pos !== pos) { tb.pos = pos; tb.c.style.left = -ml + 'px'; tb.c.style.top = -(cy - hh) + 'px'; }
    SHU.forEach(function (u) { var v = V[u]; g['uniform' + v.length + 'fv'](L[u], v); put(u, v); });
    g.uniform1f(L.TK, tk); gl.uniform1f(P.TK, tk); g.uniform2fv(L.O, [x0 - ml, 0]); g.uniform1f(L.Q, dq); g.uniform1f(L.HH, pxh); g.uniform1f(L.T, REDUCE ? 20 : now / 1000 + 20); g.uniform1f(L.G, Math.max(0, Math.min(1, form.x))); g.uniform3fv(L.L1, cur.slice(3, 6));
    g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3);
  }
  initTop();

  var bgAt = 0, paneR = 0;
  function draw(now, dt) {
    dt = dt || .016; var full = REDUCE || now - bgAt > 44 || !bgAt; if (full) { bgAt = now; backdrop(now); } var i, s = side ? box(side) : [0, 0, 0, 0]; paneR = s[0] + s[2];
    if (side && s[0] + s[2] > 2) {   /* on phones only while the menu is open */
      s[2] -= 12; s[3] -= 12; put('SB', s);
      var act = side.querySelector('li.nav-item.active'), li = over || act || lastLi || items[0], b = box(li), sz = drop.to(over || act ? 1 : 0, dt); lastLi = li; var hh = li.firstElementChild ? li.firstElementChild.offsetHeight / 2 : 21;
      var hy = head.to(b[1], dt), ty = tail.to(b[1], dt), sq = squash.to(press && over ? .94 : 1, dt);
      put('PL', [sz < .04 ? -9999 : s[0], hy, ty, (s[2] - 24) * Math.max(.05, sz)]); put('PH', [hh * (2 - sq) * (1 - Math.min(Math.abs(head.v) / 9000, .12)) * Math.max(.05, sz), sq]);      /* a page that is not in the menu (404): no drop until you point at one */
      for (i = 0; i < items.length; i++) { var c = items[i].offsetTop - li.offsetTop + b[1]; zoom(items[i].querySelector('a'), 1 + .085 * Math.exp(-Math.pow((c - hy) / 26, 2))); }   /* the lens enlarges what is under it */
      if (dock) {
        var d = box(dock), hot = null; put('DK', d);
        for (i = 0; i < icons.length; i++) { var o = icons[i], ox = box(o)[0], near = Math.abs(my - d[1]) < 34 ? Math.exp(-Math.pow((mx - ox) / 30, 2)) : 0; zoom(o, 1 + .24 * near); if (near > .45) hot = ox; }
        if (hot !== null) { if (dropR.x < -20) { dropX.x = hot; dropX.v = 0; } lastX = hot; } else if (lastX === null) lastX = d[0];
        var lim = Math.max(0, d[2] - d[3]), bx = Math.max(d[0] - lim, Math.min(d[0] + lim, dropX.to(lastX, dt)));   /* never past the round ends of the dock */
        put('DB', [bx, d[1] - (hot === null ? 0 : 3), dropR.to(hot === null ? -28 : d[3] + 6, dt)]);   /* negative size = fully melted back, the dock is a clean pill */
      }
      if (face) { var r = box(face); put('AV', [r[0], r[1], r[2] + 13]); }
      /* the edge next to the mouse swells while the mouse moves there, then relaxes. All four sides; the outer three have less room */
      var aw = performance.now() - moved < 450 && mx > -900 && mx < s[0] + s[2] + 80, ds = [Math.abs(mx - s[0] - s[2]) / 80, Math.abs(mx - s[0] + s[2]) / 42, Math.abs(my - s[1] + s[3]) / 42, Math.abs(my - s[1] - s[3]) / 42], w0 = 0;
      for (i = 1; i < 4; i++) if (ds[i] < ds[w0]) w0 = i; var cl = aw ? Math.max(0, 1 - ds[w0]) : 0; if (cl && w0 !== eb.i && Math.abs(bulge.x || 0) > .05) cl = 0; else if (cl && w0 !== eb.i) { eb.i = w0; mouseY.x = null; }
      var bz = bulge.to(cl, dt), up = eb.i > 1, al = up ? Math.max(s[0] - s[2] + 70, Math.min(s[0] + s[2] - 70, mx)) : Math.max(90, Math.min(H - 90, my)); if (cl || eb.p === undefined) eb.p = al; al = mouseY.to(eb.p, dt);
      var ins = eb.i ? 80 - 40 * bz : 84 - 58 * bz, rr = Math.abs(bz) > .004 ? 34 + (eb.i ? 9 : 14) * bz : 0;
      put('EB', eb.i === 0 ? [s[0] + s[2] - ins, al, rr] : eb.i === 1 ? [s[0] - s[2] + ins, al, rr] : eb.i === 2 ? [al, s[1] - s[3] + ins, rr] : [al, s[1] + s[3] - ins, rr]);
    } else { put('SB', [0, 0, 0, 0]); }
    topbar(now, dt);
    rip.t += dt; put('RP', [rip.x, rip.y, rip.t * 420, REDUCE ? 0 : Math.max(0, 1 - rip.t / .95)]);
    put('R', [W, H]); gl.uniform1f(P.T, REDUCE ? 20 : now / 1000 + 20); gl.uniform1f(P.Q, cv.height);
    gl.uniform1f(P.G, form.to(1, dt));
    ['B', 'L1', 'L2', 'L3', 'L4'].forEach(function (u, k) { put(u, cur.slice(k * 3, k * 3 + 3)); });
    if (full) { gl.drawArrays(gl.TRIANGLES, 0, 3); if (cd) cd.fullNow = true; panels(now, dt); return; }
    gl.enable(gl.SCISSOR_TEST);
    if (s[0] + s[2] > 2) { gl.scissor(0, 0, Math.ceil((s[0] + s[2] + 70) * q), cv.height); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    var th = Math.ceil(100 * q), tx0 = Math.floor(Math.max(0, s[0] + s[2] > 2 ? s[0] + s[2] + 70 : 0) * q); gl.scissor(tx0, cv.height - th, cv.width - tx0, th); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST); if (cd) cd.fullNow = false; panels(now, dt);
  }
  /* ==== LOGOS ====  glass beads circle a glass ball with the globe inside, all on one canvas */
  var lg = null;
  var LCOM = HEAD + '\n' + SHAPES + '\n' + [
    'uniform sampler2D S,F,E,A;uniform vec2 V,OO,Z,C;uniform float Q,RB,WB;uniform vec3 B,L1;uniform vec4 CE;uniform vec2 DM;',
    'vec3 bgAt(vec2 p){vec2 u=clamp((p+OO)/V,.002,.998);return texture2D(S,vec2(u.x,1.-u.y)).rgb;}',
    'vec2 P(){return vec2(gl_FragCoord.x,Z.y*Q-gl_FragCoord.y)/Q;}'
  ].join('\n');
  /* one logo as a glass bead */
  var BEAD = LCOM + '\n' + [
    'void main(){vec2 v=(P()-C)/RB;float d=length(v);if(d>1.){float s=.42*exp(-(d-1.)*7.)*DM.x*(1.-smoothstep(1.2,1.34,d));gl_FragColor=vec4(0.,0.,0.,s);return;}',
    ' vec2 t=v*(.90+.13*d*d*d);vec4 x=texture2D(A,CE.xy+(t*.5+.5)*CE.zw);vec3 c=mix(vec3(.07,.13,.18),x.rgb,x.a);vec2 l=normalize(vec2(-.62,-.78));vec2 n=v/max(d,.001);',
    ' float k=pow(d,7.);c*=1.-.38*k;c+=vec3(.93,.99,1.)*(k*(.12+.75*pow(abs(dot(n,l)),3.)));',
    ' float g=smoothstep(1.,.2,length((v-vec2(-.16,-.60))/vec2(.62,.30)));c+=g*.34;c+=DM.y*vec3(.10);',
    ' c=mix(B*.7,c,DM.x);float a=1.-smoothstep(1.-1.6/(RB*Q),1.,d);gl_FragColor=vec4(c*a,a);}'
  ].join('\n');
  /* the ball: bends the background and the logos behind it, the globe sits inside */
  var BALL = LCOM + '\n' + [
    'vec3 back(vec2 q,float f){vec2 p=C+q*RB*f;vec2 u=clamp(p/Z,.001,.999);vec4 x=texture2D(F,vec2(u.x,1.-u.y));return bgAt(p)*(1.-x.a)+x.rgb;}',
    'void main(){vec2 q=(P()-C)/RB;float th=atan(q.y,q.x);float r=length(q)*(1.+WB*(.030*cos(2.*th+T*2.1)+.014*cos(3.*th-T*3.3)));q=normalize(q+1e-5)*r;',
    ' if(r>1.){float h=r-1.;gl_FragColor=vec4(L1*.20*exp(-h*13.),.40*exp(-h*10.))*(1.-smoothstep(.22,.30,h));return;}',
    ' float z=sqrt(1.-r*r);float b=pow(r,3.4);float f=1.-1.85*b;vec3 c=vec3(back(q,f+.035*b).r,back(q,f).g,back(q,f-.045*b).b);c=mix(c,B*.75,.10+.55*smoothstep(.30,.62,dot(c,vec3(.3,.6,.1))));',
    ' if(DM.x>.01){vec2 g=q/.80*(1.+.10*r*r*r*r);if(length(g)<1.18){vec4 x=texture2D(E,vec2(.5)+g*.5*DM.y)*DM.x;c=c*(1.-x.a)+x.rgb*1.12;}}',
    ' vec2 n=q/max(r,.001),l=normalize(vec2(-.62+.18*sin(T*.21),-.78));float sp=pow(abs(dot(n,l)),3.);float fr=pow(1.-z,2.6);',
    ' c*=1.-.30*smoothstep(.62,.97,r);c+=mix(L1,vec3(1.),.35)*fr*(.10+.34*sp);',
    ' float px=(1.-r)*RB;c+=vec3(.93,.99,1.)*smoothstep(2.6,.6,px)*(.22+.95*sp);',
    ' vec2 w=q-vec2(-.40,-.60);w=vec2(w.x*.80-w.y*.60,w.x*.60+w.y*.80);float hi=smoothstep(1.,.15,length(w/vec2(.40,.135)));c+=vec3(.95,1.,1.)*hi*.50;',      /* window light */
    ' float cr=smoothstep(.70,.93,r)*smoothstep(1.,.93,r)*pow(max(dot(n,-l),0.),5.);c+=mix(L1,vec3(1.),.4)*cr*.55;',                                            /* light gathered at the far side */
    ' float a=1.-smoothstep(1.-1.4/(RB*Q),1.,r);gl_FragColor=vec4(c*a,a);}'
  ].join('\n');

  function initLogos() {
    var wrap = document.getElementById('dfb-carousel-wrap'), scene = document.getElementById('dfb-scene'), globe = document.getElementById('dfb-globe-gl');
    if (!wrap || !scene || root.classList.contains('lg-grid')) return;
    var imgs = [].slice.call(scene.querySelectorAll('.dfb-c-icon img')); if (!imgs.length) return;
    var c = document.createElement('canvas'), g; c.className = 'lg-logos'; c.setAttribute('aria-hidden', 'true');
    g = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); if (!g) return;
    /* the ball reads the globe's own canvas, so that one must keep its picture */
    if (globe) globe.getContext = function (t, o) { o = o || {}; o.preserveDrawingBuffer = true; return HTMLCanvasElement.prototype.getContext.call(globe, t, o); };
    var names = ['T', 'G', 'S', 'F', 'E', 'A', 'V', 'OO', 'Z', 'C', 'Q', 'RB', 'WB', 'B', 'L1', 'CE', 'DM'], pr = {};
    function progs() {
      [['scn', SCN, ['R', 'D', 'T', 'B', 'L1', 'L2', 'L3', 'L4']], ['bead', BEAD, names], ['ball', BALL, names]].forEach(function (x) { var l = program(g, x[1], x[2]); pr[x[0]] = { l: l, p: g.getParameter(g.CURRENT_PROGRAM) }; });
    }
    try { progs(); } catch (e) { if (window.console) console.warn('liquid logos off:', e.message); return; }
    function tex(unit, mip) { var t = g.createTexture(); g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, t); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); return t; }
    lg = { c: c, g: g, pr: pr, wrap: wrap, scene: scene, globe: globe, n: imgs.length, sw: 0, sh: 0, w: 0, h: 0, vis: false, ang: 0, speed: new Spring(20, 9), hot: -1,
      grow: imgs.map(function () { var s = new Spring(260, 18); s.x = 0; return s; }), wob: new Spring(60, 3.2) };
    lg.wob.x = 0; lg.speed.x = 1;
    function skins() {
      lg.S = tex(0); lg.F = tex(1); lg.E = tex(2); lg.A = tex(3, true); lg.fS = g.createFramebuffer(); lg.fF = g.createFramebuffer();
      g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.activeTexture(g.TEXTURE1);
    }
    skins();
    function gear() { progs(); skins(); lg.sw = lg.sh = lg.k = lg.gl = 0; c.width = 1; if (!left) sheet(); }
    /* all logos in one picture */
    var at = document.createElement('canvas'), x = at.getContext('2d'), left = imgs.length; at.width = 2048; at.height = 1024;
    function sheet() { g.activeTexture(g.TEXTURE3); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, at); g.generateMipmap(g.TEXTURE_2D); }
    imgs.forEach(function (im, i) {
      var m = new Image(); m.onload = m.onerror = function () { if (m.width || m.naturalWidth) { x.save(); x.beginPath(); x.arc(i % 8 * 256 + 128, (i >> 3) * 256 + 128, 128, 0, 7); x.clip(); var w = m.naturalWidth || 72, h = m.naturalHeight || 72, k = 256 / Math.max(w, h); x.drawImage(m, i % 8 * 256 + 128 - w * k / 2, (i >> 3) * 256 + 128 - h * k / 2, w * k, h * k); x.restore(); } if (--left === 0) sheet(); };
      m.src = im.getAttribute('data-src') || im.getAttribute('src');
    });
    lg.names = imgs.map(function (i) { return i.alt; }); scene.setAttribute('role', 'img'); scene.setAttribute('aria-label', 'Tools, chains and protocols I work with: ' + lg.names.join(', '));
    lg.tip = document.createElement('span'); lg.tip.className = 'lg-tip'; lg.tip.setAttribute('aria-hidden', 'true');
    wrap.insertBefore(c, wrap.firstChild); wrap.appendChild(lg.tip);
    scene.addEventListener('pointerdown', function () { lg.wob.v = 9; }, { passive: true });
    c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (c.nap) return; root.classList.remove('lg-lg'); lg = null; });
    nap(c, g, wrap, function () { if (lg) gear(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { if (lg) lg.vis = e[e.length - 1].isIntersecting; }, { rootMargin: '60px 0px' }).observe(wrap); else lg.vis = true;
    root.classList.add('lg-lg');
  }

  function logos(now, dt) {
    var g = lg.g, o = lg.wrap.getBoundingClientRect(), Q = Math.min(window.devicePixelRatio || 1, PHONE ? 2 : 1.5) * [1, .85, .72, .6][level], w = Math.round(o.width * Q), h = Math.round(o.height * Q), i;
    if (!w || !h) return;
    if (lg.c.width !== w || lg.c.height !== h) { lg.c.width = w; lg.c.height = h; g.activeTexture(g.TEXTURE1); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null); g.bindFramebuffer(g.FRAMEBUFFER, lg.fF); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, lg.F, 0); }
    var sw = Math.ceil(W / 6), sh = Math.ceil(H / 6), T = REDUCE ? 20 : now / 1000 + 20;
    if (sw !== lg.sw || sh !== lg.sh) { lg.sw = sw; lg.sh = sh; g.activeTexture(g.TEXTURE0); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, sw, sh, 0, g.RGBA, g.UNSIGNED_BYTE, null); g.bindFramebuffer(g.FRAMEBUFFER, lg.fS); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, lg.S, 0); lg.k = 0; }
    if ((lg.k = (lg.k || 0) + 1) === 1 || now - lg.bgAt > 44 || REDUCE) {      /* same background as the page, small */ lg.bgAt = now;
      var s = lg.pr.scn; g.useProgram(s.p); g.bindFramebuffer(g.FRAMEBUFFER, lg.fS); g.viewport(0, 0, sw, sh); g.disable(g.BLEND); g.uniform2f(s.l.R, W, H); g.uniform2f(s.l.D, sw, sh); g.uniform1f(s.l.T, T);
      ['B', 'L1', 'L2', 'L3', 'L4'].forEach(function (u, k) { g.uniform3fv(s.l[u], cur.slice(k * 3, k * 3 + 3)); }); g.drawArrays(g.TRIANGLES, 0, 3); g.enable(g.BLEND);
    }
    function use(p) { var l = lg.pr[p].l; g.useProgram(lg.pr[p].p); g.uniform1i(l.S, 0); g.uniform1i(l.F, 1); g.uniform1i(l.E, 2); g.uniform1i(l.A, 3); g.uniform2f(l.V, W, H); g.uniform2f(l.OO, o.left, o.top); g.uniform2f(l.Z, o.width, h / Q); g.uniform1f(l.Q, Q); g.uniform1f(l.T, T); g.uniform1f(l.G, 1); g.uniform3fv(l.B, cur.slice(0, 3)); g.uniform3fv(l.L1, cur.slice(3, 6)); return l; }
    function area(x, y, a) { x = Math.round((x - a) * Q); y = Math.round(h - (y + a) * Q); a = Math.ceil(a * 2 * Q); g.viewport(x, y, a, a); }

    /* ball + ring: same size, speed and perspective as before, tipped a little so you see logos pass behind the ball */
    var b = box(lg.scene), Cx = b[0] - o.left, Cy = b[1] - o.top, phone = b[2] * 2 < 600, R = phone ? 78 : Math.max(110, Math.min(225, b[2] * 2 * .26)), size = phone ? 44 : 72, ring = Math.min(R * (phone ? 1.62 : 1.40), b[2] - size / 2 - 10), tilt = .20, near = mx > -900 && Math.abs(mx - b[0]) < ring + 60 && Math.abs(my - b[1]) < R + 30;
    lg.ang += REDUCE ? 0 : dt * Math.PI * 2 / 20 * lg.speed.to(near ? .35 : 1, dt);
    var list = []; for (i = 0; i < lg.n; i++) { var a = lg.ang + i / lg.n * Math.PI * 2, z = ring * Math.cos(a), k = 900 / (900 - z * .98); list.push({ i: i, z: z, x: Cx + ring * Math.sin(a) * k, y: Cy + z * tilt * k, r: size / 2 * k * (phone ? .92 : .86) }); }
    list.sort(function (m, n) { return m.z - n.z; });
    var hot = -1; if (near) for (i = list.length - 1; i >= 0; i--) { var t = list[i]; if (t.z < 0 && Math.hypot(mx - b[0], my - b[1]) < R) continue; if (Math.hypot(mx - o.left - t.x, my - o.top - t.y) < t.r + 4) { hot = t.i; break; } }
    list.forEach(function (t) { t.g = Math.max(0, lg.grow[t.i].to(t.i === hot ? 1 : 0, dt)); });
    if (lg.globe && lg.globe.width > 1 && !(lg.gl && (now - scrolledAt < 140 || now - lg.glAt < 27))) { g.activeTexture(g.TEXTURE2); try { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, lg.globe); lg.gl = 1; lg.glAt = now; } catch (e) {} }
    function beads(front) { var l = use('bead'); list.forEach(function (t) { if ((t.z >= 0) !== front) return; var rr = t.r * (1 + .22 * t.g); area(t.x, t.y, rr * 1.36); g.uniform2f(l.C, t.x, t.y); g.uniform1f(l.RB, rr); g.uniform4f(l.CE, t.i % 8 / 8, (t.i >> 3) / 4, 1 / 8, 1 / 4); g.uniform2f(l.DM, .62 + .38 * Math.min(1, (t.z + ring) / ring), t.g); g.drawArrays(g.TRIANGLES, 0, 3); }); }
    g.clearColor(0, 0, 0, 0); g.bindFramebuffer(g.FRAMEBUFFER, lg.fF); g.viewport(0, 0, w, h); g.clear(g.COLOR_BUFFER_BIT); beads(false);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, w, h); g.clear(g.COLOR_BUFFER_BIT); beads(false);
    var l2 = use('ball'); area(Cx, Cy, R * 1.31); g.uniform2f(l2.C, Cx, Cy); g.uniform1f(l2.RB, R); g.uniform1f(l2.WB, lg.wob.to(0, dt)); g.uniform2f(l2.DM, lg.gl ? 1 : 0, 2 / 2.38); g.drawArrays(g.TRIANGLES, 0, 3);
    beads(true);
    var h2 = hot >= 0 && list.filter(function (t) { return t.i === hot; })[0]; if (h2) { if (lg.tip.textContent !== lg.names[hot]) lg.tip.textContent = lg.names[hot]; lg.tip.style.transform = 'translate(' + h2.x.toFixed(1) + 'px,' + (h2.y + h2.r * 1.22 + 12).toFixed(1) + 'px) translateX(-50%)'; } lg.tip.style.opacity = h2 ? 1 : 0;
  }
  initLogos();

  /* ==== CARDS AND POPUPS ====
     Cards in the page are drawn on one canvas that scrolls with the page, so they never lag behind it.
     The side panel stays in place on wide screens, so it is drawn on the page canvas. */
  var CARD = HEAD + '\n' + SHAPES + '\n' + [
    'uniform sampler2D S;uniform vec2 V,OO;uniform float Q,HH,CR,IK,DR;uniform vec3 B,L1,L3;uniform vec4 CA,PR,RP,LQ;uniform vec2 PS;uniform vec3 LC;',
    'vec3 bgAt(vec2 p){vec2 u=clamp(p/V,.002,.998);return texture2D(S,vec2(u.x,1.-u.y)).rgb;}',
    /* card + popup melt together, plus the edge that leans to the mouse */
    'float fC(vec2 p){float d=bx(p-CA.xy,CA.zw,CR);if(PR.z>1.)d=sm(d,bx(p-PR.xy,PR.zw,min(PS.x,min(PR.z,PR.w))),PS.y);if(TG.z>1.)d=sm(d,length(p-TG.xy)-TG.z,44.);return d;}',
    'float fQ(vec2 p){float k=2.+min(length(MP.xy-MT.xy)*.4,40.);return sm(bx(p-MP.xy,MP.zw,min(DR,min(MP.z,MP.w))),bx(p-MT.xy,MT.zw,min(DR,min(MT.z,MT.w))),k);}',
    'void main(){vec2 p=OO+vec2(gl_FragCoord.x,HH-gl_FragCoord.y)/Q;float d=fC(p);if(d>20.)discard;',
    ' if(d>0.){float th=PR.z>1.&&PR.w<4.?smoothstep(PR.z*.9,PR.z*.2,abs(p.x-PR.x)):1.;gl_FragColor=vec4(L1*.05*exp(-d/7.),.36*exp(-d/9.))*(1.-smoothstep(5.,20.,d))*th*G;return;}',
    ' vec3 add=vec3(0.);vec2 o=vec2(0.);float ink=IK,w=0.;if(d>-46.){vec2 n=GR(fC);o=lens(d,n,40.,1.75,.92,add);w=smoothstep(-42.,-12.,d);}add+=vec3(.012,.018,.021);',
    ' if(MP.w>3.){float e=fQ(p);if(e<0.){vec2 m=GR(fQ);o+=lens(e,m,15.,2.7,1.05,add);o-=(p-MP.xy)*.08;w=1.;ink-=.17;add+=vec3(.040,.050,.055);}else ink+=.08*exp(-e/8.);}',
    ' if(RP.w>.002){vec2 v=p-RP.xy;float q=length(v),x=q-RP.z;float k=exp(-x*x/900.)*RP.w;o+=v/max(q,1.)*sin(x*.16)*k*34.;w=max(w,min(1.,k*1.6));}',
    ' vec3 c=bgAt(p+o);if(w>.01)c=vec3(bgAt(p+o*.9).r,c.g,bgAt(p+o*1.12).b);ink=clamp(ink+.55*smoothstep(.22,.55,dot(c,vec3(.3,.6,.1))),0.,.88);',
    ' vec3 t=mix(B*.92,L3,.05)*ink;vec3 col=(c*(1.-ink)+t)*w+t*(1.-w);float a=w+ink*(1.-w),e=1.-smoothstep(-1.,0.,d);',
    /* post cards hold some liquid in the colour of their category */
    ' if(LQ.x>.5){float s=CA.y+CA.w-LQ.x-LQ.y*(p.x-CA.x)/CA.z-(1.8*sin(p.x*.021+T*1.3)+1.1*sin(p.x*.047-T*1.9))*LQ.z;float y=p.y-s;float v=smoothstep(-.8,.8,y);float bk=smoothstep(-.8,.8,y+5.+.8*sin(p.x*.03+T))*(1.-v);vec3 q=mix(LC*1.04+.05,LC*.42,clamp(y/76.,0.,1.));float al=.56*v+.18*bk;float ln=smoothstep(1.9,.6,abs(y-.7));q=mix(q,mix(LC,vec3(1.),.6),ln);al=max(al,ln*.85);col=col*(1.-al)+q*al;a=a*(1.-al)+al;}',
    /* the thread beside Breacher Writes fades out towards its ends */
    ' if(PR.z>1.&&PR.w<4.)e*=smoothstep(PR.z,PR.z*.30,abs(p.x-PR.x));gl_FragColor=vec4(col+add,a)*e*G;}'
  ].join('\n');
  var CU = ['S', 'V', 'OO', 'Q', 'HH', 'CR', 'IK', 'DR', 'B', 'L1', 'L3', 'CA', 'PR', 'RP', 'PS', 'MP', 'MT', 'TG', 'T', 'G', 'LQ', 'LC'];
  var cd = null;

  /* the 404 page: the number is made of glass tubes. The zero has slipped out of its place; it can be dragged back */
  var NUM = HEAD + '\n' + SHAPES + '\n' + [
    'uniform sampler2D S;uniform vec2 V,OO;uniform float Q,HH;uniform vec3 B,L1,L3;uniform vec4 N,Z;uniform vec2 NR;',      /* N: centre x, y, height, half the distance between the fours. Z: zero x, y, angle. NR: tube radius, how soft the joints are */
    'vec3 bgAt(vec2 p){vec2 u=clamp(p/V,.002,.998);return texture2D(S,vec2(u.x,1.-u.y)).rgb;}',
    'float sg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.));}',
    'float four(vec2 p){float h=N.z;float d=sm(sg(p,vec2(.05,-.40)*h,vec2(-.30,.15)*h),sg(p,vec2(-.30,.15)*h,vec2(.31,.15)*h),NR.y);return sm(d,sg(p,vec2(.13,-.10)*h,vec2(.13,.40)*h),NR.y)-NR.x;}',
    'float zero(vec2 p){float c=cos(Z.z),s=sin(Z.z);p-=Z.xy;p=vec2(c*p.x+s*p.y,-s*p.x+c*p.y);return abs(bx(p,vec2(.245,.40)*N.z,.245*N.z))-NR.x;}',
    'float fN(vec2 p){float x=p.x-N.x;float d=min(four(vec2(x+N.w,p.y-N.y)),four(vec2(x-N.w,p.y-N.y)));return sm(d,zero(p),NR.x*1.15);}',
    'void main(){vec2 p=OO+vec2(gl_FragCoord.x,HH-gl_FragCoord.y)/Q;float d=fN(p);if(d>26.)discard;',
    ' if(d>0.){gl_FragColor=vec4(L1*.10*exp(-d/8.),.42*exp(-d/10.))*(1.-smoothstep(8.,26.,d))*G;return;}',
    ' vec2 n=GR(fN);vec3 add=vec3(0.);vec2 o=lens(d,n,NR.x*.98,2.6,1.15,add);float t=clamp(-d/NR.x,0.,1.);',      /* t: 0 on the edge, 1 in the middle of the tube */
    ' vec3 c=vec3(bgAt(p+o*.9).r,bgAt(p+o).g,bgAt(p+o*1.14).b);c=mix(c*1.12,mix(L1,vec3(1.),.35),.13+.10*(1.-t));',
    ' vec2 l=normalize(vec2(-.62+.18*sin(T*.21),-.78));float up=dot(n,l);',
    ' add+=vec3(.95,1.,1.)*(.62*smoothstep(.17,.0,abs(t-.50))*smoothstep(.45,.95,up)+mix(L1,vec3(1.),.4).rgb*.26*smoothstep(.75,.15,t)*smoothstep(.2,1.,-up));',      /* a window of light along the top, colour gathering at the bottom */
    ' float e=1.-smoothstep(-1.,0.,d);gl_FragColor=vec4(c+add,1.)*e*G;}'
  ].join('\n');
  function initNum(g) {
    var el = document.querySelector('.nf-num'); if (!el) return; var b = el.querySelector('.nf-zero');
    try { cd.nl = program(g, NUM, ['S', 'V', 'OO', 'Q', 'HH', 'B', 'L1', 'L3', 'N', 'Z', 'NR', 'T', 'G']); cd.nP = g.getParameter(g.CURRENT_PROGRAM); } catch (e) { if (window.console) console.warn('glass number off:', e.message); return; }
    var k = cd.num = { el: el, b: b, x: new Spring(120, 17), y: new Spring(120, 17), a: new Spring(90, 13), r: new Spring(60, 14), drag: null, ok: false };
    k.x.x = k.y.x = k.a.x = 0; k.r.x = REDUCE ? 1 : .25; root.classList.add('lg-nf');
    function done(v) { k.ok = v; b.setAttribute('aria-pressed', v); window.dispatchEvent(new CustomEvent('nf-zero', { detail: v })); cd.awake = performance.now() + 1600; window.dispatchEvent(new Event('lg-wake')); }
    b.addEventListener('pointerdown', function (v) { if (v.button) return; k.drag = { x: v.clientX - k.x.x, y: v.clientY - k.y.x, m: 0 }; b.setPointerCapture(v.pointerId); v.preventDefault(); });
    b.addEventListener('pointermove', function (v) { var d = k.drag; if (!d) return; var X = v.clientX - d.x, Y = v.clientY - d.y; d.m = Math.max(d.m, Math.hypot(X - k.x.x, Y - k.y.x)); d.tx = Math.max(-innerWidth * .3, Math.min(innerWidth * .3, X)); d.ty = Math.max(-90, Math.min(260, Y)); cd.awake = performance.now() + 900; if (REDUCE) window.dispatchEvent(new Event('lg-wake')); });
    function up() { var d = k.drag; if (!d) return; k.drag = null; if (d.tx === undefined) return; k.skip = performance.now(); done(Math.hypot(d.tx, d.ty) < 42); }
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    b.addEventListener('click', function () { if (performance.now() - (k.skip || -999) > 250) done(!k.ok); });      /* a plain click or the Enter key does the same */
    cd.awake = performance.now() + 1800;
  }
  function number(g, now, dt, ox, oy, Q, h) {
    var k = cd.num, r = k.el.getBoundingClientRect(), H0 = r.height, cx = r.left + r.width / 2, cy = r.top + H0 / 2, d = k.drag; if (r.bottom < -80 || r.top > H + 80) return;
    var q = d && d.tx !== undefined, x = k.x.to(q ? d.tx : k.ok ? 0 : H0 * .045, dt), y = k.y.to(q ? d.ty : k.ok ? 0 : H0 * .20, dt), a = k.a.to(q ? .10 : k.ok ? 0 : .30, dt), R = H0 * .092 * k.r.to(1, dt), w = H0 * .735;
    k.b.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + a.toFixed(3) + 'rad)';
    var u = { box: [cx - w - H0 * .5 + Math.min(0, x), Math.min(r.top, cy + y - H0 * .56) - 26, cx + w + H0 * .5 + Math.max(0, x), Math.max(r.bottom, cy + y + H0 * .56) + 26] };
    var X = Math.max(0, Math.floor((u.box[0] - ox) * Q)), Y = Math.max(0, Math.floor(h - (u.box[3] - oy) * Q)), W1 = Math.min(g.canvas.width, Math.ceil((u.box[2] - ox) * Q)) - X, H1 = Math.min(g.canvas.height, Math.ceil(h - (u.box[1] - oy) * Q)) - Y; if (W1 < 1 || H1 < 1) return;
    g.useProgram(cd.nP); common(g, cd.nl, now, ox, oy, Q, h); g.viewport(X, Y, W1, H1);
    g.uniform4f(cd.nl.N, cx, cy, H0, w); g.uniform4f(cd.nl.Z, cx + x, cy + y, a, 0); g.uniform2f(cd.nl.NR, R, H0 * .09); g.drawArrays(g.TRIANGLES, 0, 3);
  }

  function initCards() {
    var row = document.querySelector('#main-wrapper>.container>.row'); if (!row) return;
    var c = document.createElement('canvas'), g; c.className = 'lg-cards'; c.setAttribute('aria-hidden', 'true');
    g = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); if (!g) return;
    try {
      cd = { c: c, g: g, row: row, scn: program(g, SCN, ['R', 'D', 'T', 'B', 'L1', 'L2', 'L3', 'L4']) }; cd.scnP = g.getParameter(g.CURRENT_PROGRAM);
      cd.f = program(g, CARD, CU); cd.fP = g.getParameter(g.CURRENT_PROGRAM);
      cd.m = program(gl, CARD, CU); cd.mP = gl.getParameter(gl.CURRENT_PROGRAM); gl.useProgram(prM);
    } catch (e) { cd = null; if (window.console) console.warn('liquid cards off:', e.message); return; }
    cd.S = g.createTexture(); g.bindTexture(g.TEXTURE_2D, cd.S); [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(function (a) { g.texParameteri(g.TEXTURE_2D, a[0], a[1]); });
    cd.fb = g.createFramebuffer(); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    initNum(g); cd.awake = cd.last = cd.bg = 0; if (cd.num) cd.awake = performance.now() + 1800; cd.top = null; cd.w = cd.h = cd.sw = 0; cd.list = [];
    function add(sel, o) { document.querySelectorAll(sel).forEach(function (e) {
      var k = { el: e, r: o.r, still: o.still, pop: o.pop, side: o.side, dock: o.dock, its: o.items, rest: o.rest, dr: o.dr || 99, px: o.px || 0, py: o.py || 0, z: o.z || 0, over: null, inside: false, seen: true,
        x: new Spring(280, 23), y: new Spring(280, 23), tx: new Spring(115, 16), ty: new Spring(115, 16), w: new Spring(240, 21), h: new Spring(240, 21), gr: new Spring(320, 20), bu: new Spring(150, 13), bx: new Spring(210, 22), by: new Spring(210, 22), wo: new Spring(170, 9), ik: new Spring(90, 16), lq: o.liquid, th: o.thread ? e.closest(o.thread) : null, lv: new Spring(60, 8.5), tl: new Spring(46, 3.4), ink: o.ink, rp: { x: 0, y: 0, t: 9 } };
      if (o.calm) [['x', 400, 40], ['y', 400, 40], ['tx', 190, 27.6], ['ty', 190, 27.6], ['w', 260, 32.3], ['h', 260, 32.3], ['gr', 300, 34.7]].forEach(function (s) { k[s[0]].k = s[1]; k[s[0]].c = s[2]; });      /* glides and stops, no bouncing */
      k.gr.x = -1; k.wo.x = 0; k.lv.x = 0; k.tl.x = 0; cd.list.push(k);
      function wake() { cd.awake = performance.now() + 700; }
      e.addEventListener('mouseenter', function () { k.inside = true; if (o.whole) k.over = e.querySelector(o.items); wake(); });
      if (o.liquid) e.addEventListener('pointermove', function (v) { if (k.lx !== undefined && !REDUCE) k.tl.v = Math.max(-90, Math.min(90, k.tl.v + (v.clientX - k.lx) * 2.2)); k.lx = v.clientX; }, { passive: true }); e.addEventListener('mouseleave', function () { k.inside = false; k.over = null; wake(); });
      e.addEventListener('pointerdown', function (v) { k.rp = { x: v.clientX, y: v.clientY, t: 0, s: scrollY }; k.wo.v = -26; wake(); }, { passive: true });
      if (o.items && !o.whole) { e.addEventListener('mouseover', function (v) { var t = v.target.closest(o.items); if (!t && k.dk) return; if (t !== k.over) { k.over = t; wake(); } }); e.addEventListener('focusin', function (v) { var t = v.target.closest(o.items); if (t && t.matches(':focus-visible')) { k.over = t; wake(); } }); e.addEventListener('focusout', function () { if (!k.inside) { k.over = null; wake(); } }); }
      if ('IntersectionObserver' in window) new IntersectionObserver(function (s) { k.seen = s[s.length - 1].isIntersecting; }, { rootMargin: '360px 0px' }).observe(e);
    }); }
    add('.about-section .mg', { r: 28, items: '.mg-k', px: 9, py: 5, z: .05, pop: true });
    add('.stats-ticker-section .stx-outer', { r: 28, items: '.mk', px: -4, py: -4, dr: 20 });
    add('.panel-section', { r: 26, items: '.tool-badge', px: 5, py: 5, z: .06, side: true, dock: true });
    add('#post-list .bw-card', { r: 28, items: '.bw-go', whole: true, px: 3, py: 2, z: .05, liquid: true });
    add('.au-filter', { r: 27, items: 'button', rest: 'button.on', calm: true });
    add('.au-pane', { r: 26, items: '.au-row', dr: 20, calm: true });
    add('#term-wrap', { r: 26, calm: true }); add('#term-chips', { r: 27, items: 'button', calm: true });
    add('.bg-filter', { r: 27, items: 'a', rest: 'a.on', calm: true }); add('.bg-post', { r: 28 });
    add('.nf-term', { r: 26, still: true }); add('.po-sheet', { r: 32, still: true, ink: .68 }); add('.po-toc', { r: 28, items: 'a', rest: 'a.on', dr: 17, calm: true, side: true }); add('.po-nx a', { r: 26 });
    add('.bl-top', { r: 28 }); add('.bl-cat', { r: 26 });
    add('.cx-score', { r: 28 }); add('.cx-card', { r: 24 }); add('.cx-wr', { r: 26 }); add('.cx-pf', { r: 26, items: '.cx-p', dr: 18, calm: true });
    add('.rd-case', { r: 28, items: '.pk', dr: 16, calm: true });
    add('.bw-lbl', { r: 60, ink: .36, thread: '.bw-div' });
    cd.panel = document.querySelector('#panel-wrapper .access:not(:empty)') || document.querySelector('.po-toc'); cd.clip = document.querySelector('#panel-wrapper .panel-scroll'); cd.about = document.querySelector('.about-section');
    window.addEventListener('lg-ripple', function (v) { var d = v.detail; if (cd) cd.list.forEach(function (k) { if (k.el === d.el) { k.rp = { x: d.x, y: d.y, t: 0, s: scrollY }; cd.awake = performance.now() + 1000; } }); });
    window.addEventListener('lg-wake', function () { if (cd) cd.awake = performance.now() + 900; });
    /* popups: the rest of the page slides, it does not jump */
    if (cd.about) {
      cd.ow = new Spring(210, 20); cd.oh = new Spring(190, 19); cd.hh = new Spring(200, 21); cd.ow.x = cd.oh.x = 0; cd.ah = cd.about.offsetHeight; cd.pop = null;
      new MutationObserver(function () {
        var v = cd.about.querySelector('.popup-box.visible'); if (v === cd.pop) return;
        var h0 = cd.anim && cd.anim.playState === 'running' ? cd.about.getBoundingClientRect().height : cd.ah; if (cd.anim) cd.anim.cancel(); var h1 = cd.about.offsetHeight; cd.ah = h1;
        if (v) { cd.from = cd.about.querySelector('.mg-k.active') || cd.about; if (!REDUCE) v.animate([{ opacity: 0 }, { opacity: 0, offset: .25 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' }); }
        cd.pop = v; if (!REDUCE && h0 !== h1) cd.anim = cd.about.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 460, easing: 'cubic-bezier(.25,.9,.3,1)' });
        cd.awake = performance.now() + 1400;
      }).observe(cd.about, { attributes: true, subtree: true, attributeFilter: ['class'] });
      window.addEventListener('resize', function () { cd && (cd.ah = cd.about.offsetHeight); });
    }
    row.classList.add('lg-row'); row.insertBefore(c, row.firstChild); root.classList.add('lg-cd');
    c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); root.classList.remove('lg-cd'); cd = null; });
  }

  /* everything one card needs for this frame */
  function shape(k, now, dt) {
    var b = box(k.el), dk = k.dock && k.el.offsetWidth < 130, u = { CA: b, CR: Math.min(dk ? 34 : k.r, b[2], b[3]), PR: [0, 0, 0, 0], PS: [24, 1], MP: [0, 0, 0, 0], MT: [0, 0, 0, 0], TG: [0, 0, 0], DR: k.dr, LQ: [0, 0, 0, 0], LC: [0, 0, 0] }, L = b[0] - b[2], T0 = b[1] - b[3], R0 = b[0] + b[2], B0 = b[1] + b[3], i;
    if (k.dock && k.dk !== dk) { k.dk = dk; [['x', 280, 23, 400, 40], ['y', 280, 23, 400, 40], ['tx', 115, 16, 190, 27.6], ['ty', 115, 16, 190, 27.6], ['w', 240, 21, 260, 32.3], ['h', 240, 21, 260, 32.3], ['gr', 320, 20, 300, 34.7]].forEach(function (s) { k[s[0]].k = s[dk ? 3 : 1]; k[s[0]].c = s[dk ? 4 : 2]; }); }      /* dock: glides and stops, no bouncing */
    if (dk) k.wo.x = k.wo.v = 0;
    var wo = k.wo.to(0, dt); b[2] += wo; b[3] += wo * .7; u.IK = k.ik.to((k.ink || .61) - (k.inside && (!k.its || k.lq) ? .10 : 0), dt);
    /* edge leans to the mouse while it moves close by */
    var dl = Math.abs(mx - L), dr = Math.abs(mx - R0), du = Math.abs(my - T0), dd = Math.abs(my - B0), m = Math.min(dl, dr, du, dd), on = !k.th && !dk && !k.still && now - moved < 450 && m < 30 && mx > L - 26 && mx < R0 + 26 && my > T0 - 26 && my < B0 + 26 && !(cd.pop && k.pop && m === dd);
    if (on) { var cx = Math.max(L + 60, Math.min(R0 - 60, mx)), cy = Math.max(T0 + 60, Math.min(B0 - 60, my)); k.e = m === dl ? [L + 24, cy, -1, 0] : m === dr ? [R0 - 24, cy, 1, 0] : m === du ? [cx, T0 + 24, 0, -1] : [cx, B0 - 24, 0, 1]; k.o = [k.e[0] - b[0], k.e[1] - b[1]]; }
    var bz = k.th ? 0 : k.bu.to(on ? 1 - m / 30 : 0, dt); if (k.o && !k.th) { var ex = k.bx.to(k.o[0], dt), ey = k.by.to(k.o[1], dt); if (bz > .04) u.TG = [b[0] + ex + k.e[2] * 9 * bz, b[1] + ey + k.e[3] * 9 * bz, 26 * bz]; }
    /* the drop */
    if (k.its) {
      var t = k.over && k.over.offsetWidth ? k.over : k.rest ? k.el.querySelector(k.rest) : null; if (t && !t.offsetWidth) t = null;
      if (k.dock && k.on !== t) { if (k.on) k.on.classList.remove('is-over'); if (t) t.classList.add('is-over'); k.on = t; }
      if (t) { var q0 = box(t); k.at = [q0[0] - b[0], q0[1] - b[1], t.offsetWidth / 2 + k.px, t.offsetHeight / 2 + k.py]; if (k.gr.x < -.5) { k.x.x = k.tx.x = k.at[0]; k.y.x = k.ty.x = k.at[1]; k.w.x = k.at[2]; k.h.x = k.at[3]; k.x.v = k.y.v = k.tx.v = k.ty.v = 0; } }
      var g0 = k.gr.to(t ? 1 : -1, dt);
      if (k.at && g0 > 0) {
        var a = k.at, X = k.x.to(a[0], dt), Y = k.y.to(a[1], dt), tx = k.tx.to(a[0], dt), ty = k.ty.to(a[1], dt), hw = k.w.to(a[2], dt), hh = k.h.to(a[3], dt), D = Math.hypot(X - tx, Y - ty), lim = 26 + Math.min(hw, 90);
        if (D > lim) { tx = k.tx.x = X + (tx - X) * lim / D; ty = k.ty.x = Y + (ty - Y) * lim / D; D = lim; }
        var te = Math.min(D / 120, 1), s = Math.min(1.06, g0) * (press && k.over ? .96 : 1), ww = hw * (.6 + .4 * s) , hs = hh * s;
        u.MP = [b[0] + X, b[1] + Y, ww, hs]; u.MT = [b[0] + tx, b[1] + ty, ww * (1 - .3 * te), hs * (1 - .34 * te)];
      }
      if (k.z) { if (k.zo && k.zo !== t) { zoom(k.zo, 1); k.zo = null; } if (t) { k.zo = t; zoom(t, 1 + (dk ? (t && t.offsetWidth > 60 ? .05 : .14) : k.z) * Math.max(0, Math.min(1, g0)) * Math.exp(-Math.pow((b[0] + (k.x.x || 0) - box(t)[0]) / 60, 2))); } }
    }
    /* popup pours out from under the word that was clicked */
    if (k.pop && cd.about) {
      var v = cd.pop, ow = cd.ow.to(v ? 1 : 0, dt), oh = cd.oh.to(v ? 1 : 0, dt);
      if (v) { var pb = v.getBoundingClientRect(), f = box(cd.from); cd.pr = [pb.left + pb.width / 2 - b[0], pb.width / 2, pb.top - B0, f[0] - b[0]]; cd.ph = v.offsetHeight; }
      if (cd.pr && (v || oh > .01)) {
        var ph = cd.hh.to(cd.ph, dt), p = cd.pr, cw = Math.max(0, ow), ch = Math.max(0, oh), pcx = mix(p[3], p[0], Math.min(1.02, cw)), phw = mix(46, p[1], cw), tp = B0 + mix(-44, p[2], Math.min(1.04, ch)), bt = B0 + mix(-8, p[2] + ph, ch);
        u.PR = [b[0] + pcx, (tp + bt) / 2, phw, (bt - tp) / 2]; u.PS = [24, 1 + 54 * Math.min(1, ch * 4) * Math.max(0, 1 - Math.max(0, ch - .5) / .45)];
        if (v) { var done = Math.abs(1 - ch) < .003 && Math.abs(1 - cw) < .003; v.style.clipPath = done ? '' : 'inset(' + (tp - pb.top).toFixed(1) + 'px ' + (pb.right - u.PR[0] - phw).toFixed(1) + 'px ' + (pb.bottom - bt).toFixed(1) + 'px ' + (u.PR[0] - phw - pb.left).toFixed(1) + 'px round 24px)'; }
      }
    }
    /* title on a thread: the pill is pulled out into a thin glass line; a drop swells under the mouse and runs back into the title */
    if (k.th) {
      var tr = k.th.getBoundingClientRect(); u.PR = [b[0], b[1], tr.width / 2, 1.5]; u.PS = [2, 40];
      var hx = st && st.mx !== null && Math.abs(st.my - b[1]) < 24 && Math.abs(st.mx - b[0]) > b[2] + 18 ? st.mx - b[0] : null, sg = (hx === null ? k.o2 || 1 : hx) < 0 ? -1 : 1; if (hx !== null) k.o2 = hx;
      var z = k.bu.to(hx === null ? 0 : 1, dt), X2 = k.bx.to(hx === null ? sg * (b[2] - 6) : hx, dt); if (hx !== null && z < .05) { k.bx.x = hx; k.bx.v = 0; }
      u.TG = z > .03 ? [b[0] + X2, b[1], 7.5 * z] : [0, 0, 0]; if (hx !== null) stir = 1;
    }
    if (k.lq) {
      if (!k.lcAt || now - k.lcAt > 700) { k.lcAt = now; var cm = getComputedStyle(k.el.querySelector('.bw-cat')).backgroundColor, cq = cm.match(/[\d.]+/g) || [80, 240, 215], cs = cm.indexOf('color(') === 0 ? 1 : 255; k.lc = [cq[0] / cs, cq[1] / cs, cq[2] / cs]; }
      u.LC = k.lc; u.LQ = [Math.max(0, k.lv.to(k.inside || k.el.contains(document.activeElement) ? 49 : 9, dt)), k.tl.to(0, dt), 1 + Math.min(1.6, Math.abs(k.lv.v) / 90 + Math.abs(k.tl.x) / 14), 1]; if (k.inside) stir = 1;
    }
    k.rp.t += dt; u.RP = [k.rp.x, k.rp.y - (scrollY - (k.rp.s || scrollY)), k.rp.t * 460, REDUCE ? 0 : Math.max(0, 1 - k.rp.t / .9)]; if (k.rp.t < .9) stir = 1;
    u.box = [Math.min(b[0] - b[2], u.PR[2] ? u.PR[0] - u.PR[2] : 9e9) - 24, Math.min(T0, u.PR[2] ? u.PR[1] - u.PR[3] : 9e9) - 24, Math.max(b[0] + b[2], u.PR[2] ? u.PR[0] + u.PR[2] : 0) + 24, Math.max(B0, u.PR[2] ? u.PR[1] + u.PR[3] : 0) + 24];
    return u;
  }
  function paint(g, l, u, ox, oy, Q, ph) {
    var x = Math.floor((u.box[0] - ox) * Q), y0 = Math.floor(ph - (u.box[3] - oy) * Q), w = Math.ceil((u.box[2] - u.box[0]) * Q), h = Math.ceil((u.box[3] - u.box[1]) * Q);
    var cw = g.canvas.width, ch = g.canvas.height; if (x < 0) { w += x; x = 0; } if (y0 < 0) { h += y0; y0 = 0; } w = Math.min(w, cw - x); h = Math.min(h, ch - y0); if (w <= 0 || h <= 0) return;      /* a long post is taller than a phone may draw: only the part on the canvas */
    g.viewport(x, y0, w, h);
    ['CA', 'PR', 'MP', 'MT', 'RP', 'LQ'].forEach(function (n) { g.uniform4fv(l[n], u[n]); }); g.uniform3fv(l.TG, u.TG); g.uniform3fv(l.LC, u.LC); g.uniform2fv(l.PS, u.PS); g.uniform1f(l.CR, u.CR); g.uniform1f(l.IK, u.IK); g.uniform1f(l.DR, u.DR);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  function common(g, l, now, ox, oy, Q, ph) { g.uniform1i(l.S, 0); g.uniform2f(l.V, W, H); g.uniform2f(l.OO, ox, oy); g.uniform1f(l.Q, Q); g.uniform1f(l.HH, ph); g.uniform1f(l.T, REDUCE ? 20 : now / 1000 + 20); g.uniform1f(l.G, Math.max(0, Math.min(1, form.x === null ? 1 : form.x))); g.uniform3fv(l.B, cur.slice(0, 3)); g.uniform3fv(l.L1, cur.slice(3, 6)); g.uniform3fv(l.L3, cur.slice(9, 12)); }
  function pinned() { return cd.panel && cd.panel.offsetWidth > 0 && getComputedStyle(cd.panel).position === 'sticky'; }

  /* side panel, on the page canvas */
  function panels(now, dt) {
    if (!cd || !cd.pin) return; var c = box(cd.clip || cd.panel), t = Math.max(0, c[1] - c[3] - 22), bt = Math.min(H, c[1] + c[3] + 22), l = Math.max(0, c[0] - c[2] - 24), ww = 2 * c[2] + 48, live = cd.fullNow || now < cd.awake || cd.pst || (mx > l && now - moved < 500);
    if (!live) bt = Math.min(bt, 100);      /* resting: only the strip that the top bar just redrew */
    if (bt <= t) return; var was = stir; stir = 0;
    gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(l * q), Math.floor(cv.height - bt * q), Math.ceil(ww * q), Math.ceil((bt - t) * q));
    if (!cd.fullNow && live) { gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.enable(gl.BLEND); gl.useProgram(cd.mP); common(gl, cd.m, now, 0, 0, q, cv.height);
    cd.list.forEach(function (k) { if (k.side && k.el.offsetWidth) paint(gl, cd.m, shape(k, now, dt), 0, 0, q, cv.height); });
    gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); gl.useProgram(prM); gl.viewport(0, 0, cv.width, cv.height); cd.pst = stir; stir = was || stir;
  }
  /* cards that scroll with the page */
  function flow(now, dt) {
    var g = cd.g, rr = cd.row.getBoundingClientRect(), M = 340, ch = Math.min(Math.round(H + 2 * M), Math.round(rr.height)), Q = Math.min(window.devicePixelRatio || 1, (PHONE ? [1.75, 1.25, 1, .8] : [1.25, 1, .8, .7])[level], Math.sqrt(5.5e6 / (rr.width * ch)));
    var want = Math.round(Math.max(0, Math.min(rr.height - ch, -rr.top - M))), T = cd.top;
    if (T === null || (rr.top + T > -50 && T > 0) || (rr.top + T + ch < H + 50 && T + ch < rr.height - 2) || cd.ch !== ch) { cd.top = want; cd.ch = ch; cd.c.style.top = want + 'px'; cd.c.style.height = ch + 'px'; }
    var w = Math.round(rr.width * Q), h = Math.round(ch * Q); if (cd.c.width !== w || cd.c.height !== h) { cd.c.width = w; cd.c.height = h; }
    var sw = Math.ceil(W / 6), sh = Math.ceil(H / 6);
    if (sw !== cd.sw || sh !== cd.sh) { cd.sw = sw; cd.sh = sh; cd.bg = 0; g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, sw, sh, 0, g.RGBA, g.UNSIGNED_BYTE, null); g.bindFramebuffer(g.FRAMEBUFFER, cd.fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, cd.S, 0); }
    if (!cd.bg || now - cd.bg > 44 || REDUCE) {
      cd.bg = now; var s = cd.scn; g.useProgram(cd.scnP); g.bindFramebuffer(g.FRAMEBUFFER, cd.fb); g.viewport(0, 0, sw, sh); g.disable(g.BLEND); g.uniform2f(s.R, W, H); g.uniform2f(s.D, sw, sh); g.uniform1f(s.T, REDUCE ? 20 : now / 1000 + 20);
      ['B', 'L1', 'L2', 'L3', 'L4'].forEach(function (n, i) { g.uniform3fv(s[n], cur.slice(i * 3, i * 3 + 3)); }); g.drawArrays(g.TRIANGLES, 0, 3); g.enable(g.BLEND);
    }
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.useProgram(cd.fP);
    var ox = rr.left, oy = rr.top + cd.top; common(g, cd.f, now, ox, oy, Q, h);
    cd.list.forEach(function (k) { if ((k.side && cd.pin) || !k.seen || !k.el.offsetWidth) return; paint(g, cd.f, shape(k, now, dt), ox, oy, Q, h); });
    if (cd.num) number(g, now, dt, ox, oy, Q, h);
    cd.last = now;
  }
  initCards();

  /* ==== AUDIT EXCHANGE TANKS ==== the trend line of each chart is the surface of a liquid. A small wave simulation moves it when you touch it. */
  var NW = 64, tk = null;
  var TANK = HEAD + '\n' + SHAPES + '\n' + [
    'uniform sampler2D W;uniform vec4 TA;uniform vec3 C;uniform float Q,HH,ROW,HOT,SEED;',
    'float hs(float n){return fract(sin(n*127.1+SEED*31.7)*43758.5453);}',
    'float at(float i){vec4 t=texture2D(W,vec2((clamp(i,0.,63.)+.5)/64.,(ROW+.5)/8.));return (t.r*255.*256.+t.g*255.)/65535.*400.-100.;}',      /* surface height in px */
    'float surf(float x){float f=clamp(x,0.,1.)*63.;float i=floor(f),k=f-i;float a=at(i-1.),b=at(i),c=at(i+1.),d=at(i+2.);return b+.5*k*(c-a+k*(2.*a-5.*b+4.*c-d+k*(3.*(b-c)+d-a)));}',
    'void main(){vec2 p=vec2(gl_FragCoord.x,HH-gl_FragCoord.y)/Q;float d=bx(p-TA.xy,TA.zw,15.);if(d>0.){gl_FragColor=vec4(0.,0.,0.,.30*exp(-d/5.)*(1.-smoothstep(4.,9.,d)));return;}',
    ' vec2 l=p-(TA.xy-TA.zw);float w=TA.z*2.,h=TA.w*2.;vec3 add=vec3(0.);vec2 e=vec2(.8,0.);vec2 n=normalize(vec2(bx(p+e.xy-TA.xy,TA.zw,15.)-bx(p-e.xy-TA.xy,TA.zw,15.),bx(p+e.yx-TA.xy,TA.zw,15.)-bx(p-e.yx-TA.xy,TA.zw,15.))+1e-5);',
    ' vec2 o=lens(d,n,11.,1.,1.,add);vec3 c=vec3(0.);float a=0.;a=.16;',                                                  /* dark inside of the glass */
    ' float x=(l.x-7.)/(w-14.);float wall=min(l.x,w-l.x);float cl=2.4*exp(-wall/3.2);float s=surf(x)-cl;float sl=(surf(x+.012)-surf(x-.012))/(.024*(w-14.));float y=(l.y-s)/sqrt(1.+sl*sl);',     /* the liquid climbs a little at the walls */
    ' float sm_=.25*(surf(x-.10)+surf(x-.04)+surf(x+.04)+surf(x+.10));float dp=clamp((l.y-min(sm_,s))/90.,0.,1.);',
    ' float in_=smoothstep(-1.0,-2.4,d);',
    ' float bk=sm_-6.5+1.1*sin(x*9.+T*1.2);float kb=smoothstep(-.8,.8,l.y-bk)*(1.-smoothstep(-.8,.8,y));c=mix(c,mix(C,vec3(1.),.45)*.26,kb*in_);a=mix(a,.34,kb*in_);',      /* top of the liquid seen at an angle */
    ' float cov=smoothstep(-.8,.8,y);if(cov>0.){vec3 q=mix(C*1.02+.07,C*.46,smoothstep(0.,1.,dp));',
    '  float ca=sin(l.x*.075+sin(l.y*.05-T*.7)*1.5+T*.45)*sin(l.y*.07-l.x*.035-T*.55);q+=mix(C,vec3(1.),.5)*pow(max(ca,0.),2.)*.16*(1.-dp*.6);',   /* light playing in it */
    '  float al=mix(.70,.50,dp)+HOT*.12;',
    '  for(int i=0;i<5;i++){float f=float(i);float sp=.09+.09*hs(f+3.);float cy=T*sp+hs(f);float ph=fract(cy);vec2 bp=vec2((.12+.76*hs(f+9.+floor(cy)))*w+2.5*sin(T*2.+f*2.1),0.);float top=surf((bp.x-7.)/(w-14.));bp.y=mix(h-6.,top+4.,ph);float br=1.1+1.5*hs(f+5.);float bd=length(l-bp);',
    '   q+=vec3(1.)*(smoothstep(br+.8,br-.2,bd)*(.08+.42*smoothstep(br-1.3,br,bd))+.6*smoothstep(1.1,.2,length(l-bp+br*.4)))*smoothstep(0.,.06,ph)*(1.-smoothstep(.92,1.,ph));}',      /* bubbles */
    '  float ln=smoothstep(2.6,1.0,y);q=mix(q,mix(C,vec3(1.),.70),ln*.88);al=max(al,ln*.95);q+=mix(C,vec3(1.),.35)*.22*exp(-max(y,0.)/7.);',      /* bright surface */
    '  c=mix(c,q*al,in_*cov);a=mix(a,al,in_*cov);}',
    ' add+=vec3(.95,1.,1.)*.16*smoothstep(3.2,1.2,abs(l.x-7.))*smoothstep(8.,22.,l.y)*smoothstep(h*.72,h*.42,l.y);',        /* long reflection on the left wall */
    ' float ed=1.-smoothstep(-1.,0.,d);gl_FragColor=vec4(c+add,max(a,0.))*ed;}'
  ].join('\n');

  function curve(el) {      /* the chart line as NW heights */
    var pts = el.querySelector('.stx-tc-line').getAttribute('d').replace(/^M/, '').split(/ C/).map(function (s) { var q = s.trim().split(' ').pop().split(','); return [+q[0], +q[1]]; }), top = [], k, j = 0;
    for (k = 0; k < NW; k++) { var X = pts[0][0] + (pts[pts.length - 1][0] - pts[0][0]) * k / (NW - 1); while (j < pts.length - 2 && pts[j + 1][0] < X) j++; var A = pts[j], B = pts[j + 1]; top.push(A[1] + (B[1] - A[1]) * Math.max(0, Math.min(1, (X - A[0]) / (B[0] - A[0] || 1)))); }
    top = top.map(function (v, k) { if (k < 2 || k > NW - 3) return v; return (top[k - 2] + 3 * top[k - 1] + 4 * v + 3 * top[k + 1] + top[k + 2]) / 12; });      /* a liquid has no sharp teeth */
    top[1] = (top[0] + 2 * top[2] + top[3]) / 4; top[NW - 2] = (top[NW - 1] * 2 + top[NW - 3] * 2 - top[NW - 4]) / 3; top[NW - 3] = (top[NW - 2] + top[NW - 4]) / 2;
    return top;
  }
  function initTanks() {
    var grid = document.getElementById('stxCards'); if (!grid) return;
    var cards = [].slice.call(grid.querySelectorAll('.mk')).filter(function (e) { return e.querySelector('.stx-tc-line'); }); if (!cards.length || cards.length > 8) return;
    var c = document.createElement('canvas'), g; c.className = 'lg-tanks'; c.setAttribute('aria-hidden', 'true');
    g = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); if (!g) return;
    var l, TU = ['W', 'TA', 'C', 'Q', 'HH', 'ROW', 'HOT', 'SEED', 'T', 'G']; try { l = program(g, TANK, TU); } catch (e) { if (window.console) console.warn('liquid tanks off:', e.message); return; }
    function skin() { g.bindTexture(g.TEXTURE_2D, g.createTexture()); [[g.TEXTURE_MIN_FILTER, g.NEAREST], [g.TEXTURE_MAG_FILTER, g.NEAREST], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(function (a) { g.texParameteri(g.TEXTURE_2D, a[0], a[1]); }); }
    skin();
    tk = { c: c, g: g, l: l, grid: grid, px: new Uint8Array(NW * 8 * 4), vis: false, last: 0, acc: 0, sy: scrollY, list: cards.map(function (el, i) {
      var top = curve(el);
      var t = { w: +(el.querySelector('.stx-tc').dataset.w || .75), el: el, box: el.querySelector('.stx-tc'), dot: el.querySelector('.stx-tc-dot'), tag: el.querySelector('.stx-tc-tag'), top: top, u: new Float32Array(NW), v: new Float32Array(NW), fill: new Spring(26, 7.5), hot: new Spring(90, 14), col: [1, 1, 1], inside: false, born: 0, px: 0 };
      t.fill.x = 0; t.hot.x = 0; t.delay = 250 + i * 160;
      el.addEventListener('pointerenter', function () { t.inside = true; }); el.addEventListener('pointerleave', function () { t.inside = false; t.at = null; });
      el.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; var b = t.box.getBoundingClientRect(), f = (e.clientX - b.left) / (b.width * t.w), dx = e.clientX - (t.ox === undefined ? e.clientX : t.ox); t.ox = e.clientX; if (f < 0 || f > 1) { t.at = null; return; } t.at = f; kick(t, f, Math.max(-60, Math.min(60, Math.abs(dx) * 9)), 3.4); }, { passive: true });
      el.addEventListener('pointerdown', function (e) { var b = t.box.getBoundingClientRect(), f = (e.clientX - b.left) / (b.width * t.w); kick(t, f < 0 || f > 1 ? .5 : f, 560, 4.5); }, { passive: true });
      return t; }) };
    function kick(t, f, s, w) { if (REDUCE) return; for (var k = 0; k < NW; k++) { var q = (k - f * (NW - 1)) / w; t.v[k] += s * Math.exp(-q * q) - s * .10; } }
    var me = tk; tk.kick = kick; tkColours(); new MutationObserver(tkColours).observe(root, { attributes: true, attributeFilter: ['data-dfb-theme'] });
    grid.appendChild(c); root.classList.add('lg-tk'); window.dispatchEvent(new Event('resize'));
    c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (c.nap || !tk || tk.c !== c) return; root.classList.remove('lg-tk'); tk = null; });
    nap(c, g, grid, function () { me.l = program(g, TANK, TU); skin(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { me.vis = e[e.length - 1].isIntersecting; }, { rootMargin: '40px 0px' }).observe(grid); else tk.vis = true;
  }
  function tkColours() { if (tk) tk.list.forEach(function (t) { probe.style.color = ''; probe.style.color = t.el.style.getPropertyValue('--stx-accent'); var m = getComputedStyle(probe).color.match(/[\d.]+/g) || [255, 255, 255]; var c = [m[0] / 255, m[1] / 255, m[2] / 255]; t.col = c; }); }

  function tanks(now, dt) {
    var g = tk.g, l = tk.l, r = tk.grid.getBoundingClientRect(), Q = Math.min(window.devicePixelRatio || 1, [2, 1.5, 1, 1][level]), w = Math.round(r.width * Q), h = Math.round(r.height * Q), T = REDUCE ? 20 : now / 1000 + 20; if (!w || !h) return;
    if (tk.c.width !== w || tk.c.height !== h) { tk.c.width = w; tk.c.height = h; }
    var sd = Math.max(-60, Math.min(60, scrollY - tk.sy)); tk.sy = scrollY; tk.busy = false;      /* scrolling makes the liquid slosh */
    var boxes = tk.list.map(function (t) { return t.box.getBoundingClientRect(); });
    tk.list.forEach(function (t, i) {
      var b = boxes[i], H0 = b.height, k, s, n = 2, dd = dt / n, E = 0, u = t.u, v = t.v; if (!t.born) t.born = now;
      var fl = now - t.born > t.delay ? t.fill.to(1, dt) : (REDUCE ? 1 : 0); if (REDUCE) fl = 1; t.f = fl; t.h = t.hot.to(t.inside || t.el.classList.contains('stx-selected') ? 1 : 0, dt);
      if (sd && !REDUCE) for (k = 0; k < NW; k++) v[k] += (k / (NW - 1) - .5) * sd * (i % 2 ? -15 : 15);
      for (s = 0; s < n; s++) {
        for (k = 0; k < NW; k++) { var L = u[k ? k - 1 : 0], R = u[k < NW - 1 ? k + 1 : NW - 1], f = (t.at === null || t.at === undefined) ? 0 : Math.exp(-Math.pow((k - t.at * (NW - 1)) / 4, 2)) * 420; v[k] += ((L + R - 2 * u[k]) * 2100 - u[k] * 46 + f - v[k] * 3.1) * dd; }
        for (k = 0; k < NW; k++) { u[k] = Math.max(-12, Math.min(12, u[k] + v[k] * dd)); }
      }
      for (k = 0; k < NW; k++) {
        E = Math.max(E, Math.abs(v[k])); var idle = REDUCE ? 0 : .75 * Math.sin(k * .26 - T * 1.5 + i) + .45 * Math.sin(k * .47 + T * 2.1 + i * 2);
        var y = 7 + t.top[k] / 84 * H0 + u[k] + idle, full = H0 + 13; y = full + (y - full) * Math.min(1.06, Math.max(0, fl)); var z = Math.max(0, Math.min(65535, Math.round((y + 100) / 400 * 65535))), o = (i * NW + k) * 4; tk.px[o] = z >> 8; tk.px[o + 1] = z & 255; tk.px[o + 3] = 255; if (k === NW - 1) t.end = u[k] + idle;
      }
      if (E > 6) tk.busy = true;
      if (t.dot) { var q = 'translateY(' + (t.end || 0).toFixed(1) + 'px)'; t.dot.style.transform = q; t.dot.style.opacity = fl > .6 ? 1 : 0; }
    });
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, NW, 8, 0, g.RGBA, g.UNSIGNED_BYTE, tk.px);
    g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
    g.uniform1i(l.W, 0); g.uniform1f(l.Q, Q); g.uniform1f(l.HH, h); g.uniform1f(l.T, T); g.uniform1f(l.G, 1);
    tk.list.forEach(function (t, i) {
      var b = boxes[i], x0 = b.left - r.left - 7, y0 = b.top - r.top - 7, ww = b.width * t.w + 14, hh = b.height + 14, m = 10;
      g.viewport(Math.floor((x0 - m) * Q), Math.floor(h - (y0 + hh + m) * Q), Math.ceil((ww + 2 * m) * Q), Math.ceil((hh + 2 * m) * Q));
      g.uniform4f(l.TA, x0 + ww / 2, y0 + hh / 2, ww / 2, hh / 2); g.uniform3fv(l.C, t.col); g.uniform1f(l.ROW, i); g.uniform1f(l.HOT, t.h); g.uniform1f(l.SEED, i + 1); g.drawArrays(g.TRIANGLES, 0, 3);
    });
  }
  initTanks();

  /* ==== BREACHER WRITES ==== small beads run along the thread into the title, which wobbles when one arrives */
  var st = null;
  function initStrings() {
    var div = document.querySelector('.bw-div'), lbl = div && div.querySelector('.bw-lbl'); if (!lbl || !cd) return;
    var c = document.createElement('canvas'); c.className = 'lg-strings'; c.setAttribute('aria-hidden', 'true'); var x = c.getContext('2d'); if (!x) return;
    div.insertBefore(c, div.firstChild); root.classList.add('lg-st');
    st = { c: c, x: x, div: div, lbl: lbl, acc: 0, vis: false, mx: null, my: 0, beads: [{ s: -1, t: .10 }, { s: 1, t: .42 }] };
    div.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; st.mx = e.clientX; st.my = e.clientY; cd && (cd.awake = performance.now() + 900); }, { passive: true });
    div.addEventListener('pointerleave', function () { st.mx = null; cd && (cd.awake = performance.now() + 900); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { if (st) st.vis = e[e.length - 1].isIntersecting; }).observe(div); else st.vis = true;
  }
  function strings(now, dt) {
    var r = st.div.getBoundingClientRect(), l = st.lbl.getBoundingClientRect(), Q = Math.min(window.devicePixelRatio || 1, 2), hh = 24, w = Math.round(r.width * Q), h = hh * Q, x = st.x, cx = l.left + l.width / 2 - r.left, far = r.width / 2, near = l.width / 2 - 2;
    if (st.c.width !== w || st.c.height !== h) { st.c.width = w; st.c.height = h; } x.setTransform(Q, 0, 0, Q, 0, 0); x.clearRect(0, 0, r.width, hh); if (REDUCE || far - near < 40) return;
    if (!st.at || now - st.at > 700) { st.at = now; st.col = rgb('--dfb-accent-2').map(function (v) { return Math.round(v * 255); }).join(); }
    st.beads.forEach(function (b) {
      b.t += dt / 5.2; if (b.t >= 1) { b.t = -.35 - .3 * Math.abs(Math.sin(now)); if (cd) { cd.list.forEach(function (k) { if (k.th) k.wo.v += 16; }); cd.awake = now + 700; } } if (b.t < 0) return;
      var e = b.t * b.t * (1.6 - .6 * b.t), X = cx + b.s * (far * .92 + (near - far * .92) * e), a = Math.min(1, b.t * 4) * Math.min(1, (1 - b.t) * 14), Rr = 2.1 + 1.1 * e, sx = 1 + 1.5 * b.t * b.t;      /* it speeds up and stretches */
      var g = x.createRadialGradient(X, 12, 0, X, 12, 11); g.addColorStop(0, 'rgba(' + st.col + ',' + .55 * a + ')'); g.addColorStop(1, 'rgba(' + st.col + ',0)'); x.fillStyle = g; x.fillRect(X - 11, 0, 22, hh);
      x.fillStyle = 'rgba(255,255,255,' + .95 * a + ')'; x.beginPath(); x.ellipse(X, 12, Rr * sx, Rr, 0, 0, 7); x.fill();
    });
  }
  initStrings();

  /* ==== FOOTER ==== two small glass pills. The turtle walks in a glass ball that rolls between them and melts into them for a moment. */
  var pl = null;
  var FOOT = HEAD + '\n' + SHAPES + '\n' + [
    'uniform vec4 A,B,K;uniform vec2 KQ;uniform float Q,HH;',
    'float f(vec2 p){float d=999.;if(A.z>1.)d=bx(p-A.xy,A.zw,A.w);',
    ' if(B.z>1.)d=min(d,bx(p-B.xy,B.zw,B.w));if(K.z>1.)d=sm(d,(length((p-K.xy)*vec2(1./KQ.x,KQ.x))-K.z),30.);return d;}',
    'void main(){vec2 p=vec2(gl_FragCoord.x,HH-gl_FragCoord.y)/Q;float d=f(p);if(d>0.){gl_FragColor=vec4(0.,0.,0.,.28*exp(-d/5.)*(1.-smoothstep(5.,12.,d)));return;}',
    ' vec3 add=vec3(0.);vec2 n=GR(f);lens(d,n,12.,1.,1.,add);float a=.30;add+=vec3(.028,.04,.046);',
    ' if(K.z>1.){vec2 v=(p-K.xy)*vec2(1./KQ.x,KQ.x);float r=length(v),w=1.-smoothstep(K.z-3.,K.z+3.,r);a=mix(a,.12,w);',       /* the ball: a brighter edge, a window light, and specks that turn as it rolls */
    '  float c=cos(KQ.y),s=sin(KQ.y);vec2 o=vec2(c*v.x+s*v.y,-s*v.x+c*v.y);add+=w*vec3(.9,1.,1.)*(.20*smoothstep(K.z*.62,K.z,r)*smoothstep(-.3,1.,dot(v/max(r,.1),vec2(.55,.83)))+.75*smoothstep(1.,.0,length((v-vec2(-.42,-.52)*K.z)/vec2(K.z*.24,K.z*.13)))*.7);',
    '  for(int i=0;i<4;i++){float g=float(i)*1.9;vec2 e=vec2(cos(g),sin(g))*K.z*(.74+.05*sin(g*3.));add+=w*vec3(.8,1.,1.)*.5*smoothstep(1.7,.5,length(o-e));}}',
    ' float ed=1.-smoothstep(-1.,0.,d);gl_FragColor=vec4(add,a)*ed;}'
  ].join('\n');
  function initFoot() {
    var el = document.querySelector('.ft'); if (!el) return;
    var c = document.createElement('canvas'), g = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }), l = null, tu = el.querySelector('.ft-turtle'), say = el.querySelector('.ft-say'), badge = el.querySelector('.ft-badge'), FU = ['A', 'B', 'K', 'KQ', 'Q', 'HH', 'T', 'G'];
    if (g) try { l = program(g, FOOT, FU); } catch (e) { l = null; if (window.console) console.warn('footer glass off:', e.message); }
    c.className = 'lg-ft'; c.setAttribute('aria-hidden', 'true'); el.appendChild(c); if (l) root.classList.add('lg-fg');
    c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (c.nap) return; pl.l = null; root.classList.remove('lg-fg'); });
    pl = { el: el, swim: el.querySelector('.ft-swim'), tu: tu, a: el.querySelector('.ft-a'), b: el.querySelector('.ft-b'), c: c, g: g, l: l, vis: !('IntersectionObserver' in window), x: 0, hop: 0, vy: 0, air: false, sp: 0, dir: 1, face: new Spring(90, 15), tilt: new Spring(140, 17), sq: new Spring(230, 11), ang: 0, lv: 0, talk: 0, w: 0 };
    pl.face.x = 1; pl.tilt.x = pl.sq.x = 0; if (l) nap(c, g, el, function () { if (pl.l) pl.l = program(g, FOOT, FU); });
    tu.addEventListener('click', hit);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { pl.vis = e[e.length - 1].isIntersecting; }, { rootMargin: '60px 0px' }).observe(el);
    function lvl(n) { pl.lv = n; if (n) badge.textContent = n === 1 ? 'x2' : 'x4 !!'; badge.classList.toggle('on', n > 0); tu.style.setProperty('--pd', ['.95s', '.5s', '.24s'][n]); }
    function hit() {
      if (pl.talk) return; if (!REDUCE && !pl.air) { pl.vy = -120; pl.air = true; pl.sq.v += 2.2; }
      if (pl.lv < 2) return lvl(pl.lv + 1);
      lvl(0); var MSG = 'If you put this much energy in finding bugs, you would have gotten a crit 💀', ch = Array.from(MSG), i = 0; pl.talk = 1;      /* third click: it stops and has something to say */
      say.textContent = MSG; var bw = say.offsetWidth, bh = say.offsetHeight, X = pl.x, L = Math.max(8, Math.min(el.clientWidth - 8 - bw, X - bw / 2)); say.style.left = L + 'px'; say.style.width = bw + 'px'; say.style.height = bh + 'px'; say.style.setProperty('--ax', (X - L) + 'px'); say.textContent = ''; say.classList.add('on');
      var t = setInterval(function () { say.textContent = ch.slice(0, REDUCE ? ch.length : ++i).join(''); if (REDUCE || i >= ch.length) clearInterval(t); }, 28);
      setTimeout(function () { say.classList.remove('on'); setTimeout(function () { say.style.width = say.style.height = ''; pl.talk = 0; }, 260); }, 5200);
    }
  }
  function foot(now, dt) {
    var p = pl, w = p.el.clientWidth, h = p.el.clientHeight, k, R = 22; if (!w) return;
    if (p.w !== w || now - (p.at || 0) > 700) {      /* where the pills are; on a phone they are one pill below the ball */
      var r = p.el.getBoundingClientRect(), f = function (e) { var q = e.getBoundingClientRect(); return [q.left - r.left, q.top - r.top, q.right - r.left, q.bottom - r.top]; }, a = f(p.a), b = f(p.b), nar = b[1] > a[3] - 2,
        bb = function (q) { return [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2, (q[2] - q[0]) / 2, (q[3] - q[1]) / 2]; };
      if (nar) { p.A = bb([Math.min(a[0], b[0]) - 4, a[1] - 5, Math.max(a[2], b[2]) + 4, b[3] + 5]); p.B = [0, 0, 0, 0]; p.lo = 24; p.hi = w - 24; } else { p.A = bb(a); p.B = bb(b); p.lo = a[2] + 21; p.hi = b[0] - 21; }
      if (!p.w) p.x = nar ? w * .3 : p.lo + 70; p.at = now; p.w = w;
    }
    var goal = p.talk ? 0 : p.dir * [46, 110, 250][p.lv]; p.sp += (goal - p.sp) * Math.min(1, dt * 3.4); if (!REDUCE) p.x += p.sp * dt;
    function bump(d) { p.dir = d; p.sq.v -= Math.min(5, Math.abs(p.sp) * .022 + .9); p.sp *= -.55; }
    if (p.x >= p.hi && p.dir > 0) bump(-1); if (p.x <= p.lo && p.dir < 0) bump(1); p.x = Math.max(p.lo, Math.min(p.hi, p.x));
    if (p.air) { p.vy += 720 * dt; p.hop += p.vy * dt; if (p.hop >= 0 && p.vy > 0) { p.air = false; p.hop = p.vy = 0; p.sq.v += 3.4; } }
    k = Math.max(-1.1, Math.min(1.1, p.sq.to(0, dt))); p.ang += p.sp * dt / R;
    var y = 23 + 14.5 / (1 + k * .16) + p.hop, fc = p.face.to(p.dir, dt), tl = p.tilt.to(p.air ? Math.max(-.35, Math.min(.35, p.vy / 520)) * p.dir : 0, dt); if (Math.abs(fc) < .12) fc = .12 * (fc < 0 ? -1 : 1);
    p.swim.style.transform = 'translate3d(' + p.x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)'; p.tu.style.transform = 'rotate(' + tl.toFixed(3) + 'rad) scaleX(' + Math.max(-1.04, Math.min(1.04, fc)).toFixed(3) + ')';
    if (!p.l) return; var M = 16, Q = Math.min(window.devicePixelRatio || 1, (PHONE ? [2, 1.5, 1, 1] : [1.5, 1.25, 1, 1])[level]), cw = Math.round((w + 2 * M) * Q), ch = Math.round((h + 2 * M) * Q), g = p.g, l = p.l; if (p.c.width !== cw || p.c.height !== ch) { p.c.width = cw; p.c.height = ch; }
    g.viewport(0, 0, cw, ch); g.uniform1f(l.Q, Q); g.uniform1f(l.HH, ch); g.uniform1f(l.T, REDUCE ? 20 : now / 1000 + 20); g.uniform1f(l.G, 1); g.uniform4f(l.A, p.A[0] + M, p.A[1] + M, p.A[2], p.A[3]); g.uniform4f(l.B, p.B[0] + M, p.B[1] + M, p.B[2], p.B[3]); g.uniform4f(l.K, p.x + M, 23 + M + p.hop, R, 0); g.uniform2f(l.KQ, 1 + k * .16, p.ang); g.drawArrays(g.TRIANGLES, 0, 3);
  }
  initFoot();

  /* ==== JARVIS ==== his ball, his words and his window are one shape: the glass is poured from one into the other */
  var jv = null;
  var JARV = HEAD + '\n' + SHAPES + '\n' + [
    'uniform vec4 O,S,P,RP;uniform vec3 BC,L1,AL;uniform vec2 KK,KQ,CL,OO;uniform float Q,HH;',
    'float fb(vec2 p){return length((p-O.xy)*vec2(1./KQ.x,KQ.x))-O.z;}',
    'float fp(vec2 p){return bx(p-P.xy,P.zw,min(min(P.z,P.w),26.));}',
    'float fs(vec2 p){return bx(p-S.xy,S.zw,min(min(S.z,S.w),20.));}',
    'float f(vec2 p){float d=fb(p);if(TG.z>1.)d=sm(d,length(p-TG.xy)-TG.z,24.);if(S.z>1.)d=sm(d,fs(p),KK.x);if(P.z>1.)d=sm(d,fp(p),KK.y);return d;}',
    'float fI(vec2 p){float k=2.+min(length(MP.xy-MT.xy)*.4,40.);return sm(bx(p-MP.xy,MP.zw,min(min(MP.z,MP.w),19.)),bx(p-MT.xy,MT.zw,min(min(MT.z,MT.w),19.)),k);}',
    'void main(){vec2 p=OO+vec2(gl_FragCoord.x,HH-gl_FragCoord.y)/Q;float d=f(p);float big=P.z>1.?1.:0.;',
    ' if(d>0.){gl_FragColor=vec4(0.,0.,0.,mix(.32*exp(-d/7.),.40*exp(-d/13.),big)*(1.-smoothstep(16.,30.,d)));return;}',
    ' vec3 add=vec3(0.);vec2 n=GR(f);lens(d,n,mix(15.,20.,big),1.,1.,add);',
    ' float wo=exp(-max(fb(p),0.)/5.),ws=S.z>1.?exp(-max(fs(p),0.)/5.):0.,wp=P.z>1.?exp(-max(fp(p),0.)/5.):0.;float a=(wo*AL.x+ws*AL.y+wp*AL.z)/(wo+ws+wp+1e-4);',
    ' if(P.z>1.){vec2 q=p-P.xy+P.zw;add+=wp*(L1*.13*exp(-length(q/vec2(230.,130.)))+vec3(.03,.04,.045)*(1.-smoothstep(0.,120.,q.y)));}',
    ' vec2 v=(p-O.xy)*vec2(1./KQ.x,KQ.x)/O.z;float r=length(v),w=1.-smoothstep(.9,1.05,r);',      /* the ball: light collects at the bottom, a window shines at the top */
    ' add+=w*(L1*.30*smoothstep(.35,1.,r)*smoothstep(.0,1.,dot(v/max(r,.05),vec2(.42,.9)))+vec3(.85,.97,1.)*.55*smoothstep(1.,.1,length((v-vec2(-.36,-.62))/vec2(.34,.15))));',
    ' if(MP.w>2.&&p.y>CL.x&&p.y<CL.y){float e=fI(p);if(e<0.){vec2 g=GR(fI);lens(e,g,13.,2.4,1.05,add);add+=vec3(.055,.075,.08);}else a+=.14*exp(-e/7.);}',
    ' if(RP.w>0.)add+=mix(L1,vec3(1.),.4)*exp(-pow((length(p-RP.xy)-RP.z)/8.,2.))*RP.w*.24;',
    ' a=min(a,1.);float ed=1.-smoothstep(-1.,0.,d);gl_FragColor=vec4(BC*a+add,a)*ed;}'
  ].join('\n');
  function initJarvis() {
    var el = document.getElementById('assistant-bubble'), pa = document.getElementById('assistant-panel'), tip = document.getElementById('thought-bubble'), body = document.getElementById('asst-body'); if (!el || !pa || !tip || !body) return;
    var c = document.createElement('canvas'), g = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }), l; if (!g) return;
    try { l = program(g, JARV, ['O', 'S', 'P', 'RP', 'BC', 'L1', 'AL', 'KK', 'KQ', 'CL', 'OO', 'Q', 'HH', 'T', 'G', 'TG', 'MP', 'MT']); } catch (e) { if (window.console) console.warn('Jarvis glass off:', e.message); return; }
    c.className = 'lg-jc'; c.setAttribute('aria-hidden', 'true'); var b1 = document.createElement('div'), b2 = document.createElement('div'); b1.className = b2.className = 'lg-jb'; [b1, b2, c].forEach(function (e) { document.body.appendChild(e); });
    jv = { el: el, pa: pa, tip: tip, body: body, hd: pa.querySelector('.asst-header'), face: document.getElementById('bubble-icon'), c: c, g: g, l: l, b1: b1, b2: b2, over: null, last: 0, rp: { x: 0, y: 0, t: 9 }, sol: window.matchMedia && matchMedia('(prefers-reduced-transparency: reduce)').matches,
      r: new Spring(260, 17), sq: new Spring(240, 11), bu: new Spring(150, 13), bx: new Spring(210, 22), by: new Spring(210, 22), sw: new Spring(190, 17), tw: new Spring(260, 26), th: new Spring(260, 26), ow: new Spring(210, 21), oh: new Spring(180, 19), ph: new Spring(190, 22),
      x: new Spring(400, 40), y: new Spring(400, 40), tx: new Spring(190, 27.6), ty: new Spring(190, 27.6), w: new Spring(260, 32.3), h: new Spring(260, 32.3), gr: new Spring(300, 34.7) };
    jv.r.x = 38; jv.sq.x = jv.bu.x = jv.sw.x = jv.ow.x = jv.oh.x = 0; jv.gr.x = -1; root.classList.add('lg-jv');
    c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); root.classList.remove('lg-jv'); pa.style.cssText = ''; b1.remove(); b2.remove(); jv = null; });
    function hit(e) { return e.target.closest('.asst-opt:not([disabled]),.asst-link,.asst-back:not([disabled]),.asst-close'); }
    pa.addEventListener('mouseover', function (e) { var t = hit(e); if (jv && t) jv.over = t; }); pa.addEventListener('mouseleave', function () { if (jv) jv.over = null; });
    pa.addEventListener('focusin', function (e) { var t = hit(e); if (jv && t && t.matches(':focus-visible')) jv.over = t; });
    [el, pa].forEach(function (e) { e.addEventListener('pointerdown', function (v) { if (!jv) return; jv.rp = { x: v.clientX, y: v.clientY, t: 0 }; if (e === el) jv.sq.v = 2.6; }, { passive: true }); });
    if (REDUCE) new MutationObserver(function () { if (jv) jarvis(0, .016); }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  }
  function jarvis(now, dt) {
    var z = jv, open = z.pa.classList.contains('open'), say = z.tip.classList.contains('show') && !open, e = z.el.getBoundingClientRect(), X = e.left + e.width / 2, Y = e.top + e.height / 2, dx = mx - X, dy = my - Y, D = Math.hypot(dx, dy) || 1, near = mx > -900 && D < 110 && now - moved < 2500;
    var live = open || say || near || z.busy || z.open !== open || z.rp.t < .9; if (!live && now - z.last < 44 && !REDUCE) return; if (!live) dt = Math.min(.034, (now - z.last) / 1000); z.last = now; z.open = open; var was = stir; stir = 0;
    /* ball: grows a little and reaches for the mouse */
    var R = z.r.to(near && D < 44 ? 40.5 : 38, dt), sq = Math.max(-1, Math.min(1, z.sq.to(0, dt))), on = near && D > 30 && !open; if (on) z.at = [dx / D * (R - 9 + 14 * (1 - D / 110)), dy / D * (R - 9 + 14 * (1 - D / 110))];
    var bu = Math.max(0, z.bu.to(on ? 1 - D / 125 : 0, dt)), tg = [0, 0, 0]; if (z.at) { var bx_ = z.bx.to(z.at[0], dt), by_ = z.by.to(z.at[1], dt); if (bu > .03) tg = [X + bx_, Y + by_, 30 * Math.min(1, bu * 1.5)]; }
    z.face.style.translate = ((near && !open ? dx / 110 * 3.5 : 0)).toFixed(1) + 'px ' + ((near && !open ? dy / 110 * 3.5 : 0) + (REDUCE ? 0 : Math.sin(now / 900) * 1.1)).toFixed(1) + 'px';
    /* words */
    var s = z.sw.to(say ? 1 : 0, dt), S = [0, 0, 0, 0]; if (say) { z.tr = [z.tip.offsetWidth, z.tip.offsetHeight]; if (s < .05) { z.tw.x = z.tr[0]; z.th.x = z.tr[1]; z.tw.v = z.th.v = 0; } }
    if (z.tr && s > .015) { var tw = z.tw.to(z.tr[0], dt) / 2, th = z.th.to(z.tr[1], dt) / 2, s1 = Math.max(0, s); S = [mix(X - 12, e.left - 18 - tw, Math.min(1.03, s1)), Y, mix(10, tw, s1), mix(10, th, Math.min(1.04, s1 * 1.15))]; }
    /* window: as tall as what is in it */
    var P = [0, 0, 0, 0], ow = z.ow.to(open ? 1 : 0, dt), oh = z.oh.to(open ? 1 : 0, dt), ch = Math.max(0, oh), cw = Math.max(0, ow);
    if (open) {
      var lastEl = z.body.lastElementChild, need = z.hd.offsetHeight + (lastEl ? lastEl.offsetTop + lastEl.offsetHeight + 16 : 60), cap = Math.min(560, H - (W <= 520 ? 120 : 136)); need = Math.min(need, cap); if (z.ph.x === null || oh < .03) { z.ph.x = need; z.ph.v = 0; } var hh = Math.min(cap, z.ph.to(need, dt)); z.pa.style.height = hh.toFixed(1) + 'px';
      var q = z.pa.getBoundingClientRect(); z.pr = [q.left, q.top, q.right, q.bottom];
    }
    if (z.pr && (open || ch > .012)) {
      var r = z.pr, l0 = mix(X - 20, r[0], Math.min(1.02, cw)), r0 = mix(X + 20, r[2], Math.min(1.01, cw)), t0 = mix(Y - 20, r[1], Math.min(1.03, ch)), bt = mix(Y + 6, r[3], Math.min(1, ch * 1.5)); P = [(l0 + r0) / 2, (t0 + bt) / 2, Math.max(2, (r0 - l0) / 2), Math.max(2, (bt - t0) / 2)];
      if (open) { var done = Math.abs(1 - ch) < .004 && Math.abs(1 - cw) < .004; z.pa.style.clipPath = done ? '' : 'inset(' + Math.max(0, t0 - r[1]).toFixed(1) + 'px ' + Math.max(0, r[2] - r0).toFixed(1) + 'px ' + Math.max(0, r[3] - bt).toFixed(1) + 'px ' + Math.max(0, l0 - r[0]).toFixed(1) + 'px round 26px)'; }
      var key = P.map(function (v) { return v.toFixed(1); }).join(); if (z.bk !== key) { z.bk = key; z.b2.style.cssText = 'display:block;left:' + l0.toFixed(1) + 'px;top:' + t0.toFixed(1) + 'px;width:' + (r0 - l0).toFixed(1) + 'px;height:' + Math.max(1, bt - t0).toFixed(1) + 'px;border-radius:26px;-webkit-backdrop-filter:blur(16px) saturate(150%);backdrop-filter:blur(16px) saturate(150%)'; }
    } else if (z.bk) { z.bk = ''; z.b2.style.display = 'none'; }
    /* the page seen through the ball is bent, like through a real one */
    var k1 = Math.round(X) + ',' + Math.round(Y) + ',' + level; if (z.k1 !== k1) { z.k1 = k1; z.b1.style.cssText = 'display:block;left:' + (Math.round(X) - 37) + 'px;top:' + (Math.round(Y) - 37) + 'px;width:74px;height:74px;border-radius:50%'; z.b1.style.backdropFilter = z.b1.style.webkitBackdropFilter = 'blur(1.5px) saturate(160%)' + (level < 2 ? bend('jv', 74, 74, 37) : ''); }
    /* drop behind the choice under the mouse */
    var t = z.over; if (t && (!open || !t.isConnected || t.disabled)) t = z.over = null; var MP_ = [0, 0, 0, 0], MT_ = [0, 0, 0, 0], CLp = [-9999, 9999], a;
    if (t) { var bb = box(t), pad = t.matches('.asst-close') ? 0 : 1; a = z.ta = [bb[0], bb[1], bb[2] + pad, bb[3] + pad]; z.inB = !t.matches('.asst-close'); if (z.gr.x < -.5) ['x', 'tx', 'y', 'ty', 'w', 'h'].forEach(function (n, i) { z[n].x = a[[0, 0, 1, 1, 2, 3][i]]; z[n].v = 0; }); }
    var gr = z.gr.to(t ? 1 : -1, dt); if (z.ta && gr > 0) { a = z.ta; var x1 = z.x.to(a[0], dt), y1 = z.y.to(a[1], dt), x2 = z.tx.to(a[0], dt), y2 = z.ty.to(a[1], dt), w1 = z.w.to(a[2], dt), h1 = z.h.to(a[3], dt), dd = Math.hypot(x1 - x2, y1 - y2), lim = 90; if (dd > lim) { x2 = z.tx.x = x1 + (x2 - x1) * lim / dd; y2 = z.ty.x = y1 + (y2 - y1) * lim / dd; dd = lim; } var te = Math.min(1, dd / 120), g1 = Math.min(1, gr); MP_ = [x1, y1, w1 * (.6 + .4 * g1), h1 * g1]; MT_ = [x2, y2, w1 * (.6 + .4 * g1) * (1 - .3 * te), h1 * g1 * (1 - .34 * te)]; if (z.inB) { var br = z.body.getBoundingClientRect(); CLp = [br.top, br.bottom]; } }
    z.rp.t += dt; z.busy = stir === 1; stir = was;
    if (!z.colAt || now - z.colAt > 700) { z.colAt = now; z.base = rgb('--dfb-surface-2').map(function (v) { return v * .62; }); }
    var cwp = Math.min(W, 460), chp = Math.min(H, 730), Q = Math.min(window.devicePixelRatio || 1, (PHONE ? [2, 1.5, 1, .8] : [1.5, 1.25, 1, .8])[level]), pw = Math.round(cwp * Q), phh = Math.round(chp * Q), ox = W - cwp, oy = H - chp, g = z.g, l = z.l; if (z.c.width !== pw || z.c.height !== phh) { z.c.width = pw; z.c.height = phh; z.c.style.width = cwp + 'px'; z.c.style.height = chp + 'px'; }
    var m = 36, L = Math.min(X - 60, S[2] ? S[0] - S[2] - m : 9e9, P[2] ? P[0] - P[2] - m : 9e9), To = Math.min(Y - 60 - m / 2, S[2] ? S[1] - S[3] - m : 9e9, P[2] ? P[1] - P[3] - m : 9e9), ax = Math.max(0, Math.floor((L - m / 2 - ox) * Q)), ay = Math.max(0, Math.floor((To - oy) * Q));
    g.viewport(0, 0, pw, phh); g.disable(g.SCISSOR_TEST); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.viewport(ax, 0, pw - ax, phh - ay);
    g.uniform1f(l.Q, Q); g.uniform1f(l.HH, phh); g.uniform2f(l.OO, ox, oy); g.uniform1f(l.T, REDUCE ? 20 : now / 1000 + 20); g.uniform1f(l.G, 1); g.uniform4f(l.O, X, Y, R, 0); g.uniform2f(l.KQ, 1 + sq * .13, 0); g.uniform3fv(l.TG, tg); g.uniform4fv(l.S, S); g.uniform4fv(l.P, P); g.uniform2f(l.KK, 46, 64); g.uniform3fv(l.AL, z.sol ? [.9, 1, 1] : [.40, .86, .80]);
    g.uniform4fv(l.MP, MP_); g.uniform4fv(l.MT, MT_); g.uniform2fv(l.CL, CLp); g.uniform4f(l.RP, z.rp.x, z.rp.y, z.rp.t * 420, REDUCE ? 0 : Math.max(0, 1 - z.rp.t / .9)); g.uniform3fv(l.BC, z.base); g.uniform3fv(l.L1, cur.slice(3, 6)); g.drawArrays(g.TRIANGLES, 0, 3);
  }
  initJarvis();

  /* ==== LOGO ==== the shield stands still in a glass ball. On hover or click it tilts left and right,
     and the block of the logo lifts off it (the shield is filled in underneath) */
  var fc = null;
  var FACE = HEAD + '\n' + SHAPES + '\n' + [
    'uniform sampler2D X;uniform vec2 AN;uniform float RB,Q,WB,OP;uniform vec3 L1;',
    'vec2 pl(vec2 q,float z){vec2 s=sin(AN),c=cos(AN);c.x=abs(c.x)<.06?.06*(c.x<0.?-1.:1.):c.x;vec2 w=(q-vec2(z*s.x,z*s.y))/c;return w*(1.+.16*(w.x*s.x+w.y*s.y));}',
    'vec4 tx(vec2 w){vec2 a=abs(w);return texture2D(X,clamp(w*.5+.5,.004,.996)*vec2(.5,1.))*(1.-step(.985,max(a.x,a.y)));}',
    'vec4 tc(vec2 w){return texture2D(X,clamp(w*.5+.5,.004,.996)*vec2(.5,1.)+vec2(.5,0.));}',
    /* one block, like in the logo: a clear cube with dark edges and a solid cube inside */
    'vec2 hb(vec3 o,vec3 d,float h,out vec3 n){vec3 m=1./d,k=abs(m)*h,a=-m*o-k,b=-m*o+k;n=-sign(d)*step(a.yzx,a.xyz)*step(a.zxy,a.xyz);return vec2(max(max(a.x,a.y),a.z),min(min(b.x,b.y),b.z));}',
    'float eg(vec3 p,float h){vec3 a=abs(p)/h;return a.x+a.y+a.z-max(max(a.x,a.y),a.z)-min(min(a.x,a.y),a.z);}',
    'vec4 ov(vec4 b,vec3 c,float a){return b*(1.-a)+vec4(c,1.)*a;}',
    'vec4 blk(vec2 v,vec4 y,vec4 bg){vec3 o=vec3(v.x,-v.y,-5.),d=vec3(1e-4,1e-4,1.),n;o.yz=vec2(y.z*o.y-y.w*o.z,y.w*o.y+y.z*o.z);d.yz=vec2(y.z*d.y-y.w*d.z,y.w*d.y+y.z*d.z);o.xz=vec2(y.x*o.x-y.y*o.z,y.y*o.x+y.x*o.z);d.xz=vec2(y.x*d.x-y.y*d.z,y.y*d.x+y.x*d.z);d+=1e-4;',
    ' vec2 h=hb(o,d,1.,n);if(h.x>h.y)return bg;vec3 ink=vec3(.105,.16,.215);vec4 c=ov(bg,vec3(1.),.70);',
    ' vec3 m;vec2 u=hb(o,d,.64,m);if(u.x<u.y){vec3 f=m.y>.5?vec3(1.):abs(m.x)>.5?vec3(.063,.73,.73):vec3(.35,.97,.85);if(m.y<-.5)f=vec3(.05,.45,.5);c=ov(c,f,1.);c=ov(c,ink,.55*smoothstep(.93,.97,eg(o+d*u.x,.64)));}',
    ' return ov(c,ink,smoothstep(.85,.885,eg(o+d*h.x,1.)));}',
    'vec4 cube(vec4 b,vec2 g,vec2 c,float s,float th){if(s<.004)return b;vec2 v=(g-c)/s;if(dot(v,v)>3.4)return b;float ph=.615+AN.y*.9;vec4 y=vec4(cos(th),sin(th),cos(ph),sin(ph));float e=.25/(RB*.84*Q*s);return .25*(blk(v+vec2(e,e*.4),y,b)+blk(v+vec2(-e*.4,e),y,b)+blk(v+vec2(-e,-e*.4),y,b)+blk(v+vec2(e*.4,-e),y,b));}',
    'void main(){vec2 q=vec2(gl_FragCoord.x/Q-RB-10.,RB+10.-gl_FragCoord.y/Q)/RB;float th=atan(q.y,q.x);float r=length(q)*(1.+WB*(.030*cos(2.*th+T*2.1)+.014*cos(3.*th-T*3.3)));q=normalize(q+1e-5)*r;',
    ' if(r>1.){gl_FragColor=vec4(0.,0.,0.,.34*exp(-(r-1.)*16.))*(1.-smoothstep(1.06,1.13,r));return;}',
    ' vec4 o=vec4(0.);vec2 g=q/.84*(1.+.12*r*r*r*r);float bk=step(cos(AN.x),0.);',
    ' for(int i=0;i<7;i++){float t=float(i)/6.;float z=bk>.5?-.13*t:-.13*(1.-t);vec4 x=tx(pl(g,z));if(i<6)x.rgb=mix(vec3(.05,.13,.18),L1*.55,.35+.4*t)*x.a;else{vec2 w=pl(g,z);float sh=exp(-pow((w.x*.8+w.y*.5-AN.x*2.6+.55)/.20,2.));x.rgb=x.rgb*(1.02-.22*abs(sin(AN.x)))+sh*.26*OP*x.a;}o=o*(1.-x.a)+x;}',
    ' float k=OP;vec2 cc=vec2(-.002,-.1215),s0=sin(AN);vec2 c0=cc+vec2(.34*k*s0.x,-.012*k);vec2 sh=(g-cc-vec2(s0.x*.16+.02,.10)*k)/.30;o.rgb*=1.-.24*min(k,1.)*o.a*exp(-dot(sh,sh)*1.4);',      /* a soft shadow, the shield under it is whole */
    ' if(k>.004)o=mix(o,cube(o,g,c0,.1366*(1.+.24*k),.7854+AN.x*.62),smoothstep(.0,.10,k));',      /* lifted: a real cube that turns with the shield */
    ' if(k<.10){vec2 w=g-cc,a=abs(w);float hx=max(a.x*1.052,a.x*.56+a.y*.93)-.2075;float m=(1.-smoothstep(-.006,.004,hx))*(1.-smoothstep(.0,.10,k));o=o*(1.-m)+vec4(tc(cc+w).rgb,1.)*m;}',      /* at rest: the block exactly as drawn in the logo */
    ' vec2 n=q/max(r,.001),l=normalize(vec2(-.62+.18*sin(T*.21),-.78));float sp=pow(abs(dot(n,l)),3.);float z=sqrt(max(1.-r*r,0.));float fr=pow(1.-z,2.6);',
    ' float dk=.34*smoothstep(.60,.98,r);o.rgb*=1.-dk;o.a=o.a+(1.-o.a)*dk*.8;vec3 add=mix(L1,vec3(1.),.35)*fr*(.12+.36*sp);float px=(1.-r)*RB;add+=vec3(.93,.99,1.)*smoothstep(2.4,.5,px)*(.24+.95*sp);',
    ' vec2 w=q-vec2(-.42,-.62);w=vec2(w.x*.80-w.y*.60,w.x*.60+w.y*.80);add+=vec3(.95,1.,1.)*smoothstep(1.,.15,length(w/vec2(.34,.115)))*.62;',
    ' add+=mix(L1,vec3(1.),.4)*smoothstep(.66,.93,r)*smoothstep(1.,.93,r)*pow(max(dot(n,-l),0.),4.)*.65;',
    ' float a=1.-smoothstep(1.-1.4/(RB*Q),1.,r);gl_FragColor=vec4(o.rgb+add,min(1.,o.a+.05))*a;}'
  ].join('\n');
  function initFace() {
    if (!face) return; var im = face.querySelector('img'), c = document.createElement('canvas'), g = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }), l; if (!im || !g) return;
    var FN = ['X', 'AN', 'OP', 'RB', 'Q', 'WB', 'L1', 'T', 'G']; try { l = program(g, FACE, FN); } catch (e) { if (window.console) console.warn('logo ball off:', e.message); return; }
    var m = new Image(); m.onload = function () {
      function skin() { g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.bindTexture(g.TEXTURE_2D, g.createTexture()); [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(function (a) { g.texParameteri(g.TEXTURE_2D, a[0], a[1]); }); }
      skin(); c.className = 'lg-face'; c.setAttribute('aria-hidden', 'true'); face.appendChild(c); fc = { c: c, g: g, l: l, im: m, ax: new Spring(60, 12), op: new Spring(70, 12), wb: new Spring(110, 5), hov: false, show: 0, ph: 0 }; fc.ax.x = fc.op.x = fc.wb.x = 0; root.classList.add('lg-fc');
      face.addEventListener('mouseenter', function () { if (fc) { fc.hov = true; fc.wb.v = 5; } }); face.addEventListener('mouseleave', function () { if (fc) { fc.hov = false; } }); face.addEventListener('pointerdown', function () { if (!fc) return; fc.wb.v = 12; fc.show = performance.now() + 4200; }, { passive: true });
      c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (c.nap) return; root.classList.remove('lg-fc'); fc = null; });
      nap(c, g, face, function () { if (fc) { fc.l = program(g, FACE, FN); skin(); c.width = 1; } }); if (REDUCE) logo(0, .016);
    }; m.src = im.getAttribute('src').replace(/[^\/]*$/, 'dfb-ball.png');
  }
  function logo(now, dt) {
    var f = fc, b = box(face), R = Math.round(b[2] + 13), Q = Math.min(window.devicePixelRatio || 1, 2), s = Math.round((R * 2 + 20) * Q), T = REDUCE ? 20 : now / 1000 + 20; if (b[2] < 10 || b[0] + b[2] < 0) return;
    if (f.c.width !== s) {      /* the picture is made in the size it is shown, in steps, so it stays sharp and clean */
      f.c.width = f.c.height = s; f.c.style.width = f.c.style.height = R * 2 + 20 + 'px'; var want = Math.min(512, Math.round(R * Q * 2.1)), sz = 512, src = f.im, t, x;
      do { sz = Math.max(want, sz >> 1); t = document.createElement('canvas'); t.width = sz * 2; t.height = sz; x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, sz * 2, sz); src = t; } while (sz > want);
      f.g.texImage2D(f.g.TEXTURE_2D, 0, f.g.RGBA, f.g.RGBA, f.g.UNSIGNED_BYTE, src);
    }
    var open = f.hov || now < f.show, op = Math.max(0, f.op.to(open ? 1 : 0, dt)); f.ph = open ? f.ph + dt : 0;
    var ax = f.ax.to(open ? (REDUCE ? .35 : -.60 * Math.sin(f.ph * 1.7)) : 0, dt);
    var g = f.g, l = f.l; g.viewport(0, 0, s, s); g.uniform1i(l.X, 0); g.uniform2f(l.AN, ax, 0); g.uniform1f(l.OP, op); g.uniform1f(l.RB, R); g.uniform1f(l.Q, Q); g.uniform1f(l.WB, f.wb.to(0, dt)); g.uniform1f(l.T, T); g.uniform1f(l.G, 1); g.uniform3fv(l.L1, cur.slice(3, 6)); g.drawArrays(g.TRIANGLES, 0, 3);
  }
  if (face && PHONE && innerWidth < 850) {      /* phones: made when the menu opens for the first time; every time it opens the ball shows its trick once */
    var made = false; new MutationObserver(function () { if (!document.body.hasAttribute('sidebar-display')) return; if (!made) { made = true; initFace(); } setTimeout(function () { if (fc) { fc.wb.v = 8; fc.show = performance.now() + 4200; } }, 500); }).observe(document.body, { attributes: true, attributeFilter: ['sidebar-display'] });
  } else initFace();

  var last = 0, acc = 0, idle = 0, drawn = 0, scrolledAt = 0;
  window.addEventListener('scroll', function () { scrolledAt = performance.now(); }, { passive: true });
  /* smoothness guard: learns this screen's normal frame time and counts late frames. Too many late ones: drop one quality step.
     It never climbs back during a visit, so the picture does not flicker between sharp and soft. */
  var base = 16.7, seen = 0, late = 0, begun = 0;
  function guard(gap, now) {
    if (!begun) begun = now; if (gap > 120 || now - begun < 2500 || !document.hasFocus()) return;
    base = Math.min(base, Math.max(6.9, gap * .02 + base * .98)); seen++; if (gap > Math.max(base * 1.45, 21)) late++;
    if (seen < 110) return;
    if (late / seen > .14 && level < 3) { level++; size(); }
    seen = late = 0;
  }
  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden) { last = 0; return; }
    var gap = last ? now - last : 16; last = now;
    guard(gap, now);
    for (var i = 0; i < 15; i++) cur[i] += (to[i] - cur[i]) * .08;
    /* nothing moving but the slow background: every second frame is enough */
    /* fast screens (240 Hz) do not need more than about 120 pictures a second */
    acc += gap; if (acc < (PHONE ? 14.5 : 6.5)) return;      /* phones: 60 a second */
    var dt = Math.min(acc, 34) / 1000; acc = 0;
    if (lg && lg.vis) { lg.acc = (lg.acc || 0) + dt; if (!PHONE || lg.acc > .029) { var was = stir; logos(now, Math.min(lg.acc, .04)); lg.acc = 0; stir = was; } }
    if (tk && tk.vis) { tk.acc += dt; if (tk.acc > (tk.busy || tk.list.some(function (t) { return t.inside; }) ? (PHONE ? .029 : .0125) : (PHONE ? .037 : .024))) { var was3 = stir; tanks(now, Math.min(tk.acc, .04)); tk.acc = 0; stir = was3; } }
    if (pl && pl.vis) { pl.acc = (pl.acc || 0) + dt; if (!PHONE || pl.acc > .029) { var was5 = stir; foot(now, Math.min(pl.acc, .04)); pl.acc = 0; stir = was5; } }
    if (fc) { fc.acc = (fc.acc || 0) + dt; if (fc.acc > .0125) { var was7 = stir; logo(now, Math.min(fc.acc, .034)); fc.acc = 0; stir = was7; } }
    if (jv) { var was6 = stir; jarvis(now, dt); stir = was6; }
    if (st && st.vis) { st.acc += dt; if (st.acc > .0125) { var was4 = stir; strings(now, Math.min(st.acc, .034)); st.acc = 0; stir = was4; } }
    if (cd) {
      if (!cd.pinAt || now - cd.pinAt > 600) { cd.pinAt = now; cd.pin = pinned(); }
      cd.acc = Math.min((cd.acc || 0) + dt, .034);
      if (((now < cd.awake || cd.stir) && (now - moved < 900 || now - cd.last > 13)) || now - cd.last > (PHONE ? 66 : 44) || (now - scrolledAt < 120 && now - cd.last > 14)) { var was2 = stir; stir = 0; flow(now, cd.acc); cd.acc = 0; cd.stir = stir; stir = was2; }
    }
    /* the page glass redraws at full speed only while something on it moves; otherwise 20 times a second for the slow background.
       Scrolling alone does not need it: sidebar and top bar stay in place. */
    var near = now - moved < 500 && (mx < paneR + 90 || my < 130 || (tb && tb.sw && tb.sw.classList.contains('open')) || (cd && cd.pin && mx > box(cd.panel)[0] - box(cd.panel)[2] - 30));
    if (cd && cd.pin && now < cd.awake) stir = 1;
    if (!stir && !near && rip.t > 1 && now - bgAt < (PHONE ? 66 : 44)) return;
    idle = stir || near ? dt : Math.min((now - drawn) / 1000, .034); drawn = now; stir = 0; draw(now, idle);
  }
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); root.classList.remove('lg-on'); root.classList.add('lg-off'); });
  cv.addEventListener('webglcontextrestored', function () { try { build(); root.classList.remove('lg-off'); root.classList.add('lg-on'); } catch (e) {} });
  window.addEventListener('resize', size); size(); if ('ResizeObserver' in window) new ResizeObserver(function () { if (cv.clientWidth !== W || cv.clientHeight !== H) size(); }).observe(cv);
  var wt = 0; window.addEventListener('resize', function () { clearTimeout(wt); wt = setTimeout(warm, 500); });
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { setTimeout(function () { (window.requestIdleCallback || setTimeout)(warm); }, 900); });
  if ('IntersectionObserver' in window) {
    var rest = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('lg-rest', !e.isIntersecting); }); }, { rootMargin: '120px 0px' });
    document.querySelectorAll('.about-section,.stats-ticker-section,#dfb-carousel-wrap,.bw-head,#post-list>*,#panel-wrapper section,.panel-section,footer').forEach(function (e) { rest.observe(e); });
  }
  if (REDUCE) { var redraw = function () { if (st && st.vis) strings(0, .016); if (tk && tk.vis) tanks(0, .016); if (pl) foot(0, .016); if (jv) jarvis(0, .016); if (fc) logo(0, .016); if (cd) { cd.pin = pinned(); flow(0, .016); } draw(0); if (lg && lg.vis) logos(0, .016); }; [0, 400, 1500].forEach(function (d) { setTimeout(redraw, d); }); ['scroll', 'mouseover', 'focusin', 'lg-wake'].forEach(function (e) { window.addEventListener(e, redraw, { passive: true }); }); }
  else requestAnimationFrame(loop);
})();
