/* =====================================================================
 * 沉浸式的劇本匹配與等待畫面：選劇本、找玩伴、等同伴都在同一個全螢幕場景裡，換頁時場景不中斷。
 * 流程與資料在 js/play.js，這裡只管畫面；樣式在 css/scape.css。
 *   場景（#scape）：每部劇本一層，左右滑時疊化，微粒與音樂跟著換
 *   選劇本：大畫面和下面一排小封面都能左右滑，手指在哪一個，另一個就跟著走
 *   兩道光：你是藍光、同伴是紫光，人到了才亮。要開始時滑到一起，接 js/app.js 的 duo，再走進鏡框
 *   等的時候可以先看劇本背景（js/prologue-view.js）：文字在上面自己捲動，兩道光、狀態和按鍵固定在下面
 * ===================================================================== */
window.MEEROR_SCAPE = function (C) {
  const { M, H, FEEL, MUSIC, V, $, esc, ic, coverUrl, scriptById, calm, duo } = C;
  const ON = { pmatch: 1, seek: 1, waiting: 1 }, STEP = 76, host = $('#scape'), app = $('#app');
  let ids = [], p = 0, tune = 0, heard = '';

  /* ---------- 場景 ---------- */
  /* 幾部劇本用同一張場景圖時，後面的取不同的位置，滑過去才看得出換了 */
  const CROPS = ['', '--z:1.7;--o:100% 26%', '--z:1.7;--o:0% 22%'];
  function look(s) { const same = C.duos().filter(x => coverUrl(x) === coverUrl(s)).findIndex(x => x.id === s.id); return CROPS[Math.max(0, same) % CROPS.length]; }
  const pic = s => coverUrl(s) ? `<img src="${esc(coverUrl(s))}" alt="" draggable="false" style="${look(s)}">` : '';
  const addLay = id => { const d = document.createElement('div'); d.className = 'lay'; d.style.zIndex = host.children.length + 1; d.innerHTML = `<div class="drift">${pic(scriptById(id))}</div>`; host.append(d); };
  function build(list) { ids = list.slice(); host.innerHTML = ''; ids.forEach(addLay); }
  const near = () => Math.round(p);
  function paint(x) {
    p = x; const a = Math.max(0, Math.min(ids.length - 1, Math.floor(p + 1e-4))), f = p - a;
    [...host.children].forEach((l, i) => { l.style.visibility = i === a || (i === a + 1 && f > .004) ? 'visible' : 'hidden'; l.style.opacity = i === a ? 1 : f; });
    const st = $('#pk-strip'); if (st) [...st.children].forEach((b, i) => b.style.setProperty('--k', Math.max(0, 1 - Math.abs(i - p)).toFixed(3)));
  }
  /* 直接換到另一部的場景：新的疊在上面淡入 */
  function cut(i) {
    const l = host.children[i], o = host.children[near()]; paint(i); if (calm() || l === o) return; const z = i + 1; o.style.visibility = 'visible'; o.style.opacity = 1; l.style.zIndex = 99;
    M.over(M.an(l, [{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease-in-out' })).then(() => { l.style.zIndex = z; if (l.isConnected) paint(p); });
  }
  function to(id) { let i = ids.indexOf(id); if (i < 0) { ids.push(id); addLay(id); i = ids.length - 1; if (!i) return paint(0); } if (Math.abs(i - p) < .01) paint(i); else cut(i); }
  /* 換劇本時停一下才換音樂，快速滑過不會一首首載入 */
  function ambience(s) { FEEL.scene($('#atmos'), s.coverAsset || {}); clearTimeout(tune); if (heard === s.id) return; tune = setTimeout(() => { heard = s.id; MUSIC.scene(s.genres || []); }, heard ? 700 : 0); }
  /* 每次重畫後呼叫。回傳目前是不是這裡的畫面；不是就收掉場景 */
  function sync(id) {
    app.classList.toggle('scaped', !!ON[V.route]); if (!ON[V.route]) { clearTimeout(tune); heard = ''; stopAuto(); if (ids.length) build([]); return false; }
    if (V.route === 'pmatch') bind(); else { stopAuto(); if (id) { to(id); ambience(scriptById(id)); } } return true;
  }
  /* 走進鏡框時的起點：場景圖現在的位置 */
  function src() { const im = host.children[near()] && host.children[near()].querySelector('img'); return im ? M.pick(im) : null; }

  /* ---------- 選劇本 ---------- */
  let PM = null, list = [], pager = null, strip = null, lead = null, raf = 0, cyc = 0, endT = 0;
  const unit = el => el === pager ? pager.clientWidth : STEP, cur = () => Math.max(0, list.findIndex(s => s.id === PM.cur));
  const MODES = [['one', '單一劇本'], ['many', '多個劇本'], ['any', '不限劇本']];
  function pickView(state) {
    PM = state; list = C.duos(); if (!list.some(s => s.id === PM.cur)) PM.cur = list.length ? list[0].id : '';
    return `<div class="imm pick"><header class="ihd"><button class="ibtn" data-a="go" data-v="scripts" aria-label="返回">${ic('back')}</button><h1>劇本匹配</h1>${C.musicBtn()}${C.qm('pmatch')}</header>
      <div class="imodes" role="radiogroup" aria-label="匹配條件">${MODES.map(([k, t]) => `<button role="radio" data-a="pmScope" data-v="${k}">${t}</button>`).join('')}</div>
      <div class="ibox"><div id="pk-pager" tabindex="0" role="group" aria-label="左右滑換劇本">${list.map(s => `<article class="pg" aria-label="${esc(s.title)}"><h2>${esc(s.title)}</h2><p class="gm">${ic('users')}雙人　${esc((s.genres || []).join('・'))}</p><p class="ds">${esc(s.desc)}</p><button class="add" data-a="pmPick" data-v="${esc(s.id)}"></button></article>`).join('')}</div><div class="anyone"><h2>不限劇本</h2><p>配對到誰，就玩最適合你們的那一部。</p></div></div>
      <div id="pk-strip" role="group" aria-label="劇本封面">${list.map(s => `<button data-a="pmCover" data-v="${esc(s.id)}" aria-label="${esc(s.title)}"><span>${pic(s)}</span><i class="tk">${ic('tick')}</i></button>`).join('')}</div>
      <div class="pfoot"><button class="btn block" id="pk-go" data-a="pmAuto"></button></div></div>`;
  }
  function marks() {
    const el = $('.imm.pick'); if (!el) return; const many = PM.scope === 'many', n = PM.ids.length, c = cur(); el.classList.toggle('many', many); el.classList.toggle('any', PM.scope === 'any');
    el.querySelectorAll('.imodes button').forEach(b => { const on = b.dataset.v === PM.scope; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    [...strip.children].forEach((b, i) => { const on = many && PM.ids.includes(list[i].id); b.classList.toggle('sel', on); if (many) b.setAttribute('aria-pressed', on); else b.removeAttribute('aria-pressed'); if (i === c) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    pager.querySelectorAll('.add').forEach((b, i) => { const on = PM.ids.includes(list[i].id); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.innerHTML = on ? ic('tick') + '已選' : ic('plus') + '選這部'; b.tabIndex = i === c ? 0 : -1; });
    const g = $('#pk-go'), no = !list.length || (many && !n); g.disabled = no; g.innerHTML = no ? (list.length ? '先選想玩的劇本' : '目前沒有雙人劇本') : `${ic('bolt')}即時配對${many ? `（${n} 部）` : ''}`;
  }
  /* 跟著走的那一個先關掉自動對齊，兩個才不會互相拉扯 */
  function take(el) { lead = el; [pager, strip].forEach(x => x && x.classList.toggle('follow', x !== el)); }
  function follow(el) {
    if (el !== lead || !el.isConnected || !unit(el) || !list.length) return; const x = Math.max(0, Math.min(list.length - 1, el.scrollLeft / unit(el))), o = el === pager ? strip : pager; o.scrollLeft = x * unit(o); paint(x);
    const i = Math.round(x); if (list[i].id !== PM.cur) { PM.cur = list[i].id; H.play('tick'); marks(); } clearTimeout(endT); endT = setTimeout(() => { if (V.route === 'pmatch') ambience(list[cur()]); }, 140);
  }
  const place = x => { pager.scrollLeft = x * unit(pager); strip.scrollLeft = x * STEP; };
  function jump(i) { cancelAnimationFrame(raf); if (!list.length) return marks(); PM.cur = list[i].id; take(null); place(i); paint(i); marks(); const q = pager; requestAnimationFrame(() => { if (q === pager && !lead) take(pager); }); ambience(list[i]); }
  /* 點小封面、按方向鍵或自動輪播。隔很遠就直接疊化，不一部部閃過去 */
  function glide(i, ms = 420) {
    cancelAnimationFrame(raf); if (!list[i]) return; const a = p; if (calm() || Math.abs(i - a) < .01) return jump(i); if (Math.abs(i - a) > 1.01) { cut(i); return jump(i); }
    PM.cur = list[i].id; take(null); marks(); const t0 = performance.now(), f = t => { if (V.route !== 'pmatch') return; const q = Math.min(1, Math.max(0, (t - t0) / ms)), x = a + (i - a) * (q < .5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2); place(x); paint(x); if (q < 1) raf = requestAnimationFrame(f); else jump(i); }; raf = requestAnimationFrame(f);
  }
  /* 不限劇本時，場景自己慢慢換 */
  function stopAuto() { clearInterval(cyc); cyc = 0; cancelAnimationFrame(raf); }
  function auto() { clearInterval(cyc); cyc = 0; if (PM.scope === 'any' && !calm() && list.length > 1) cyc = setInterval(() => { if (V.route !== 'pmatch') return stopAuto(); if (document.hidden || V.sheet) return; const n = (cur() + 1) % list.length; glide(n, 1500); }, 5000); }
  function bind() {
    const el = $('#pk-pager'); if (el === pager) return; pager = el; strip = $('#pk-strip'); const want = list.map(s => s.id); if (ids.slice(0, want.length).join() !== want.join()) { build(want); p = cur(); }
    [pager, strip].forEach(x => { ['pointerdown', 'touchstart', 'wheel'].forEach(n => x.addEventListener(n, () => { if (PM.scope !== 'any') { cancelAnimationFrame(raf); take(x); } }, { passive: true })); x.addEventListener('scroll', () => follow(x), { passive: true }); });
    pager.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && list[cur() + d]) { e.preventDefault(); glide(cur() + d); } }); jump(cur()); auto();
  }
  addEventListener('resize', () => { if (V.route === 'pmatch' && pager && pager.isConnected) jump(cur()); });
  const mode = () => { jump(cur()); auto(); }, cover = id => { const i = list.findIndex(s => s.id === id), here = id === PM.cur && Math.abs(p - i) < .5; if (PM.scope === 'any') { PM.scope = 'one'; auto(); } if (!here) glide(i); else marks(); return here; };

  /* ---------- 兩道光 ---------- */
  let told = '';
  const lines = s => String(s.desc || '').match(/[^。！？]+[。！？]?/g) || [];
  /* d：{ s 劇本, seat 自己的位置, list 還沒決定是哪一部時可能會玩到的, head 右上角的按鍵, back 返回的動作, mate { name, on 到了, ok 準備好了 }, me { ok }, status, act, cls } */
  function lights(d) {
    const s = d.s, key = V.route + (s ? s.id : ''), fresh = key !== told, o = s && { seat: d.seat, skip: s.desc || '' }, more = s ? C.PRO.has(s.id, o) ? C.PRO.slot(s.id, o) : '' : C.PRO.maybe(d.list || []), l = s ? more ? lines(s) : lines(s).slice(0, 3) : []; told = key;
    return `<div class="imm lit ${d.cls || ''}${fresh ? ' fresh' : ''}"><header class="ihd">${d.back ? `<button class="ibtn" data-a="${d.back}" aria-label="返回">${ic('back')}</button>` : ''}<span class="grow"></span>${d.head || ''}</header>
      <div class="prol${more ? ' reads' : ''}"${more ? ' data-keep="prol" tabindex="0" role="region" aria-label="劇本背景"' : ''}>${s ? `<h1>${esc(s.title)}</h1><p>${l.map((t, i) => `<span style="--n:${i}">${esc(t)}</span>`).join('')}</p>` : ''}${more}</div>
      <div class="lights"><div class="orb me${d.me.ok ? ' rdy' : ''}"><i class="ringo"></i><i class="core"></i><b>你${d.me.ok ? '<small>準備好了</small>' : ''}</b></div><div class="orb mate${d.mate.on ? '' : ' off'}${d.mate.ok ? ' rdy' : ''}"><i class="ringo"></i><i class="core"></i><b>${esc(d.mate.name || '同伴')}${d.mate.ok ? '<small>準備好了</small>' : ''}</b></div></div>
      <div class="wact"><p class="st" role="status">${d.status}</p>${d.act || ''}</div></div>`;
  }
  const forget = () => { told = ''; };
  const pop = () => { const m = $('.lit .mate'); if (m) m.classList.add('pop'); };
  const pause = ms => calm() ? new Promise(r => setTimeout(r, Math.min(ms, 700))) : M.wait(ms);
  /* 兩道光滑到圓鏡的最下面，再各畫半圈碰在一起。live()：還在同一個畫面 */
  async function meet(live) {
    const el = $('.imm.lit'), box = el && el.querySelector('.lights'); if (!box) return; el.classList.add('going'); const w = box.clientWidth, k = Math.min(app.clientWidth * .0046, app.clientHeight * .0024);
    /* 上面放了背景時，兩道光的位置比較低，相遇的時候往上移，圓鏡才會在畫面中間 */
    const up = !el.querySelector('.reads') ? 0 : Math.max(0, box.getBoundingClientRect().top - app.getBoundingClientRect().top + box.clientHeight * .46 - app.clientHeight * .58); box.style.setProperty('--up', up + 'px');
    if (!calm()) { [['.me', 1], ['.mate', -1]].forEach(([q, d]) => M.an(el.querySelector(q), [{ transform: 'none' }, { transform: `translate(${d * w * .25}px,${73 * k - up}px) scale(.7)` }], { duration: 440, easing: 'cubic-bezier(.5,0,.7,1)', fill: 'both' })); await pause(430); if (!live()) return; }
    el.querySelectorAll('.orb').forEach(o => { o.style.visibility = 'hidden'; }); box.insertAdjacentHTML('beforeend', duo('', '', 'bare')); box.lastChild.style.setProperty('--k', k + 'px'); H.play('found'); await pause(1500);
  }
  return { sync, src, pickView, marks, mode, cover, lights, forget, pop, pause, meet, debug: () => ({ p, ids, tune: heard }) };
};
