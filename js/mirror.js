/* =====================================================================
 * 鏡面效果：
 * 反光：滑動時一道柔光斜斜掃過卡片或封面，停下時光在外面，不留在臉和標題上。精選（js/picks.js）和劇本庫的大封面共用。
 * 漣漪：點劇本庫的大封面，手指按住時封面微微壓下，放開就彈回、短震一下，同時從手指的地方泛起漣漪，再打開劇本介紹。
 * 進入鏡子：開始玩劇本時，封面泛起微波、浮到中間變成一面上緣半圓、下緣方形的鏡子，光沿著鏡框順時針繞，繞完一圈而且劇本載入好了，才往鏡子裡走進去；還沒載好就繼續繞。取代原本的拱門（js/motion.js 的 gate）。
 *   裝置不支援 WebGL，或圖片放在沒有開放 CORS 的網域時，同樣的演出只是沒有水波；圖片完全讀不到才用原本的拱門。
 * 打開保存的故事來讀是另一種演出：翻開書本（js/book.js）。
 * 減少動態效果時都不播。反光只移動位置；漣漪畫在一張畫布上，結束就釋放。
 * ===================================================================== */
window.MEEROR_MIRROR = function (C) {
  const { M, H, $, calm } = C;
  /* OUT 光完全離開卡片的位置；RIPPLE 點封面的微波；LEAD 微波開始後多久打開介紹；PRESS 按下時縮到多小（和 css/picks.css 一致）；SHARP 畫布解析度上限 */
  const OUT = 43.4, RIPPLE = 1100, LEAD = 360, PRESS = .97, SHARP = 1.5, app = $('#app');
  /* 進入鏡子的時間（毫秒）：RISE 封面開始浮到中間、UP 浮到定位、RUN 光圈開始繞、TURN 一圈多久、LAP 繞完第一圈、WALK 走進鏡子要多久。載得快時全程約 3.2 秒
     HINT 繞完第一圈後再等多久才寫「正在準備故事」、LONG 總共等多久後可以先返回、SHOT 場景的圖最多等多久（沒有圖也能玩） */
  const RISE = 260, UP = 900, RUN = 860, TURN = 1450, LAP = RUN + TURN, WALK = 900, HINT = 500, LONG = 10000, SHOT = 6000;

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

  /* ---------- 微波與進入鏡子 ---------- */
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  /* s 圖片、R 畫布、I 圖片大小、B 圖片鋪滿的範圍、M 鏡面的範圍、Q 下面兩角的圓角、T 上面兩角的圓角、C 微波的中心、t 微波的進度（0 到 1，其他時候沒有波）、Z 圖片往前推多少 */
  const FS = `precision highp float;uniform sampler2D s;uniform vec2 R,I,C;uniform vec4 B,M;uniform float t,W,Q,T,Z;
void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),q=p-C;float d=length(q);vec2 n=q/max(d,1.);
 float reach=min(length(B.zw),520.*W),front=t*1.15*reach;
 float env=t>0.&&t<1.?smoothstep(front,front-70.*W,d)*exp(-d/(260.*W))*smoothstep(0.,.1,t)*(1.-smoothstep(.5,1.,t))*smoothstep(0.,34.*W,d):0.;
 float ph=(d-front)/(12.5*W);vec2 off=n*sin(ph)*env*7.5*W,h=B.zw*.5,c=B.xy+h;
 vec2 g=p-M.xy-M.zw*.5;float r=g.y<0.?T:Q;vec2 e=abs(g)-M.zw*.5+r;float a=1.-smoothstep(-.75,.75,length(max(e,0.))+min(max(e.x,e.y),0.)-r);
 float k=max(B.z/I.x,B.w/I.y)*Z;vec3 o=texture2D(s,clamp((p-c+off)/(I*k)+.5,.001,.999)).rgb+vec3(.72,.83,1.)*max(0.,cos(ph))*env*.24;
 gl_FragColor=vec4(o*a,a);}`;
  /* 準備畫布。draw({ box, m, r, top, c, t, z })：box 是圖片鋪滿的範圍，m 是鏡面的範圍（沒有給就和 box 一樣），r 與 top 是下面和上面的圓角，c 微波的中心，都以 app 的 px 為單位。不能用 WebGL 時照樣畫圖，只是沒有水波 */
  function water(im, W, H, still) {
    const cv = document.createElement('canvas'), k = Math.min(devicePixelRatio || 1, SHARP), iw = im.naturalWidth, ih = im.naturalHeight; cv.className = 'mwater'; cv.setAttribute('aria-hidden', 'true'); cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    const g = still ? null : cv.getContext('webgl', { alpha: true, antialias: false });
    if (g) try {
      const p = g.createProgram(); [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]].forEach(([t, src]) => { const s = g.createShader(t); g.shaderSource(s, src); g.compileShader(s); g.attachShader(p, s); }); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p) || 'shader'); g.useProgram(p);
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
      g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]].forEach(([x, y]) => g.texParameteri(g.TEXTURE_2D, x, y));
      const u = {}; ['R', 'I', 'B', 'M', 'T', 'Q', 'C', 't', 'Z', 'W'].forEach(n => { u[n] = g.getUniformLocation(p, n); }); g.uniform2f(u.R, cv.width, cv.height); g.uniform2f(u.I, iw, ih); g.uniform1f(u.W, k);
      return { cv, draw: ({ box: b, m = b, r = 0, top = r, c, t = 0, z = 1 }) => { g.uniform4f(u.M, m.x * k, m.y * k, m.w * k, m.h * k); g.uniform1f(u.T, top * k); g.uniform4f(u.B, b.x * k, b.y * k, b.w * k, b.h * k); g.uniform1f(u.Q, r * k); g.uniform2f(u.C, c[0] * k, c[1] * k); g.uniform1f(u.t, t); g.uniform1f(u.Z, z); g.drawArrays(g.TRIANGLES, 0, 3); }, end: () => { const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); cv.remove(); } };
    } catch (e) { console.warn('鏡面效果改用沒有水波的版本：', e.message); return water(im, W, H, true); }
    const x = cv.getContext('2d'); if (!x) return null;
    return { cv, still: true, draw: ({ box: b, m = b, r = 0, top = r, z = 1 }) => { const q = Math.max(b.w / iw, b.h / ih) * z; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H); x.save(); x.beginPath(); if (x.roundRect) x.roundRect(m.x, m.y, m.w, m.h, [top, top, r, r]); else x.rect(m.x, m.y, m.w, m.h); x.clip(); x.drawImage(im, b.x + (b.w - iw * q) / 2, b.y + (b.h - ih * q) / 2, iw * q, ih * q); x.restore(); }, end: () => cv.remove() };
  }
  /* 進度跟著 M.an 的時間走，所以和其他演出一樣，點一下就直接到最後。回傳有沒有播完（沒有被略過） */
  const play = (el, ms, draw, skip) => new Promise(done => { const t0 = performance.now(), a = M.an(el, [{ opacity: 1 }, { opacity: 1 }], { duration: ms, easing: 'linear', fill: 'both', skip }); const f = () => { const t = a && a.playState !== 'finished' ? Math.min(ms, a.currentTime || 0) : ms; draw(t); if (t < ms && el.isConnected) requestAnimationFrame(f); else done(performance.now() - t0 > ms - 60); }; f(); });
  async function load(url, open) { const im = new Image(); if (!open) im.crossOrigin = 'anonymous'; im.src = url; await Promise.race([im.decode(), new Promise((_, no) => setTimeout(() => no(new Error('圖片太久沒有讀到')), 400))]); return im; }
  let tap = null; addEventListener('pointerdown', e => { tap = { x: e.clientX, y: e.clientY, t: performance.now() }; }, { capture: true, passive: true });
  /* 按住大封面。開始捲動或左右滑時瀏覽器會送 pointercancel，封面就先彈回去 */
  let held = null; const drop = () => { if (held) held.classList.remove('held'); held = null; };
  addEventListener('pointerdown', e => { drop(); const g = e.isPrimary && e.target.closest && e.target.closest('.cwrap .cgo'); if (g && !calm()) { held = g.closest('.cover'); held.classList.add('held'); } }, { passive: true }); ['pointerup', 'pointercancel', 'blur'].forEach(n => addEventListener(n, drop, { passive: true }));
  /* 手指在鏡面上時從手指的位置開始，按別的地方的按鍵或用鍵盤時從鏡面中間開始。以 app 左上角為準 */
  function origin(box) { const a = app.getBoundingClientRect(), x = tap ? tap.x - a.left : -1, y = tap ? tap.y - a.top : -1; return tap && performance.now() - tap.t < 1200 && x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h ? [x, y] : [box.x + box.w / 2, box.y + box.h * .5]; }

  /* 點大封面。微波開始一下子就回傳，後面的事不用等它播完。正在播時回傳 false，連點只算一次 */
  let busy = false;
  async function ripple(tile) {
    if (busy) return false; H.play('ripple'); const pic = tile.querySelector(':scope>img'); if (calm() || !pic || !pic.src) return true; busy = true;
    M.an(tile, [{ transform: `scale(${PRESS})` }, { transform: 'scale(1.008)', offset: .55 }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.3,.7,.3,1)' });      // 輕點一下也看得到壓下再彈回
    try {
      const im = await load(pic.src), a = app.getBoundingClientRect(), q = tile.getBoundingClientRect(), b = { width: tile.offsetWidth, height: tile.offsetHeight }, box = { x: q.left + (q.width - b.width) / 2 - a.left, y: q.top + (q.height - b.height) / 2 - a.top, w: b.width, h: b.height }, [x, y] = origin(box), fx = water(im, b.width, b.height);
      if (fx && fx.still) fx.end(); else if (fx) { const at = t => fx.draw({ box: { x: 0, y: 0, w: b.width, h: b.height }, c: [x - box.x, y - box.y], t: t / RIPPLE }); at(0); pic.after(fx.cv); play(fx.cv, RIPPLE, at).then(fx.end); await new Promise(r => setTimeout(r, LEAD)); }
    } catch (e) { console.warn(e.message); } finally { busy = false; } return true;
  }

  /* ---------- 光圈：從圓弧的最上面開始，順時針沿著鏡框走。走過的地方留著微光 ---------- */
  const GLOW = 44;
  function halo(w, h) {
    const cv = document.createElement('canvas'), k = Math.min(devicePixelRatio || 1, 2), g = cv.getContext('2d'), i = 5, r = 16, a = w - 2 * i, b = h - 2 * i, R = a / 2, q4 = Math.PI / 2; cv.className = 'mhalo'; cv.width = Math.round((w + 2 * GLOW) * k); cv.height = Math.round((h + 2 * GLOW) * k);
    /* 每一段：直線 [長度, 起點 x, y, 方向]，圓弧 [長度, 圓心 x, y, 起始角度, 半徑] */
    const legs = [[R * q4, R, R, -90, R], [b - R - r, a, R, 90], [r * q4, a - r, b - r, 0, r], [a - 2 * r, a - r, b, 180], [r * q4, r, b - r, 90, r], [b - R - r, 0, b - r, 270], [R * q4, R, R, 180, R]], all = legs.reduce((s, l) => s + l[0], 0), rad = Math.PI / 180;
    const pt = q => { let d = Math.max(0, Math.min(1, q)) * all; for (const [len, x, y, deg, o] of legs) { if (d <= len) { const z = (deg + (o ? d / len * 90 : 0)) * rad; return o ? [x + o * Math.cos(z), y + o * Math.sin(z)] : [x + Math.cos(z) * d, y + Math.sin(z) * d]; } d -= len; } return [R, 0]; };
    const N = 220, P = [...Array(N + 1)].map((_, n) => { const [x, y] = pt(n / N); return [x + i + GLOW, y + i + GLOW]; });
    const line = (m, n) => { g.beginPath(); const q = x => P[x === N ? N : (x + N) % N]; g.moveTo(...q(m)); for (let x = m + 1; x <= n; x++) g.lineTo(...q(x)); g.stroke(); };
    /* p 走了多少圈，可以超過一圈；on 整圈亮起來的程度 */
    return { cv, draw(p, on = 0) {
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, cv.width, cv.height); const past = p >= 1, n = Math.round((past ? p % 1 : p) * N); if (!n && !past) return; g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
      const pass = (m, e, al) => [[16, .07, '120,165,255'], [8, .14, '150,190,255'], [3, .42, '205,224,255'], [1.2, .8, '255,255,255']].forEach(([wd, o, c]) => { g.lineWidth = wd; g.strokeStyle = `rgba(${c},${(o * al).toFixed(3)})`; line(m, e); });
      pass(0, past ? N : n, .3 + .7 * on); if (on >= 1) return;
      const L = Math.round(N * .26); for (let s = 0; s < 6; s++) { const m = Math.max(past ? -N : 0, n - Math.round(L * (1 - s / 6))); if (m < n) pass(m, n, .26 * (1 - on)); }   // 尾巴越靠近光點越亮
      const [x, y] = P[n], q = g.createRadialGradient(x, y, 0, x, y, 34); q.addColorStop(0, `rgba(255,255,255,${1 - on})`); q.addColorStop(.14, `rgba(225,237,255,${.8 * (1 - on)})`); q.addColorStop(.4, `rgba(140,180,255,${.28 * (1 - on)})`); q.addColorStop(1, 'rgba(120,165,255,0)'); g.fillStyle = q; g.fillRect(x - 34, y - 34, 68, 68);
    } };
  }

  /* 先把場景的圖載好。讀不到或太慢都不擋路，故事畫面自己會處理 */
  M.ready = url => { if (!url) return Promise.resolve(); const im = new Image(); im.src = url; return Promise.race([im.decode().catch(() => {}), new Promise(r => setTimeout(r, SHOT))]); };
  /* 開始玩劇本。enter(show) 一開始就執行，先在後面載入劇本；載好後 await show()，走進鏡子才回傳 true，這時再換成故事的畫面。
   * 載入失敗（enter 沒有呼叫 show 就結束）時鏡子直接淡掉，錯誤照樣往外丟；玩家不等了按「先返回」時 show 回傳 false，show.off 是 true，不要換畫面。
   * 沒有動畫時 enter 不會收到 show，照原本的方式直接進去 */
  const arch = M.gate, inOut = x => x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2, part = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  async function through(src, enter) {
    if (!src || calm()) return enter(); let im, still = false; try { im = await load(src.url); } catch (e) { try { im = await load(src.url, true); still = true; } catch (x) { return arch(src, enter); } }
    const n = parseFloat, r = src.rect, W = app.clientWidth, H0 = app.clientHeight, from = { x: n(r.left), y: n(r.top), w: n(r.width), h: n(r.height) }, fx = water(im, W, H0, still); if (!fx) return arch(src, enter);
    const w = Math.round(Math.min(W * .7, 300, H0 * .42)), h = Math.round(w * 1.46), to = { x: (W - w) / 2, y: (H0 - h) * .46, w, h }, BAND = w * .04, glass = { x: to.x + BAND, y: to.y + BAND, w: w - 2 * BAND, h: h - 2 * BAND }, c0 = origin(from), c1 = [glass.x + glass.w / 2, glass.y + glass.h / 2];
    const box = document.createElement('div'); box.className = 'mpass'; box.innerHTML = '<i class="veil"></i><div class="mwait"><p role="status"></p><button type="button" class="btn glass" hidden>先返回</button></div>'; const veil = box.firstChild, rig = document.createElement('div'), fr = document.createElement('canvas'), ha = halo(w, h); rig.className = 'rig'; rig.setAttribute('aria-hidden', 'true'); Object.assign(rig.style, { left: to.x + 'px', top: to.y + 'px', width: w + 'px', height: h + 'px', opacity: 0 }); ha.cv.style.inset = -GLOW + 'px'; rig.append(fr, ha.cv); C.FRAMES.mirror(fr, w, h);
    box.append(fx.cv, rig); let big = 1; const open = k => (W / 2) ** 2 + Math.max(0, H0 / 2 - (glass.h - glass.w) / 2 * k) ** 2 < (glass.w / 2 * k) ** 2 && glass.h * k > H0 && glass.w * k > W; while (!open(big)) big += .05; big *= 1.06;      // 圓弧要大到蓋住畫面上面兩個角，鏡框才完全退到畫面外
    const note = box.querySelector('.mwait'), say = note.firstChild, back = note.lastChild; note.style.top = to.y + h + 22 + 'px';
    /* t 從點下去算起，k 從開始走進鏡子算起 */
    const draw = (t, k) => {
      const u = inOut(part(t, RISE, UP)), v = part(k, 0, WALK), s = Math.exp(Math.log(big) * v * v * (3 - 2 * v)), dip = (1 - PRESS) * Math.sin(Math.PI * part(t, 0, RISE)), f = { x: from.x + from.w * dip / 2, y: from.y + from.h * dip / 2, w: from.w * (1 - dip), h: from.h * (1 - dip) }, mix = n => f[n] + (glass[n] - f[n]) * u, cx = c1[0], cy = c1[1] + (H0 / 2 - c1[1]) * v;
      const b = v ? { x: cx - glass.w * s / 2, y: cy - glass.h * s / 2, w: glass.w * s, h: glass.h * s } : { x: mix('x'), y: mix('y'), w: mix('w'), h: mix('h') };
      const m = { ...b }; if (v) { const l = Math.max(b.x, -2), tp = Math.max(b.y, -2), e = Math.min(b.x + b.w, W + 2), bt = Math.min(b.y + b.h, H0 + 2); Object.assign(b, { x: l, y: tp, w: e - l, h: bt - tp }); }      // 超出畫面後貼齊邊緣，停下時正好是整個場景
      fx.draw({ box: b, m, r: 8 * u * s, top: m.w / 2 * u, c: k ? [cx, cy] : c0, t: k ? part(k, 0, WALK + 420) : part(t, 0, 1200), z: 1 + .1 * Math.sin(Math.PI * v) });
      veil.style.opacity = part(t, 60, 620); rig.style.opacity = part(t, RUN - 190, RUN + 40) * (1 - part(v, .55, 1)); rig.style.transform = `translateY(${(cy - c1[1]).toFixed(2)}px) scale(${(s * (1 + .05 * (1 - part(t, RUN - 190, RUN + 120)))).toFixed(4)})`;
      if (k < 320) ha.draw(Math.max(0, t - RUN) / TURN, part(k, 0, 260));
    };
    draw(0, 0); app.append(box); H.play('gate');
    let go = null, job = null, walk = 0, tapped = false, over = false, end; const t0 = performance.now(), ended = new Promise(r => { end = ok => { if (over) return; over = true; r(ok); if (go) go(ok); }; });
    const show = () => show.off ? Promise.resolve(false) : new Promise(r => { go = r; });
    /* 點一下略過：載好了就直接進去，還沒載好就先記著，載好馬上進去 */
    box.addEventListener('pointerdown', e => { if (!e.target.closest('button')) tapped = true; }); back.onclick = () => { show.off = true; H.stop(); end(false); };
    const tick = () => {
      if (over || !box.isConnected) return; const now = performance.now(), t = now - t0;
      if (go && tapped) { H.stop(); draw(Math.max(t, LAP), WALK); return end(true); }
      if (go && !walk && t >= LAP) { walk = now; H.play('walk'); }
      const k = walk ? now - walk : 0; draw(t, Math.min(k || (walk ? 1 : 0), WALK)); if (k >= WALK) return end(true);
      const long = !go && t > LONG, text = go ? '' : long ? '載入比較久，可以再等一下' : tapped || t > LAP + HINT ? '正在準備故事' : ''; if (say.textContent !== text) say.textContent = text; if (back.hidden === long) back.hidden = !long;
      requestAnimationFrame(tick);
    };
    try { job = Promise.resolve(enter(show)); job.catch(() => {}).then(() => end(false)); requestAnimationFrame(tick); await ended; if (!show.off) await job; }
    finally { if (!go) H.stop(); box.style.pointerEvents = 'none'; M.over(M.an(box, [{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'linear', fill: 'both' })).then(() => { fx.end(); box.remove(); }); }
  }
  M.gate = through;
  return { glass, shine, sweep, sync, ripple, through, arch };
};
