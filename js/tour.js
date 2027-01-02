/* =====================================================================
 * 新手引導。接在導覽頁（歡迎、打造 Persona、展開故事）後面，在真的畫面上逐一指出功能。
 * 主段：照導覽列順序，首頁、劇本、配對、我（Persona 是什麼、匯入、個人資料、隱私、卡片編輯）。結束後到自己的 Twin。
 * Twin 段：第一次進入自己的 Twin 聊天室時出現。主段被略過的那一次不接著播，下次進聊天室才出現。
 * 兩段各記在帳號的 onboarding.tour 與 onboarding.twin；訪客看過後註冊，不再自動播一次。
 * ===================================================================== */
window.MEEROR_TOUR = function (C) {
  const { M, API, S, V, A, $, esc, ic, go, calm } = C, KEY = 'meeror.tour';
  /* [頁面, 目標, 標題, 說明, 「我的」的分頁, { tap 要使用者親自打開的分頁, label 按鈕文字 }] */
  const MAIN = [
    ['home', '.quick', '從首頁開始', '今日精選和常用功能都在這裡。這排入口可以自己換，按右上方的滑桿圖示就能調整。'],
    ['scripts', '.pgate', '一起走進故事', '用劇本匹配找玩伴，或開房間找朋友。想一個人玩，上面有單人劇本。'],
    ['match', '.acts3', '遇見合得來的人', '一次看一位。先看對方的卡片和符合幾個條件，再用這三個按鍵選擇。選錯可以從照片右上角反悔，也可以換一組人。上方還有精選、喜歡我和探索。'],
    ['persona', '.holo', 'Persona 和 Twin', 'Persona 是 AI 對你的理解，記錄你的個性、喜好和相處方式。Twin 是依照它建立的 AI 分身，說話像你，但一定會標示自己是 AI。', 'overview'],
    ['persona', '.pswcard', 'Persona 只給 AI 用', '這段由 AI 整理，全文只有你看得到，不能直接修改。想補充時，點對話框圖示去和 Twin 聊聊，或匯入更多資料。', 'overview'],
    ['persona', '.pdesc.row', '匯入你的人格', `把提示詞交給 ${window.MeerorEngine.importer.AIS}，再貼回它的回答。要留下哪些內容由你決定。`, 'overview'],
    ['persona', '.frow', '個人資料', '年齡、背景和相處風格都在「資料與權限」。全部自願填寫，每項下方會寫出目前用在哪裡。', 'detail'],
    ['persona', '.legend', '隱私權限', '每一項都能設為公開、僅 Twin 可用或完全私人。一開始只公開最基本的資料，隨時可以改。', 'detail'],
    ['persona', '#pt-card', '換你打開看看', '點亮起來的「卡片編輯」，看看別人眼中的你。', 'overview', { tap: 'card', label: '打開卡片編輯' }],
    ['persona', '.cardme .pic', '這是別人看到的你', '卡片裡是你的照片和個人簡介。點一下就能改，修改會先存成草稿，按「公開」後別人才看得到。', 'card'],
    ['persona', '.cwand', '一鍵生成卡片', '魔法棒會依你公開的資料和風格寫好草稿。不滿意可以復原，也可以自己再改。', 'card']
  ];
  const TWIN = [
    ['chatroom', '.composer', '和你的 Twin 對話', '想到什麼都可以告訴它。不知道聊什麼，就點它給的回覆。'],
    ['chatroom', '.msgs', '它會記錄你的畫像', '聊到重要的喜好和想法，按訊息下方的「記住」，它就會記下來。沒有你的授權，它不會說給別人聽。'],
    ['chatroom', '.chead', '它可以替你聊天', '剛配對到新對象時，它會先幫你開場。每間聊天室都能換你接手，也可以全部關閉，由你選擇。'],
    ['chatroom', '.chead .tname', '風格和權限都能調整', '到「我的」裡的「Twin 設定」，可以改名字、聊天風格、不談的話題和權限。']
  ];
  const PARTS = [['home', '首頁'], ['scripts', '劇本'], ['match', '配對'], ['persona', '我的'], ['chatroom', 'Twin']];
  /* hush：主段剛被略過，這次進聊天室先不打擾；force：從設定重看時接著播 Twin 段 */
  let STEPS = MAIN, from = 'home', then = null, box = null, i = 0, wait = 0, back = null, busy = false, hush = 0, force = false;
  const guest = () => S.user && S.user.email === 'guest@local', keyOf = k => k === 'twin' ? KEY + '.twin' : KEY;
  const flag = (k, v) => { try { if (v === '') localStorage.removeItem(keyOf(k)); else if (v) localStorage.setItem(keyOf(k), v); return localStorage.getItem(keyOf(k)); } catch (e) { return null; } };
  const settled = () => S.user && !(S.user.isNew && !S.interests), self = () => V.route === 'chatroom' && V.chat && V.chat.meta.type === 'twin-self';
  const kind = () => STEPS === TWIN ? 'twin' : 'tour';
  /* 訪客在這台裝置看過後註冊，視為看過 */
  const seen = k => { if (!guest() && flag(k) === 'guest') { flag(k, ''); mark(k, 'done'); } return !!(S.onb && S.onb[k]); };
  async function mark(k, v) { S.onb = Object.assign({}, S.onb || { persona: 'done', stories: 'done' }, { [k]: v }); if (guest()) flag(k, 'guest'); try { await API.onboarding.save(S.onb); } catch (e) { console.warn(e.message); } }

  /* 每次換畫面後檢查：登入完成、停在主要頁面、沒有開著面板，才自動開始 */
  function due() {
    if (!settled() || V.sheet || V.share) return null;
    if (self()) return force || (!hush && !seen('twin')) ? TWIN : null;
    return ['home', 'persona', 'match', 'scripts', 'chat'].includes(V.route) && !seen('tour') ? MAIN : null;
  }
  function check() {
    clearTimeout(wait); if (box) { if (V.route !== STEPS[i][0]) close(); else place(); return; }
    if (hush === 1 && self()) hush = 2; else if (hush === 2 && !self()) hush = 0;
    if (due()) wait = setTimeout(() => { const s = !box && due(); if (s) { force = false; open(s); } }, 700);
  }
  /* 導覽頁結束後直接接上，看完或略過再執行 next。已經看過就回傳 false */
  function first(next) {
    if (seen('tour')) return false; go('home'); if (V.route !== 'home') return false;
    open(MAIN, v => { if (v === 'skipped') hush = 1; next(); }); return true;
  }
  function open(steps, next) { STEPS = steps; from = V.route; then = next || null;
    clearTimeout(wait); V.sheet = null; back = document.activeElement; box = document.createElement('div'); box.className = 'tour'; box.innerHTML = '<div class="tspot" aria-hidden="true"></div><section class="tcard" role="dialog" aria-modal="true" aria-labelledby="tour-t" tabindex="-1"></section>';
    $('#app').append(box); ['#cast', '#view', '#nav', '#sheet'].forEach(q => { $(q).inert = true; }); i = 0; show(0);
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (busy) return; if (!b) { const x = opt().tap && target(), r = x && x.getBoundingClientRect(); if (r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) A.ptab(opt().tap); return; } const v = b.dataset.t; if (v === 'tap') A.ptab(opt().tap); else if (v === 'skip') end('skipped'); else if (v === 'next' && i === STEPS.length - 1) end('done'); else show(i + (v === 'next' ? 1 : -1)); });
    M.an(box, [{ opacity: 0 }, { opacity: 1 }], { duration: M.T.state, easing: 'linear' });
  }
  function close() { if (!box) return; const b = box; box = null; busy = false; ['#cast', '#view', '#nav', '#sheet'].forEach(q => { $(q).inert = false; }); const a = M.an(b, [{ opacity: 1 }, { opacity: 0 }], { duration: M.T.exit, easing: 'linear', fill: 'forwards' }); M.over(a).then(() => b.remove()); if (back && back.isConnected) back.focus({ preventScroll: true }); }
  /* 主段看完或略過後執行 then；沒有 then 就回到開始前的頁面。Twin 段留在聊天室 */
  function end(v) {
    const k = kind(), f = then; then = null; close(); mark(k, v); if (k === 'twin') return; V.ptab = 'overview';
    if (f) return f(v); if (V.route !== from) go(from);
  }
  const opt = () => STEPS[i][5] || {};
  /* 使用者在引導中親自打開分頁後，接著說明那一頁 */
  const did = (k, v) => { if (box && !busy && k === 'ptab' && opt().tap === v) show(i + 1); };
  async function show(n) {
    const first = n === 0 && i === 0, r = STEPS[n][0], tab = STEPS[n][4], turn = tab && V.ptab !== tab; i = n; busy = true;
    if (tab) V.ptab = tab; if (r === 'match') V.mmain = 'rec'; if (r === 'scripts') { V.stab = 'rec'; V.theme = ''; V.tags = []; V.played = ''; V.fmode = ''; V.fsort = ''; V.fkind = ''; V.searching = false; V.q = ''; }
    if (V.route !== r || turn) go(r); if (!box) return; const card = box.querySelector('.tcard'), last = n === STEPS.length - 1, mine = STEPS.filter(x => x[0] === r), at = mine.indexOf(STEPS[n]) + 1, seg = PARTS.findIndex(x => x[0] === r);
    card.innerHTML = `<div class="row between"><span class="small mute">${PARTS[seg][1]}${mine.length > 1 ? `　${at} / ${mine.length}` : ''}</span><button class="tskip" data-t="skip">略過引導</button></div><div class="tseg5" role="img" aria-label="第 ${seg + 1} 段，共 ${PARTS.length} 段">${PARTS.map((x, k) => `<i style="--p:${k < seg ? 1 : k === seg ? at / mine.length : 0}"></i>`).join('')}</div><h2 id="tour-t">${esc(STEPS[n][2])}</h2><p>${esc(STEPS[n][3])}</p>${last && kind() === 'twin' ? '<p class="small mute">想再看一次，從設定裡的「重看新手引導」打開。</p>' : ''}<div class="row between tbtn">${n ? `<button class="btn sm ghost" data-t="back">上一步</button>` : '<span></span>'}<button class="btn sm" data-t="${opt().tap ? 'tap' : 'next'}">${opt().tap ? opt().label : ''}${opt().tap ? '' : !last ? '下一步' : kind() === 'twin' ? '開始聊天' : '認識你的 Twin'}</button></div>`;
    const el = target(); if (el && getComputedStyle(el).position !== 'sticky') { const v = $('#view'), a = v.getBoundingClientRect(), b = el.getBoundingClientRect(); v.scrollTop += b.top - a.top - Math.max(76, Math.min(150, (a.height - b.height) / 3)); }
    place(first); card.focus({ preventScroll: true }); busy = false;
  }
  const target = () => $('#view ' + STEPS[i][1]) || $(`#nav [data-v=${STEPS[i][0]}]`);
  /* 亮框圍住目標，說明放在空間較大的一側 */
  function place(first) {
    if (!box) return; const a = $('#app').getBoundingClientRect(), el = target(), spot = box.querySelector('.tspot'), card = box.querySelector('.tcard'); if (!el) return; spot.classList.toggle('tap', !!opt().tap);
    const b = el.getBoundingClientRect(), nav = $('#nav'), h = card.offsetHeight, floor = (nav.hidden ? a.bottom - 8 : nav.getBoundingClientRect().top) - a.top - 8, x = Math.max(8, b.left - a.left - 6), w = Math.min(a.width - 16, b.width + 12), y = Math.max(8, b.top - a.top - 6), gap = 14;
    let bh = b.height + 12; const below = floor - (y + bh) - gap; let cy;
    if (below >= h) cy = y + bh + gap; else if (y - gap - h >= 8) cy = y - gap - h; else { bh = Math.max(90, floor - h - gap - y); cy = floor - h; }
    const from = first || calm() ? null : spot.getBoundingClientRect(); Object.assign(spot.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: bh + 'px' }); card.style.top = cy + 'px';
    if (from && from.width) { spot.animate([{ left: from.left - a.left + 'px', top: from.top - a.top + 'px', width: from.width + 'px', height: from.height + 'px' }, {}], { duration: 380, easing: M.E.out }); M.an(card, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: M.T.enter }); }
  }
  addEventListener('resize', () => place(true));
  addEventListener('keydown', e => { if (!box) return; if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); end('skipped'); } else if (e.key === 'Tab') { const l = [...box.querySelectorAll('button')], k = l.indexOf(document.activeElement), n = e.shiftKey ? (k <= 0 ? l.length - 1 : k - 1) : (k + 1) % l.length; e.preventDefault(); l[n].focus(); } }, true);
  /* 從設定重看：主段看完接著到 Twin 聊天室；中途略過回首頁 */
  A.tourReplay = () => { V.sheet = null; go('home'); if (V.route !== 'home') return; open(MAIN, v => { const me = S.chats.find(c => c.type === 'twin-self'); if (v === 'skipped' || !me) return go('home'); force = true; C.openChat(me.id); }); };
  return { check, first, did, active: () => !!box };
};
