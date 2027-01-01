/* =====================================================================
 * 動效。全 App 只用這裡的節奏、曲線與三個視覺語彙：
 *   入口（gate）：只用在開始玩劇本，進入鏡子（js/mirror.js）；圖片讀不到時是一個拱門從一條光打開
 *   光環（ring）：狀態與連結，例如配對、權限、誰在發言
 *   星點（spark）：人格資料有新增或更新
 * 原則：回饋要短；離開比進來快；常用操作只給最小的回饋；不用無限循環的裝飾（故事場景的微粒除外，見 js/feel.js），
 * 只有「正在思考、正在輸入」這種真實進行中的狀態才會持續動。
 * 任何動畫都能點一下略過，也不會擋住操作。裝置要求減少動態時直接到最後的樣子，只有個人卡片換人改用淡出。
 * ===================================================================== */
window.MEEROR_MOTION = (function () {
  const T = { press: 100, state: 200, enter: 320, exit: 200, hero: 440 };
  /* 有阻尼的彈簧，換算成 CSS linear()；瀏覽器不支援時改用相近的曲線 */
  function spring(damping, response) {
    const w = 2 * Math.PI / response, wd = w * Math.sqrt(1 - damping * damping), end = Math.log(400) / (damping * w), pts = [];
    for (let i = 0; i <= 36; i++) { const t = end * i / 36; pts.push(i === 36 ? 1 : +(1 - Math.exp(-damping * w * t) * (Math.cos(wd * t) + damping * w / wd * Math.sin(wd * t))).toFixed(4)); }
    return { easing: CSS.supports('transition-timing-function', 'linear(0,1)') ? `linear(${pts.join(',')})` : 'cubic-bezier(.2,.9,.25,1)', duration: Math.round(end * 1000) };
  }
  const E = { out: 'cubic-bezier(.05,.7,.1,1)', std: 'cubic-bezier(.2,0,0,1)', in: 'cubic-bezier(.3,0,.8,.15)' }, SP = { soft: spring(.9, .38), pop: spring(.72, .34) };
  document.documentElement.style.setProperty('--spring', SP.soft.easing); document.documentElement.style.setProperty('--spring-t', SP.soft.duration + 'ms');

  /* 手機要求減少動態，或使用者在設定關閉動態效果，兩者效果相同 */
  let still = false; try { still = localStorage.getItem('meeror.motion') === '0'; } catch (e) {}
  const mark = () => document.documentElement.classList.toggle('still', still), sysCalm = () => matchMedia('(prefers-reduced-motion:reduce)').matches; mark();
  const calm = () => still || sysCalm(), setOn = v => { still = !v; try { localStorage.setItem('meeror.motion', v ? '1' : '0'); } catch (e) {} mark(); };
  const skips = new Set();
  /* skip：一段演出的一部分，點一下就直接跳到最後 */
  function an(el, frames, o = {}) {
    if (!el || calm()) return null;
    const a = el.animate(frames, { duration: T.enter, easing: E.out, fill: 'backwards', ...o }); if (o.skip) { skips.add(a); a.finished.catch(() => {}).then(() => skips.delete(a)); } return a;
  }
  let skipAt = -1e4; const skipped = () => performance.now() - skipAt < 600;
  addEventListener('pointerdown', () => { if (skips.size) skipAt = performance.now(); skips.forEach(a => { try { a.finish(); } catch (e) {} }); skips.clear(); }, { capture: true, passive: true });
  /* 可以用點擊提早結束的等待 */
  const wait = ms => new Promise(r => { const done = () => { clearTimeout(t); removeEventListener('pointerdown', done, true); r(); }, t = setTimeout(done, ms); addEventListener('pointerdown', done, true); });
  const over = a => a ? a.finished.catch(() => {}) : Promise.resolve();
  const stagger = (els, o = {}) => [...els].forEach((el, i) => an(el, [{ opacity: 0, transform: `translateY(${o.y || 10}px)` }, { opacity: 1, transform: 'none' }], { duration: o.duration || T.enter, delay: (o.delay || 0) + Math.min(i, o.max || 8) * (o.step || 40), skip: true }));

  /* ---------- 分頁與切換：選取的底色或底線滑到新的位置 ---------- */
  const GROUPS = '.tabs,.seg,.modebar';
  /* 劇本庫分頁的光條：移到一半時拉長三成五再收回。點分頁和左右滑（js/swipe.js）用同一個算法。
     dx 是兩個分頁的距離，w0、w1 是寬度，q 是 0 到 1 的進度；s 是相對 base 的縮放 */
  const beam = (dx, w0, w1, q, base) => { const w = w0 + (w1 - w0) * q, more = w * .35 * (1 - Math.abs(2 * q - 1)); return { x: dx * q - more / 2, s: (w + more) / base }; };
  const off = g => { const l = g.querySelector('.tl'); return g.scrollLeft + (l ? l.scrollLeft : 0); };   // 劇本庫的分頁在 .tl 裡捲動
  const capture = root => [...root.querySelectorAll(GROUPS)].map(g => { const on = g.querySelector('.on'); if (!on) return null; const a = g.getBoundingClientRect(), b = on.getBoundingClientRect(); return { n: g.children.length, x: b.left - a.left + off(g), w: b.width }; });
  function slide(root, was) {
    if (calm() || !was) return;
    [...root.querySelectorAll(GROUPS)].forEach((g, i) => {
      const o = was[i], on = g.querySelector('.on'); if (!o || !on || o.n !== g.children.length) return;
      const a = g.getBoundingClientRect(), b = on.getBoundingClientRect(), x = b.left - a.left + off(g); if (Math.abs(x - o.x) < 2 || !b.width) return;
      const cs = getComputedStyle(on), t = { ...SP.soft, fill: 'none' }, from = `translateX(${o.x - x}px) scaleX(${o.w / b.width})`;
      if (g.closest('.libtabs')) { on.animate([0, .5, 1].map(q => { const m = beam(x - o.x, o.w, b.width, q, b.width); return { transform: `translateX(${o.x - x + m.x}px) scaleX(${m.s})`, transformOrigin: '25% 50%' }; }), { ...t, pseudoElement: '::after' }); return; }
      if (cs.backgroundColor === 'rgba(0, 0, 0, 0)') { on.animate([{ transform: from, transformOrigin: '0 50%' }, { transform: 'none', transformOrigin: '0 50%' }], { ...t, pseudoElement: '::after' }); return; }
      if ([...g.children].some(x => x !== on && getComputedStyle(x).backgroundColor !== 'rgba(0, 0, 0, 0)')) return;   // 每個選項各有底色時不滑動，免得穿過別人
      const m = document.createElement('i'); m.className = 'thumb'; m.setAttribute('aria-hidden', 'true');
      Object.assign(m.style, { left: x + 'px', top: b.top - a.top + 'px', width: b.width + 'px', height: b.height + 'px', background: cs.backgroundColor, boxShadow: cs.boxShadow, borderRadius: cs.borderRadius }); g.classList.add('sliding'); g.append(m);
      m.animate([{ transform: from, transformOrigin: '0 50%' }, { transform: 'none', transformOrigin: '0 50%' }], t).finished.catch(() => {}).then(() => { m.remove(); g.classList.remove('sliding'); });
    });
  }

  /* ---------- 換頁：進到更深的一層往左推進，返回往右；同層分頁只淡入 ---------- */
  const DEPTH = { home: 0, persona: 0, match: 0, scripts: 0, chat: 0, chatroom: 1, rooms: 1, pmatch: 1, studio: 1, reviews: 2, waiting: 2, derive: 2, create: 2, edit: 3, reader: 3, summary: 3, mcard: 4 };
  function page(view, from, to) {
    if (beatEnd && to !== 'room' && to !== 'aistory') beatEnd(0); if (own || to === 'room' || to === 'intro' || from === null) return; if (from === 'room' || from === 'aistory') return leave(to === 'summary'); const a = DEPTH[from], b = DEPTH[to], d = a == null || b == null ? 0 : Math.sign(b - a);
    an(view, [{ opacity: 0, transform: d ? `translateX(${d * 28}px)` : 'none' }, { opacity: 1, transform: 'none' }], d ? { duration: 300 } : { duration: 160, easing: 'linear' });
  }

  /* ---------- 底部面板：滑入、滑出、可以往下拖著關 ---------- */
  function sheetIn(box) { an(box.querySelector('.scrim'), [{ opacity: 0 }, { opacity: 1 }], { duration: T.state, easing: 'linear' }); an(box.querySelector('.panel'), [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 380 }); }
  function sheetOut(box, from, done) {
    const p = box.querySelector('.panel'); if (!p || calm()) return done(); box.classList.add('out');
    an(box.querySelector('.scrim'), [{ opacity: 1 }, { opacity: 0 }], { duration: T.exit, easing: 'linear', fill: 'both' });
    over(an(p, [{ transform: `translateY(${from || 0}px)` }, { transform: 'translateY(100%)' }], { duration: T.exit, easing: from ? 'cubic-bezier(.2,.4,.6,1)' : E.in, fill: 'both' })).then(done);
  }
  let drag = null;
  addEventListener('pointerdown', e => { const g = e.target.closest('#sheet .grab'); if (!g || e.button) return; const p = g.closest('.panel'); drag = { p, y: e.clientY, d: 0, v: 0, t: e.timeStamp, id: e.pointerId }; try { g.setPointerCapture(e.pointerId); } catch (x) {} });
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return; const d = Math.max(0, e.clientY - drag.y), dt = Math.max(1, e.timeStamp - drag.t); drag.v = .6 * (d - drag.d) / dt + .4 * drag.v; drag.d = d; drag.t = e.timeStamp;
    drag.p.style.transform = `translateY(${d}px)`; const s = drag.p.parentNode.querySelector('.scrim'); if (s) s.style.opacity = 1 - Math.min(1, d / drag.p.offsetHeight) * .8;
  });
  const drop = close => { if (!drag) return; const { p, d, v } = drag, s = p.parentNode.querySelector('.scrim'); drag = null; p.style.transform = ''; if (s) s.style.opacity = ''; if (close && (d > 110 || v > .55)) return api.onDragClose(d); if (d) an(p, [{ transform: `translateY(${d}px)` }, { transform: 'none' }], SP.soft); };
  addEventListener('pointerup', () => drop(true)); addEventListener('pointercancel', () => drop(false));

  /* ---------- 封面延展：點下去的那張圖移到新的位置，其他內容再補上 ---------- */
  const rectIn = (el, app) => { const a = app.getBoundingClientRect(), b = el.getBoundingClientRect(); return { left: b.left - a.left + 'px', top: b.top - a.top + 'px', width: b.width + 'px', height: b.height + 'px' }; };
  function morph(src, dest, rest) {
    if (!src || !dest || calm()) return; const app = document.getElementById('app'), a = src.rect, r = getComputedStyle(dest).borderRadius;
    const g = document.createElement('div'); g.className = 'fxghost'; g.setAttribute('aria-hidden', 'true'); const im = new Image(); im.src = src.url; g.append(im); app.append(g); dest.style.opacity = 0;
    const b = src.to || rectIn(dest, app); Object.assign(g.style, b);
    const m = an(g, [{ ...a, borderRadius: src.radius }, { ...b, borderRadius: r }], { duration: T.hero, skip: true }); if (rest) stagger(rest, { delay: 50, step: 28, max: 7, y: 14 });
    const sh = document.createElement('i'); g.append(sh); an(sh, [{ opacity: 0 }, { opacity: 1 }], { duration: T.hero, easing: 'linear' });
    over(m).then(() => { dest.style.opacity = ''; g.remove(); });
  }
  const pick = el => { const im = el && (el.matches('img') ? el : el.querySelector('img')); return im && im.src ? { url: im.src, rect: rectIn(im, document.getElementById('app')), radius: getComputedStyle(im.parentNode).borderRadius } : null; };

  /* ---------- 個人卡片：略過往左離開、喜歡往右離開，反悔從原本的方向回來 ----------
   * 畫面先換成下一個內容，動的是疊在上面的複本，所以不擋操作也不影響捲動。減少動態效果時改成淡出、淡入。 */
  const DECK = 300, far = d => `translateX(${d * 112}%) rotate(${d * 4}deg)`;
  function lift(view, el) {
    const v = view.getBoundingClientRect(), r = el.getBoundingClientRect(), g = el.cloneNode(true); g.classList.add('pghost');
    const cv = el.querySelectorAll('canvas'); g.querySelectorAll('canvas').forEach((c, i) => { if (cv[i].width) c.getContext('2d').drawImage(cv[i], 0, 0); });   // 複製時畫布是空的，把鏡框補上
    Object.assign(g.style, { left: r.left - v.left + 'px', top: r.top - v.top + 'px', width: r.width + 'px', height: r.height + 'px', transformOrigin: `50% ${v.top - r.top + v.height / 2}px` }); return g;
  }
  function deckBox(view, one) {
    view.querySelectorAll('.pfly').forEach(x => x.remove()); const b = document.createElement('div'); b.className = 'pfly' + (one ? ' mone' : ''); b.setAttribute('aria-hidden', 'true'); b.inert = true;
    Object.assign(b.style, { top: view.scrollTop + 'px', height: view.clientHeight + 'px' }); view.append(b); return b;
  }
  const deckRun = (box, g, frames, o) => over(g.animate(calm() ? frames.map(f => ({ opacity: f.off ? 0 : 1 })) : frames.map(f => ({ transform: f.off ? far(f.off) : 'none' })), { duration: calm() ? 160 : DECK, easing: calm() ? 'linear' : o, fill: 'both' })).then(() => box.remove());
  /* 換內容之前先呼叫 toss 留下複本，換好後執行它回傳的函式。dir：-1 往左、1 往右 */
  function toss(view, el, dir) { const g = lift(view, el), one = !!el.closest('.mone'); return () => { const b = deckBox(view, one); b.append(g); deckRun(b, g, [{}, { off: dir }], 'cubic-bezier(.35,.1,.6,.6)'); }; }
  /* was：換掉之前那張的複本，沒有就留空白；el：回來的那一張 */
  function comeback(view, was, el, dir) { const g = lift(view, el), b = deckBox(view); b.classList.add('back'); if (was) b.append(was); b.append(g); deckRun(b, g, [{ off: dir }, {}], E.out); }

  /* ---------- 入口：封面中央打開一道光，拱門展開，故事的場景在門後 ---------- */
  async function gate(src, enter) {
    if (!src || calm()) return enter();
    const app = document.getElementById('app'), W = app.clientWidth, H = app.clientHeight, n = parseFloat, cx = n(src.rect.left) + n(src.rect.width) / 2, cy = Math.min(H * .62, Math.max(H * .3, n(src.rect.top) + n(src.rect.height) / 2));
    const g = document.createElement('div'); g.className = 'gate'; g.setAttribute('aria-hidden', 'true'); g.innerHTML = '<i class="veil"></i><i class="rim"></i><div class="door"><div class="lay"><img alt=""></div></div>'; const im = g.querySelector('img'); im.src = src.url; app.append(g);
    try { await Promise.race([im.decode(), new Promise(r => setTimeout(r, 250))]); } catch (e) {}
    const h = Math.min(H * .42, 330), w = h * .52, arch = (ww, hh, k = 0) => `inset(${cy - hh / 2 - k}px ${W - cx - ww / 2 - k}px ${H - cy - hh / 2 - k}px ${cx - ww / 2 - k}px round ${W / 2}px ${W / 2}px 0px 0px)`, full = k => `inset(${-k}px ${-k}px ${-k}px ${-k}px round 0px 0px 0px 0px)`;
    const o = { duration: 980, fill: 'both', skip: true, easing: 'linear' }, seq = k => [{ clipPath: arch(0, h * .72, k), easing: E.out }, { clipPath: arch(w, h, k), offset: .4, easing: 'cubic-bezier(.6,0,.1,1)' }, { clipPath: full(k) }];
    an(g.querySelector('.veil'), [{ opacity: 0 }, { opacity: 1, offset: .35 }, { opacity: 1 }], o); an(g.querySelector('.rim'), seq(1.5), o);
    an(im, [{ transform: 'scale(1.16)' }, { transform: 'scale(1.06)' }], { ...o, easing: E.std });
    await over(an(g.querySelector('.door'), seq(0), o));
    try { await enter(); } finally { over(an(g, [{ opacity: 1 }, { opacity: 0 }], { duration: 360, easing: 'linear', fill: 'both' })).then(() => g.remove()); }
  }
  /* 新的一輪：敘事一段一段出現，最後才是選項 */
  /* 文字出現時點一下就顯示全文。還沒出現的選項這段時間按不到；前兩次附一行提示 */
  let beatT = 0, beatEnd = null;
  function beat(root, slow, q = {}) {
    const l = root.querySelectorAll(q.lines || '.story .line'), c = root.querySelectorAll(q.acts || '.finale>*,.choices>.choice'), step = slow ? 460 : 340, n = Math.min(l.length, 5); if (beatEnd) beatEnd(0);
    stagger(l, { duration: 640, step, max: 5, y: 8, delay: 120 }); stagger(c, { duration: 360, step: 60, delay: 200 + n * step, y: 8 });
    const k = root.querySelector('#r-clock'); if (k) an(k, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 320 + n * step, easing: 'linear', skip: true });
    if (calm() || !l.length) return; root.classList.add('beating'); let tip = null, seen = 2; try { seen = +localStorage.getItem('meeror.skiptip') || 0; } catch (e) {}
    if (n > 1 && seen < 2) { tip = document.createElement('p'); tip.className = 'beathint'; tip.textContent = '點一下，直接顯示全文'; document.getElementById('app').append(tip); an(tip, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 500, easing: 'linear' }); try { localStorage.setItem('meeror.skiptip', seen + 1); } catch (e) {} }
    const tap = () => end(350), end = ms => { clearTimeout(beatT); removeEventListener('pointerdown', tap, true); beatEnd = null; if (tip) tip.remove(); if (ms) beatT = setTimeout(() => root.classList.remove('beating'), ms); else root.classList.remove('beating'); };
    beatEnd = end; addEventListener('pointerdown', tap, true); beatT = setTimeout(() => end(0), 380 + n * step);
  }
  /* 按鍵擴大成整個畫面，新的一頁再淡入；返回時整頁縮回按鍵。動畫時蓋住畫面，連點也只會執行一次。
   * change 負責換頁，換完後 back 才去找按鍵，因為返回時按鍵所在的頁面是新畫出來的 */
  let growing = false, own = false;
  const shape = (r, w, h, rad) => `inset(${r.y}px ${w - r.x - r.w}px ${h - r.y - r.h}px ${r.x}px round ${rad})`, spot = (el, app) => { const a = app.getBoundingClientRect(), b = el.getBoundingClientRect(); return { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height }; };
  const rim = r => ({ x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2 });   // 邊緣一圈亮線
  const growBox = app => { const g = document.createElement('div'); g.className = 'growfx'; g.setAttribute('aria-hidden', 'true'); g.innerHTML = '<i class="edge"></i><div class="fill"></div>'; app.append(g); return g; };
  const swapPage = change => { own = true; try { change(); } finally { own = false; } };
  async function grow(el, change) {
    if (growing) return; if (!el || calm()) return change(); growing = true; const app = document.getElementById('app'), W = app.clientWidth, H = app.clientHeight, r = spot(el, app), rad = getComputedStyle(el).borderRadius, g = growBox(app), k = el.cloneNode(true);
    k.removeAttribute('data-a'); k.tabIndex = -1; Object.assign(k.style, { position: 'absolute', left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px', margin: 0 }); g.querySelector('.fill').append(k);
    try {
      const o = { duration: 320, easing: 'cubic-bezier(.45,0,.1,1)', fill: 'both' }, f = [{ clipPath: shape(r, W, H, rad) }, { clipPath: shape({ x: 0, y: 0, w: W, h: H }, W, H, '0px') }];
      an(k, [{ opacity: 1 }, { opacity: 0 }], { duration: 130, easing: 'linear', fill: 'both' }); an(g.querySelector('.edge'), [{ clipPath: shape(rim(r), W, H, rad) }, { clipPath: shape(rim({ x: 0, y: 0, w: W, h: H }), W, H, '0px') }], o); await over(an(g.querySelector('.fill'), f.map((x, i) => ({ ...x, backgroundColor: i ? '#0e0f12' : '#2a2b30' })), o)); swapPage(change);
      await over(an(g, [{ opacity: 1 }, { opacity: 0 }], { duration: 130, easing: 'linear', fill: 'both' }));
    } finally { g.remove(); growing = false; }
  }
  async function shrink(view, back, change) {
    if (growing) return; if (calm()) return change(); growing = true; const app = document.getElementById('app'), W = app.clientWidth, H = app.clientHeight, g = growBox(app), k = view.cloneNode(true), p = spot(view, app), top = view.scrollTop;
    k.removeAttribute('id'); k.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); k.inert = true; k.className = 'page'; Object.assign(k.style, { top: p.y - top + 'px', width: p.w + 'px' }); g.querySelector('.fill').append(k);
    try {
      swapPage(change); const el = back(); if (!el) return; const r = spot(el, app), o = { duration: 300, easing: 'cubic-bezier(.4,0,.15,1)', fill: 'both' }, f = [{ clipPath: shape({ x: 0, y: 0, w: W, h: H }, W, H, '0px') }, { clipPath: shape(r, W, H, getComputedStyle(el).borderRadius) }];
      an(k, [{ opacity: 1 }, { opacity: 0 }], { duration: 170, easing: 'linear', fill: 'both' }); an(g.querySelector('.edge'), [{ clipPath: shape(rim({ x: 0, y: 0, w: W, h: H }), W, H, '0px') }, { clipPath: shape(rim(r), W, H, getComputedStyle(el).borderRadius) }], o); await over(an(g.querySelector('.fill'), f.map((x, i) => ({ ...x, backgroundColor: i ? '#2a2b30' : '#0e0f12' })), o));
      await over(an(g, [{ opacity: 1 }, { opacity: 0 }], { duration: 90, easing: 'linear', fill: 'both' }));
    } finally { g.remove(); growing = false; }
  }
  /* 離開故事：畫面從黑裡亮起來，比進來快；到結算時慢一點，像片尾 */
  function leave(long) { if (calm()) return; const i = document.createElement('i'); i.className = 'veilfx night'; i.setAttribute('aria-hidden', 'true'); document.getElementById('app').append(i); over(an(i, [{ opacity: 1 }, { opacity: 0 }], { duration: long ? 900 : 380, easing: 'ease-out', fill: 'both' })).then(() => i.remove()); }

  /* ---------- 光環 ---------- */
  function ring(el, kind) {
    if (!el || calm()) return; const r = el.getBoundingClientRect(), app = document.getElementById('app'), a = app.getBoundingClientRect(), i = document.createElement('i'), s = Math.max(28, Math.min(r.width, r.height)); i.className = 'ring ' + (kind || '');
    Object.assign(i.style, { left: r.left - a.left + r.width / 2 - s / 2 + 'px', top: r.top - a.top + r.height / 2 - s / 2 + 'px', width: s + 'px', height: s + 'px' }); app.append(i);
    const k = kind === 'twin' ? [{ transform: 'scale(1.9)', opacity: 0 }, { transform: 'scale(1.05)', opacity: .9, offset: .7 }, { transform: 'scale(1)', opacity: 0 }] : kind === 'private' ? [{ transform: 'scale(1.35)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .45 }, { transform: 'scale(1)', opacity: 0 }] : [{ transform: 'scale(.8)', opacity: .9 }, { transform: 'scale(1.9)', opacity: 0 }];
    over(an(i, k, { duration: 520, easing: E.out })).then(() => i.remove());
  }
  /* 發言權交接：光環先拉長到兩個人，再收到接手的那一個 */
  function handoff(el, x0, w0) {
    const x1 = el.offsetLeft, w1 = el.offsetWidth; if (x0 === x1 && w0 === w1) return; const l = Math.min(x0, x1), r = Math.max(x0 + w0, x1 + w1);
    an(el, [{ left: x0 + 'px', width: w0 + 'px', easing: 'cubic-bezier(.4,0,.7,.4)' }, { left: l + 'px', width: r - l + 'px', offset: .42, easing: E.out }, { left: x1 + 'px', width: w1 + 'px' }], { duration: 420, easing: 'linear' });
  }

  /* ---------- 訊息：新的一則從輸入框的方向彈上來，前面的跟著往上讓 ---------- */
  function bubble(list, el, pos, mine, at0 = 0) {
    if (!el || calm()) return; const go = (x, f, o) => { const a = an(x, f, o); if (a && at0) a.currentTime = at0; }; const at = [...list.children].indexOf(el); [...list.children].slice(0, at).forEach((x, i) => { const d = pos && pos[i] != null ? pos[i] - x.getBoundingClientRect().top : 0; if (i > at - 15 && Math.abs(d) > 1 && Math.abs(d) < 400) go(x, [{ transform: `translateY(${d}px)` }, { transform: 'none' }], SP.soft); });
    go(el, [{ transform: `translateY(${mine ? 26 : 10}px) scale(${mine ? .86 : .94})`, transformOrigin: mine ? '100% 100%' : '0 100%' }, { transform: 'none', transformOrigin: mine ? '100% 100%' : '0 100%' }], mine ? SP.pop : SP.soft); go(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: 'linear' });
  }
  const shake = el => an(el, [0, -5, 4, -3, 2, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 280, easing: 'ease-out' });
  const count = (el, a, b, ms) => { if (calm()) { el.textContent = b + '%'; return; } const t0 = performance.now(), f = t => { if (!el.isConnected) return; const k = Math.min(1, Math.max(0, t - t0) / ms); el.textContent = Math.round(a + (b - a) * (1 - (1 - k) ** 3)) + '%'; if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };

  const api = { T, E, SP, calm, sysCalm, setOn, an, wait, over, stagger, capture, beam, slide, page, sheetIn, sheetOut, morph, DECK, lift, toss, comeback, pick, gate, grow, shrink, beat, skipped, ring, handoff, bubble, shake, count, onDragClose: () => {} };
  return api;
})();
