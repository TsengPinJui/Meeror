/* =====================================================================
 * 玩完後的同伴：結算頁的「加朋友」、點頭像看個人卡片、通知裡的朋友邀請。聊天室看對方的卡片也在這裡。
 * 能不能加、能不能看都由後端決定，畫面只依 status 與 card 顯示。
 *   status：none｜sent｜received｜friend｜unavailable
 * ===================================================================== */
window.MEEROR_FRIENDS = function (C) {
  const { API, S, V, VIEWS, A, $, esc, ic, av, toast, failToast, render, renderSheet, go, openChat } = C;
  const face = (m, size, sid) => m.card ? `<button class="frface" data-a="frCard" data-v="${esc(m.user_id)}|${esc(sid || '')}" aria-label="查看${esc(m.name)}的個人卡片">${av(m.name, m.hue, size)}</button>` : av(m.name, m.hue, size);
  const NOTE = { sent: '接受後就能聊天', received: '想加你為朋友', friend: '你們已經是朋友' };
  const btn = m => ({
    none: `<button class="btn sm" data-a="frAdd">${ic('plus')}加朋友</button>`, received: '<button class="btn sm" data-a="frAdd">接受</button>',
    sent: `<button class="btn sm glass" disabled>${ic('tick')}已邀請</button>`, friend: `<button class="btn sm glass" data-a="inviteFrom" data-v="${esc(m.name)}|${m.hue}|chat">${ic('chat')}聊天</button>`
  })[m.status] || '';
  /* 結算頁的同伴。讀不到狀態時只留名字，評分照常可用 */
  const row = R => { const f = R.friend, m = R.mate; return `<div class="frrow">${f ? face(f, 52, R.session) : av(m.name, R.hue, 52)}<div class="grow"><b>${esc(m.name)}</b>${f && NOTE[f.status] ? `<span class="small mute" role="status">${NOTE[f.status]}</span>` : ''}</div>${f ? btn(f) : ''}</div>`; };
  const paint = () => { const el = $('#frow'); if (el && V.sum) el.innerHTML = row(V.sum); };
  const reload = async () => { [S.chats, S.notes] = await Promise.all([API.chat.list(), API.home.notifications()]); };
  async function load(R) { R.friend = R.session && R.mate ? await API.friends.mate(R.session).catch(e => { console.warn(e.message); return null; }) : null; if (R.friend && R.friend.status === 'received') { await reload(); V.notesSeen = false; } }
  A.frAdd = async () => {
    const R = V.sum, f = R && R.friend; if (!f || f.busy) return; const was = f.status; f.busy = true; if (was === 'none') { f.status = 'sent'; paint(); }
    try { f.status = (await API.friends.add(R.session)).status; if (f.status === 'friend') { await reload(); toast(`你和${f.name}成為朋友了`); } } catch (e) { f.status = was; failToast(e); } finally { f.busy = false; if (V.sum === R) paint(); }
  };
  /* 個人卡片和配對頁同一張，只有對方公開的內容。返回時回到原本的位置 */
  VIEWS.mcard = () => { const o = V.mcard; return o ? `<div class="mrec mone"><div class="dhud"><button class="ibtn" data-a="frBack" aria-label="返回">${ic('back')}</button></div>${C.CARD.view(o.p, { label: o.p.nickname + '的個人卡片', genres: S.profile.genres || [] })}</div>` : ''; };
  A.frCard = async v => { const [id, sid] = v.split('|'), from = V.route; try { const p = await API.friends.card(id, sid); if (V.route !== from) return; V.mcard = { p, v, from, top: $('#view').scrollTop }; go('mcard'); $('[data-a=frBack]').focus({ preventScroll: true }); } catch (e) { failToast(e); } };
  /* 聊天室：點頭像、「更多」選單和往左滑（js/swipe.js）都走這裡。up 是正在往回看的位置，停在最新一則時是 -1 */
  A.chatCard = async id => {
    const c = V.chat; V.sheet = null; renderSheet(); let p; try { p = await API.profile.of(id); } catch (e) { return failToast(e); } if (!c || V.chat !== c) return;
    const m = $('.msgs'), up = m.scrollHeight - m.clientHeight - m.scrollTop > 4 ? m.scrollTop : -1; V.mcard = { p, from: V.route, chat: c.meta.id, up }; go('mcard'); $('[data-a=frBack]').focus({ preventScroll: true });
  };
  async function toChat(o) {
    if (o.busy) return; o.busy = true; try { if (S.chats.some(c => c.id === o.chat)) await openChat(o.chat); else go('chat'); } finally { o.busy = false; }
    if (V.mcard === o) V.mcard = null; const m = $('.msgs'), b = $('.pav-b'); if (m && o.up >= 0) m.scrollTop = o.up; if (b) b.focus({ preventScroll: true });
  }
  A.frBack = () => { const o = V.mcard; if (o && o.chat) return toChat(o); go(o ? o.from : 'home'); if (!o) return; $('#view').scrollTop = o.top; const b = $(`#view [data-a=frCard][data-v="${o.v}"]`); if (b) b.focus({ preventScroll: true }); V.mcard = null; };
  /* 通知裡的朋友邀請。略過不會告訴對方 */
  const note = n => `<div class="feed">${face(n.friend, 40)}<span class="grow">${esc(n.t)}<br><span class="small mute">${esc(n.time)}</span></span><button class="btn sm ghost" data-a="frReply" data-v="${esc(n.friend.user_id)}|0" aria-label="略過${esc(n.friend.name)}的邀請">略過</button><button class="btn sm" data-a="frReply" data-v="${esc(n.friend.user_id)}|1" aria-label="接受${esc(n.friend.name)}的邀請">接受</button></div>`;
  A.frReply = async v => {
    const [id, yes] = v.split('|'), n = S.notes.find(x => x.friend && x.friend.user_id === id);
    try { const r = await API.friends.respond(id, yes === '1'); if (V.sum && V.sum.friend && V.sum.friend.user_id === id) V.sum.friend.status = r.status; if (yes === '1') toast(`你和${n ? n.friend.name : '對方'}成為朋友了`); } catch (e) { failToast(e); }
    await reload(); if (V.sheet && V.sheet.k === 'notes') renderSheet();
  };
  API.realtime.subscribe('friends', async e => {
    if (!S.user) return; const f = V.sum && V.sum.friend; if (e.type === 'accepted' && f && f.user_id === e.user_id) { f.status = 'friend'; paint(); }
    await reload(); if (e.type === 'accepted') toast(`${e.name}接受了，你們可以開始聊天`); if (e.type === 'received') V.notesSeen = false; if (V.route === 'chat' && !V.sheet) render();
  });
  return { row, load, note };
};
