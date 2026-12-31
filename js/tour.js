/* =====================================================================
 * 新手引導。接在導覽頁（歡迎、打造 Persona、展開故事）後面，在真的畫面上逐一指出功能。
 * 分成五段：首頁、Persona、配對、劇本、聊天，Persona 一段逐頁介紹。看完或略過後，第一次進入的人會到自己的 Twin。
 * 看過或略過都記在帳號的 onboarding.tour；訪客看過後註冊，不再自動播一次。
 * ===================================================================== */
window.MEEROR_TOUR = function (C) {
  const { M, API, S, V, A, $, esc, ic, go, calm } = C, KEY = 'meeror.tour';
  /* [頁面, 目標, 標題, 說明, Persona 分頁] */
  const STEPS = [
    ['home', '.quick', '從首頁開始', '推薦和常用功能都在這裡。這排入口可以自己換，也能調整順序。'],
    ['persona', '.holo', '這是你的 Persona', '點人體兩側的資料就能修改。填得越完整，推薦和 Twin 越像你。', 'overview'],
    ['persona', '.pdesc.card', '用一段話介紹你', '依你的資料寫成，按「重新生成」會更新，也可以自己改寫。', 'overview'],
    ['persona', '.pdesc.row', '匯入與他人視角', '用過 ChatGPT、Gemini 或 Claude，可以把它對你的了解貼進來。「他人視角」讓你先看別人眼中的你。', 'overview'],
    ['persona', '.legend', '你決定誰看得到', '每一項資料都能設為公開、僅 Twin 可用或完全私人，隨時可以改。', 'detail'],
    ['persona', '.ifilter', '設定理想型', '必要條件用來篩選推薦的人，加分條件只影響排序。', 'ideal'],
    ['persona', '.twinstyle', '調整你的 Twin', 'Twin 預設模仿你的說話風格。往下可以設定不談的話題和權限，也能隨時暫停。', 'twin'],
    ['match', '.top-card', '遇見合得來的人', '右滑喜歡，左滑略過。卡片會列出你們符合哪些條件。'],
    ['scripts', '.pgate', '一起走進故事', '開房間找朋友，或用劇本匹配找玩伴。想一個人玩，上面有單人劇本。'],
    ['chat', '.mytwin', '你的 Twin 一直在這裡', '它固定在聊天最上方，隨時可以聊。和朋友的對話在下面。']
  ];
  const PARTS = [['home', '首頁'], ['persona', 'Persona'], ['match', '配對'], ['scripts', '劇本'], ['chat', '聊天']];
  let from = 'home', then = null, box = null, i = 0, wait = 0, back = null, busy = false;
  const guest = () => S.user && S.user.email === 'guest@local', flag = v => { try { if (v === '') localStorage.removeItem(KEY); else if (v) localStorage.setItem(KEY, v); return localStorage.getItem(KEY); } catch (e) { return null; } };
  const seen = () => !!(S.onb && S.onb.tour), ready = () => S.user && !(S.user.isNew && !S.interests) && ['home', 'persona', 'match', 'scripts', 'chat'].includes(V.route);
  async function mark(v) { S.onb = Object.assign({}, S.onb || { persona: 'done', stories: 'done' }, { tour: v }); if (guest()) flag('guest'); try { await API.onboarding.save(S.onb); } catch (e) { console.warn(e.message); } }

  /* 每次換畫面後檢查：登入完成、停在主要頁面、沒有開著面板，才自動開始 */
  function check() {
    clearTimeout(wait); if (box) { if (V.route !== STEPS[i][0]) close(); else place(); return; } if (!ready() || seen()) return;
    if (!guest() && flag() === 'guest') { flag(''); mark('done'); return; }
    wait = setTimeout(() => { if (!box && ready() && !seen() && !V.sheet && !V.share) open(); }, 700);
  }
  /* 導覽頁結束後直接接上，看完或略過再執行 next。已經看過就回傳 false */
  function first(next) {
    if (!guest() && flag() === 'guest') { flag(''); mark('done'); } if (seen()) return false;
    go('home'); if (V.route !== 'home') return false; open(next); return true;
  }
  function open(next) { from = V.route; then = next || null;
    clearTimeout(wait); V.sheet = null; back = document.activeElement; box = document.createElement('div'); box.className = 'tour'; box.innerHTML = '<div class="tspot" aria-hidden="true"></div><section class="tcard" role="dialog" aria-modal="true" aria-labelledby="tour-t" tabindex="-1"></section>';
    $('#app').append(box); ['#view', '#nav', '#sheet'].forEach(q => { $(q).inert = true; }); i = 0; show(0);
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || busy) return; const v = b.dataset.t; if (v === 'skip') end('skipped'); else if (v === 'next' && i === STEPS.length - 1) end('done'); else show(i + (v === 'next' ? 1 : -1)); });
    M.an(box, [{ opacity: 0 }, { opacity: 1 }], { duration: M.T.state, easing: 'linear' });
  }
  function close() { if (!box) return; const b = box; box = null; busy = false; ['#view', '#nav', '#sheet'].forEach(q => { $(q).inert = false; }); const a = M.an(b, [{ opacity: 1 }, { opacity: 0 }], { duration: M.T.exit, easing: 'linear', fill: 'forwards' }); M.over(a).then(() => b.remove()); if (back && back.isConnected) back.focus({ preventScroll: true }); }
  /* 看完回首頁；中途略過就回到引導開始前的頁面 */
  function end(v) { close(); mark(v); V.ptab = 'overview'; if (then) { const f = then; then = null; return f(); } const r = v === 'done' ? 'home' : from; if (V.route !== r) go(r); if (v === 'done') $('#view').scrollTop = 0; }
  async function show(n) {
    const first = n === 0 && i === 0, r = STEPS[n][0], tab = STEPS[n][4], turn = tab && V.ptab !== tab; i = n; busy = true;
    if (tab) V.ptab = tab; if (r === 'match') V.mmain = 'rec'; if (r === 'scripts') { V.stab = 'rec'; V.genre = ''; V.played = false; V.searching = false; V.q = ''; } if (r === 'chat') V.ctab = 'all';
    if (V.route !== r || turn) go(r); if (!box) return; const card = box.querySelector('.tcard'), last = n === STEPS.length - 1, mine = STEPS.filter(x => x[0] === r), at = mine.indexOf(STEPS[n]) + 1, seg = PARTS.findIndex(x => x[0] === r);
    card.innerHTML = `<div class="row between"><span class="small mute">${PARTS[seg][1]}${mine.length > 1 ? `　${at} / ${mine.length}` : ''}</span><button class="tskip" data-t="skip">略過引導</button></div><div class="tseg5" role="img" aria-label="第 ${seg + 1} 段，共 ${PARTS.length} 段">${PARTS.map((x, k) => `<i style="--p:${k < seg ? 1 : k === seg ? at / mine.length : 0}"></i>`).join('')}</div><h2 id="tour-t">${esc(STEPS[n][2])}</h2><p>${esc(STEPS[n][3])}</p>${last ? '<p class="small mute">想再看一次，從設定裡的「重看新手引導」打開。</p>' : ''}<div class="row between tbtn">${n ? `<button class="btn sm ghost" data-t="back">上一步</button>` : '<span></span>'}<button class="btn sm" data-t="next">${last ? (then ? '和 Twin 打招呼' : '完成') : '下一步'}</button></div>`;
    const el = target(); if (el) { const v = $('#view'), a = v.getBoundingClientRect(), b = el.getBoundingClientRect(); v.scrollTop += b.top - a.top - Math.max(76, Math.min(150, (a.height - b.height) / 3)); }
    place(first); card.focus({ preventScroll: true }); busy = false;
  }
  const target = () => $('#view ' + STEPS[i][1]) || $(`#nav [data-v=${STEPS[i][0]}]`);
  /* 亮框圍住目標，說明放在空間較大的一側 */
  function place(first) {
    if (!box) return; const a = $('#app').getBoundingClientRect(), el = target(), spot = box.querySelector('.tspot'), card = box.querySelector('.tcard'); if (!el) return;
    const b = el.getBoundingClientRect(), nav = $('#nav').getBoundingClientRect(), h = card.offsetHeight, floor = nav.top - a.top - 8, x = Math.max(8, b.left - a.left - 6), w = Math.min(a.width - 16, b.width + 12), y = Math.max(8, b.top - a.top - 6), gap = 14;
    let bh = b.height + 12; const below = floor - (y + bh) - gap; let cy;
    if (below >= h) cy = y + bh + gap; else if (y - gap - h >= 8) cy = y - gap - h; else { bh = Math.max(90, floor - h - gap - y); cy = floor - h; }
    const from = first || calm() ? null : spot.getBoundingClientRect(); Object.assign(spot.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: bh + 'px' }); card.style.top = cy + 'px';
    if (from && from.width) { spot.animate([{ left: from.left - a.left + 'px', top: from.top - a.top + 'px', width: from.width + 'px', height: from.height + 'px' }, {}], { duration: 380, easing: M.E.out }); M.an(card, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: M.T.enter }); }
  }
  addEventListener('resize', () => place(true));
  addEventListener('keydown', e => { if (!box) return; if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); end('skipped'); } else if (e.key === 'Tab') { const l = [...box.querySelectorAll('button')], k = l.indexOf(document.activeElement), n = e.shiftKey ? (k <= 0 ? l.length - 1 : k - 1) : (k + 1) % l.length; e.preventDefault(); l[n].focus(); } }, true);
  A.tourReplay = () => { V.sheet = null; go('home'); if (V.route === 'home') open(); };
  return { check, first, active: () => !!box };
};
