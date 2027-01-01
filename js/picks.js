/* =====================================================================
 * 配對頁「精選」的動效：
 * 換卡：左右滑時中間的卡放大浮起，兩旁縮小、微微傾斜並變暗，由捲動位置決定，所以會一直跟著手指。停在另一張時輕輕彈一下、短震一下。
 * 抽卡：每天第一次打開精選時，三張卡背排成一列，依序翻開，再放大回到原本的位置。點一下直接到最後；同一天不重播。
 * 鏡面：抽卡翻開的是蒙著霧的鏡子（js/fog.js），用手指擦亮，或點一下、等一下就變清楚，最後一道反光掃過。之後換卡時反光跟著手指掃過卡片，停下時在卡片外面，不留在臉上。
 * 捲動、翻到頭尾換分頁仍由瀏覽器和 js/swipe.js 處理，這裡只改卡片的樣子，不改捲動位置。
 * 變形加在 .mcell 裡面的卡片上，不加在 .mcell，捲動吸附的位置才不會跟著變。
 * 減少動態效果時卡片平放、不抽卡、不起霧也沒有反光，也不把這一天記成抽過。抽過的日期只存在這台裝置。
 * ===================================================================== */
window.MEEROR_PICKS = function (C) {
  const { V, S, M, H, $, calm, today, loadDaily, render, MIRROR } = C, view = $('#view'), FOG = window.MEEROR_FOG(C), KEY = 'meeror.picks';
  /* 換卡：SMALL 兩旁縮小多少、TILT 傾斜角度、DIM 變暗多少 */
  const SMALL = .1, TILT = 13, DIM = .34;
  /* 抽卡的時間（毫秒）：IN 卡背出現、STEP 下一張晚多久翻、TURN 翻一張、HOLD 全部翻開後停留、BACK 放大回原位 */
  const IN = 300, STEP = 260, TURN = 400, HOLD = 160, BACK = 460;

  /* 換日：每天 00:00，暫定台灣時間。之後改用全 App 共用的判斷時只換這一個函式 */
  const drawDay = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  const drawn = () => { try { return localStorage.getItem(KEY) === drawDay(); } catch (e) { return true; } };
  const keep = () => { try { localStorage.setItem(KEY, drawDay()); } catch (e) {} };

  /* ---------- 換卡 ---------- */
  let row = null, cells = [], w = 0, step = 1, vw = 0, raf = 0, at = 0, used = false, idle = 0;
  const pose = (x, y, z, s, a) => `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${z}deg) scale(${s.toFixed(4)})` + (Math.abs(a) < .15 ? '' : ` perspective(900px) rotateY(${a.toFixed(2)}deg)`);   // 停在中間時不留透視，瀏覽器才會用完整解析度畫，字和鏡框才銳利
  /* p：離中間幾張，-1 是左邊那張。縮小時往中間靠，露出來的寬度才不會變少 */
  const rest = i => { const p = Math.max(-1, Math.min(1, i - row.scrollLeft / step)); return { p, t: pose(-p * w * SMALL / 2, 0, 0, 1 - SMALL * Math.abs(p), TILT * p) }; };
  const sweep = c => c && MIRROR.sweep(c.querySelector('.mglare'));   // 反光共用 js/mirror.js
  function measure() { w = cells[0].offsetWidth; vw = row.clientWidth; step = cells.length > 1 ? cells[1].offsetLeft - cells[0].offsetLeft : 1; }
  function paint() {
    raf = 0; if (!row || !row.isConnected) return; const flat = calm();
    cells.forEach((c, i) => { const r = rest(i), b = c.firstElementChild; b.style.transform = flat ? '' : r.t; b.querySelector('.mdim').style.opacity = flat ? 0 : (DIM * Math.abs(r.p)).toFixed(3); MIRROR.shine(b.querySelector('.mglare'), r.p); const m = b.querySelector('.rim i'); if (m) m.style.transform = flat ? '' : `translateX(${(r.p * 65).toFixed(2)}%)`; });
  }
  const now = () => Math.max(0, Math.min(cells.length - 1, Math.round(row.scrollLeft / step)));
  /* 停下來：只有使用者自己滑到另一張才彈，程式把位置放回去時不彈 */
  function settle() {
    if (!row || !row.isConnected) return; const n = now(); if (n === at) return; at = n; if (!used) return;
    H.play('tick'); M.an(cells[n].firstElementChild, [{ scale: 1 }, { scale: 1.022, offset: .4 }, { scale: 1 }], { duration: 260, easing: 'ease-out' });
  }
  const ENDS = 'onscrollend' in window;
  function onScroll() { if (V.draw && used) finish(); if (!raf) raf = requestAnimationFrame(paint); if (!ENDS) { clearTimeout(idle); idle = setTimeout(settle, 110); } }

  /* ---------- 抽卡 ---------- */
  let runs = [], eat = false;
  function clear() { runs.forEach(a => a.cancel()); runs = []; if (row) row.querySelectorAll('.mcardbk,.mshine').forEach(e => e.remove()); }
  function finish() { if (!V.draw) return; V.draw = null; clear(); H.stop(); wipe(); }
  /* ---------- 起霧 ----------
   * V.fog：今天的卡片翻開了，還沒擦亮。中途重畫會重新蓋上霧，離開精選就不再補 */
  let stopFog = null;
  function wipe() { if (stopFog) stopFog(); stopFog = null; if (!V.fog || !row || !row.isConnected) return; FOG.cover(cells); const r = row, n = now(); stopFog = FOG.wipe(r, cells, n, () => { V.fog = false; stopFog = null; if (r === row) sweep(cells[n]); }); }
  function unfog() { V.fog = false; if (stopFog) stopFog(); stopFog = null; if (row) FOG.bare(row); }
  function draw() {
    const n = cells.length, first = !V.draw; if (first) { V.draw = { t: performance.now() }; V.fog = true; keep(); } FOG.cover(cells);
    const all = IN + 80 + (n - 1) * STEP + TURN + HOLD + BACK, past = performance.now() - V.draw.t; clear(); if (past >= all) return finish();
    const s = Math.min(.62, (vw - 36 - 10 * (n - 1)) / n / w), gap = w * s + 10, o = ms => Math.min(1, ms / all), out = M.E.out;
    const run = (el, f, more) => { const a = M.an(el, f, { duration: all, easing: 'linear', fill: 'both', ...more }); if (a) { a.currentTime = past; runs.push(a); } return a; };
    let last = null;
    cells.forEach((c, i) => {
      const b = c.firstElementChild, k = i - (n - 1) / 2, x = row.scrollLeft + vw / 2 - c.offsetLeft - w / 2 + k * gap, y = Math.abs(k) * 8, z = k * 3, r = rest(i).t;
      const go = IN + 80 + i * STEP, mid = go + TURN * .45, end = go + TURN, open = all - BACK, at0 = i * 70;
      const bk = document.createElement('i'); bk.className = 'mcardbk'; bk.setAttribute('aria-hidden', 'true'); bk.innerHTML = '<img src="assets/logo/icon_glow.webp" alt="">'; c.append(bk);
      /* 翻到側面時換成正面：兩面各轉半圈，不需要瀏覽器支援立體的背面隱藏 */
      const lie = a => pose(x, y, z, s, a), up = a => pose(x, y - 16, 0, s * 1.1, a);
      run(bk, [{ transform: pose(x, y + 50, 0, s * .86, 0), opacity: 0, offset: 0 }, { transform: pose(x, y + 50, 0, s * .86, 0), opacity: 0, offset: o(at0), easing: out }, { transform: lie(0), opacity: 1, offset: o(at0 + 230) }, { transform: lie(0), opacity: 1, offset: o(go), easing: 'ease-in' }, { transform: up(90), opacity: 1, offset: o(mid) }, { transform: up(90), opacity: 0, offset: o(mid) }, { transform: up(90), opacity: 0, offset: 1 }]);
      last = run(b, [{ transform: up(-90), offset: 0 }, { transform: up(-90), offset: o(mid), easing: out }, { transform: lie(0), offset: o(end) }, { transform: lie(0), offset: o(open), easing: 'cubic-bezier(.3,0,.1,1)' }, { transform: r, offset: 1 }]);
      run(b.querySelector('.mdim'), [{ opacity: 0, offset: 0 }, { opacity: 0, offset: o(open) }, { opacity: DIM * Math.abs(rest(i).p), offset: 1 }]);   // 翻開時三張一樣亮
      const sh = document.createElement('i'); sh.className = 'mshine'; sh.setAttribute('aria-hidden', 'true'); b.append(sh);
      run(sh, [{ transform: 'translateX(-110%)', offset: 0 }, { transform: 'translateX(-110%)', offset: o(mid) }, { transform: 'translateX(110%)', offset: o(end + 160) }, { transform: 'translateX(110%)', offset: 1 }]);
    });
    if (!last) return finish(); last.onfinish = () => { if (V.draw) { V.draw = null; clear(); wipe(); } };
    if (first) H.play('draw' + n);
  }
  /* 點一下略過翻牌，再點一下略過起霧。略過和擦霧都不會打開卡片；點分頁或導覽列照常 */
  addEventListener('pointerdown', () => { eat = !!V.draw || !!V.fog; finish(); }, { capture: true, passive: true });
  view.addEventListener('click', e => { if (eat && e.detail && e.target.closest('.mtop')) { e.stopPropagation(); e.preventDefault(); } eat = false; }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); });

  /* ---------- 每次重畫後 ----------
   * 等這一輪的程式跑完再開始：重畫後可能還會把捲動位置放回去，或馬上打開某一位的完整卡片（從首頁點進來時） */
  let asked = '';
  function start() {
    const el = view.querySelector('.mtop'); if (!el) { unfog(); row = null; finish(); return; }
    if (el !== row) {
      row = el; cells = [...el.children]; used = false; cells.forEach(c => c.querySelector('.mt-in').before(MIRROR.glass())); measure(); at = now(); el.addEventListener('scroll', onScroll, { passive: true }); if (ENDS) el.addEventListener('scrollend', settle);
      ['pointerdown', 'wheel', 'keydown'].forEach(k => el.addEventListener(k, () => { used = true; }, { passive: true }));
    }
    paint(); if (V.draw && !calm()) return draw(); if (V.fog) { if (calm()) return unfog(); if (!stopFog || !el.classList.contains('fogged')) wipe(); return; } if (calm() || V.sheet || document.hidden || drawn()) return;
    const day = today(); if (S.daily.day === day) return draw();
    if (asked !== day) { asked = day; loadDaily().then(() => { if (V.route === 'match' && V.mmain === 'top' && !V.mview && !V.sheet) render(); }); }   // 畫面還是前一天的名單，先換成今天的再抽
  }
  addEventListener('resize', () => { if (!row || !row.isConnected) return; finish(); measure(); paint(); });
  return { sync: () => queueMicrotask(start) };
};
