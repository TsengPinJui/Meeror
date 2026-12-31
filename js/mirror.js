/* =====================================================================
 * 鏡面效果：
 * 反光：滑動時一道柔光斜斜掃過卡片或封面，停下時光在外面，不留在臉和標題上。精選（js/picks.js）和劇本庫的大封面共用。
 * 漣漪：點劇本庫的大封面，從手指的地方泛起漣漪，再打開劇本介紹。
 * 穿過鏡子：走進故事時，封面泛起漣漪、從中間打開，故事的場景在鏡子裡面。取代原本的拱門（js/motion.js 的 gate）。
 *   裝置不支援 WebGL，或場景圖片放在沒有開放 CORS 的網域時，自動改用原本的拱門。
 * 減少動態效果時都不播。反光只移動位置；漣漪畫在一張畫布上，結束就釋放。
 * ===================================================================== */
window.MEEROR_MIRROR = function ({ M, $, calm }) {
  /* OUT 光完全離開卡片的位置；THROUGH 穿過鏡子的時間；RIPPLE 點封面的漣漪；LEAD 漣漪開始後多久打開介紹；SHARP 畫布解析度上限 */
  const OUT = 43.4, THROUGH = 1350, RIPPLE = 900, LEAD = 240, SHARP = 1.5, app = $('#app');

  /* ---------- 反光。p：離正中間幾張，-1 是左邊那張 ---------- */
  const at = p => `translateX(${((Math.abs(p) < .002 ? 1 : p > 0 ? 1 - 2 * p : -1 - 2 * p) * OUT).toFixed(2)}%)`;
  const shine = (el, p) => { el.style.transform = calm() ? '' : at(Math.max(-1, Math.min(1, p))); };
  const sweep = el => M.an(el, [{ transform: `translateX(${-OUT}%)` }, { transform: `translateX(${OUT}%)` }], { duration: 950, easing: 'cubic-bezier(.35,0,.3,1)' });
  function glass() { const g = document.createElement('span'); g.className = 'mglass'; g.setAttribute('aria-hidden', 'true'); g.innerHTML = '<i class="mglare"></i>'; return g; }
  let row = null, raf = 0;
  const paint = () => { raf = 0; if (!row || !row.isConnected) return; const w = row.clientWidth; [...row.children].forEach((c, i) => shine(c.querySelector('.mglare'), i - row.scrollLeft / w)); };
  function sync() {
    const el = $('#view .cwrap .covers'); if (el === row) return; row = el; if (!el) return;
    [...el.children].forEach(c => { const g = glass(), pic = c.querySelector(':scope>img'); if (pic) pic.after(g); else c.prepend(g); }); el.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(paint); }, { passive: true }); paint();
  }

  /* ---------- 漣漪與穿過鏡子 ---------- */
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  /* s 圖片、R 畫布、I 圖片大小、C 手指的位置、B 封面的範圍、t 進度、m 是 1 時中間會打開 */
  const FS = `precision highp float;uniform sampler2D s;uniform vec2 R,I,C;uniform vec4 B;uniform float t,m,W;
vec3 pic(vec2 p,vec2 box){float k=max(box.x/I.x,box.y/I.y);return texture2D(s,clamp((p-box*.5)/(I*k)+.5,.001,.999)).rgb;}
void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),q=p-C;float d=length(q);vec2 n=q/max(d,1.);
 float far=length(max(C,R-C)),front=t*1.5*far;
 float env=smoothstep(front,front-90.*W,d)*exp(-d/(260.*W))*smoothstep(0.,.08,t)*(1.-smoothstep(.72,1.,t));
 float ph=(d-front)/(15.*W),wave=sin(ph)*env;
 float o=m*smoothstep(.3,1.,t),edge=d-o*o*(3.-2.*o)*(far+60.*W),rim=o>0.?exp(-abs(edge)/(13.*W)):0.;
 vec2 off=n*(wave*13.*W+rim*20.*W*sign(edge));vec4 c=vec4(0.);
 if(edge<0.&&o>0.)c=vec4(pic((p-R*.5)/mix(1.22,1.,smoothstep(.3,1.,t))+R*.5+off,R),1.);
 else if(p.x>=B.x&&p.x<=B.x+B.z&&p.y>=B.y&&p.y<=B.y+B.w)c=vec4(pic(p-B.xy+off,B.zw),1.);
 c.rgb+=vec3(.72,.83,1.)*max(0.,cos(ph))*env*.34*c.a;
 float line=rim*(1.-smoothstep(.86,1.,t))*.75;c.rgb=mix(c.rgb,vec3(.86,.92,1.),line);c.a=max(c.a,line);
 gl_FragColor=vec4(c.rgb*c.a,c.a);}`;
  /* 準備畫布。不支援或圖片不能讀時回傳 null */
  function water(im, W, H, box, c, open) {
    const cv = document.createElement('canvas'), k = Math.min(devicePixelRatio || 1, SHARP); cv.className = 'mwater'; cv.setAttribute('aria-hidden', 'true'); cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    const g = cv.getContext('webgl', { alpha: true, antialias: false }); if (!g) return null; const end = () => { const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); cv.remove(); };
    try {
      const p = g.createProgram(); [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]].forEach(([t, src]) => { const s = g.createShader(t); g.shaderSource(s, src); g.compileShader(s); g.attachShader(p, s); }); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p) || 'shader'); g.useProgram(p);
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
      g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]].forEach(([x, y]) => g.texParameteri(g.TEXTURE_2D, x, y));
      const u = n => g.getUniformLocation(p, n), ut = u('t'); g.uniform2f(u('R'), cv.width, cv.height); g.uniform2f(u('I'), im.naturalWidth, im.naturalHeight); g.uniform2f(u('C'), c[0] * k, c[1] * k); g.uniform4f(u('B'), box.x * k, box.y * k, box.w * k, box.h * k); g.uniform1f(u('m'), open ? 1 : 0); g.uniform1f(u('W'), k);
      const draw = t => { g.uniform1f(ut, t); g.drawArrays(g.TRIANGLES, 0, 3); }; draw(0); return { cv, draw, end };
    } catch (e) { console.warn('鏡面效果改用替代動畫：', e.message); end(); return null; }
  }
  /* 進度跟著 M.an 的時間走，所以和其他演出一樣，點一下就直接到最後 */
  const play = (fx, ms, skip) => new Promise(done => { const a = M.an(fx.cv, [{ opacity: skip ? 0 : 1 }, { opacity: 1, offset: .1 }, { opacity: 1 }], { duration: ms, easing: 'linear', fill: 'both', skip }); const f = () => { const t = a && a.playState !== 'finished' ? Math.min(1, (a.currentTime || 0) / ms) : 1; fx.draw(t); if (t < 1 && fx.cv.isConnected) requestAnimationFrame(f); else done(); }; f(); });
  async function load(url) { const im = new Image(); im.crossOrigin = 'anonymous'; im.src = url; await Promise.race([im.decode(), new Promise((_, no) => setTimeout(() => no(new Error('圖片太久沒有讀到')), 400))]); return im; }
  let tap = null; addEventListener('pointerdown', e => { tap = { x: e.clientX, y: e.clientY, t: performance.now() }; }, { capture: true, passive: true });
  /* 手指在鏡面上時從手指的位置開始，按別的地方的按鍵或用鍵盤時從鏡面中間開始。以 app 左上角為準 */
  function origin(box) { const a = app.getBoundingClientRect(), x = tap ? tap.x - a.left : -1, y = tap ? tap.y - a.top : -1; return tap && performance.now() - tap.t < 1200 && x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h ? [x, y] : [box.x + box.w / 2, box.y + box.h * .42]; }

  /* 點大封面。漣漪開始一下子就回傳，後面的事不用等它播完。正在播時回傳 false，連點只算一次 */
  let busy = false;
  async function ripple(tile) {
    if (busy) return false; const pic = tile.querySelector(':scope>img'); if (calm() || !pic || !pic.src) return true; busy = true;
    try {
      const im = await load(pic.src), a = app.getBoundingClientRect(), b = tile.getBoundingClientRect(), box = { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height }, [x, y] = origin(box), fx = water(im, b.width, b.height, { x: 0, y: 0, w: b.width, h: b.height }, [x - box.x, y - box.y], false);
      if (fx) { pic.after(fx.cv); play(fx, RIPPLE).then(fx.end); await new Promise(r => setTimeout(r, LEAD)); }
    } catch (e) { console.warn(e.message); } finally { busy = false; } return true;
  }
  /* 走進故事。enter 負責換成故事的畫面，準備好之前停在鏡子裡面的場景 */
  const arch = M.gate;
  async function through(src, enter) {
    if (!src || calm()) return enter(); let im; try { im = await load(src.url); } catch (e) { return arch(src, enter); }
    const n = parseFloat, r = src.rect, box = { x: n(r.left), y: n(r.top), w: n(r.width), h: n(r.height) }, fx = water(im, app.clientWidth, app.clientHeight, box, origin(box), true); if (!fx) return arch(src, enter);
    fx.cv.classList.add('all'); app.append(fx.cv); await play(fx, THROUGH, true);
    try { await enter(); } finally { M.over(M.an(fx.cv, [{ opacity: 1 }, { opacity: 0 }], { duration: 360, easing: 'linear', fill: 'both' })).then(fx.end); }
  }
  M.gate = through;
  return { glass, shine, sweep, sync, ripple, through, arch };
};
