/* =====================================================================
 * 沉浸式劇本的現場感：場景裡的微粒、氣氛改變、選擇、揭曉、倒數與結局。
 * 真人房間（js/play.js）和 AI 故事（js/studio.js）共用。樣式在 css/feel.css。
 * 微粒是全 App 唯一持續播放的裝飾，只在故事裡出現，留在文字上方的畫面區，
 * 而且離開故事、切到別的 App 或關閉動態效果時就停止。
 * ===================================================================== */
window.MEEROR_FEEL = (function () {
  const M = window.MEEROR_MOTION, H = window.MEEROR_HAPTICS, app = () => document.getElementById('app'), rnd = (a, b) => a + Math.random() * (b - a);

  /* ---------- 微粒：依天氣、地點、氣氛的順序決定 ---------- */
  const WEATHER = { snow: 'snow', rain: 'rain', storm: 'rain', foggy: 'mist' }, MOOD = { romantic: 'petal', tense: 'dust', mysterious: 'mist', warm: 'firefly', dangerous: 'ember', eerie: 'mist' };
  const PLACE = { starry_sky: 'star', space_station: 'star', floating_island: 'star', snow_mountain: 'snow', forest: 'firefly', magic_forest: 'firefly', garden: 'petal', park: 'petal', beach: 'petal', temple: 'ember', altar: 'ember', volcano: 'ember', magic_circle: 'ember', outer_space: 'star', cherry_blossom: 'petal', snow_forest: 'snow', undersea: 'bubble', aquarium: 'bubble', desert: 'sand', ruined_city: 'ash', wasteland: 'ash', burning_city: 'ember', wildfire: 'ember', campsite: 'ember' };
  /* s 是場景需求（格式見 js/engine/scenes.js），加上這張圖的 fx、moving、shows（js/scene-view.js 的 air）。AI 說這一幕不要微粒時就不播 */
  const moods = s => [].concat((s && s.mood) || []);
  /* 室內不下雨雪；影片本身已經在動，就只補圖裡沒有的天氣，和素材指定的微粒 */
  function kindOf(s) {
    if (!s || (s.visual_effects && s.visual_effects.particles === false)) return ''; const sky = s.category === 'indoor' ? '' : WEATHER[s.weather] || '', fx = s.fx || '';
    if (s.moving || fx === 'none') return sky && s.shows !== s.weather ? sky : K[fx] ? fx : '';
    return sky || (K[fx] ? fx : '') || PLACE[s.subcategory] || MOOD[moods(s)[0]] || 'dust';
  }
  /* 氣氛改變的光影與震動只有五種，其他氛圍對應到最接近的一種，平靜的不播 */
  const FEELING = { romantic: '浪漫', joyful: '溫馨', warm: '溫馨', tense: '緊張', epic: '緊張', mysterious: '神秘', eerie: '神秘', dangerous: '危險' };
  /* n 數量、r 大小、vx vy 每秒移動的像素、c 顏色、a 最亮的程度、tw 閃爍 */
  const K = {
    star: { n: 34, r: [.6, 2], vx: [-5, -1], vy: [-1, 1], c: '226,234,255', a: .95, tw: 1 }, dust: { n: 24, r: [.7, 1.8], vx: [-5, 5], vy: [-8, -2], c: '255,236,204', a: .6, tw: 1 },
    firefly: { n: 18, r: [1.3, 2.6], vx: [-11, 11], vy: [-13, -2], c: '255,214,130', a: .95, tw: 1, glow: 1 }, ember: { n: 26, r: [.8, 2.1], vx: [-9, 13], vy: [-44, -16], c: '255,158,102', a: .95, tw: 1, glow: 1 },
    petal: { n: 16, r: [2.2, 4], vx: [-24, -8], vy: [12, 28], c: '255,214,214', a: .75, leaf: 1 }, snow: { n: 44, r: [1, 2.6], vx: [-11, 5], vy: [16, 42], c: '255,255,255', a: .85 },
    rain: { n: 46, r: [.6, .9], vx: [-30, -22], vy: [420, 560], c: '196,214,240', a: .42, line: 1 }, mist: { n: 5, r: [110, 190], vx: [5, 15], vy: [-1, 1], c: '208,218,226', a: .25, fog: 1 },
    ash: { n: 30, r: [.8, 2.2], vx: [-16, -2], vy: [8, 24], c: '206,202,196', a: .6, leaf: 1 }, sand: { n: 34, r: [.5, .9], vx: [-210, -130], vy: [-6, 10], c: '236,212,170', a: .34, line: 1 },
    bubble: { n: 20, r: [1, 3], vx: [-3, 3], vy: [-34, -12], c: '206,236,255', a: .5, tw: 1 }, spore: { n: 24, r: [1, 2.2], vx: [-7, 7], vy: [-12, -3], c: '132,240,222', a: .9, tw: 1, glow: 1 }
  };
  let cv = null, g = null, kind = '', ps = [], raf = 0, last = 0, W = 0, Ht = 0, boost = 0, fogs = null, meteor = { at: 0, t0: -1e4, x: 0, y: 0 };
  const make = (k, fresh) => { const o = K[k], p = { x: rnd(0, W), y: rnd(0, Ht), r: rnd(...o.r), vx: rnd(...o.vx), vy: rnd(...o.vy), ph: rnd(0, 6.3), sp: rnd(.6, 1.7), age: fresh ? 0 : 9 }; return p; };
  function sprite(c) { const s = document.createElement('canvas'); s.width = s.height = 128; const x = s.getContext('2d'), q = x.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, `rgba(${c},1)`); q.addColorStop(1, `rgba(${c},0)`); x.fillStyle = q; x.fillRect(0, 0, 128, 128); return s; }
  function size() { if (!cv || !cv.isConnected) return; const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(1.5, devicePixelRatio || 1); if (w === W && h === Ht) return; W = w; Ht = h; cv.width = w * d; cv.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); ps.forEach(p => { p.x %= W || 1; p.y %= Ht || 1; }); }
  /* 每秒約 30 格就夠，省電 */
  function frame(t) {
    raf = 0; if (!cv || !cv.isConnected || !kind || document.hidden || M.calm()) return; raf = requestAnimationFrame(frame); if (t - last < 31) return; const dt = Math.min(.1, (t - last) / 1000); last = t;
    const o = K[kind], m = boost > t ? 2.4 : 1; g.clearRect(0, 0, W, Ht); g.lineCap = 'round';
    for (const p of ps) {
      p.age += dt; p.ph += dt * p.sp; p.x += (p.vx + (o.line || o.fog ? 0 : Math.sin(p.ph) * 6)) * dt * m; p.y += p.vy * dt * m; const b = o.fog ? p.r : 8;
      if (p.x < -b) p.x = W + b; else if (p.x > W + b) p.x = -b; if (p.y < -b) p.y = Ht + b; else if (p.y > Ht + b) p.y = -b;
      const a = o.a * Math.min(1, p.age / 1.2) * (o.tw ? .35 + .65 * (.5 + .5 * Math.sin(p.ph * 1.7)) : 1);
      if (o.fog || o.glow) { const r = o.fog ? p.r : p.r * 4; g.globalAlpha = o.fog ? a : a * .5; g.drawImage(fogs, p.x - r, p.y - r * (o.fog ? .5 : 1), r * 2, r * (o.fog ? 1 : 2)); if (o.fog) continue; }
      g.globalAlpha = a; g.fillStyle = g.strokeStyle = `rgb(${o.c})`; g.beginPath();
      if (o.line) { g.lineWidth = p.r; g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .03, p.y - p.vy * .03); g.stroke(); } else { if (o.leaf) g.ellipse(p.x, p.y, p.r, p.r * (.35 + .3 * Math.abs(Math.sin(p.ph))), p.ph, 0, 6.3); else g.arc(p.x, p.y, p.r, 0, 6.3); g.fill(); }
    }
    /* 星空偶爾劃過一顆流星 */
    if (kind === 'star') { if (t > meteor.at) { meteor = { at: t + rnd(6000, 11000), t0: t, x: rnd(W * .35, W * 1.05), y: rnd(0, Ht * .25) }; } const q = (t - meteor.t0) / 850;
      if (q < 1) { const x = meteor.x - 240 * q, y = meteor.y + 130 * q, l = g.createLinearGradient(x, y, x + 78, y - 42); l.addColorStop(0, `rgba(255,255,255,${.95 * Math.sin(3.14 * q)})`); l.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = 1; g.strokeStyle = l; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 78, y - 42); g.stroke(); } }
    g.globalAlpha = 1;
  }
  const run = () => { if (!raf && kind && !document.hidden && !M.calm()) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  /* 畫面每次更新時呼叫。host 是放微粒的容器，scene 為 null 表示不在故事裡 */
  function scene(host, s) {
    const k = host && s ? kindOf(s) : ''; if (!k || M.calm()) { kind = ''; if (cv) cv.remove(); cancelAnimationFrame(raf); raf = 0; return; }
    if (!cv) { cv = document.createElement('canvas'); cv.className = 'atmos'; cv.setAttribute('aria-hidden', 'true'); g = cv.getContext('2d'); }
    if (cv.parentNode !== host) host.append(cv); size(); if (k !== kind) { kind = k; meteor.at = performance.now() + 1800; fogs = K[k].fog || K[k].glow ? sprite(K[k].c) : null; ps = Array.from({ length: K[k].n }, () => make(k, true)); } run();
  }
  document.addEventListener('visibilitychange', run); addEventListener('resize', size);

  /* ---------- 蓋在畫面上的一層光，播完就拿掉 ---------- */
  function glow(cls, frames, o) { if (M.calm()) return; const i = document.createElement('i'); i.className = 'veilfx ' + cls; i.setAttribute('aria-hidden', 'true'); app().append(i); M.over(M.an(i, frames, { easing: 'linear', fill: 'both', ...o })).then(() => i.remove()); }
  /* 閃動每秒不超過 3 次，避免讓對閃光敏感的人不舒服 */
  const BEAT = [{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: .25, offset: .22 }, { opacity: .9, offset: .32 }, { opacity: 0 }];
  /* 氣氛改變時才播，同一種氣氛連續幾輪不重複 */
  const ENTER = {
    '緊張': () => glow('dark', BEAT, { duration: 760, iterations: 2 }),
    '危險': st => { glow('red', BEAT, { duration: 900 }); M.an(st, [0, -7, 6, -5, 4, -2, 0].map((x, i) => ({ transform: `translate(${x}px,${i % 2 ? 3 : 0}px) scale(1.03)` })).concat({ transform: 'none' }), { duration: 460, easing: 'linear' }); },
    '神秘': () => glow('night', [{ opacity: .85 }, { opacity: .85, offset: .2 }, { opacity: 0 }], { duration: 1500, easing: 'ease-in-out' }),
    '浪漫': () => glow('rose', [{ opacity: 0 }, { opacity: 1, offset: .35 }, { opacity: 0 }], { duration: 1800, easing: 'ease-in-out' }),
    '溫馨': () => glow('warm', [{ opacity: 0 }, { opacity: 1, offset: .35 }, { opacity: 0 }], { duration: 1800, easing: 'ease-in-out' })
  };
  let mood = '';
  function turn(s, stage, opening) { const m = FEELING[moods(s)[0]] || ''; if (m && m !== mood) { mood = m; if (ENTER[m]) ENTER[m](stage); if (!opening) H.play(m); } else if (!opening) H.play('turn'); }

  /* ---------- 選擇：從手指按下的地方化開 ---------- */
  let px = null; addEventListener('pointerdown', e => { px = { x: e.clientX, y: e.clientY, t: performance.now() }; }, { capture: true, passive: true });
  function pick(el) {
    H.play('pick'); if (!el || M.calm()) return; const r = el.getBoundingClientRect(), a = app().getBoundingClientRect(), b = document.createElement('div'), i = document.createElement('i'), hit = px && performance.now() - px.t < 1500, x = hit ? px.x - r.left : 20, y = hit ? px.y - r.top : r.height / 2, d = 2 * Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
    b.className = 'inkfx'; b.setAttribute('aria-hidden', 'true'); Object.assign(b.style, { left: r.left - a.left + 'px', top: r.top - a.top + 'px', width: r.width + 'px', height: r.height + 'px' }); Object.assign(i.style, { left: x - d / 2 + 'px', top: y - d / 2 + 'px', width: d + 'px', height: d + 'px' }); b.append(i); app().append(b);
    M.over(M.an(i, [{ transform: 'scale(.05)', opacity: .5 }, { transform: 'scale(1)', opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'both' })).then(() => b.remove());
  }

  /* ---------- 揭曉：兩個人的選擇一起亮起來 ---------- */
  function reveal(root, who, live) {
    if (who.length < 2) return;
    setTimeout(() => { if (!live()) return; H.play('together'); if (!M.calm()) root.querySelectorAll('.choice.won').forEach(sweep); }, M.calm() ? 0 : 720);
  }
  function sweep(el) { const i = document.createElement('i'); i.className = 'sweepfx'; el.append(i); M.over(M.an(i, [{ transform: 'translateX(-100%)' }, { transform: 'translateX(100%)' }], { duration: 700, delay: 160, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'both' })).then(() => i.remove()); }

  /* ---------- 一次性的光點，從一個東西往外散開 ---------- */
  function burst(el, color, n = 14) {
    if (!el || M.calm()) return; const r = el.getBoundingClientRect(), a = app().getBoundingClientRect(), b = document.createElement('div'); b.className = 'burstfx'; b.setAttribute('aria-hidden', 'true'); b.style.left = r.left - a.left + r.width / 2 + 'px'; b.style.top = r.top - a.top + r.height / 2 + 'px'; b.style.color = getComputedStyle(el).getPropertyValue('--ac') && color === 'var(--ac)' ? getComputedStyle(el).getPropertyValue('--ac') : color; app().append(b);
    let end; for (let k = 0; k < n; k++) { const i = document.createElement('i'), q = 6.283 * k / n + rnd(-.2, .2), d = rnd(34, 78), z = rnd(3, 6); i.style.width = i.style.height = z + 'px'; b.append(i); end = M.an(i, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(q) * d}px,${Math.sin(q) * d}px) scale(.2)`, opacity: 0 }], { duration: rnd(620, 900), fill: 'both' }); }
    setTimeout(() => b.remove(), 950); void end;
  }

  /* ---------- 倒數：最後 10 秒提醒一次，最後 5 秒每秒一下心跳 ---------- */
  let sec = -1;
  function clock(n, el) { if (n === sec) return; const was = sec; sec = n; if (n > 10 || n < 0) return; if (n === 10 || (was > 10 && n > 5)) H.play('warn'); else if (n > 0 && n <= 5) { H.play('last'); glow('dark soft', [{ opacity: 0 }, { opacity: 1, offset: .18 }, { opacity: 0 }], { duration: 850 }); } M.an(el, [{ transform: 'scale(1.28)' }, { transform: 'none' }], { duration: 420 }); }

  /* ---------- 結局：標題從光裡浮出來，微粒加快一陣子 ---------- */
  /* 標題可能還在畫面下方，等讀到那裡才播。畫面可能重畫，所以每次重新找；離開故事就停 */
  let wait = 0;
  function ending(find) {
    clearInterval(wait); const look = () => { const h = find(), a = app().getBoundingClientRect(), r = h && h.getBoundingClientRect(); if (!h) return clearInterval(wait); if (r.bottom < a.bottom && r.top > a.top) { clearInterval(wait); finale(h); } }; wait = setInterval(look, 200); look();
  }
  function finale(h) { H.play('end'); boost = performance.now() + 2600; glow('warm', [{ opacity: 0 }, { opacity: .9, offset: .4 }, { opacity: 0 }], { duration: 2200, easing: 'ease-in-out' }); M.an(h, [{ filter: 'blur(9px)', textShadow: '0 0 34px rgba(255,240,214,.95)' }, { filter: 'blur(0)', textShadow: '0 0 0 rgba(255,240,214,0)' }], { duration: 1700, delay: 420, easing: 'ease-out' }); }

  /* 往下讀時背景慢慢往上退，有一點前後距離 */
  function depth(view, stage) { if (!stage) return; stage.style.translate = M.calm() ? '' : `0 ${-Math.min(36, view.scrollTop * .14)}px`; }
  const reset = () => { mood = ''; sec = -1; clearInterval(wait); H.stop(); const s = document.getElementById('stage'); if (s) s.style.translate = ''; };
  return { scene, turn, pick, reveal, burst, sweep, clock, ending, depth, reset, kindOf, debug: () => ({ kind, n: ps.length, running: !!raf, mood }) };
})();
