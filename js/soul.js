/* =====================================================================
 * 精選「靈魂之鏡」的固定場景：黃昏與黎明之間的天空、極光、水面，一面新月環抱的長鏡、水中的倒影和幾點靈光。
 * 場景只建立一次，每次重畫後搬回同一份，所以換人、重新讀取資料時背景不會閃。
 * 光很慢地呼吸、靈光很慢地往上飄，都只改透明度和位置。減少動態效果時全部靜止。
 * 使用者要求不能像遺像：鏡子不左右對稱、不用花朵或黑框、顏色鮮明，人像維持原色。改圖時也要守住。
 * 圖是程式畫的：assets/soul/source 的 paint.py（天空與水面）與 mirror.py（鏡框）。樣式在 css/soul.css。
 * ===================================================================== */
window.MEEROR_SOUL = function () {
  const el = (tag, cls, more = {}) => { const e = Object.assign(document.createElement(tag), { className: cls }, more); e.setAttribute('aria-hidden', 'true'); return e; }, MIRROR = 'assets/soul/mirror.webp';
  /* 靈光：[左右 %, 上下 %, 大小 px, 一趟幾秒, 提早幾秒] */
  const MOTES = [[3, 58, 8, 13, 2], [95, 44, 9, 15, 9], [8, 88, 7, 12, 5], [92, 84, 8, 14, 1], [4, 26, 6, 16, 11], [94, 18, 7, 17, 6], [30, 97, 7, 13, 8], [72, 98, 8, 15, 3]];
  let back = null, front = null, frame = null;
  function build() {
    back = [el('div', 'msky', { innerHTML: '<img src="assets/soul/sky.webp" alt=""><i class="maura"></i>' }), el('img', 'mpool', { src: MIRROR, alt: '' })]; frame = el('img', 'msframe', { src: MIRROR, alt: '' });
    front = el('div', 'mmotes', { innerHTML: MOTES.map(([x, y, s, t, d]) => `<i style="left:${x}%;top:${y}%;width:${s}px;height:${s}px;animation-duration:${t}s;animation-delay:-${d}s"></i>`).join('') });
  }
  /* 放進這次重畫的畫面。root 是 .msoul */
  return { put(root) { if (!back) build(); if (back[0].parentNode === root) return; root.prepend(...back); root.append(front); root.querySelector('.mmir').append(frame); } };
};
