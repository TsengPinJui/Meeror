/* =====================================================================
 * 鏡伴 Meeror｜故事背景的呈現：把背景庫選到的圖和效果變成畫面
 * 真人房間（js/app.js 的 paintStage）與 AI 故事（js/studio.js）共用。
 * 圖一律等比例縮放加裁切，依素材的重點位置對齊，不拉伸。霧、亮度、色調與模糊由這裡疊上，微粒由 js/feel.js 播放。
 * 樣式在 css/scenes.css。
 * ===================================================================== */
window.MEEROR_SCENE = (function () {
  const LIGHT = { low: 'brightness(.72)', high: 'brightness(1.12)' }, TONE = { warm: 'sepia(.16) saturate(1.1)', cool: 'saturate(.82) hue-rotate(-6deg) brightness(.94)', dim: 'contrast(1.1) saturate(.86) brightness(.88)' };
  const filter = e => [LIGHT[(e || {}).brightness], TONE[(e || {}).tone], (e || {}).blur ? 'blur(6px)' : ''].filter(Boolean).join(' ') || 'none';
  const css = b => `object-position:${(b && b.focus ? b.focus : [50, 50]).map(n => +n || 0).join('% ')}%;filter:${filter(b && b.effects)}${b && b.effects && b.effects.blur ? ';transform:scale(1.05)' : ''}`;
  const fog = b => b && b.effects && b.effects.fog ? '<i class="scfog" aria-hidden="true"></i>' : '';
  /* 同一張圖、同樣效果時不用重畫 */
  const key = (b, url) => [url, filter(b && b.effects), !!(b && b.effects && b.effects.fog)].join('|');
  /* 依序試主要圖片與分類預設圖，都讀不到就回傳空字串，由中性背景代替。最多等 ms，不讓劇情等圖 */
  async function load(urls, ms = 6000) {
    for (const u of urls.filter(Boolean)) { const im = new Image(); im.src = u; const ok = await Promise.race([im.decode().then(() => true, () => false), new Promise(r => setTimeout(r, ms, false))]); if (ok) return u; } return '';
  }
  return { filter, css, fog, key, load };
})();
