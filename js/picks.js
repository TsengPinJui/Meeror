/* =====================================================================
 * 配對頁「精選」的動作。背景和鏡子固定不動（js/soul.js），只有鏡中的人換：
 * 換人：左右滑時由捲動位置決定，所以一直跟著手指。原本的人淡入鏡中的霧，下一位從霧裡浮現；停在另一位時鏡面泛起一圈光、短震一下。
 * 翻面：每天第一次打開精選時，鏡子先以背面出現，轉過來才看得到人。點一下直接到最後；同一天不重播。
 * 鏡面：轉過來時蒙著霧（js/fog.js），用手指擦亮，或點一下、等一下就變清楚，最後一道反光掃過。換人時反光也跟著手指掃過，停下時在鏡子外面，不留在臉上。
 * 捲動、翻到頭尾換分頁仍由瀏覽器和 js/swipe.js 處理，這裡不攔截手勢。
 * 減少動態效果時直接換人、不翻面、不起霧也沒有反光，也不把這一天記成看過。看過的日期只存在這台裝置。
 * ===================================================================== */
window.MEEROR_PICKS = function (C) {
  const { V, S, M, H, $, calm, today, loadDaily, render, MIRROR, SOUL } = C, view = $('#view'), FOG = window.MEEROR_FOG(C), KEY = 'meeror.picks';
  /* 換人：SHIFT 滑走時往旁邊移多少（鏡面寬度的 %）、GROW 放大多少、MIST 換到一半時霧有多濃 */
  const SHIFT = 15, GROW = .07, MIST = .92;
  /* CALM 擦亮之後多久內（毫秒）不換人也不換分頁：手指可能還在來回擦 */
  const CALM = 900;
  /* 翻面的時間（毫秒）：IN 鏡子浮現、HOLD 背面停留、TURN 轉半圈（轉過來是兩次）、REST 轉過來後停一下 */
  const IN = 420, HOLD = 380, TURN = 430, REST = 200;

  /* 換日：每天 00:00，暫定台灣時間。之後改用全 App 共用的判斷時只換這一個函式 */
  const drawDay = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  const drawn = () => { try { return localStorage.getItem(KEY) === drawDay(); } catch (e) { return true; } };
  const keep = () => { try { localStorage.setItem(KEY, drawDay()); } catch (e) {} };

  /* ---------- 換人 ---------- */
  let row = null, cells = [], lights = [], veil = null, snaps = [], from = -1, step = 1, raf = 0, at = 0, used = false, idle = 0;
  const sweep = c => c && MIRROR.sweep(c.querySelector('.mglare')), now = () => Math.max(0, Math.min(cells.length - 1, Math.round(row.scrollLeft / step)));   // 反光共用 js/mirror.js
  function measure() { snaps = [...row.querySelectorAll('.msnap')]; step = snaps.length > 1 ? snaps[1].offsetLeft - snaps[0].offsetLeft || 1 : row.clientWidth || 1; SOUL.put(row.querySelector('.msoul')); }
  /* 一次手勢最多換一位：手指按下時，只留下前後一位可以停。i 是 -1 時全部恢復 */
  function near(i) { from = i; snaps.forEach((e, k) => { e.style.scrollSnapAlign = i < 0 || Math.abs(k - i) < 2 ? '' : 'none'; }); }
  function paint() {
    raf = 0; if (!row || !row.isConnected) return; const flat = calm(), x = row.scrollLeft / step, q = from < 0 ? x : Math.max(from - 1, Math.min(from + 1, x)), n = Math.max(0, Math.min(cells.length - 1, Math.round(q)));
    cells.forEach((c, i) => {
      const p = Math.max(-1, Math.min(1, i - q)), b = c.firstElementChild, far = Math.abs(p), s = flat ? (i === n ? 1 : 0) : Math.max(0, Math.min(1, (.72 - far) / .44));
      c.classList.toggle('on', i === n); b.style.opacity = s.toFixed(3); b.style.transform = flat || far < .002 || !s ? '' : `translateX(${(p * SHIFT).toFixed(2)}%) scale(${(1 + GROW * far).toFixed(4)})`; MIRROR.shine(b.querySelector('.mglare'), p);
    });
    lights.forEach((b, i) => { b.classList.toggle('on', i === n); if (i === n) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    veil.style.opacity = flat ? 0 : (MIST * Math.sin(Math.PI * Math.max(0, Math.min(1, q - Math.floor(q)))) ** 1.5).toFixed(3);
  }
  const show = i => { near(-1); row.scrollTo({ left: i * step, behavior: calm() ? 'auto' : 'smooth' }); };
  /* 停下來：只有使用者自己滑到另一位才泛光，程式把位置放回去時不做 */
  function settle() {
    if (!row || !row.isConnected) return; const n = now(); if (n === at) return; at = n; if (!used) return; H.play('tick'); if (calm()) return;
    const e = document.createElement('i'); e.className = 'mecho'; e.setAttribute('aria-hidden', 'true'); veil.after(e); const a = M.an(e, [{ transform: 'scale(.35)', opacity: .85 }, { transform: 'scale(1.9)', opacity: 0 }], { duration: 760, easing: 'cubic-bezier(.15,.6,.3,1)', fill: 'both' }), end = () => e.remove(); if (a) a.onfinish = a.oncancel = end; else end();
  }
  const ENDS = 'onscrollend' in window;
  function onScroll() { if (V.draw && used) finish(); if (!raf) raf = requestAnimationFrame(paint); if (!ENDS) { clearTimeout(idle); idle = setTimeout(settle, 110); } }

  /* ---------- 翻面 ---------- */
  let runs = [], eat = false;
  function clear() { runs.forEach(a => a.cancel()); runs = []; if (row) row.querySelectorAll('.mrear,.mflash').forEach(e => e.remove()); }
  function finish() { if (!V.draw) return; V.draw = null; clear(); H.stop(); wipe(); }
  /* ---------- 起霧 ----------
   * V.fog：今天的卡片翻開了，還沒擦亮。中途重畫會重新蓋上霧，離開精選就不再補 */
  let stopFog = null;
  function wipe() { if (stopFog) stopFog(); stopFog = null; if (!V.fog || !row || !row.isConnected) return; FOG.cover(cells); const r = row, n = now(); stopFog = FOG.wipe(r, cells, n, rub => { V.fog = false; stopFog = null; if (r === row) sweep(cells[n]); if (rub) { V.hold = performance.now() + CALM; r.classList.add('fogged'); setTimeout(() => { if (!V.fog) r.classList.remove('fogged'); }, CALM); } }); }
  function unfog() { V.fog = false; if (stopFog) stopFog(); stopFog = null; if (row) FOG.bare(row); }
  function draw() {
    const first = !V.draw; if (first) { V.draw = { t: performance.now() }; V.fog = true; keep(); } FOG.cover(cells);
    const go = IN + HOLD, mid = go + TURN, end = mid + TURN, all = end + REST, past = performance.now() - V.draw.t; clear(); if (past >= all) return finish();
    const mir = row.querySelector('.mmir'), pane = mir.querySelector('.mpane'), pool = row.querySelector('.mpool'), o = ms => ms / all, turn = (a, y = 0, s = 1) => `perspective(1100px) translateY(${y}px) rotateY(${a}deg) scale(${s})`, rear = document.createElement('i'), flash = document.createElement('i');
    const run = (el, f) => { const a = M.an(el, f, { duration: all, easing: 'linear', fill: 'both' }); if (a) { a.currentTime = past; runs.push(a); } return a; };
    rear.className = 'mrear'; rear.innerHTML = '<img src="assets/logo/icon_glow.webp" alt="">'; flash.className = 'mflash'; [rear, flash].forEach(e => { e.setAttribute('aria-hidden', 'true'); pane.append(e); });
    /* 轉到側面時把背面拿掉：兩面各轉半圈，不需要瀏覽器支援立體的背面隱藏 */
    const last = run(mir, [{ transform: turn(0, 16, .96), opacity: 0, offset: 0, easing: M.E.out }, { transform: turn(0), opacity: 1, offset: o(IN) }, { transform: turn(0), offset: o(go), easing: 'ease-in' }, { transform: turn(90, -6, 1.02), offset: o(mid) }, { transform: turn(-90, -6, 1.02), offset: o(mid), easing: M.E.out }, { transform: turn(0), opacity: 1, offset: o(end) }, { transform: turn(0), opacity: 1, offset: 1 }]);
    run(rear, [{ opacity: 1, offset: 0 }, { opacity: 1, offset: o(mid) }, { opacity: 0, offset: o(mid) }, { opacity: 0, offset: 1 }]);
    run(flash, [{ opacity: 0, offset: 0 }, { opacity: .25, offset: o(IN) }, { opacity: 1, offset: o(mid) }, { opacity: 0, offset: o(end + 120) }, { opacity: 0, offset: 1 }]);
    if (pool) run(pool, [{ opacity: 0, offset: 0 }, { opacity: .5, offset: o(IN) }, { opacity: .5, offset: o(go) }, { opacity: 0, offset: o(mid) }, { opacity: .5, offset: o(end) }, { opacity: .5, offset: 1 }]);
    if (!last) return finish(); last.onfinish = () => { if (V.draw) { V.draw = null; clear(); wipe(); } };
    if (first) H.play('draw1');
  }
  /* 點一下略過翻面，再點一下略過起霧。略過和擦霧都不會打開完整卡片；點分頁或導覽列照常 */
  addEventListener('pointerdown', () => { eat = !!V.draw || !!V.fog; finish(); }, { capture: true, passive: true });
  view.addEventListener('click', e => { if (eat && e.detail && e.target.closest('.mtop')) { e.stopPropagation(); e.preventDefault(); } eat = false; }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); });

  /* ---------- 每次重畫後 ----------
   * 等這一輪的程式跑完再開始：重畫後可能還會把捲動位置放回去，或馬上打開某一位的完整卡片（從首頁點進來時） */
  let asked = '';
  function start() {
    const el = view.querySelector('.mtop'); if (!el) { unfog(); row = null; finish(); return; }
    if (el !== row) {
      row = el; cells = [...el.querySelectorAll('.mcell')]; lights = [...el.querySelectorAll('.mlights button')]; veil = el.querySelector('.mveil'); used = false; from = -1; cells.forEach(c => c.querySelector('.mt-in').before(MIRROR.glass())); measure(); at = now(); el.addEventListener('scroll', onScroll, { passive: true }); if (ENDS) el.addEventListener('scrollend', settle);
      lights.forEach((b, i) => { b.onclick = () => show(i); }); cells.forEach((c, i) => c.firstElementChild.addEventListener('focus', e => { if (i !== now() && e.target.matches(':focus-visible')) { used = true; show(i); } }));      // 用鍵盤移到下一位時，鏡子跟著換人
      el.addEventListener('pointerdown', () => near(now()), { passive: true }); ['wheel', 'keydown'].forEach(k => el.addEventListener(k, () => near(-1), { passive: true }));
      ['pointerdown', 'wheel', 'keydown'].forEach(k => el.addEventListener(k, () => { used = true; }, { passive: true }));
    }
    paint(); if (V.draw && !calm()) return draw(); if (V.fog) { if (calm()) return unfog(); if (!stopFog || !el.classList.contains('fogged')) wipe(); return; } if (calm() || V.sheet || document.hidden || drawn()) return;
    const day = today(); if (S.daily.day === day) return draw();
    if (asked !== day) { asked = day; loadDaily().then(() => { if (V.route === 'match' && V.mmain === 'top' && !V.mview && !V.sheet) render(); }); }   // 畫面還是前一天的名單，先換成今天的再翻
  }
  addEventListener('resize', () => { if (!row || !row.isConnected) return; finish(); measure(); paint(); });
  return { sync: () => queueMicrotask(start) };
};
