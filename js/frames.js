/* =====================================================================
 * 雕花鏡框：用來區隔卡片。一張卡只用一種，順序是相容度、劇本契合度、推廣，其他符合的寫成名牌下面的小標籤。
 * 顏色之外，花紋和名牌上的字也不同：相容度是銀藍的玫瑰與藤蔓，劇本契合度是紫色的緞帶與寶石，推廣是淡金的扇貝。
 * 使用者要求避免像遺像，所以喜歡我、推薦、探索用開放式：雕花只在左上與右下兩個對角，往外漸漸淡掉，不圍成一圈；顏色提亮，名牌是靠邊的小標籤，不放上方正中央。
 * 精選（.mcell）另外處理，目前仍是整圈的框。
 * 門檻集中在 RULE，暫定。劇本契合度只用畫面上本來就看得到的玩伴分數（S.mates），兩套分數互不影響。
 * 推廣：付費方案還沒決定，目前沒有任何資料會標記。之後後端在使用者資料加上 promoted: true 就會出現，「推廣」兩個字一定會標示。
 * 圖案是立體浮雕：assets/frames/source/carve.py 用程式算好高低起伏，再從左上方打同一盞光，沒有外部素材。
 * 每種一張拼圖（assets/frames，3 倍解析度），這裡依卡片大小拼成一張靜態畫布，花紋的數量剛好排滿一邊，換卡時不用重畫。
 * 疊法：照片往內縮，上面是雕花畫布，再上面是跟著換卡移動的一道淡淡亮光。樣式在 css/frames.css。圖還沒載入或讀不到時，先用單色的金屬邊。
 * ===================================================================== */
window.MEEROR_FRAMES = function ({ S, ic, $ }) {
  const RULE = { fit: 80, script: 85 };
  /* 拼圖裡每一塊的 [x, y, 寬, 高]，由 carve.py 輸出；per 是一格花紋的長度（css px） */
  const CUT = {
    fit: { per: 38, tl: [0, 0, 186, 186], tr: [189, 0, 186, 186], bl: [378, 0, 186, 186], br: [567, 0, 186, 186], crest: [0, 189, 480, 144], l: [483, 189, 72, 114], r: [558, 189, 72, 114], mini: [0, 336, 360, 93], foot: [363, 336, 252, 84], t: [618, 336, 114, 72], b: [0, 432, 114, 72] },
    script: { per: 21, tl: [0, 0, 186, 186], tr: [189, 0, 186, 186], bl: [378, 0, 186, 186], br: [567, 0, 186, 186], crest: [0, 189, 558, 144], mini: [0, 336, 438, 93], foot: [441, 336, 252, 84], t: [0, 432, 63, 72], b: [66, 432, 63, 72], l: [132, 432, 72, 63], r: [207, 432, 72, 63] },
    promo: { per: 25, tl: [0, 0, 186, 186], tr: [189, 0, 186, 186], bl: [378, 0, 186, 186], br: [567, 0, 186, 186], crest: [0, 189, 420, 144], mini: [423, 189, 300, 93], foot: [0, 336, 252, 84], l: [255, 336, 72, 75], r: [330, 336, 72, 75], t: [405, 336, 75, 72], b: [483, 336, 75, 72] }
  };
  const CORNER = 62, OUT = 3, ims = {};
  /* 窄的卡片：框縮細，名牌維持原尺寸，字才看得清楚 */
  const size = w => w < 230 ? { s: .6, mini: true, band: 7.2, r: 6, more: 33 } : { s: .84, mini: false, band: 10, r: 8, more: 49 };
  function load(k, then) {
    const q = ims[k] || (ims[k] = { im: new Image(), wait: [] }); if (q.ok) return then(q.im); q.wait.push(then); if (q.im.src) return;
    q.im.onload = () => { q.ok = true; q.wait.splice(0).forEach(f => f(q.im)); }; q.im.onerror = () => { delete ims[k]; console.warn('鏡框圖片載入失敗，先用單色邊'); }; q.im.src = `assets/frames/${k}.webp`;
  }
  function draw(cv, im, k, w, h) {
    const cut = CUT[k], { s, mini } = size(w), q = Math.min(3, Math.max(2, devicePixelRatio || 1)), W = Math.round(w * q), H = Math.round(h * q), g = cv.getContext('2d'), z = s * q / OUT, c = Math.round(CORNER * s * q);
    cv.width = W; cv.height = H; g.imageSmoothingQuality = 'high';
    const put = (n, x, y, a, b) => g.drawImage(im, ...cut[n], x, y, a, b), wd = (n, u = z) => Math.round(cut[n][2] * u), ht = (n, u = z) => Math.round(cut[n][3] * u);
    const row = (L, f) => { const n = Math.max(1, Math.round((L - 2 * c) / (cut.per * s * q))), at = i => c + Math.round(i * (L - 2 * c) / n); for (let i = 0; i < n; i++) f(at(i), at(i + 1) - at(i)); };
    row(W, (x, l) => { put('t', x, 0, l, ht('t')); put('b', x, H - ht('b'), l, ht('b')); }); row(H, (y, l) => { put('l', 0, y, wd('l'), l); put('r', W - wd('r'), y, wd('r'), l); });
    const top = () => { put('tl', 0, 0, c, c); put('tr', W - c, 0, c, c); }; top(); put('bl', 0, H - c, c, c); put('br', W - c, H - c, c, c);
    put('foot', Math.round((W - wd('foot')) / 2), H - ht('foot'), wd('foot'), ht('foot'));
    const n = mini ? 'mini' : 'crest', u = q / OUT; put(n, Math.round((W - wd(n, u)) / 2), 0, wd(n, u), ht(n, u));
    if (mini) { const m = 12.2 * s * q, r = 9 * s * q; g.save(); g.beginPath(); g.arc(m, m, r, 0, 7); g.closePath(); g.moveTo(W - m + r, m); g.arc(W - m, m, r, 0, 7); g.clip(); top(); g.restore(); }   // 窄卡片上，角上的花和寶石要壓在名牌的渦卷上面
  }

  /* 開放式：先拼左上角與往右、往下的花邊，再拼右下角與往左、往上的，各自沿對角線淡出 */
  function vine(cv, im, k, w, h) {
    const cut = CUT[k], q = Math.min(3, Math.max(2, devicePixelRatio || 1)), W = Math.round(w * q), H = Math.round(h * q), s = w < 230 ? .66 : .8, z = s * q / OUT, c = Math.round(CORNER * s * q), step = cut.per * s * q, g = cv.getContext('2d'), t = document.createElement('canvas'), x = t.getContext('2d'); cv.width = t.width = W; cv.height = t.height = H; x.imageSmoothingQuality = 'high';
    const put = (n, X, Y, a, b) => x.drawImage(im, ...cut[n], Math.round(X), Math.round(Y), Math.ceil(a), Math.ceil(b)), deep = cut.t[3] * z, L = 1 / W, M = 1 / H, e = L * L + M * M;
    [0, 1].forEach(far => {
      x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H);
      for (let p = c; p < W; p += step) put(far ? 'b' : 't', far ? W - p - step : p, far ? H - deep : 0, step, deep);
      for (let p = c; p < H; p += step) put(far ? 'r' : 'l', far ? W - deep : 0, far ? H - p - step : p, deep, step);
      far ? put('br', W - c, H - c, c, c) : put('tl', 0, 0, c, c);
      x.globalCompositeOperation = 'source-atop'; x.fillStyle = k === 'fit' ? 'rgba(176,216,255,.36)' : 'rgba(255,255,255,.26)'; x.fillRect(0, 0, W, H);
      const a = far ? x.createLinearGradient(W, H, W - L / e, H - M / e) : x.createLinearGradient(0, 0, L / e, M / e); a.addColorStop(.34, '#000'); a.addColorStop(.78, 'transparent'); x.globalCompositeOperation = 'destination-in'; x.fillStyle = a; x.fillRect(0, 0, W, H); g.drawImage(t, 0, 0);
    });
  }

  /* ---------- 套到卡片上 ----------
   * 精選、喜歡我的卡片，和推薦（完整卡片）的第一張照片、探索左邊的照片帶 data-fit（相容度），推廣再加 data-promo，每次重畫後補上鏡框。劇本契合度用 data-v 找同一個人的玩伴分數 */
  const NAME = { fit: () => '高相容度', script: d => `劇本契合 ${d.script}%`, promo: () => '推廣' }, ICON = { fit: 'heart', script: 'clap', promo: 'horn' }, WIDE = { fit: 96, script: 122, promo: 76 };
  const read = el => { const m = (S.mates || []).find(x => x.id === el.dataset.v); return { fit: +el.dataset.fit || 0, script: (m && m.score) || 0, promo: !!el.dataset.promo }; };
  const kinds = d => [d.fit >= RULE.fit && 'fit', d.script >= RULE.script && 'script', d.promo && 'promo'].filter(Boolean);
  const tag = (k, d, el) => ic(ICON[k]) + (k === 'script' && el.matches('.mpic') ? `劇本 ${d.script}%` : NAME[k](d)), open = el => !el.closest('.mcell'), node = (cls, html) => { const e = document.createElement('span'); e.className = cls; e.innerHTML = html; return e; };
  /* 進入鏡子時的鏡框：同一種銀藍雕花，上緣半圓、下緣方形，整面一張圖 */
  const mirror = (cv, w, h) => load('arch', im => { const q = Math.min(3, Math.max(2, devicePixelRatio || 1)), g = cv.getContext('2d'); cv.width = Math.round(w * q); cv.height = Math.round(h * q); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, cv.width, cv.height); });
  function carve(el, cv, k, w, h) {
    const id = [w, h, devicePixelRatio].join(); if (cv.dataset.size === id) return; cv.dataset.size = id;
    load(k, im => { if (cv.dataset.size !== id) return; (open(el) ? vine : draw)(cv, im, k, w, h); el.classList.add('carved'); });
  }
  function put(el) {
    const d = read(el), all = kinds(d), w = el.offsetWidth, h = el.offsetHeight; if (!all.length || !w || !h) return; const k = all[0], q = size(w), old = el.querySelector(':scope>.carve');
    el.style.setProperty('--fb', q.band + 'px'); el.style.setProperty('--fr', q.r + 'px'); el.style.setProperty('--fm', q.more + 'px'); if (old) return carve(el, old, k, w, h);
    el.classList.add('framed', 'k-' + k); if (open(el)) el.classList.add('vine'); el.style.setProperty('--fw', WIDE[k] + 'px'); const rim = node('rim', '<i></i>'), cv = document.createElement('canvas'), more = node('kmore', all.slice(1).map(x => `<span>${tag(x, d, el)}</span>`).join('')), st = el.querySelector(':scope>.mstat'); rim.setAttribute('aria-hidden', 'true'); cv.setAttribute('aria-hidden', 'true'); cv.className = 'carve'; carve(el, cv, k, w, h);
    if (st) more.prepend(st); const dim = el.querySelector(':scope>.mdim'); [cv, rim, node('kname', tag(k, d, el)), more].forEach(x => dim ? dim.before(x) : el.append(x));
  }
  const sync = () => document.querySelectorAll('#view [data-fit]').forEach(put);
  addEventListener('resize', () => requestAnimationFrame(sync));
  return { sync, mirror };
};
