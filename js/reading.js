/* =====================================================================
 * 閱讀：故事與長文共用的字級、行距，以及閱讀時收起工具。
 * 故事裡（真人房間、AI 故事）停下來讀幾秒，標題與工具就淡掉，點一下畫面或往上滑會回來；
 * 長文頁（我的故事、閱讀劇本）只看捲動方向。樣式在 css/reading.css。
 * 收起的只有工具。選項、倒數、投票和要玩家處理的提示一直都在。
 * ===================================================================== */
window.MEEROR_READ = (function () {
  const M = window.MEEROR_MOTION, root = document.documentElement, $ = q => document.querySelector(q);
  const KEY = 'meeror.reading', SIZE = [['s', '小', .9], ['m', '標準', 1], ['l', '大', 1.15], ['x', '特大', 1.3]], GAP = [['n', '標準', 1], ['w', '寬鬆', 1.15]];
  const v = { size: 'm', gap: 'n' }; try { Object.assign(v, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const val = (l, k) => (l.find(x => x[0] === k) || l.find(x => x[2] === 1))[2];
  function apply() { root.style.setProperty('--rs', val(SIZE, v.size)); root.style.setProperty('--rl', val(GAP, v.gap)); }
  /* 換字級後留在原本讀到的地方 */
  function set(k, x) { const w = $('#view'), at = w ? w.scrollTop / Math.max(1, w.scrollHeight) : 0; v[k] = x; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} apply(); if (w && w.scrollTop > 40) w.scrollTop = at * w.scrollHeight; scroll(true); }
  const seg = (t, k, l) => `<div class="rdrow"><b id="rd-${k}">${t}</b><div class="seg" role="group" aria-labelledby="rd-${k}">${l.map(([i, n]) => `<button class="${v[k] === i ? 'on' : ''}" aria-pressed="${v[k] === i}" data-a="readSize" data-v="${k}|${i}">${n}</button>`).join('')}</div></div>`;
  const rows = () => seg('文字大小', 'size', SIZE) + seg('行距', 'gap', GAP);

  /* ---------- 工具的收起與出現 ---------- */
  const IDLE = 4500, PLAY = '.room,.asview', LONG = '.longread'; let t = 0, y = 0, was = '';
  const play = () => $('#view ' + PLAY.split(',').join(',#view ')), quiet = on => root.classList.toggle('quiet', on);
  /* 開著面板、正在打字或用鍵盤操作時不收 */
  const busy = () => { const a = document.activeElement; return !!$('#sheet .panel') || !!$('.tour') || !!(a && a.matches('input,textarea,select')) || !!(a && a.closest('.rtop,.rtools') && a.matches(':focus-visible')); };
  function later() { clearTimeout(t); if (play()) t = setTimeout(() => { if (!play()) return; if (busy()) return later(); quiet(true); }, IDLE); }
  const wake = () => { quiet(false); later(); };
  function scroll(force) {
    const w = $('#view'), s = w.scrollTop, p = play(), l = !p && w.querySelector(LONG); if (!p && !l) return;
    root.classList.toggle('scrolled', s > 24);
    if (p) { const d = Math.min(1, s / (w.clientHeight * .4)).toFixed(2); [$('#stage'), $('#atmos'), $('#as-bg')].forEach(e => e && e.style.setProperty('--dim', d)); }   // 文字捲到圖上時，圖跟著暗下來
    else { const b = w.querySelector('.rprog'); if (b) b.style.transform = `scaleX(${Math.min(1, s / Math.max(1, w.scrollHeight - w.clientHeight)).toFixed(3)})`; }
    if (force !== true) { const d = s - y; if (s < 8 && d < 0) wake(); else if (d > 6 && s > 24) { if (!busy()) quiet(true); } else if (d < -6) wake(); if (Math.abs(d) > 6) y = s; } else y = s;
  }
  /* 每次重畫後呼叫。換了頁面才重新出現，同一頁更新不打擾 */
  function page(route) { if (route !== was) { was = route; y = 0; wake(); } scroll(true); }
  addEventListener('click', e => {
    if (!play() || !e.target.closest || !e.target.closest('#view') || e.target.closest('button,a,input,textarea,select,label,form,summary,.crowd') || M.skipped()) return;
    if (root.classList.contains('quiet')) wake(); else { clearTimeout(t); quiet(true); }
  });
  addEventListener('keydown', () => { if (play()) wake(); });
  document.addEventListener('focusin', e => { if (play() && e.target.closest('.rtop,.rtools')) wake(); });
  $('#view').addEventListener('scroll', scroll, { passive: true });
  apply(); return { set, rows, page, v };
})();
