/* =====================================================================
 * 鏡面起霧：卡片像蒙著霧的鏡子，用手指擦亮。
 * 霧是把照片縮到很小再放大（模糊的樣子）加上一層很濃的白，只隱約看得出有人，不用即時模糊，舊手機也順。
 * 擦的時候只是把霧擦掉，下面是原本的卡片；名字、相容度等文字一直在霧的上面。
 * 擦到一定面積、點一下，或等一下（AUTO）都會從手指的位置往外散開。
 * 只畫在畫布上、不讀回畫面，所以照片放在別的網域也可以用。
 * ===================================================================== */
window.MEEROR_FOG = function ({ M, H }) {
  /* AUTO 沒碰時多久自動變清楚、REST 擦到一半停手後多久、OPEN 散開的時間、BRUSH 手指擦的半徑、ENOUGH 擦過多少比例就全部散開 */
  const AUTO = 2400, REST = 1200, OPEN = 720, BRUSH = 38, ENOUGH = .45, GX = 10, GY = 16;
  const FINGER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 12.500V6.200a1.600 1.600 0 0 1 3.200 0V11l4.600 1a2.400 2.400 0 0 1 1.900 2.700l-.6 3.600a3.200 3.200 0 0 1-3.200 2.700h-2.600a3.600 3.600 0 0 1-2.800-1.400l-3.400-4.400a1.500 1.500 0 0 1 2.300-1.900z"/><path d="M4 8.500c-.7-3 1-5.500 3.500-6M17 8.500c.7-3-1-5.500-3.500-6"/></svg>';
  const clamp = v => Math.max(0, Math.min(1, v)), mix = (a, b, t) => a + (b - a) * t;
  const board = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const dot = (() => { let c; return () => { if (c) return c; c = board(BRUSH * 2, BRUSH * 2); const x = c.getContext('2d'), g = x.createRadialGradient(BRUSH, BRUSH, BRUSH * .45, BRUSH, BRUSH, BRUSH); g.addColorStop(0, '#000'); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(0, 0, BRUSH * 2, BRUSH * 2); return c; }; })();

  /* 照片的模糊版。照片和示意插畫都可以；讀不到時回傳 null，霧改用單色 */
  async function blur(pic, w, h) {
    let im = pic;
    if (pic.matches('svg')) { const k = pic.cloneNode(true); k.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); k.setAttribute('width', w); k.setAttribute('height', h); k.removeAttribute('style'); im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(k)); }
    try { await im.decode(); } catch (e) { return null; }
    const k = Math.max(w / im.naturalWidth, h / im.naturalHeight), W = 150, r = W / w, a = board(W, Math.round(h * r)), dw = im.naturalWidth * k * r, dh = im.naturalHeight * k * r; if (!isFinite(k)) return null;
    const small = (c, n) => { const o = board(n, Math.round(n * h / w)), x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, o.width, o.height); return o; };
    a.getContext('2d').drawImage(im, (a.width - dw) / 2, (a.height - dh) / 2, dw, dh); return small(small(a, 20), 80);
  }
  function mist(cv, soft, i) {
    const w = cv.width, h = cv.height, x = cv.getContext('2d'); x.imageSmoothingQuality = 'high';
    if (soft) x.drawImage(soft, 0, 0, w, h); else { x.fillStyle = '#b9c7de'; x.fillRect(0, 0, w, h); }
    x.fillStyle = 'rgba(238,232,252,.87)'; x.fillRect(0, 0, w, h);
    const g = x.createRadialGradient(w / 2, h * .42, w * .2, w / 2, h * .42, h * .7); g.addColorStop(0, 'rgba(255,250,246,.5)'); g.addColorStop(1, 'rgba(190,176,240,.4)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    let r = 7 + i * 31; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;   // 小水珠，位置固定
    for (let k = 0; k < 90; k++) { const a = rnd() * w, b = rnd() * h, s = .6 + rnd() ** 3 * 2.6; x.fillStyle = 'rgba(92,116,164,.22)'; x.beginPath(); x.arc(a, b + .6, s, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(a - s * .25, b - s * .25, s * .6, 0, 7); x.fill(); }
  }
  /* 先蓋上霧。文字要在霧上面，所以放在 .mt-in 前面 */
  function cover(cells) {
    cells.forEach((c, i) => {
      if (c.querySelector('.mfog')) return; const text = c.querySelector('.mt-in'), tile = text.parentNode, pic = tile.querySelector(':scope>svg,:scope>img'), w = tile.offsetWidth, h = tile.offsetHeight; if (!w || !h) return;
      const cv = board(w, h); cv.className = 'mfog'; cv.setAttribute('aria-hidden', 'true'); text.before(cv); mist(cv, null, i);
      if (pic) blur(pic, w, h).then(s => { if (s && cv.isConnected && !cv.dataset.touched) mist(cv, s, i); });
    });
  }
  const bare = root => root.querySelectorAll('.mfog,.mfoghint').forEach(e => e.remove());

  /* 開始可以擦。at：正中間那一張；done：全部清楚之後，參數是有沒有用手指擦過。回傳停止的函式 */
  function wipe(row, cells, at, done) {
    const cv = cells[at].querySelector('.mfog'); if (!cv) { bare(row); return done(), () => {}; }
    const x = cv.getContext('2d'), w = cv.width, h = cv.height, seen = new Set(), born = performance.now(), hint = document.createElement('span'); let down = null, last = null, far = 0, rub = false, over = false, timer = setTimeout(clear, AUTO);
    hint.className = 'mfoghint'; hint.setAttribute('aria-hidden', 'true'); hint.innerHTML = FINGER + '擦亮鏡面'; cv.after(hint); row.classList.add('fogged'); M.an(hint, [{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * w, (e.clientY - r.top) / r.height * h]; };
    function dab(a, b) { x.globalCompositeOperation = 'destination-out'; x.drawImage(dot(), a - BRUSH, b - BRUSH); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const i = Math.floor(a / w * GX) + u, j = Math.floor(b / h * GY) + v; if (i >= 0 && i < GX && j >= 0 && j < GY) seen.add(i + j * GX); } }
    const on = {
      /* 用來略過翻牌的那一下不算擦 */
      pointerdown: e => { if (e.button || !e.isPrimary || e.timeStamp < born || !e.target.closest('.mtop')) return; down = e.pointerId; far = 0; last = pos(e); clearTimeout(timer); hint.remove(); cv.dataset.touched = 1; dab(...last); H.play('tick'); },
      pointermove: e => { if (e.pointerId !== down) return; const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (l.length ? l : [e]).forEach(k => { const [a, b] = pos(k), d = Math.hypot(a - last[0], b - last[1]), n = Math.ceil(d / 9); for (let i = 1; i <= n; i++) dab(mix(last[0], a, i / n), mix(last[1], b, i / n)); far += d; if (far > 24) rub = true; last = [a, b]; }); if (seen.size > GX * GY * ENOUGH) clear(); },
      pointerup: e => { if (e.pointerId !== down) return; down = null; if (far < 8) clear(); else timer = setTimeout(clear, REST); }
    };
    on.pointercancel = on.pointerup; for (const k in on) addEventListener(k, on[k], { passive: true });
    const off = () => { over = true; clearTimeout(timer); hint.remove(); for (const k in on) removeEventListener(k, on[k]); };
    let gone = false; const stop = () => { if (gone) return; gone = true; off(); bare(row); row.classList.remove('fogged'); };
    function clear() {
      if (over) return; off(); cv.dataset.touched = 1; H.play('tap'); const [a, b] = last || [w / 2, h * .4], full = Math.hypot(Math.max(a, w - a), Math.max(b, h - b)) * 1.9, t0 = performance.now();
      cells.forEach((c, i) => { const f = i !== at && c.querySelector('.mfog'); if (f) M.an(f, [{ opacity: 1 }, { opacity: 0 }], { duration: 420, delay: 160, easing: 'ease-out', fill: 'both' }); });
      (function step(t) {
        if (gone) return; const q = clamp((t - t0) / OPEN), r = Math.max(1, full * (1 - (1 - q) ** 2)), g = x.createRadialGradient(a, b, r * .55, a, b, r); g.addColorStop(0, '#000'); g.addColorStop(1, 'transparent');
        x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, 0, w, h); if (q < 1) return requestAnimationFrame(step); stop(); done(rub);
      })(t0);
    }
    return stop;
  }
  return { cover, wipe, bare };
};
