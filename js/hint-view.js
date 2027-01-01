/* =====================================================================
 * 小提示的畫面。什麼時候出現、次數與間隔都在 js/engine/hints.js，這裡只負責畫出來和記錄。
 * 佔版面裡的一格，不蓋住內容、不搶焦點。看到過半才算出現一次；讀不到紀錄時一律不顯示。
 * 另外放兩個不需要規則的入口：空白畫面的「和 Twin 聊聊」，以及故事結束後的「和 Twin 聊聊這個故事」。
 * ===================================================================== */
window.MEEROR_HINT = function (C) {
  const { API, S, V, A, SHEETS, $, esc, ic, render, renderSheet, toast, failToast, M, TOUR, H } = C, E = window.MeerorEngine.hints, I = window.MeerorEngine.importer, DAY = window.MeerorEngine.day;
  const TEXT = {
    twin: { icon: 'chat', t: '和 Twin 聊聊', home: '說說最近喜歡的事，它會更懂你' },
    import: { icon: 'import', t: '帶入其他 AI 對你的了解', home: `${I.AIS} 都可以，要留哪些由你決定`, persona: '補上你的相處風格，Twin 說話會更像你' }
  };
  const twinOn = () => !S.twin.paused && !S.twin.revoked, room = () => S.chats.find(c => c.type === 'twin-self');
  /* 新手引導還沒看過、補完設定的卡片還在、正在生成 Persona 時都不出現 */
  const ctx = spot => E.ctxOf({ twin: S.twin, style: I.styleCount(S.persona), onboarding: S.onb, busy: !S.user || !room() || TOUR.active() || !(S.onb && S.onb.tour) || V.gen || spot === 'home' && !!C.todoCard() });
  const pick = spot => S.hints ? E.pick(S.hints, ctx(spot), spot, DAY.today()) : null;
  function card(spot) {
    const id = pick(spot), x = TEXT[id]; if (!x) return '';
    return `<section class="hint h-${spot}" aria-label="小提示" data-hint="${id}|${spot}"><button class="hgo" data-a="hintGo" data-v="${id}|${spot}"><i>${ic(x.icon)}</i><span class="grow"><b>${x.t}</b><small>${x[spot]}</small></span></button><button class="ibtn" data-a="hintClose" data-v="${id}" aria-label="不再提示：${x.t}">${ic('close')}</button></section>`;
  }
  /* 先改畫面上的紀錄，再送出；沒送成功下次會重新讀，不影響使用 */
  function mark(id, event, spot) { if (!S.hints) return; S.hints = E.mark(S.hints, id, event, spot, DAY.today()); API.hints.mark(id, event, spot).catch(e => console.warn(e.message)); }
  const did = id => { if (S.hints && !S.hints.done[id]) mark(id, 'done'); };
  /* 剛收起首頁的提醒，同一格不要馬上換成另一張 */
  const quiet = () => mark('', 'quiet');
  /* 真的看得到才算出現一次 */
  let eye = null;
  function sync() {
    if (eye) { eye.disconnect(); eye = null; } const el = $('#view [data-hint]'); if (!el) return; const [id, spot] = el.dataset.hint.split('|'), saw = () => { if (!S.hints.shown.some(x => x.id === id && x.day === DAY.today())) mark(id, 'shown', spot); };
    if (S.hints.shown.some(x => x.id === id && x.day === DAY.today())) return; if (!window.IntersectionObserver) return saw();
    eye = new IntersectionObserver(l => { if (l.some(x => x.isIntersecting) && !V.sheet && !TOUR.active()) { eye.disconnect(); eye = null; saw(); } }, { root: $('#view'), threshold: .5 }); eye.observe(el);
  }
  A.hintGo = v => { const [id, spot] = v.split('|'); mark(id, 'opened', spot); if (id === 'twin') return A.twinChat(); render(); return A.sheet('import'); };
  A.hintClose = id => { mark(id, 'closed'); render(); toast('好，這一則不會再出現'); };
  A.hintsOn = async () => { const was = S.hints, on = !(was && was.on); S.hints = E.turn(was || E.fresh(DAY.today()), on, DAY.today()); render(); try { S.hints = await API.hints.set(on); } catch (e) { S.hints = was; render(); failToast(e); } };

  /* ---------- 固定的入口 ---------- */
  const talkBtn = cls => twinOn() && room() ? `<button class="btn ${cls || 'ghost sm'}" data-a="twinChat">${ic('chat')}和 Twin 聊聊</button>` : '';
  /* 故事結束後：帶著一句還沒送出的話進去，只寫自己玩了哪一部，不寫同伴的事。要不要送由本人決定 */
  const storyBtn = (title, end, cls) => twinOn() && room() && title ? `<button class="btn ${cls}" data-a="twinTell" data-v="${esc(end ? `我剛玩完《${title}》，結局是「${end}」。` : `我剛玩了《${title}》。`)}">${ic('chat')}和 Twin 聊聊</button>` : '';
  A.twinTell = async v => { if (V.route === 'aistory' && A.asLeave) await A.asLeave(); await A.twinChat(); const i = V.route === 'chatroom' && $('#msg-in'); if (i && !i.disabled && !i.value) { i.value = v; i.focus({ preventScroll: true }); } };
  /* 魔法棒在 Persona 找不到依據時，直接給兩條補充的路 */
  SHEETS.needBasis = () => `<h3>還沒有新的依據可以填</h3><p>魔法棒只用 Persona 裡有的資料，不會亂猜。多說一點自己的事，之後再按一次就會有建議。</p><div class="stack" style="margin-top:16px">${talkBtn('block')}<button class="btn ${twinOn() ? 'ghost ' : ''}block" data-a="sheet" data-v="import">${ic('import')}從其他 AI 匯入</button><button class="btn line block" data-a="closeSheet">先不用</button></div>`;
  const needBasis = () => { V.sheet = { k: 'needBasis' }; renderSheet(); };
  return { card, sync, did, quiet, talkBtn, storyBtn, needBasis, on: () => !!(S.hints && S.hints.on) };
};
