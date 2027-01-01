/* =====================================================================
 * 玩完後的同伴：結算頁的「加朋友」、點頭像看個人卡片、通知裡的朋友邀請。聊天室看對方的卡片也在這裡。
 * 能不能加、能不能看都由後端決定，畫面只依 status 與 card 顯示。
 *   status：none｜sent｜received｜friend｜unavailable
 *   lock：一起玩完的場數還不夠看卡片時是 { left, need }，頭像加一把鎖，點了說明還差幾場並可以邀對方再玩。
 *         對方或劇本作者關閉時沒有 lock，只顯示頭像，不說再玩就看得到
 * ===================================================================== */
window.MEEROR_FRIENDS = function (C) {
  const { API, S, V, VIEWS, SHEETS, A, $, esc, ic, av, img, coverUrl, scriptById, toast, failToast, render, renderSheet, go, openChat } = C;
  const say = (name, k) => window.MeerorEngine.mates.say(name, k);
  const face = (m, size, sid) => m.lock ? `<button class="frface" data-a="frLock" data-v="${esc(m.user_id)}" aria-haspopup="dialog" aria-label="${esc(say(m.name, m.lock))}">${av(m.name, m.hue, size)}<i>${ic('lock')}</i></button>` : m.card ? `<button class="frface${m.unlocked ? ' new' : ''}" data-a="frCard" data-v="${esc(m.user_id)}|${esc(sid || '')}" aria-label="查看${esc(m.name)}的個人卡片">${av(m.name, m.hue, size)}</button>` : av(m.name, m.hue, size);
  const NOTE = { sent: '接受後就能聊天', received: '想加你為朋友', friend: '你們已經是朋友' };
  const btn = m => ({
    none: `<button class="btn sm" data-a="frAdd">${ic('plus')}加朋友</button>`, received: '<button class="btn sm" data-a="frAdd">接受</button>',
    sent: `<button class="btn sm glass" disabled>${ic('tick')}已邀請</button>`, friend: `<button class="btn sm glass" data-a="inviteFrom" data-v="${esc(m.name)}|${m.hue}|chat">${ic('chat')}聊天</button>`
  })[m.status] || '';
  /* 結算頁的同伴。讀不到狀態時只留名字，評分照常可用 */
  const row = R => { const f = R.friend, m = R.mate; return `<div class="frrow">${f ? face(f, 52, R.session) : av(m.name, R.hue, 52)}<div class="grow"><b>${esc(m.name)}</b>${f && NOTE[f.status] ? `<span class="small mute" role="status">${NOTE[f.status]}</span>` : ''}</div>${f ? btn(f) : ''}</div>`; };
  /* 場數：玩完的亮起來。文字已經說了還差幾場，所以不再唸一次 */
  const pips = k => `<span class="frpips" aria-hidden="true">${Array.from({ length: k.need }, (_, i) => `<i class="${i < k.need - k.left ? 'on' : ''}"></i>`).join('')}</span>`;
  /* 結算頁的評分下面：玩完第一場，邀兩人再來一場；讓卡片開放的那一場，說一聲已經可以看了。給同伴 2 星以下就不勸 */
  const more = R => {
    const f = R.friend; if (!f) return ''; const nm = esc(f.name);
    if (f.unlocked) return `<div class="frmore on" role="status"><div class="grow"><b>${nm}的個人卡片開放了</b><span class="small mute">你們一起玩完 ${f.unlocked} 場了</span></div><button class="btn sm" data-a="frCard" data-v="${esc(f.user_id)}|${esc(R.session)}">看卡片</button></div>`;
    if (!f.lock || f.lock.left >= f.lock.need || !f.again || R.mate.stars && R.mate.stars < 3) return '';
    return `<div class="frmore"><div class="grow"><b>和${nm}再來一場？</b><span class="small mute">${pips(f.lock)}${esc(say(f.name, f.lock))}</span></div><button class="btn sm" data-a="frAgain" data-v="${esc(f.user_id)}">再來一場</button></div>`;
  };
  const paint = () => { const R = V.sum; if (!R) return; [['#frow', row], ['#frmore', more]].forEach(([q, f]) => { const el = $(q); if (el) el.innerHTML = f(R); }); };
  const reload = async () => { [S.chats, S.notes] = await Promise.all([API.chat.list(), API.home.notifications()]); };
  async function load(R) { R.friend = R.session && R.mate ? await API.friends.mate(R.session).catch(e => { console.warn(e.message); return null; }) : null; if (!R.friend) return; await reload(); if (R.friend.status === 'received') V.notesSeen = false; }   // 聊天列表也帶著還差幾場，玩完就更新
  A.frAdd = async () => {
    const R = V.sum, f = R && R.friend; if (!f || f.busy) return; const was = f.status; f.busy = true; if (was === 'none') { f.status = 'sent'; paint(); }
    try { f.status = (await API.friends.add(R.session)).status; if (f.status === 'friend') { await reload(); toast(`你和${f.name}成為朋友了`); } } catch (e) { f.status = was; failToast(e); } finally { f.busy = false; if (V.sum === R) paint(); }
  };
  /* 個人卡片和配對頁同一張，只有對方公開的內容。返回時回到原本的位置 */
  VIEWS.mcard = () => { const o = V.mcard; return o ? `<div class="mrec mone"><div class="dhud"><button class="ibtn" data-a="frBack" aria-label="返回">${ic('back')}</button></div>${C.CARD.view(o.p, { label: o.p.nickname + '的個人卡片', genres: S.profile.genres || [] })}</div>` : ''; };
  A.frCard = async v => { const [id, sid] = v.split('|'), from = V.route; try { const p = await API.friends.card(id, sid); if (V.route !== from) return; V.mcard = { p, v, from, top: $('#view').scrollTop }; go('mcard'); $('[data-a=frBack]').focus({ preventScroll: true }); } catch (e) { failToast(e); } };
  /* 還看不到的卡片：說還差幾場，可以直接邀對方再玩 */
  const who = id => [V.sum && V.sum.friend, V.sheet && V.sheet.m, V.chat && V.chat.meta, ...(S.notes || []).map(n => n.friend), ...(S.chats || []), ...(S.mates || [])].find(x => x && (x.user_id || x.userId || x.id) === id) || {};
  const locked = (id, k) => { const m = who(id); V.sheet = { k: 'frLock', m: { user_id: id, name: m.name || '對方', lock: k || m.lock, again: m.again !== false && !m.closing_at } }; renderSheet(); };
  SHEETS.frLock = ({ m }) => `<div class="frlock">${pips(m.lock)}<h3>${esc(say(m.name, m.lock))}</h3><p class="small mute">一起玩完 ${m.lock.need} 場劇本後，你們就能看到彼此公開的個人卡片，哪一部都算。</p></div><div class="stack" style="margin-top:16px">${m.again ? `<button class="btn block" data-a="frAgain" data-v="${esc(m.user_id)}">邀${esc(m.name)}${m.lock.left < m.lock.need ? '再來一場' : '一起玩'}</button>` : ''}<button class="btn line block" data-a="closeSheet">先不用</button></div>`;
  A.frLock = id => locked(id);
  /* 再來一場：選一部兩個人都能玩的，接著走「推薦玩家」的邀請，到等待畫面等對方答應。只有一部時直接送出 */
  let picking = false;
  A.frAgain = async id => {
    if (picking) return; picking = true; const m = who(id), name = m.name || '對方';
    try { const l = await API.playmatch.scriptsWith(id); if (!l.length) return toast(`目前沒有你和${name}都能玩的劇本`); if (l.length === 1) return A.pmSend(id + '|' + l[0].id); V.sheet = { k: 'frAgain', m: { user_id: id, name, online: m.online, lock: m.lock }, l }; renderSheet(); } catch (e) { failToast(e); } finally { picking = false; }
  };
  SHEETS.frAgain = ({ m, l }) => `<h3>和${esc(m.name)}玩哪一部？</h3>${m.online === false ? `<p class="small mute">${esc(m.name)}現在不在線。邀請送出後房間會留著，可以晚點再回來。</p>` : ''}<div class="stack">${l.map(w => { const s = scriptById(w.id); return `<button class="srow" data-a="pmSend" data-v="${esc(m.user_id)}|${esc(w.id)}"><span class="th">${img(coverUrl(s), '')}</span><span class="grow"><b>${esc(w.title)}</b><span class="small mute">${w.done ? '你們一起玩過' : esc((s.genres || []).join('・'))}</span></span>${ic('send')}</button>`; }).join('')}</div>`;
  /* 聊天室：點頭像、「更多」選單和往左滑（js/swipe.js）都走這裡。up 是正在往回看的位置，停在最新一則時是 -1 */
  A.chatCard = async id => {
    const c = V.chat; V.sheet = null; renderSheet(); let p; try { p = await API.profile.of(id); } catch (e) { if (!e.lock) return failToast(e); if (V.chat === c) locked(id, e.lock); return; } if (!c || V.chat !== c) return;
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
  return { row, more, paint, load, note, say };
};
