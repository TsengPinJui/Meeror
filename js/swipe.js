/* =====================================================================
 * 左右滑動切換分頁：「我的」、劇本庫、配對頁，並把五個主要頁面接成一條：
 * 首頁 ↔ 劇本庫（為你推薦…單人）↔ 配對（精選…探索）↔ 聊天列表 ↔「我的」（Persona…Twin 設定）。
 * 手指往左滑到右邊的分頁，往右滑到左邊的分頁。切換一律呼叫原本點分頁的動作，
 * 所以未儲存的提醒、重新讀取都和點分頁相同。
 * 在「推薦」滑動是整頁平移換分頁，不會略過或喜歡，那兩個動作只能用按鍵。
 * 「精選」（試做）：左右滑先翻卡片，翻到最後一位再滑一次才到「推薦」，在第一位往右滑回劇本庫「單人」；
 * 從「推薦」滑回來時停在最後一位，從「單人」進來時停在第一位。
 * 聊天列表自己的分頁（全部、個人）不加。
 * 聊天室：往右滑回到聊天列表，等於按左上角的返回，不是選單裡會倒數關閉的「退出聊天室」；往左滑看對方的個人卡片，等於點頭像；
 * 一起玩完的場數還不夠時，滑到底會滑回來並說明還差幾場。
 * 在卡片上往右滑回到聊天室。自己的 Twin 和群組沒有「對方」，往左滑只會彈回來。打字的那一列、貼圖、長按選字都不觸發。
 * 不觸發的地方：螢幕左右邊緣（留給 Android 返回手勢）、拉桿、輸入框、可拖曳的項目、
 * 精選正在翻牌或起霧時的卡片（手指在擦霧）、橫向卡片列（今日精選、大封面、關係階段輪播等，捲到底也不換分頁）、立體人體。上下捲動優先。
 * ===================================================================== */
window.MEEROR_SWIPE = function (C) {
  const { V, A, M, H, $, calm, go, ic } = C, EDGE = 28, START = 8, BUSY = 'input,textarea,select,[contenteditable],.dual,.hcv,.ccrop,.fan,.cwrap,.hscroll,[data-drag],.composer,.stk-tray';
  /* 手感：FAR 滑過畫面寬度的比例、FLICK 甩的速度（px/ms），達到其中一個就換頁；END 到底時跟著手指的比例 */
  const FAR = .16, FLICK = .22, END = .35;
  /* 聊天室：按住超過 PRESS 毫秒才動，是要選字；個人卡片讀超過 LATE 毫秒就先滑回來，不把人留在空白的畫面 */
  const PRESS = 400, LATE = 4000;
  /* 接到另一個主要頁面：r 頁面、t 顯示的名稱、i 圖示、cls 底色、set 先選好分頁 */
  const HOME = { r: 'home', t: '首頁', i: 'home', cls: '' }, CHAT = { r: 'chat', t: '聊天', i: 'chat', cls: '' };
  const LIB = (k, t) => ({ r: 'scripts', t: '劇本・' + t, i: 'clap', cls: 'dark tale', set: () => { V.stab = k; C.saveUi(); } });
  const MATCH = (k, t) => ({ r: 'match', t: '配對・' + t, i: 'heart', cls: '', set: () => { V.mmain = k; V.mopen = ''; } });
  const ME = { r: 'persona', t: '我的・Persona', i: 'user', cls: 'dark', set: () => { V.ptab = 'overview'; V.idraft = null; V.iundo = null; C.saveUi(); } };
  /* tabs：這一頁的分頁順序；on：現在在哪一個；to：切換的動作；before、after：頭尾接到哪一頁；沒有 bar 就整頁一起動。
     tap：換頁時按哪一顆按鍵，act：換頁前要先讀資料的動作，兩種都和畫面上的按鍵走同一段程式；text：裡面的文字可以長按選取 */
  const PAGES = {
    home: () => ({ tabs: ['home'], on: 'home', after: LIB('rec', '為你推薦') }),
    chat: () => ({ tabs: ['chat'], on: 'chat', before: MATCH('find', '探索'), after: ME }),
    persona: () => ({ tabs: ['overview', 'card', 'ideal', 'twin'], on: V.ptab === 'detail' ? 'overview' : V.ptab, to: A.ptab, bar: '.ptabs', before: CHAT }),
    scripts: () => V.stab === 'fav' ? { tabs: ['fav'], on: 'fav', bar: '.libtabs', before: LIB('rec', '為你推薦'), after: MATCH('top', '精選') } : ({ tabs: ['rec', 'duo', 'solo'], on: V.stab, to: A.stab, bar: '.libtabs', line: true, top: true, before: HOME, after: MATCH('top', '精選') }),
    match: () => !V.mview ? { tabs: ['top', 'rec', 'likes', 'find'], on: V.mmain, to: A.mmain, bar: '.mtabs', line: true, row: '.mtop', before: LIB('solo', '單人'), after: CHAT } : null,
    chatroom: () => { const c = V.chat && V.chat.meta; return c ? { tabs: ['chatroom'], on: 'chatroom', text: true, before: { ...(V.fromSc ? HOME : CHAT), tap: '.chead [data-a=go]' }, after: c.type === 'human' && c.userId ? { r: 'mcard', t: c.lock ? `還差 ${c.lock.left} 場` : '個人卡片', i: c.lock ? 'lock' : 'user', cls: '', act: () => A.userOpen(c.userId) } : null } : null; },
    mcard: () => V.mcard && V.mcard.chat ? { tabs: ['mcard'], on: 'mcard', text: true, before: { r: 'chatroom', t: '聊天', i: 'chat', cls: '', act: () => A.frBack() } } : null
  };
  const page = () => { const f = PAGES[V.route], p = f && f(); return p && p.tabs.includes(p.on) ? p : null; };
  const view = $('#view'), next = (p, d) => p.tabs[p.tabs.indexOf(p.on) - Math.sign(d)] || '';
  const cross = (p, d) => d && !next(p, d) ? (d > 0 ? p.before : p.after) : null, open = (p, d) => next(p, d) || cross(p, d);
  let g = null, raf = 0, moving = false, enter = null, mute = 0;

  /* 內容與分頁標示都由位移決定：配對頁與劇本庫的底線移過去，膠囊分頁兩邊互換顏色 */
  const body = p => { const l = [], b = p.bar && view.querySelector(p.bar); for (let e = b && b.nextElementSibling; e; e = e.nextElementSibling) l.push(e); return l; };
  const tab = (p, k) => view.querySelector(`${p.bar} [role=tab][data-v="${k}"]`);
  /* 換到另一個主要頁面時整頁移動，後面接著下一頁的底色和名稱。首頁和配對是淺色、劇本庫是深色，兩邊才不會露出接縫 */
  let sheet = null;
  function whole(d, c) {
    view.style.translate = d ? d + 'px 0' : ''; if (!c || !d) { if (sheet) sheet.remove(); sheet = null; return; }
    if (!sheet || sheet.dataset.r !== c.r) { if (sheet) sheet.remove(); sheet = document.createElement('div'); sheet.dataset.r = c.r; sheet.className = 'swnext ' + c.cls; sheet.setAttribute('aria-hidden', 'true'); sheet.innerHTML = `<span>${ic(c.i)}${c.t}</span>`; view.parentNode.append(sheet); }
    const W = view.clientWidth; Object.assign(sheet.style, { top: view.offsetTop + 'px', height: view.offsetHeight + 'px', translate: d - Math.sign(d) * W + 'px 0' }); sheet.firstChild.style.translate = Math.sign(d) * (W - Math.abs(d)) / 2 + 'px 0';
  }
  const drop = () => { whole(0); g = null; };
  function paint(p, d) {
    if (!calm()) { const c = cross(p, d), all = c || !p.bar; whole(all ? d : 0, c); body(p).forEach(e => { e.style.translate = d && !all ? d + 'px 0' : ''; }); }
    if (!p.bar) return;
    const a = tab(p, p.on), k = next(p, d), b = k && tab(p, k), q = b ? Math.min(1, Math.abs(d) / view.clientWidth) : 0; if (!a) return;
    if (b && p.bar === '.libtabs') { const m = M.beam(b.offsetLeft - a.offsetLeft, a.offsetWidth, b.offsetWidth, q, a.offsetWidth); a.style.setProperty('--sx', m.x + 'px'); a.style.setProperty('--sw', m.s); return; }   // 光條，和點分頁時一樣
    if (p.line) { a.style.setProperty('--sx', b ? q * (b.offsetLeft - a.offsetLeft) + 'px' : '0px'); a.style.setProperty('--sw', b ? 1 + q * (b.offsetWidth / a.offsetWidth - 1) : 1); return; }
    p.tabs.forEach(x => { const t = tab(p, x); if (t) { t.classList.toggle('mix', !!q && (t === a || t === b)); t.style.setProperty('--q', Math.round((t === a ? 1 - q : q) * 100) + '%'); } });
  }
  function glide(p, from, to, ms, done) {
    cancelAnimationFrame(raf); moving = true; const t0 = performance.now(), end = () => { moving = false; done && done(); };
    const f = t => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); if (V.route !== p.route) { whole(0); return end(); } paint(p, from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1) raf = requestAnimationFrame(f); else end(); }; raf = requestAnimationFrame(f);
  }
  const land = s => { H.play('tick'); M.an(view, [{ translate: `${-s * view.clientWidth * .3}px 0`, opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 240 }); };
  /* 底部導覽列的選取和顏色跟著換 */
  function jump(c, s) {
    const nav = $('#nav'), old = getComputedStyle(nav).backgroundColor; whole(0); if (c.tap) view.querySelector(c.tap).click(); else { if (c.set) c.set(); go(c.r); } if (V.route !== c.r) return;
    land(s); M.an(nav, [{ backgroundColor: old }, { backgroundColor: getComputedStyle(nav).backgroundColor }], { duration: 240 });
  }
  /* 要先讀資料才能換的頁面：滑到底後停在寫著名稱的那一面，讀好才換過去；讀不到就滑回來 */
  function fetchTo(p, d, c, s) {
    const W = view.clientWidth, run = () => {
      moving = true; Promise.race([Promise.resolve().then(c.act).catch(e => { console.error(e); C.toast('發生錯誤，請再試一次'); }), C.sleep(LATE)])
        .then(() => { moving = false; if (V.route !== p.route) { whole(0); land(s); } else if (!calm()) glide(p, s * W, 0, 240); });
    };
    if (calm()) run(); else glide(p, d, s * W, 130, run);
  }
  function leave(p, d) {
    const c = cross(p, d); if (c) { const s = Math.sign(d); if (c.act) return fetchTo(p, d, c, s); if (calm()) return jump(c, s); return glide(p, d, s * view.clientWidth, 130, () => { if (V.route === p.route) jump(c, s); }); }
    const k = next(p, d), s = Math.sign(d), W = view.clientWidth;
    const turn = () => {
      const was = V.route + p.on, a = tab(p, p.on), b = tab(p, k); enter = { t: performance.now(), s };
      if (a && b && p.bar !== '.mtabs') { a.classList.remove('on'); b.classList.add('on'); }   // 標示已經移過去了，重畫時不用再滑一次
      Promise.resolve(p.to(k)).catch(e => console.error(e)); const n = page(), done = !n || V.route + n.on !== was;
      if (done) { if (n && p.top) show(n); const r = n && n.row && s > 0 && view.querySelector(n.row); if (r) r.scrollLeft = r.scrollWidth; return H.play('tick'); } enter = null; if (a && b && p.bar !== '.mtabs') { b.classList.remove('on'); a.classList.add('on'); }   // 被攔下，例如理想型還沒儲存
      if (calm()) paint(p, 0); else glide(p, s * W, 0, 240);
    };
    if (calm()) return turn(); glide(p, d, s * W, 110, turn);
  }
  /* 劇本庫下半部每個分頁都一樣，分頁列已經捲出畫面時回到上面，才看得到換了什麼 */
  const show = p => { const b = view.querySelector(p.bar); if (b && b.getBoundingClientRect().top < view.getBoundingClientRect().top) view.scrollTop = 0; };
  /* 新的分頁從另一邊接著進來。中途重畫（例如讀到新資料）會從原本的進度接下去 */
  function sync() {
    const p = page(); view.classList.toggle('swipe', !!p); if (!p) { enter = null; if (g) drop(); return; } if (g && g.p.route !== V.route) drop();
    if (p.bar) view.querySelectorAll(`${p.bar},${p.bar} .tabs,${p.bar} .tl`).forEach(e => { if (e.scrollWidth <= e.clientWidth + 2) e.style.touchAction = 'pan-y pinch-zoom'; });   // 分頁列放得下時，在上面滑也算
    const row = p.row && view.querySelector(p.row); if (row) arm(row);
    if (g && g.on) return g.p.on === p.on ? paint(g.p, g.d) : void drop(); if (!enter) return;
    const at = performance.now() - enter.t; if (at > 240) { enter = null; return; }
    body(p).forEach(e => { const a = M.an(e, [{ translate: `${-enter.s * view.clientWidth * .4}px 0`, opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 240 }); if (a) a.currentTime = at; });
  }

  /* 精選的卡片列：到底之後往左、在第一位往右的滑動不再交給瀏覽器，改成換分頁 */
  const atEnd = e => e.scrollLeft >= e.scrollWidth - e.clientWidth - 2;
  const atStart = e => e.scrollLeft <= 2;
  const arm = e => { const a = atStart(e), b = atEnd(e); e.style.touchAction = a || b ? `${a && b ? '' : a ? 'pan-right ' : 'pan-left '}pan-y pinch-zoom` : ''; };
  view.addEventListener('scroll', e => { if (e.target.matches && e.target.matches('.mtop')) arm(e.target); }, { capture: true, passive: true });

  const free = el => { for (let e = el; e && e !== view; e = e.parentElement) if (e.scrollWidth > e.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(e).overflowX)) return false; return !el.closest(BUSY); };
  view.addEventListener('pointerdown', e => {
    if (!e.isPrimary) { if (g) stop(false); return; } g = null; if (moving || V.sheet || V.draw || (V.fog && e.target.closest('.mtop')) || performance.now() < (V.hold || 0) || e.pointerType === 'mouse' || e.clientX < EDGE || e.clientX > innerWidth - EDGE) return;
    const p = page(); if (p && p.text && !getSelection().isCollapsed) return; const row = p && p.row && e.target.closest(p.row); if (!p || !(row ? atEnd(row) || atStart(row) : free(e.target))) return; p.route = V.route; g = { p, row, id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, t: e.timeStamp, v: 0, d: 0, on: false };
  });
  addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return; const x = e.clientX - g.x, y = e.clientY - g.y;
    if (!g.on) { if (Math.hypot(x, y) < START) return; if (Math.abs(x) < Math.abs(y) * 1.3 || (g.p.text && e.timeStamp - g.t > PRESS) || (g.row && !(x > 0 ? atStart : atEnd)(g.row))) { g = null; return; } g.on = true; }
    const dt = Math.max(1, e.timeStamp - g.t); g.v = .6 * (e.clientX - g.lx) / dt + .4 * g.v; g.lx = e.clientX; g.t = e.timeStamp;
    const d = e.clientX - g.x; g.d = d && open(g.p, d) ? d : Math.sign(d) * Math.min(56, Math.abs(d) * END); paint(g.p, g.d);
  });
  function stop(up, at) {
    const o = g; g = null; if (!o || !o.on) return; mute = performance.now() + 350; const { p, d } = o, v = at - o.t > 90 ? 0 : o.v;
    if (up && !V.sheet && d && open(p, d) && v * Math.sign(d) > -.1 && (Math.abs(d) > view.clientWidth * FAR || (Math.abs(v) > FLICK && Math.abs(d) > 16))) return leave(p, d);
    if (calm() || !d) paint(p, 0); else glide(p, d, 0, 220);
  }
  addEventListener('pointerup', e => { if (g && e.pointerId === g.id) stop(true, e.timeStamp); });
  addEventListener('pointercancel', e => { if (g && e.pointerId === g.id) stop(false); });
  /* 滑動結束時手指下面的按鈕不算點到 */
  view.addEventListener('click', e => { if (e.isTrusted && performance.now() < mute) { e.stopPropagation(); e.preventDefault(); } }, true);
  return { sync };
};
