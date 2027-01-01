/* =====================================================================
 * 翻開書本：打開保存的故事來讀時用（js/stories.js）。封面就是書的封面，從點的地方拿到面前、翻開，再往書頁裡走進去。
 * 不震動。點一下直接到最後；減少動態效果時不播。開始玩劇本是另一種演出：進入鏡子（js/mirror.js）。
 * 只移動位置與透明度，不需要 WebGL，也不用等圖片。
 * ===================================================================== */
window.MEEROR_BOOK = function ({ M, $, calm }) {
  /* 毫秒：UP 拿到面前、OPEN 開始翻、FLAT 封面翻到底、DIVE 開始往書裡走、ALL 結束 */
  const UP = 420, OPEN = 380, FLAT = 1180, DIVE = 960, ALL = 1720, app = $('#app');
  /* src：{ url, rect }，rect 是點的那張小封面，沒有就從下面拿上來。page：{ title, text } 印在右頁上。enter 換成閱讀的畫面 */
  async function open(src, page, enter) {
    if (calm() || !src || !src.url) return enter();
    const W = app.clientWidth, H = app.clientHeight, w = Math.round(Math.min(W * .66, 280, H * .4)), h = Math.round(w * 1.4), x = (W - w) / 2, y = (H - h) * .46, r = src.rect, n = parseFloat, o = { duration: ALL, easing: 'linear', fill: 'both', skip: true }, at = ms => Math.max(0, Math.min(1, ms / ALL));
    const b = document.createElement('div'); b.className = 'book'; b.setAttribute('aria-hidden', 'true'); b.innerHTML = '<i class="veil"></i><div class="eye"><div class="vol"><i class="back"></i><i class="block"></i><div class="pg right"><b></b><p></p></div><div class="pg leaf"></div><div class="pg leaf"></div><div class="cov"><div class="out"><img alt=""><span></span></div><div class="in"></div></div></div></div>';
    const q = s => b.querySelector(s), vol = q('.vol'); q('img').src = src.url; q('.right b').textContent = q('.out span').textContent = page.title || ''; q('.right p').textContent = page.text || ''; Object.assign(vol.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); app.append(b);
    const s0 = r ? n(r.width) / w : 1, from = r ? `translate(${n(r.left) + n(r.width) / 2 - W / 2}px,${n(r.top) + n(r.height) / 2 - y - h / 2}px) scale(${s0})` : `translateY(${H - y}px)`, big = Math.max(W / w, H / h) * 1.5, dy = H / 2 - y - h / 2;
    const ease = 'cubic-bezier(.3,0,.15,1)', turn = 'cubic-bezier(.45,0,.25,1)';
    M.an(q('.veil'), [{ opacity: 0 }, { opacity: 1, offset: at(UP) }, { opacity: 1 }], o);
    /* 書本不淡入淡出：半透明時瀏覽器會把翻開的封面壓平 */
    const move = M.an(vol, [{ transform: from, easing: ease }, { transform: 'none', offset: at(UP) }, { transform: 'none', offset: at(DIVE), easing: 'cubic-bezier(.55,0,.45,1)' }, { transform: `translateY(${dy}px) scale(${big})` }], o);
    M.an(q('.cov'), [{ transform: 'translateZ(3px) rotateY(0deg)' }, { transform: 'translateZ(3px) rotateY(0deg)', offset: at(OPEN), easing: turn }, { transform: 'translateZ(3px) rotateY(-172deg)', offset: at(FLAT) }, { transform: 'translateZ(3px) rotateY(-172deg)' }], o);
    b.querySelectorAll('.leaf').forEach((l, i) => { const a = OPEN + 190 + (1 - i) * 120, z = `translateZ(${i + 1}px)`, f = `${z} rotateY(0deg)`, e = `${z} rotateY(${-166 - i * 2}deg)`; M.an(l, [{ transform: f }, { transform: f, offset: at(a), easing: turn }, { transform: e, offset: at(a + 700) }, { transform: e }], o); });
    b.querySelectorAll('.right>*').forEach(e => M.an(e, [{ opacity: 1 }, { opacity: 1, offset: at(ALL - 330) }, { opacity: 0, offset: at(ALL - 60) }, { opacity: 0 }], o));      // 字先淡掉，才不會和閱讀頁的字疊在一起
    await M.over(move);
    try { await enter(); } finally { b.style.pointerEvents = 'none'; M.over(M.an(b, [{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'linear', fill: 'both' })).then(() => b.remove()); }
  }
  return { open };
};
