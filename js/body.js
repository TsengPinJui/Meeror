/* 立體全息人體：WebGL 即時繪製，不使用外部函式庫。
 * MEEROR_BODY3D.mount(slot, {sex, fill}) 把同一張畫布放進目前的畫面；scan() 讓一面鏡子掃過身體一次；lit(部位) 讓部位亮一下。
 * mirror(slot, {sex, fill}) 是第一次生成 Persona 的完整演出：人站在鏡前，鏡面先起霧，被擦亮後倒影成形，鏡面掃過後成為一模一樣的另一位。
 * 平時只會緩慢轉動。離開畫面、切到背景時停止繪製。減少動態效果時只畫靜止的一張。 */
(() => {
  const COL = {   // 暗部、主色、亮部（0 到 1）
    m: [[.015, .06, .24], [.10, .38, .98], [.62, .84, 1]],
    f: [[.085, .03, .24], [.50, .24, .98], [.86, .76, 1]],
    n: [[.02, .10, .17], [.16, .56, .70], [.80, .97, 1]]
  };
  const KEYS = ['legs', 'core', 'chest', 'head'], SCAN = 1100, REST = .42;
  /* 鏡子的外觀與站位，外觀和配對卡片的鏡子一致：銀藍金屬鏡框，不用紫色或金色（那兩色保留給別的意思）。
     edgeA、edgeB 是鏡框的暗部與亮部，glass 是鏡面底色，shine 是反光與漣漪，mist 是霧。顏色 0 到 1；長度以身高為 1 */
  const MIR = { edgeA: [.43, .52, .71], edgeB: [.98, .99, 1], glass: [.10, .16, .38], shine: [.89, .93, 1], mist: [.88, .91, .97], line: .009, hw: .37, h: 1.16, round: .055, cam: .92, gap: .36, zoom: .80 };
  const calm = () => window.MEEROR_MOTION ? window.MEEROR_MOTION.calm() : matchMedia('(prefers-reduced-motion: reduce)').matches;
  const kind = g => g === '男' ? 'm' : g === '女' ? 'f' : 'n';
  let cv, gl, P, G, quad, vert, buf, model, loading, slot, raf = 0, dead = false, last = 0, seen = true, io, ro;
  const st = { k: 'n', mix: null, col: null, fill: [0, 0, 0, 0], pulse: [0, 0, 0, 0], yaw: 0, vel: 0, off: 0, t: 0, scan: 0, drag: null, mir: null, low: 1 };

  /* 世界座標轉到畫面：先轉鏡頭（cam），再微微俯視。鏡子是垂直於 x 軸的一片，位置是 mr.x */
  const VIEW = `uniform float cam,asp,zm;varying vec3 W;
  mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
  const mat3 T=mat3(1.,0.,0.,0.,.9903,.1392,0.,-.1392,.9903);
  vec3 toView(vec3 p){return T*(ry(cam)*p-vec3(0.,.5,0.));}
  vec4 toClip(vec3 p,float near){float d=4.2-p.z;vec4 o=vec4(p.x*4.2*asp,p.y*4.2,-p.z*d*.5-near*.012*d,d);o.xy*=1.8*zm;o.y+=.03*d;return o;}`;
  const VS = `attribute vec3 a,b,na,nb;uniform float mx,yaw,gr,ps,ox;uniform vec2 wob;varying vec3 N,E;varying float Y;${VIEW}
  void main(){vec3 p=mix(a,b,mx),n=normalize(mix(na,nb,mx));p+=n*gr;Y=p.y;p=ry(yaw)*p;p.x+=ox;p.z+=wob.x*sin(p.y*24.+wob.y);W=p;
  p=toView(p);N=T*(ry(cam)*(ry(yaw)*n));E=vec3(-p.xy,4.2-p.z);gl_Position=toClip(p,min(ps,1.));gl_PointSize=ps;}`;
  const RECT = `uniform vec4 mr;uniform vec3 mh;float edge(vec2 q){vec2 k=abs(q-vec2(mr.y,mh.x))-vec2(mr.z,mr.w)+mh.y;return length(max(k,0.))+min(max(k.x,k.y),0.)-mh.y;}`;   // 到鏡框的距離，負的在鏡內
  const FS = `precision highp float;varying vec3 N,E;varying float Y;varying vec3 W;uniform vec3 c0,c1,c2,eye,fm;uniform vec4 fl,pu;uniform float md,ps;${RECT}
  float band(float a,float b){return smoothstep(a-.05,a+.05,Y)*(1.-smoothstep(b-.05,b+.05,Y));}
  void main(){vec3 n=normalize(N),e=normalize(E);float v=max(dot(n,e),0.),f=1.-v;
  vec4 w=vec4(band(-1.,.45),band(.45,.65),band(.65,.86),band(.86,2.));float li=dot(w,fl),pl=dot(w,pu);
  /* fm：成形到多高、輪廓多亮、碰到鏡面多亮。輪廓小於 0 表示這是本人，不受鏡子影響 */
  float tw=step(0.,fm.y),q=W.x-mr.x,sc=exp(-q*q*9000.)*fm.z*.55,tr=(q<0.?exp(q*13.):0.)*fm.z*.8,gh=1.;
  if(tw>.5){if(q>0.){vec2 g=(eye+(W-eye)*(mr.x-eye.x)/(W.x-eye.x)).zy;if(edge(g)>0.)discard;}
    float up=Y-fm.x;if(md<1.5&&up>0.)discard;if(fm.x<1.05){sc+=exp(-up*up*2600.);tr+=up<0.?exp(up*14.)*.7:0.;}gh=up>0.?fm.y:1.;}
  if(md<.5){float k=max(dot(n,normalize(vec3(-.55,.62,.62))),0.),b=max(dot(n,normalize(vec3(.85,.15,-.25))),0.),sp=pow(max(dot(n,normalize(normalize(vec3(-.55,.62,.62))+e)),0.),26.);
    float ao=.55+.45*smoothstep(-.7,.6,n.y+n.z*.6);
    vec3 c=c0*(.45+.6*ao)+c1*(k*k*.80+k*.10)*ao+c2*sp*.34+c1*pow(f,1.6)*.75+c2*pow(f,3.6)*.95+mix(c1,c2,.5)*b*.28;
    c*=1.+li*.22+pl*.9;c+=c2*pl*.16;c+=c2*sc*1.1+mix(c1,c2,.35)*tr*.42;
    gl_FragColor=vec4(c,1.)*.96;}
  else if(md<1.5){float g=pow(v,2.4)*.55;gl_FragColor=vec4(c1*g*(1.+pl*.8),g*.35);}
  else{float d=1.;if(md>2.5){vec2 q=gl_PointCoord-.5;d=1.-smoothstep(.22,.5,length(q));}
    float g=(md>2.5?.80:.30)*(.35+.65*smoothstep(.05,.6,v))+sc*.8+tr*.35+pl*.35;gl_FragColor=vec4(mix(c2,vec3(1.),md>2.5?.5:0.)*g*d*gh,0.);}}`;

  /* 鏡子（kd 0）與腳下的光（kd 1）。fx：不透明度、反光位置、霧、波紋經過的秒數 */
  const GV = `attribute vec2 a;uniform float kd,ox;varying vec2 L;${VIEW}${RECT}
  void main(){vec3 p=kd<.5?vec3(mr.x,mh.x+a.y*(mr.w+.08),mr.y+a.x*(mr.z+.08)):vec3(ox+a.x*.34,0.,a.y*.34);L=kd<.5?p.zy:a;W=p;gl_Position=toClip(toView(p),0.);}`;
  const GF = `precision highp float;varying vec2 L;varying vec3 W;uniform float kd;uniform vec4 fx;uniform float wp;uniform vec3 ea,eb,gc,gs,gm,c1,c2;uniform float lw;${RECT}
  /* 霧被擦開的地方。wp 從 0 到 1：四道來回的筆跡由上往下，邊緣柔軟 */
  float wiped(vec2 n){float o=0.;for(int i=0;i<4;i++){float k=float(i),d=mod(k,2.)<.5?1.:-1.,hd=-1.5+3.2*clamp(wp*4.-k,0.,1.),y=.74-.5*k+.13*n.x*d+.03*sin(n.x*7.+k*2.);
    o=max(o,(1.-smoothstep(.2,.4,abs(n.y-y)))*(1.-smoothstep(hd-.3,hd,n.x*d)));}return o;}
  void main(){if(kd>.5){float r=length(L),g=(exp(-r*r*7.)*.5+exp(-pow((r-.62)*26.,2.))*.7+exp(-pow((r-.82)*30.,2.))*.3)*fx.x*step(r,1.);gl_FragColor=vec4(mix(c1,c2,.35)*g,0.);return;}
  float e=edge(L),v=(L.y-mh.x)/mr.w*.5+.5;float mt=dot(L,vec2(.927,-.375))*3.+fx.y*.55;mt=pow(.5+.5*sin(mt*6.283),3.)*.75+pow(.5+.5*sin(mt*10.7+1.),6.)*.45;vec3 col=mix(ea,eb,clamp(mt,0.,1.));vec3 o=vec3(0.);float al=0.;
  if(e<0.){vec2 q=L-vec2(mr.y,mh.x);float fg=fx.z*(1.-wiped(q/mr.zw)),r=length(q*vec2(1.,.8)),R=fx.w*.75,wv=fx.w<0.?0.:exp(-pow((r-R)*9.,2.))*sin((r-R)*70.)*exp(-fx.w*1.3);
    float s=q.x*.927-q.y*.375-fx.y+wv*.03,b=exp(-s*s*160.)*.34+exp(-pow((s+.13)*34.,2.))*.22;
    al=.30+fg*.62;o=gc*al*(.7+.6*v)+gs*(b+max(wv,0.)*.34)+gm*fg*(.50+.12*v)+col*exp(e*30.)*.14;}
  float ln=1.-smoothstep(lw*.42,lw*.62,abs(e));o=mix(o,col,ln);al=max(al,ln);o+=ea*exp(-abs(e)*48.)*.30*(1.-ln)*step(0.,e);
  gl_FragColor=vec4(o,al)*fx.x;}`;

  function load() {
    return loading || (loading = new Promise((ok, no) => { if (window.MEEROR_BODY) return ok(); const s = document.createElement('script'); s.src = 'js/body-model.js'; s.onload = ok; s.onerror = () => { loading = null; no(new Error('model')); }; document.head.append(s); }).then(() => {
      const B = window.MEEROR_BODY, raw = x => Uint8Array.from(atob(x), c => c.charCodeAt(0)).buffer;
      const pos = x => Float32Array.from(new Int16Array(raw(x)), v => v / 30000), nor = x => Float32Array.from(new Int8Array(raw(x)), v => v / 127);
      model = { m: pos(B.m), f: pos(B.f), mn: nor(B.mn), fn: nor(B.fn), t: new Uint16Array(raw(B.t)), e: new Uint16Array(raw(B.e)), nlo: B.nlo };
    }));
  }
  function setup() {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const prog = (vs, fs, first) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, first); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link'); p.u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; p.u[k] = gl.getUniformLocation(p, k); } return p; };
    G = prog(GV, GF, 'a'); quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const p = prog(VS, FS, 'a'); vert = [['a', 'm'], ['b', 'f'], ['na', 'mn'], ['nb', 'fn']].map(([a, k]) => { const l = gl.getAttribLocation(p, a), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, model[k], gl.STATIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0); return b; });
    buf = ['t', 'e'].map(k => { const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, model[k], gl.STATIC_DRAW); return b; });
    gl.clearColor(0, 0, 0, 0); P = p;
  }
  const ratio = () => Math.min(2, window.devicePixelRatio || 1) * (st.mir ? st.low : 1);
  function size() {
    if (!cv || !slot) return; const r = ratio(), w = Math.round(slot.clientWidth * r), h = Math.round(slot.clientHeight * r);
    if (w && h && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; }
  }
  /* 一個場景：鏡頭、一到兩個人、一面鏡子。平時只有一個人，沒有鏡子 */
  function draw() {
    if (!P || gl.isContextLost() || !cv.width) return; const S = st.mir ? stage(st.mir) : st.scan ? sweep() : { cam: 0, zoom: 1, who: [{ x: 0, yaw: st.yaw }] };
    const w = cv.width, h = cv.height, m = S.glass || { x: 9, z: 0, hw: 0, a: 0 }, c = Math.cos(S.cam), s = Math.sin(S.cam), ey = .4159, ez = 4.2 * .9903, H = (m.h || MIR.h) / 2;   // 眼睛在世界座標的位置
    const both = p => { const u = p.u; gl.useProgram(p); gl.uniform1f(u.cam, S.cam); gl.uniform1f(u.asp, h / w); gl.uniform1f(u.zm, S.zoom); gl.uniform4f(u.mr, m.x, m.z, m.hw, H); gl.uniform3f(u.mh, m.h ? .5 : H - .05, Math.min(MIR.round, m.hw), 0); ['c1', 'c2'].forEach((k, i) => gl.uniform3fv(u[k], st.col[i + 1])); return u; };
    gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND);
    const flat = (kd, a, x) => { const u = both(G); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.uniform1f(u.kd, kd); gl.uniform1f(u.ox, x || 0); gl.uniform1f(u.lw, MIR.line); gl.uniform1f(u.wp, m.wipe || 0); [['ea', 'edgeA'], ['eb', 'edgeB'], ['gc', 'glass'], ['gs', 'shine'], ['gm', 'mist']].forEach(([k, n]) => gl.uniform3fv(u[k], MIR[n])); gl.uniform4f(u.fx, a, m.shine || 0, m.fog || 0, m.wave == null ? -1 : m.wave);
      gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.CULL_FACE); gl.depthMask(true); };
    gl.disable(gl.DEPTH_TEST); S.who.forEach(o => { if (o.floor) flat(1, o.floor, o.x); }); gl.enable(gl.DEPTH_TEST);
    let u; const body = () => { u = both(P); gl.bindBuffer(gl.ARRAY_BUFFER, vert[0]); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.uniform1f(u.mx, st.mix); gl.uniform3fv(u.c0, st.col[0]); gl.uniform3f(u.eye, -s * ez, ey + .5, c * ez); gl.uniform4fv(u.fl, st.fill); gl.uniform4fv(u.pu, st.pulse); };
    const pass = (md, gr, ps) => { gl.uniform1f(u.md, md); gl.uniform1f(u.gr, gr); gl.uniform1f(u.ps, ps); };
    const pose = o => { gl.uniform1f(u.yaw, o.yaw); gl.uniform1f(u.ox, o.x); gl.uniform2f(u.wob, o.wob || 0, st.wt || 0); gl.uniform3f(u.fm, o.twin ? o.front : 9, o.twin ? o.ghost : -1, o.touch || 0); };
    gl.cullFace(gl.BACK); gl.enable(gl.CULL_FACE); gl.depthMask(true); body(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    /* 外圍光暈：沿法線往外推的殼，越靠邊緣越淡 */
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf[0]); pass(1, .022, 0); S.who.forEach(o => { pose(o); gl.drawElements(gl.TRIANGLES, model.t.length, gl.UNSIGNED_SHORT, 0); }); gl.clear(gl.DEPTH_BUFFER_BIT);
    S.who.forEach((o, i) => {   // 倒影先畫，再疊鏡面，最後是鏡子前面的本人
      if (i) body(); pose(o);
      gl.disable(gl.BLEND); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf[0]); pass(0, 0, 0); gl.drawElements(gl.TRIANGLES, model.t.length, gl.UNSIGNED_SHORT, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf[1]); pass(2, .002, 1); gl.drawElements(gl.LINES, model.e.length, gl.UNSIGNED_SHORT, 0);
      pass(3, .003, 1.7 * ratio()); gl.drawArrays(gl.POINTS, 0, model.nlo); gl.depthMask(true); if (!i && m.a > 0) flat(0, m.a);
    });
  }
  const cl = v => Math.max(0, Math.min(1, v)), ease = v => { v = cl(v); return v * v * (3 - 2 * v); }, lerp = (a, b, k) => a + (b - a) * k;
  /* 更新時的短版：同一面鏡子從身體前面掃到後面，碰到的地方發亮 */
  function sweep() {
    const q = cl((performance.now() - st.scan) / SCAN), a = Math.min(1, q * 6, (1 - q) * 5);
    return { cam: MIR.cam, zoom: 1, who: [{ x: 0, yaw: st.yaw - MIR.cam, touch: a }], glass: { x: lerp(-.26, .26, ease(q)), z: 0, hw: .165, h: .98, a, shine: lerp(-.6, .6, q), wave: q * 1.1 - .3 } };
  }
  /* 完整版。t 是開始到現在的秒數；r 是結果回來之後的秒數。結果還沒回來時，倒影停在成形中，鏡面慢慢泛起波紋，不會停在奇怪的畫面 */
  const FORM = 2.2, REVEAL = 2.5;
  const formed = t => ease((t - .9) / 1.3) * .5 + (t > FORM ? .22 * (1 - Math.exp((FORM - t) / 7)) + .012 * Math.sin((t - FORM) * 1.8) : 0);
  function stage(o) {
    const t = o.t, r = o.r0 == null ? -1 : t - o.r0, f = o.f0 == null ? 0 : ease((t - o.f0) / .7), d = MIR.gap, turn = ease((r - 1.45) / 1), out = ease((r - .65) / 1.05), gone = ease((r - 1.45) / .4);
    const near = lerp(d, .27, turn), front = r < 0 ? formed(t) * (1 - f) : lerp(formed(o.r0), 1.12, ease(r / .75)), ghost = ease((t - .55) / .7) * (1 - f), cam = lerp(MIR.cam, 0, turn), sway = .035 * Math.sin(t * 1.1) * (1 - turn);
    const beat = r >= .55 ? r - .55 : r >= 0 ? r : t > FORM ? (t - FORM) % 2.6 : t - .5;
    return { cam, zoom: lerp(MIR.zoom, .86, turn), glass: { x: out * (d + .30), z: d * Math.cos(MIR.cam) / Math.sin(MIR.cam), hw: MIR.hw * ease(t / .6), a: Math.min(1, t * 5) * (1 - gone), shine: t < 1.6 ? lerp(-.75, .75, ease(t / 1.6)) : r >= 0 ? lerp(-.75, .75, ease(r / 1.4)) : .75, fog: f ? f * .5 : 1 - ease((t - 1.75) / .45), wipe: f ? 0 : cl((t - .65) / 1.15), wave: f ? null : beat },
      who: [{ twin: 1, x: near, yaw: lerp(-Math.PI / 2 - sway, -.3, turn), front, ghost, floor: ghost * .75, touch: r > .65 ? 1 - gone : 0, wob: .006 * ghost * (1 - out) * Math.exp(-Math.max(0, beat) * 1.4) }, { x: -near, yaw: lerp(Math.PI / 2 + sway, .3, turn), floor: 1 }] };
  }
  const target = () => ({ mix: st.k === 'm' ? 0 : st.k === 'f' ? 1 : .5, col: COL[st.k] });
  function step(now) {
    raf = 0; if (!slot || !slot.isConnected || document.hidden || !seen) return;
    const gap = Math.max(0, now - (last || now)) / 1000, dt = Math.min(.05, gap), still = calm(), g = target(), k = still ? 1 : 1 - Math.exp(-dt * 6); last = now;
    st.mix += (g.mix - st.mix) * k; st.col = st.col.map((c, i) => c.map((v, j) => v + (g.col[i][j] - v) * k)); st.pulse = st.pulse.map(v => still ? 0 : Math.max(0, v - dt / 1.3));
    if (st.mir) return act(st.mir, gap);
    if (!st.drag) { st.off += st.vel * dt; st.vel *= Math.exp(-dt * 2.6); if (!still) { st.t += dt; const h = Math.round(st.off / (2 * Math.PI)) * 2 * Math.PI; if (Math.abs(st.vel) < .3) st.off += (h - st.off) * (1 - Math.exp(-dt * .9)); } }
    st.yaw = st.off + (still ? REST : REST * Math.cos(st.t * .55));
    if (st.scan && now - st.scan >= SCAN) stop();
    draw(); if (!still || st.drag || Math.abs(st.vel) > .01) kick();
  }
  /* 演出的一格。太慢的手機先降低畫布解析度，時間照走，不會變成慢動作 */
  function act(o, gap) {
    if (o.end) return draw(); o.t += Math.min(.25, gap); st.wt = o.t * 9; o.n++; if (o.n > 6) o.sum += gap;
    if (o.n === 24 && o.sum / 18 > .03 && st.low === 1) { st.low = .6; size(); }
    if (o.r0 == null && o.ready && o.f0 == null && o.t >= FORM) { o.r0 = o.t; o.on('reveal'); }
    if (o.r0 != null && o.t - o.r0 >= REVEAL) { o.t = o.r0 + REVEAL; o.end = true; o.on('done'); }
    if (o.f0 != null && o.t - o.f0 >= .8) o.end = true;
    draw(); if (!o.end) kick();
  }
  const kick = () => { if (!raf && P && slot) raf = requestAnimationFrame(step); };
  function stop() { st.scan = 0; const f = st.done; st.done = null; if (f) f(); }
  function make() {
    cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
    gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) { dead = true; return; }
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); P = null; if (slot) slot.classList.remove('on'); });
    cv.addEventListener('webglcontextrestored', () => { try { setup(); if (slot) slot.classList.add('on'); kick(); } catch (e) { dead = true; } });
    cv.addEventListener('pointerdown', e => { if (e.button || st.mir) return; st.drag = { x: e.clientX, t: e.timeStamp }; st.vel = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) {} kick(); });
    cv.addEventListener('pointermove', e => { if (!st.drag) return; const d = (e.clientX - st.drag.x) * .012, dt = Math.max(8, e.timeStamp - st.drag.t) / 1000; st.off += d; st.vel = Math.max(-7, Math.min(7, d / dt)); st.drag = { x: e.clientX, t: e.timeStamp }; });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => cv.addEventListener(n, () => { if (st.drag) { st.drag = null; if (calm()) st.vel = 0; kick(); } }));
    if (window.IntersectionObserver) io = new IntersectionObserver(l => { seen = l[l.length - 1].isIntersecting; if (seen) { last = 0; kick(); } });
    if (window.ResizeObserver) ro = new ResizeObserver(() => { size(); kick(); });
    document.addEventListener('visibilitychange', () => { last = 0; if (st.scan && document.hidden) stop(); kick(); });
  }
  async function mount(el, { sex, fill }, mir) {
    st.mir = mir || null; if (mir) st.scan = 0; st.k = kind(sex); st.fill = KEYS.map(k => fill[k] || 0); const g = target(); if (st.mix === null) { st.mix = g.mix; st.col = g.col.map(c => c.slice()); }
    if (!cv && !dead) make(); if (dead) return;
    if (slot !== el) { slot = el; el.append(cv); if (io) { io.disconnect(); seen = true; io.observe(el); } if (ro) { ro.disconnect(); ro.observe(el); } }
    try { if (!model) await load(); if (!P && !dead) setup(); } catch (e) { return; }   // 模型載不到或裝置不支援時，留著靜態圖
    if (!slot || !slot.isConnected) return; size(); last = 0; slot.classList.add('on'); draw(); kick();
  }
  window.MEEROR_BODY3D = {
    mount, kind,
    /* 完整版。成功時回傳控制器：ready() 結果回來了；fail() 倒影散去，留下本人與鏡子；again() 重新成形；finish() 直接到最後的樣子。
       on('reveal') 是鏡面開始掃過，on('done') 是演完。裝置不支援時回傳 null */
    async mirror(el, data, on) {
      const o = { t: 0, n: 0, sum: 0, r0: null, f0: null, ready: false, end: false, on: on || (() => {}) }; await mount(el, data, o); if (!P || st.mir !== o || slot !== el) return null;
      const jump = () => { o.end = true; kick(); }; if (calm()) { o.t = FORM; jump(); }
      return { ready: () => { o.ready = true; }, fail: () => { o.f0 = o.t; if (calm()) { o.t += 1; jump(); } else kick(); }, again: () => { o.t = calm() ? FORM : .6; o.r0 = o.f0 = null; o.ready = false; o.end = calm(); last = 0; kick(); }, finish: () => { o.f0 = null; o.r0 = FORM; o.t = FORM + REVEAL; jump(); }, _at: (t, r0) => { o.t = t; o.r0 = r0 == null ? null : r0; o.end = true; draw(); } };
    },
    lit: k => { const i = KEYS.indexOf(k); if (i >= 0 && !calm()) { st.pulse[i] = 1; kick(); } },
    /* 鏡面掃過一次就停。減少動態效果時由畫面上的文字提示代替，不移動任何東西 */
    scan: done => { if (calm() || dead || !P || st.mir || !slot || !slot.isConnected) { if (done) done(); return false; } st.done = done; st.scan = performance.now(); kick(); return true; },
    get scanning() { return !!st.scan; }, _pose: y => { st.off = 0; st.yaw = y; draw(); }, _scan: q => { st.scan = performance.now() - q * SCAN; draw(); st.scan = 0; }, get canvas() { return cv; }
  };
})();
