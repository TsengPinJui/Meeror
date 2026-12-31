/* 立體全息人體：WebGL 即時繪製，不使用外部函式庫。
 * MEEROR_BODY3D.mount(slot, {sex, fill}) 把同一張畫布放進目前的畫面；scan() 掃描一次；lit(部位) 讓部位亮一下。
 * 平時只會緩慢轉動，不掃描。離開畫面、切到背景時停止繪製。減少動態效果時只畫靜止的一張。 */
(() => {
  const COL = {   // 暗部、主色、亮部（0 到 1）
    m: [[.015, .06, .24], [.10, .38, .98], [.62, .84, 1]],
    f: [[.085, .03, .24], [.50, .24, .98], [.86, .76, 1]],
    n: [[.02, .10, .17], [.16, .56, .70], [.80, .97, 1]]
  };
  const KEYS = ['legs', 'core', 'chest', 'head'], SCAN = 2600, REST = .42;
  const calm = () => window.MEEROR_MOTION ? window.MEEROR_MOTION.calm() : matchMedia('(prefers-reduced-motion: reduce)').matches;
  const kind = g => g === '男' ? 'm' : g === '女' ? 'f' : 'n';
  let cv, gl, P, buf, model, loading, slot, raf = 0, dead = false, last = 0, seen = true, io, ro;
  const st = { k: 'n', mix: null, col: null, fill: [0, 0, 0, 0], pulse: [0, 0, 0, 0], yaw: 0, vel: 0, off: 0, t: 0, scan: 0, drag: null };

  const VS = `attribute vec3 a,b,na,nb;uniform float mx,yaw,gr,asp,ps;varying vec3 N,E;varying float Y;
  void main(){vec3 p=mix(a,b,mx),n=normalize(mix(na,nb,mx));p+=n*gr;Y=p.y;float c=cos(yaw),s=sin(yaw);
  mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c);p=R*p;n=R*n;float tc=.9903,ts=.1392;mat3 T=mat3(1.,0.,0.,0.,tc,ts,0.,-ts,tc);p=T*(p-vec3(0.,.5,0.));n=T*n;
  float d=4.2-p.z;N=n;E=vec3(-p.xy,d);gl_Position=vec4(p.x*4.2*asp,p.y*4.2,-p.z*d*.5-min(ps,1.)*.012*d,d);gl_Position.xy*=1.8;gl_Position.y+=.03*d;gl_PointSize=ps;}`;
  const FS = `precision highp float;varying vec3 N,E;varying float Y;uniform vec3 c0,c1,c2;uniform vec4 fl,pu;uniform float sy,md,ps;
  float band(float a,float b){return smoothstep(a-.05,a+.05,Y)*(1.-smoothstep(b-.05,b+.05,Y));}
  void main(){vec3 n=normalize(N),e=normalize(E);float v=max(dot(n,e),0.),f=1.-v;
  vec4 w=vec4(band(-1.,.45),band(.45,.65),band(.65,.86),band(.86,2.));float li=dot(w,fl),pl=dot(w,pu);
  float sc=0.,tr=0.;if(sy>-1.){float q=Y-sy;sc=exp(-q*q*9000.);tr=q>0.?exp(-q*9.):0.;}
  if(md<.5){float k=max(dot(n,normalize(vec3(-.55,.62,.62))),0.),b=max(dot(n,normalize(vec3(.85,.15,-.25))),0.),sp=pow(max(dot(n,normalize(normalize(vec3(-.55,.62,.62))+e)),0.),26.);
    float ao=.55+.45*smoothstep(-.7,.6,n.y+n.z*.6);
    vec3 c=c0*(.45+.6*ao)+c1*(k*k*.80+k*.10)*ao+c2*sp*.34+c1*pow(f,1.6)*.75+c2*pow(f,3.6)*.95+mix(c1,c2,.5)*b*.28;
    c*=1.+li*.22+pl*.9;c+=c2*pl*.16;c+=c2*sc*1.1+mix(c1,c2,.35)*tr*.42;
    gl_FragColor=vec4(c,1.)*.96;}
  else if(md<1.5){float g=pow(v,2.4)*.55;gl_FragColor=vec4(c1*g*(1.+pl*.8),g*.35);}
  else{float d=1.;if(md>2.5){vec2 q=gl_PointCoord-.5;d=1.-smoothstep(.22,.5,length(q));}
    float g=(md>2.5?.80:.30)*(.35+.65*smoothstep(.05,.6,v))+sc*.8+tr*.35+pl*.35;gl_FragColor=vec4(mix(c2,vec3(1.),md>2.5?.5:0.)*g*d,0.);}}`;

  function load() {
    return loading || (loading = new Promise((ok, no) => { if (window.MEEROR_BODY) return ok(); const s = document.createElement('script'); s.src = 'js/body-model.js'; s.onload = ok; s.onerror = () => { loading = null; no(new Error('model')); }; document.head.append(s); }).then(() => {
      const B = window.MEEROR_BODY, raw = x => Uint8Array.from(atob(x), c => c.charCodeAt(0)).buffer;
      const pos = x => Float32Array.from(new Int16Array(raw(x)), v => v / 30000), nor = x => Float32Array.from(new Int8Array(raw(x)), v => v / 127);
      model = { m: pos(B.m), f: pos(B.f), mn: nor(B.mn), fn: nor(B.fn), t: new Uint16Array(raw(B.t)), e: new Uint16Array(raw(B.e)), nlo: B.nlo };
    }));
  }
  function setup() {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error('link');
    gl.useProgram(P); P.u = {}; ['mx', 'yaw', 'gr', 'asp', 'ps', 'c0', 'c1', 'c2', 'fl', 'pu', 'sy', 'md'].forEach(k => { P.u[k] = gl.getUniformLocation(P, k); });
    [['a', 'm'], ['b', 'f'], ['na', 'mn'], ['nb', 'fn']].forEach(([a, k]) => { const l = gl.getAttribLocation(P, a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, model[k], gl.STATIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0); });
    buf = ['t', 'e'].map(k => { const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, model[k], gl.STATIC_DRAW); return b; });
    gl.clearColor(0, 0, 0, 0);
  }
  function size() {
    if (!cv || !slot) return; const r = Math.min(2, window.devicePixelRatio || 1), w = Math.round(slot.clientWidth * r), h = Math.round(slot.clientHeight * r);
    if (w && h && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; }
  }
  function draw() {
    if (!P || gl.isContextLost() || !cv.width) return;
    const u = P.u, w = cv.width, h = cv.height, r = Math.min(2, window.devicePixelRatio || 1), y = st.scan ? st.sy : -9;
    gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(u.mx, st.mix); gl.uniform1f(u.yaw, st.yaw); gl.uniform1f(u.asp, h / w); gl.uniform1f(u.sy, y); ['c0', 'c1', 'c2'].forEach((k, i) => gl.uniform3fv(u[k], st.col[i])); gl.uniform4fv(u.fl, st.fill); gl.uniform4fv(u.pu, st.pulse);
    const pass = (md, gr, ps) => { gl.uniform1f(u.md, md); gl.uniform1f(u.gr, gr); gl.uniform1f(u.ps, ps); };
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    /* 外圍光暈：沿法線往外推的殼，越靠邊緣越淡 */
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf[0]); pass(1, .022, 0); gl.drawElements(gl.TRIANGLES, model.t.length, gl.UNSIGNED_SHORT, 0);
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); pass(0, 0, 0); gl.drawElements(gl.TRIANGLES, model.t.length, gl.UNSIGNED_SHORT, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf[1]); pass(2, .002, 1); gl.drawElements(gl.LINES, model.e.length, gl.UNSIGNED_SHORT, 0);
    pass(3, .003, 1.7 * r); gl.drawArrays(gl.POINTS, 0, model.nlo); gl.depthMask(true);
  }
  const target = () => ({ mix: st.k === 'm' ? 0 : st.k === 'f' ? 1 : .5, col: COL[st.k] });
  function step(now) {
    raf = 0; if (!slot || !slot.isConnected || document.hidden || !seen) return;
    const dt = Math.min(.05, (now - (last || now)) / 1000), still = calm(), g = target(), k = still ? 1 : 1 - Math.exp(-dt * 6); last = now;
    st.mix += (g.mix - st.mix) * k; st.col = st.col.map((c, i) => c.map((v, j) => v + (g.col[i][j] - v) * k)); st.pulse = st.pulse.map(v => still ? 0 : Math.max(0, v - dt / 1.3));
    if (!st.drag) { st.off += st.vel * dt; st.vel *= Math.exp(-dt * 2.6); if (!still) { st.t += dt; const h = Math.round(st.off / (2 * Math.PI)) * 2 * Math.PI; if (Math.abs(st.vel) < .3) st.off += (h - st.off) * (1 - Math.exp(-dt * .9)); } }
    st.yaw = st.off + (still ? REST : REST * Math.cos(st.t * .55));
    if (st.scan) {
      const q = Math.min(1, (now - st.scan) / SCAN), e = q < .5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2; st.sy = 1.04 - e * 1.08;
      slot.parentNode.querySelectorAll('.hscan').forEach(x => { x.style.transform = `translateY(${(1.04 - st.sy) * 397}px)`; x.style.opacity = Math.min(1, q * 8, (1 - q) * 8); });
      if (q >= 1) stop();
    }
    draw(); if (!still || st.drag || Math.abs(st.vel) > .01) kick();
  }
  const kick = () => { if (!raf && P && slot) raf = requestAnimationFrame(step); };
  function stop() { st.scan = 0; document.querySelectorAll('.hscan').forEach(x => { x.style.opacity = 0; }); const f = st.done; st.done = null; if (f) f(); }
  function make() {
    cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
    gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) { dead = true; return; }
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); P = null; if (slot) slot.classList.remove('on'); });
    cv.addEventListener('webglcontextrestored', () => { try { setup(); if (slot) slot.classList.add('on'); kick(); } catch (e) { dead = true; } });
    cv.addEventListener('pointerdown', e => { if (e.button) return; st.drag = { x: e.clientX, t: e.timeStamp }; st.vel = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) {} kick(); });
    cv.addEventListener('pointermove', e => { if (!st.drag) return; const d = (e.clientX - st.drag.x) * .012, dt = Math.max(8, e.timeStamp - st.drag.t) / 1000; st.off += d; st.vel = Math.max(-7, Math.min(7, d / dt)); st.drag = { x: e.clientX, t: e.timeStamp }; });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => cv.addEventListener(n, () => { if (st.drag) { st.drag = null; if (calm()) st.vel = 0; kick(); } }));
    if (window.IntersectionObserver) io = new IntersectionObserver(l => { seen = l[l.length - 1].isIntersecting; if (seen) { last = 0; kick(); } });
    if (window.ResizeObserver) ro = new ResizeObserver(() => { size(); kick(); });
    document.addEventListener('visibilitychange', () => { last = 0; if (st.scan && document.hidden) stop(); kick(); });
  }
  async function mount(el, { sex, fill }) {
    st.k = kind(sex); st.fill = KEYS.map(k => fill[k] || 0); const g = target(); if (st.mix === null) { st.mix = g.mix; st.col = g.col.map(c => c.slice()); }
    if (!cv && !dead) make(); if (dead) return;
    if (slot !== el) { slot = el; el.append(cv); if (io) { io.disconnect(); seen = true; io.observe(el); } if (ro) { ro.disconnect(); ro.observe(el); } }
    try { if (!model) await load(); if (!P && !dead) setup(); } catch (e) { return; }   // 模型載不到或裝置不支援時，留著靜態圖
    if (!slot || !slot.isConnected) return; size(); last = 0; slot.classList.add('on'); draw(); kick();
  }
  window.MEEROR_BODY3D = {
    mount, kind,
    lit: k => { const i = KEYS.indexOf(k); if (i >= 0 && !calm()) { st.pulse[i] = 1; kick(); } },
    /* 從頭到腳掃一次就停。減少動態效果時由畫面上的文字提示代替，不移動任何東西 */
    scan: done => { if (calm() || dead || !P || !slot || !slot.isConnected) { if (done) done(); return false; } st.done = done; st.scan = performance.now(); kick(); return true; },
    get scanning() { return !!st.scan; }, _pose: y => { st.off = 0; st.yaw = y; draw(); }, get canvas() { return cv; }
  };
})();
