/* =====================================================================
 * 鏡伴 Meeror｜故事背景的呈現：把背景庫選到的圖和效果變成畫面
 * 真人房間（js/app.js 的 paintStage）與 AI 故事（js/studio.js）共用。
 * 圖一律等比例縮放加裁切，依素材的重點位置對齊，不拉伸。霧、亮度、色調與模糊由這裡疊上，微粒由 js/feel.js 播放。
 * 有動態的素材再加上兩種東西：實景影片（沒有聲音的短循環，蓋在圖上）與燈火（跟著圖裡的燈明暗）。
 * 圖永遠先出現，影片後來才載入；關閉動態效果、省流量或網路慢、影片放不出來時，就停在那張圖。
 * 樣式在 css/scenes.css。
 * ===================================================================== */
window.MEEROR_SCENE = (function () {
  const LIGHT = { low: 'brightness(.72)', high: 'brightness(1.12)' }, TONE = { warm: 'sepia(.16) saturate(1.1)', cool: 'saturate(.82) hue-rotate(-6deg) brightness(.94)', dim: 'contrast(1.1) saturate(.86) brightness(.88)' };
  const filter = e => [LIGHT[(e || {}).brightness], TONE[(e || {}).tone], (e || {}).blur ? 'blur(6px)' : ''].filter(Boolean).join(' ') || 'none';
  const css = b => `object-position:${(b && b.focus ? b.focus : [50, 50]).map(n => +n || 0).join('% ')}%;filter:${filter(b && b.effects)}${b && b.effects && b.effects.blur ? ';transform:scale(1.05)' : ''}`;
  const fog = b => b && b.effects && b.effects.fog ? '<i class="scfog" aria-hidden="true"></i>' : '';
  /* 燈火：跟著圖裡的燈明暗，只改透明度。位置是圖上的百分比，外框用和圖一樣的方式填滿畫面，所以裁切後還是對得上 */
  const KIND = ['flame', 'breathe', 'blink', 'faulty', 'neon'], pct = n => Math.max(0, Math.min(100, +n || 0));
  const lights = b => { const l = ((b && b.motion) || {}).lights || []; return Array.isArray(l) && l.length ? `<div class="sclit" aria-hidden="true"><div style="--x:${pct((b.focus || [])[0] ?? 50) / 100};--y:${pct((b.focus || [])[1] ?? 50) / 100}">${l.slice(0, 8).map(([x, y, r, c, k, a], i) => `<i class="${KIND.includes(k) ? k : 'breathe'}" style="left:${pct(x)}%;top:${pct(y)}%;width:${2 * pct(r)}%;--c:${/^#[0-9a-f]{6}$/i.test(c) ? c : '#ffc98a'};--a:${Math.min(1, +a || .4)};animation-delay:-${(i * .83).toFixed(2)}s"></i>`).join('')}</div></div>` : ''; };
  /* 實景影片。lay 是放圖的那一層，已經在畫面上才呼叫；url 是影片網址 */
  const thrifty = () => { const c = navigator.connection; return !!c && (c.saveData === true || /(^|-)2g$|^3g$/.test(c.effectiveType || '')); };
  /* 有些主機不支援分段讀取，iPhone 會說放不出來。整段抓下來再試一次，同一段只抓一次 */
  const whole = {}, grab = u => whole[u] || (whole[u] = fetch(u).then(r => { if (!r.ok) throw new Error('影片載入失敗 ' + r.status); return r.blob(); }).then(b => URL.createObjectURL(b)).catch(e => { delete whole[u]; throw e; }));
  let last = null;
  function play(lay, b, url, wait = 900) {
    const M = window.MEEROR_MOTION, still = () => M.calm() || thrifty() || !lay.isConnected; if (!lay || !url || (b.effects || {}).blur || still() || lay.querySelector('video')) return;
    /* AI 故事的畫面每次更新都會重畫：同一段影片直接放回去接著播，不會閃一下 */
    if (last && last.url === url && !last.v.isConnected && last.v.classList.contains('on')) { const im = lay.querySelector('img'), v = last.v; if (!im) return; v.style.cssText = css(b); im.after(v); last.go(); return; }
    setTimeout(() => {
      const im = lay.querySelector('img'); if (still() || !im || lay.querySelector('video')) return; const v = document.createElement('video'), gone = () => v.remove();
      v.className = 'scvid'; v.muted = v.loop = v.playsInline = true; ['muted', 'playsinline', 'disablepictureinpicture', 'disableremoteplayback'].forEach(k => v.setAttribute(k, '')); v.tabIndex = -1; v.setAttribute('aria-hidden', 'true'); v.preload = 'auto'; v.style.cssText = css(b);
      v.addEventListener('playing', () => v.classList.add('on'), { once: true }); const go = () => { if (document.hidden) return; const p = v.play(); if (p && p.catch) p.catch(e => { if (e && e.name === 'NotAllowedError') gone(); }); };   // 低耗電模式不給自動播放：留著圖就好
      v.addEventListener('error', () => { if (v.src !== url && /^blob:/.test(v.src)) return gone(); grab(url).then(u => { if (!v.isConnected) return; v.src = u; go(); }, gone); }); v.src = url; im.after(v); last = { url, v, go }; go();
    }, wait);
  }
  document.addEventListener('visibilitychange', () => document.querySelectorAll('.scvid').forEach(v => { if (document.hidden) v.pause(); else { const p = v.play(); if (p && p.catch) p.catch(() => {}); } }));
  /* 給微粒用的場景資料：劇情的需求，加上這張圖適合的微粒與圖本身的天氣 */
  const air = (need, b) => need && { ...need, fx: ((b && b.motion) || {}).fx || '', moving: !!(b && b.video_uri), shows: (b && b.shows) || '' };
  /* 同一張圖、同樣效果時不用重畫 */
  const key = (b, url) => [url, filter(b && b.effects), !!(b && b.effects && b.effects.fog)].join('|');
  /* 依序試主要圖片與分類預設圖，都讀不到就回傳空字串，由中性背景代替。最多等 ms，不讓劇情等圖 */
  async function load(urls, ms = 6000) {
    for (const u of urls.filter(Boolean)) { const im = new Image(); im.src = u; const ok = await Promise.race([im.decode().then(() => true, () => false), new Promise(r => setTimeout(r, ms, false))]); if (ok) return u; } return '';
  }
  return { filter, css, fog, lights, play, air, key, load };
})();
