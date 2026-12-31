/* =====================================================================
 * 雕花鏡框：用來區隔卡片。一張卡只用一種，順序是相容度、劇本契合度、推廣，其他符合的寫成名牌下面的小標籤。
 * 顏色之外，花紋和名牌上的字也不同：相容度是銀藍的藤蔓與心形，劇本契合度是紫色的緞帶與菱格，推廣是淡金的貝殼。
 * 門檻集中在 RULE，暫定。劇本契合度只用畫面上本來就看得到的玩伴分數（S.mates），兩套分數互不影響。
 * 推廣：付費方案還沒決定，目前沒有任何資料會標記。之後後端在使用者資料加上 promoted: true 就會出現，「推廣」兩個字一定會標示。
 * 圖案全部由這裡的曲線畫出來，沒有外部素材。依卡片大小畫一張圖，花紋的數量剛好排滿一邊。
 * 疊法：最底層是金屬光澤（換卡時跟著移動），照片往內縮，最上面是雕花。樣式在 css/frames.css。
 * ===================================================================== */
window.MEEROR_FRAMES = function ({ S, ic, $ }) {
  const RULE = { fit: 80, script: 85 };
  const TONE = {
    fit: { d: '#33497f', k: '#6f88bd', m: '#a9bde2', l: '#e4edfd', h: '#ffffff', e: '#22386f' },
    script: { d: '#46297f', k: '#7f5fc6', m: '#b69bee', l: '#eee4ff', h: '#ffffff', e: '#40238a' },
    promo: { d: '#6f5520', k: '#b3945a', m: '#dcc48a', l: '#fbf0cf', h: '#fffdf5', e: '#5b4312' }
  };
  const BAND = 12, f = n => +n.toFixed(2), P = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  /* 粗細會變的曲線：沿著中心線往兩側長出寬度 */
  function ribbon(pts, wide) {
    const L = [], R = [], n = pts.length;
    pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], q = Math.hypot(dx, dy) || 1, w = wide(i / (n - 1)) / 2; L.push([p[0] - dy / q * w, p[1] + dx / q * w]); R.unshift([p[0] + dy / q * w, p[1] - dx / q * w]); });
    return 'M' + L.concat(R).map(p => p.map(f).join(' ')).join('L') + 'Z';
  }
  /* 渦卷：從外往內捲，尾端一顆圓珠 */
  function scroll(x, y, r, a0, turns, dir, w) {
    const pts = []; for (let i = 0; i <= 34; i++) { const t = i / 34, [u, v] = P(r * (1 - .8 * t ** .8), a0 + dir * turns * 2 * Math.PI * t); pts.push([x + u, y + v]); }
    const e = pts[34]; return ribbon(pts, t => w * (1 - .55 * t)) + ball(e[0], e[1], w * .62);
  }
  const ball = (x, y, r) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
  /* 葉子：從 (x,y) 往 a 的方向長 len，bend 讓葉尖彎 */
  function leaf(x, y, a, len, wd, bend = 0) {
    const c = Math.cos(a), s = Math.sin(a), q = (u, v) => `${f(x + u * c - v * s)} ${f(y + u * s + v * c)}`;
    return `M${q(0, 0)}C${q(len * .15, wd * .75)} ${q(len * .6, wd * .7 + bend * .5)} ${q(len, bend)}C${q(len * .6, -wd * .55 + bend * .4)} ${q(len * .2, -wd * .75)} ${q(0, 0)}Z`;
  }
  const vein = (x, y, a, len, bend = 0) => { const c = Math.cos(a), s = Math.sin(a), q = (u, v) => `${f(x + u * c - v * s)} ${f(y + u * s + v * c)}`; return `M${q(len * .12, 0)}Q${q(len * .5, bend * .2)} ${q(len * .82, bend * .75)}`; };
  const heart = (x, y, r) => `M${f(x)} ${f(y + r)}C${f(x - r * 1.7)} ${f(y - r * .1)} ${f(x - r * .9)} ${f(y - r * 1.25)} ${f(x)} ${f(y - r * .4)}C${f(x + r * .9)} ${f(y - r * 1.25)} ${f(x + r * 1.7)} ${f(y - r * .1)} ${f(x)} ${f(y + r)}Z`;
  const gem = (x, y, a, b) => `M${f(x - a)} ${f(y)}L${f(x)} ${f(y - b)}L${f(x + a)} ${f(y)}L${f(x)} ${f(y + b)}Z`;
  /* 雕刻的立體感：下面一層暗影、中間金屬、上面一道亮邊 */
  const carve = (d, sc, lines = '') => `<path d="${d}" fill="#0b1030" opacity=".5" transform="translate(${.8 * sc} ${1 * sc})"/><path d="${d}" fill="url(#g)" stroke="url(#s)" stroke-width="${.7 * sc}" stroke-linejoin="round"/>${lines && `<path d="${lines}" fill="none" stroke="var(--d)" stroke-opacity=".55" stroke-width="${.7 * sc}" stroke-linecap="round"/>`}`;

  /* 一邊的花紋。u 沿著邊，v 是離外緣的距離 */
  function edge(kind, len, b, sc) {
    let d = '', lines = '', holes = ''; const mid = b * .5, A = b * .24;
    if (kind === 'fit') {   // 起伏的藤蔓，兩側長葉子，中間夾小花苞
      const n = Math.max(2, Math.round(len / (b * 3))), c = len / n, pts = []; for (let i = 0; i <= n * 12; i++) pts.push([i / 12 * c, mid + A * Math.sin(i / 12 * 2 * Math.PI)]); d += ribbon(pts, () => b * .13);
      for (let i = 0; i < n; i++) for (const k of [0, 1]) { const x = (i + .25 + k * .5) * c, y = mid + (k ? -A : A), up = k ? 1 : -1; d += leaf(x - c * .04, y, up * .55, b * .66, b * .28, up * b * .1) + leaf(x - c * .02, y, Math.PI - up * .7, b * .5, b * .24, -up * b * .06); lines += vein(x - c * .04, y, up * .55, b * .66, up * b * .1); d += ball(x + c * .19, mid + up * A * 1.1, b * .1); }
    } else if (kind === 'script') {   // 兩條緞帶交織，孔裡是菱形
      const n = Math.max(2, Math.round(len / (b * 1.75))), c = len / n; for (const g of [1, -1]) { const pts = []; for (let i = 0; i <= n * 12; i++) pts.push([i / 12 * c, mid + g * b * .27 * Math.sin(i / 12 * Math.PI)]); d += ribbon(pts, () => b * .15); }
      for (let i = 0; i < n; i++) { d += gem((i + .5) * c, mid, b * .24, b * .12); d += ball(i * c + (i ? 0 : c * n), mid - b * .3, b * .07) + ball(i * c + (i ? 0 : c * n), mid + b * .3, b * .07); }
    } else {   // 一格一格的貝殼，條紋從底部放射
      const n = Math.max(3, Math.round(len / (b * 1.5))), c = len / n;
      for (let i = 0; i < n; i++) { const x = (i + .5) * c, y0 = b * .8, r = b * .62; d += `M${f(x - c * .1)} ${f(y0)}L${f(x - c * .4)} ${f(b * .5)}`; for (let k = 0; k < 5; k++) { const a0 = Math.PI * (1.08 + k * .168), a1 = Math.PI * (1.08 + (k + 1) * .168), [p, q] = P(1, a0), [p2, q2] = P(1, a1), [m1, m2] = P(1.18, (a0 + a1) / 2); if (!k) d += `L${f(x + p * c * .42)} ${f(y0 + q * r)}`; d += `Q${f(x + m1 * c * .42)} ${f(y0 + m2 * r)} ${f(x + p2 * c * .42)} ${f(y0 + q2 * r)}`; lines += `M${f(x)} ${f(y0 - r * .12)}L${f(x + p * c * .34)} ${f(y0 + q * r * .85)}`; } d += `L${f(x + c * .1)} ${f(y0)}Z`; d += ball(i * c, b * .66, b * .11); }
    }
    /* 內緣的花邊，稍微蓋到照片邊緣，中間鏤空看得到照片 */
    const n = Math.max(4, Math.round(len / (11 * sc))), c = len / n, t = 4.8 * sc; let lace = `M0 ${f(b - .6)}`;
    for (let i = 0; i < n; i++) { const x = i * c, y = b - .2;
        lace += kind === 'fit' ? `L${f(x)} ${f(y)}C${f(x + c * .02)} ${f(y + t * 1.3)} ${f(x + c * .98)} ${f(y + t * 1.3)} ${f(x + c)} ${f(y)}` : kind === 'script' ? `L${f(x)} ${f(y)}Q${f(x + c * .12)} ${f(y + t * .75)} ${f(x + c * .5)} ${f(y + t * 1.25)}Q${f(x + c * .88)} ${f(y + t * .75)} ${f(x + c)} ${f(y)}` : `L${f(x)} ${f(y)}C${f(x)} ${f(y + t)} ${f(x + c * .34)} ${f(y + t * .9)} ${f(x + c * .34)} ${f(y + t * .45)}C${f(x + c * .36)} ${f(y + t * 1.4)} ${f(x + c * .64)} ${f(y + t * 1.4)} ${f(x + c * .66)} ${f(y + t * .45)}C${f(x + c * .66)} ${f(y + t * .9)} ${f(x + c)} ${f(y + t)} ${f(x + c)} ${f(y)}`;
        holes += ball(x + c / 2, y + t * .46, t * (kind === 'promo' ? .2 : .25)); }
    lace += `L${f(len)} ${f(b - .6)}Z`;
    return `<path d="${lace}${holes}" fill="#0b1030" opacity=".35" transform="translate(0 ${1.1 * sc})" fill-rule="evenodd"/><path d="${lace}${holes}" fill="url(#g)" fill-rule="evenodd" stroke="var(--d)" stroke-opacity=".5" stroke-width="${.5 * sc}"/>${carve(d, sc, lines)}`;
  }
  /* 左上角的雕花，沿著 45 度對稱；其他三個角翻轉這一個 */
  function corner(kind, b, sc) {
    const S = 25 * sc * sc, half = [], ln = []; const c0 = b * .55;
    half.push(ribbon([...Array(15)].map((_, i) => { const t = i / 14; return [c0 + t * S * 1.05, c0 + Math.sin(t * Math.PI) * S * .13]; }), t => b * (.42 - .26 * t)));
    half.push(scroll(c0 + S * 1.02, c0 + S * .2, S * .2, -Math.PI / 2, 1.15, 1, b * .2));
    half.push(leaf(c0 + S * .42, c0 + S * .1, .62, S * .5, S * .15, S * .08)); ln.push(vein(c0 + S * .42, c0 + S * .1, .62, S * .5, S * .08)); half.push(leaf(c0 + S * 1.1, c0 - b * .02, .04, S * .42, S * .1, -S * .02));
    let own = '', ol = ''; const D = Math.PI / 4, o = c0 - b * .1;
    if (kind === 'fit') { for (const a of [-.62, .62, -.3, .3, 0]) { const l = S * (a ? .52 : .66); own += leaf(o, o, D + a, l, S * .17); ol += vein(o, o, D + a, l); } own += heart(o + S * .13, o + S * .13, S * .14); }
    else if (kind === 'script') { for (const a of [-.55, .55]) { own += leaf(o, o, D + a, S * .56, S * .13, a * S * .1); ol += vein(o, o, D + a, S * .56); } const q = (u, v) => { const x = (u - v) * Math.SQRT1_2, y = (u + v) * Math.SQRT1_2; return `${f(o + x)} ${f(o + y)}`; }; own += `M${q(0, 0)}L${q(S * .3, S * .19)}L${q(S * .7, 0)}L${q(S * .3, -S * .19)}Z`; ol += `M${q(S * .1, 0)}L${q(S * .3, S * .1)}L${q(S * .56, 0)}L${q(S * .3, -S * .1)}Z`; }
    else { const R = S * .6, q = (r, a) => { const [x, y] = P(r, D + a); return `${f(o + x)} ${f(o + y)}`; }; own += `M${q(R * .1, 0)}L${q(R, -1.0)}`; for (let k = 0; k < 7; k++) { const a0 = -1 + k * 2 / 7, a1 = a0 + 2 / 7; own += `Q${q(R * 1.2, (a0 + a1) / 2)} ${q(R, a1)}`; if (k) ol += `M${q(R * .25, a0)}L${q(R * .92, a0)}`; } own += 'Z' + ball(o + S * .05, o + S * .05, S * .1); }
    const h = carve(half.join(''), sc, ln.join('')); return `${h}<g transform="matrix(0 1 1 0 0 0)">${h}</g>${carve(own, sc, ol)}`;
  }
  /* 上方中間的名牌，文字由網頁放上去；兩側有渦卷 */
  function plate(kind, w, b, sc, pw) {
    const x = w / 2, t = b * .25, h = 25, l = x - pw / 2, r = x + pw / 2, y2 = t + h, k = 6; let d = '', ln = '';
    for (const g of [-1, 1]) { const e = x + g * (pw / 2 + 1); d += scroll(e + g * 7 * sc, t + h * .52, 7.5 * sc, g > 0 ? Math.PI : 0, 1.1, -g, 3 * sc) + leaf(e + g * 9 * sc, t + h * .3, g > 0 ? -.12 : Math.PI + .12, 20 * sc, 6 * sc, g * 2); ln += vein(e + g * 9 * sc, t + h * .3, g > 0 ? -.12 : Math.PI + .12, 20 * sc, g * 2); }
    const y = y2 + 1; if (kind === 'fit') { d += leaf(x, y, .35, 17 * sc, 6 * sc) + leaf(x, y, Math.PI - .35, 17 * sc, 6 * sc) + heart(x, y + 2.5 * sc, 4.6 * sc); } else if (kind === 'script') { d += `M${f(x - 16 * sc)} ${f(y - 2)}Q${f(x)} ${f(y + 9 * sc)} ${f(x + 16 * sc)} ${f(y - 2)}Q${f(x)} ${f(y + 17 * sc)} ${f(x - 16 * sc)} ${f(y - 2)}Z` + gem(x, y + 6 * sc, 3.6 * sc, 5.5 * sc); } else { const R = 9.5 * sc; d += `M${f(x)} ${f(y - 2)}L${f(x - R)} ${f(y)}`; for (let i = 0; i < 5; i++) { const [p, q] = P(R, Math.PI - (i + 1) * Math.PI / 5), [m, o] = P(R * 1.3, Math.PI - (i + .5) * Math.PI / 5); d += `Q${f(x + m)} ${f(y + o)} ${f(x + p)} ${f(y + q)}`; if (i < 4) ln += `M${f(x)} ${f(y)}L${f(x + p * .85)} ${f(y + q * .85)}`; } d += 'Z'; }
    const box = i => `M${f(l + k + i)} ${f(t + i)}H${f(r - k - i)}Q${f(r - k - i * .4)} ${f(t + k + i * .4)} ${f(r - i)} ${f(t + k + i)}V${f(y2 - k - i)}Q${f(r - k - i * .4)} ${f(y2 - k - i * .4)} ${f(r - k - i)} ${f(y2 - i)}H${f(l + k + i)}Q${f(l + k + i * .4)} ${f(y2 - k - i * .4)} ${f(l + i)} ${f(y2 - k - i)}V${f(t + k + i)}Q${f(l + k + i * .4)} ${f(t + k + i * .4)} ${f(l + k + i)} ${f(t + i)}Z`;
    return `${carve(d, sc, ln)}${carve(box(0), 1)}<path d="${box(2.2)}" fill="var(--e)" stroke="var(--d)" stroke-width=".6"/>`;
  }
  const cache = new Map();
  function frame(kind, w, h, pw) {
    const id = [kind, w, h, pw].join(); if (cache.has(id)) return cache.get(id);
    const T = TONE[kind], sc = Math.max(.72, Math.min(1, w / 300)), b = Math.round(BAND * Math.max(.8, sc)), c = Math.round(20 * .9), top = edge(kind, w - 2 * c, b, sc), side = edge(kind, h - 2 * c, b, sc), k = corner(kind, b, sc);
    const line = (i, o, s, wd) => `<rect x="${i}" y="${i}" width="${w - 2 * i}" height="${h - 2 * i}" rx="${Math.max(6, 20 - i)}" fill="none" stroke="${s}" stroke-opacity="${o}" stroke-width="${wd}"/>`;
    const stops = [[0, T.l], [.18, T.h], [.38, T.m], [.55, T.k], [.72, T.l], [.88, T.m], [1, T.k]].map(([o, s]) => `<stop offset="${o}" stop-color="${s}"/>`).join('');
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="26" y2="34" spreadMethod="reflect">${stops}</linearGradient><linearGradient id="s" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="9" y2="12" spreadMethod="reflect"><stop offset="0" stop-color="${T.h}"/><stop offset="1" stop-color="${T.d}"/></linearGradient></defs>`;
    svg += line(.8, .75, T.d, 1.6) + line(2, .8, T.h, .8) + line(b * .5, .5, T.d, b * .74) + line(b - 1.4, .85, T.h, .9) + line(b - .3, .8, T.d, 1.1);
    svg += `<g transform="translate(${c} 0)">${top}</g><g transform="translate(${w - c} ${h}) rotate(180)">${top}</g><g transform="translate(${w} ${c}) rotate(90)">${side}</g><g transform="translate(0 ${h - c}) rotate(-90)">${side}</g>`;
    svg += `${k}<g transform="translate(${w} 0) scale(-1 1)">${k}</g><g transform="translate(0 ${h}) scale(1 -1)">${k}</g><g transform="translate(${w} ${h}) scale(-1 -1)">${k}</g>${plate(kind, w, b, sc, pw)}</svg>`;
    svg = svg.replaceAll('var(--d)', T.d).replaceAll('var(--e)', T.e);
    const out = { url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), band: b, r: Math.max(6, 20 - b) }; if (cache.size > 40) cache.clear(); cache.set(id, out); return out;
  }

  /* ---------- 套到卡片上 ----------
   * 精選與喜歡我的卡片帶 data-fit（相容度），推廣再加 data-promo，每次重畫後補上鏡框。劇本契合度用 data-v 找同一個人的玩伴分數 */
  const NAME = { fit: () => '高相容度', script: d => `劇本契合 ${d.script}%`, promo: () => '推廣' }, ICON = { fit: 'heart', script: 'clap', promo: 'horn' }, WIDE = { fit: 96, script: 122, promo: 76 };
  const read = el => { const m = (S.mates || []).find(x => x.id === el.dataset.v); return { fit: +el.dataset.fit || 0, script: (m && m.score) || 0, promo: !!el.dataset.promo }; };
  const kinds = d => [d.fit >= RULE.fit && 'fit', d.script >= RULE.script && 'script', d.promo && 'promo'].filter(Boolean);
  const tag = (k, d) => ic(ICON[k]) + NAME[k](d), node = (cls, html) => { const e = document.createElement('span'); e.className = cls; e.innerHTML = html; return e; };
  function put(el) {
    const d = read(el), all = kinds(d), w = el.offsetWidth, h = el.offsetHeight; if (!all.length || !w || !h) return; const k = all[0], q = frame(k, w, h, WIDE[k]), old = el.querySelector(':scope>.carve');
    el.style.setProperty('--fb', q.band + 'px'); el.style.setProperty('--fr', q.r + 'px'); if (old) { if (old.src !== q.url) old.src = q.url; return; }
    el.classList.add('framed', 'k-' + k); const rim = node('rim', '<i></i>'), im = new Image(), more = node('kmore', all.slice(1).map(x => `<span>${tag(x, d)}</span>`).join('')), st = el.querySelector(':scope>.mstat'); rim.setAttribute('aria-hidden', 'true'); im.alt = ''; im.className = 'carve'; im.decoding = 'sync'; im.src = q.url;
    if (st) more.prepend(st); el.prepend(rim); const dim = el.querySelector(':scope>.mdim'); [im, node('kname', tag(k, d)), more].forEach(x => dim ? dim.before(x) : el.append(x));
  }
  const sync = () => document.querySelectorAll('#view [data-fit]').forEach(put);
  addEventListener('resize', () => requestAnimationFrame(sync));
  return { sync };
};
