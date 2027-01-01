/* =====================================================================
 * 鏡伴 Meeror｜畫面：劇本房間系統與劇本匹配系統（規格書 V1.7 第 11、12 章）
 * 劇本推薦在 app.js 的劇本庫。三個模組各自獨立，分數與資料不共用。
 * 由 app.js 啟動時呼叫，把頁面與動作掛到共用的 VIEWS、SHEETS、A、F。
 * ===================================================================== */
window.MEEROR_PLAY = function (C) {
  const { H, FEEL, M, API, S, V, VIEWS, SHEETS, A, F, $, esc, ic, av, img, TIPS, qm, coverUrl, scriptById, ensureScript, refreshScripts, subTop, toast, failToast, render, renderSheet, go, openChat, closeChat, startRate, sleep, fx, calm, freshRoute } = C;
  const sheet = s => { V.sheet = s; renderSheet(); }, show = r => { V.sheet = null; freshRoute(); go(r); };
  const swRow = (t, d, on, a, v) => `<div class="row between swrow"><span class="grow"><b>${t}</b><br><span class="small mute">${d}</span></span><button class="sw ${on ? 'on' : ''}" role="switch" aria-checked="${!!on}" aria-label="${t}" data-a="${a}"${v ? ` data-v="${v}"` : ''}></button></div>`;
  const duos = () => S.scripts.concat(S.works.filter(w => !S.scripts.some(s => s.id === w.id))).filter(s => s.engine !== 'ai' && s.mode === '雙人' && s.publication_status !== 'draft' && s.rights.play);
  const visTag = r => `<span class="badge dark">${ic(r.visibility === 'public' ? 'users' : 'lock')}${r.visibility === 'public' ? '公開' : '私人'}</span>`;

  /* 劇情由 AI 逐輪寫出，沒有接上時不開始，直接說明原因 */
  async function needAI() { let r; try { r = await API.rooms.ai(); } catch (e) { failToast(e); return false; } if (!r.ready) sheet({ k: 'noAI' }); return r.ready; }
  SHEETS.noAI = () => `<h3>這裡還沒有接上 AI</h3><p>故事的每一輪都由 AI 依你們的選擇即時寫出，沒有接上時不能開始。</p><p class="small mute" style="margin-top:8px">在 Claude 裡打開操作版，並允許使用 Claude，就可以玩。選擇過不允許的話，重新整理頁面後可以再選一次。已經保存的進度不受影響。</p><button class="btn block" style="margin-top:16px" data-a="closeSheet">知道了</button>`;

  /* =====================================================================
   * 房間大廳
   * ===================================================================== */
  const RL = { tab: 'public', q: '', list: null, err: false };
  TIPS.rooms = ['劇本房間', '每個房間最多 2 位玩家。', '公開房間會出現在大廳，滿員後可以觀戰。', '私人房間只有受邀的人，或看到房主招募廣播的人能進入，不開放觀戰。'];
  async function loadRooms() { const k = RL.tab + RL.q; let l = null; try { l = await API.rooms.list(RL.tab, RL.q); } catch (e) { console.warn(e.message); } if (k !== RL.tab + RL.q) return false; RL.err = !l; RL.list = l; paintRooms(); return !!l; }
  const roomRow = r => {
    const act = r.can.enter ? r.resumable ? '接著玩' : '進入' : r.can.wait ? '回到房間' : r.can.join ? '加入' : r.can.spectate ? '觀戰' : '';
    return `<button class="rmrow" data-a="roomPick" data-v="${r.id}"><span class="th">${img(coverUrl(r.script), '')}</span><span class="grow"><b>${esc(r.script.title)}</b>
      <span class="rmeta"><span class="rst ${r.status}">${r.status === 'waiting' ? '等待玩家' : '遊玩中'}</span><span>${r.status === 'waiting' ? '尚未開始' : `第 ${r.round} 輪`}</span></span>
      <span class="rmeta"><span aria-label="玩家 ${r.players} 人，上限 ${r.max} 人">${ic('user')}${r.players}/${r.max}</span>${r.spectators == null ? `<span>${ic('lock')}私人</span>` : `<span aria-label="${r.spectators} 人觀戰">${ic('eye')}${r.spectators}</span>`}${r.is_owner ? '<span>你是房主</span>' : ''}</span></span>${act ? `<span class="ract">${act}</span>` : '<span class="ract off">無法加入</span>'}</button>`;
  };
  const roomsBody = () => RL.err ? '<div class="empty"><p>房間列表沒有載入成功</p><button class="btn sm glass" data-a="roomsReload">再試一次</button></div>' : !RL.list ? '<div class="skel" aria-label="載入中"><i></i><i></i><i></i></div>' : RL.list.length ? RL.list.map(roomRow).join('') : `<div class="empty"><p>${RL.q ? '找不到符合的房間' : RL.tab === 'mine' ? '你還沒有加入任何房間' : '目前沒有公開房間'}</p>${RL.q ? '' : '<button class="btn sm glass" data-a="roomNew">建立房間</button>'}</div>`;
  const paintRooms = () => { const el = $('#rm-list'); if (el) el.innerHTML = roomsBody(); };
  VIEWS.rooms = () => `<div class="lib">${subTop('房間大廳', 'data-a="go" data-v="scripts"', `${qm('rooms')}<button class="ibtn" data-a="roomsReload" aria-label="重新整理">${ic('redo')}</button>`)}<div class="pad">
    <div class="tabs" role="tablist">${[['public', '公開房間'], ['mine', '我的房間']].map(([k, t]) => `<button role="tab" aria-selected="${RL.tab === k}" class="${RL.tab === k ? 'on' : ''}" data-a="roomTab" data-v="${k}">${t}</button>`).join('')}</div>
    <div class="row rfind"><div class="rsearch grow">${ic('search')}<input class="inp" data-i="roomQ" value="${esc(RL.q)}" placeholder="劇本名稱或房號" aria-label="搜尋房間"></div><button class="btn" data-a="roomNew">${ic('plus')}建立房間</button></div><div id="rm-list">${roomsBody()}</div></div></div>`;
  A.roomsOpen = v => { RL.tab = v === 'mine' ? 'mine' : 'public'; RL.q = v && v !== 'mine' ? v : ''; RL.list = null; RL.err = false; show('rooms'); return loadRooms(); };
  A.roomTab = k => { RL.tab = k; RL.list = null; RL.err = false; render(); return loadRooms(); };
  A.roomsReload = async () => { if (await loadRooms()) toast('已更新房間列表'); };
  let qT; C.I.roomQ = el => { RL.q = el.value; clearTimeout(qT); qT = setTimeout(() => loadRooms().catch(console.error), 200); };
  A.roomPick = async (id, el) => {
    try { const r = await API.rooms.get(id); S.other[r.script.id] = r.script;
      if (r.can.enter) return A.enterRoom(id + '|player', el); if (r.can.wait) return waitIn(r); if (r.can.join) return waitIn(await API.rooms.join(id)); if (r.can.spectate) return A.enterRoom(id + '|spectator', el);
      toast(r.status === 'waiting' ? '你目前沒有這部劇本的體驗授權' : '房間已滿');
    } catch (e) { failToast(e); if (V.route === 'rooms') loadRooms(); }
  };
  /* 建立房間：點一下就開好，先是私人房間，邀請名單與「公開房間」開關都在等待畫面 */
  let making = false;
  A.roomNew = async id => { if (!id) return sheet({ k: 'roomNew' }); if (making) return; making = true; try { if (await needAI()) waitIn(await API.rooms.create(id, 'private')); } catch (e) { failToast(e); } finally { making = false; } };
  SHEETS.roomNew = () => `<h3>選一部雙人劇本</h3><div class="stack">${duos().map(w => `<button class="srow" data-a="roomNew" data-v="${w.id}"><span class="th">${img(coverUrl(w), '')}</span><span class="grow"><b>${esc(w.title)}</b><span class="small mute">${esc(w.genres.join('・'))}・${esc(w.stage)}</span></span>${ic('chev')}</button>`).join('')}</div>`;

  /* ---------- 等待畫面：發出邀請、加入或接受邀請就是同意，人在這個畫面就算準備好，兩人都在就開始。離開時取消準備 ---------- */
  function waitIn(r) {
    const from = V.route === 'waiting' ? V.wrFrom : V.route; leaveWaiting(r.id); S.other[r.script.id] = r.script; V.wr = r; V.wrFrom = from; V.wrFail = false; V.wrAsk = null; V.wrOff = API.realtime.subscribe('lobby:' + r.id, onLobby); show('waiting'); API.rooms.watch(r.id).catch(console.warn);
    if (r.status === 'playing') return A.enterRoom(r.id + '|player');
    if (!r.seats.find(s => s.me).ok) A.roomOk(); if (r.is_owner && r.seats.some(s => s.empty)) loadAsk(r);
  }
  const mateOf = r => r.seats.find(s => !s.me);
  /* 沒邀請任何人的私人房間，離開就關閉，不留在「我的房間」 */
  async function leaveWaiting(next) {
    const r = V.wr; if (V.wrOff) V.wrOff(); V.wrOff = null; V.wr = null; if (!r || r.id === next || r.status !== 'waiting') return; const m = mateOf(r);
    try { if (r.is_owner && m.empty && !m.invited && !r.cast && r.visibility === 'private') await API.rooms.quit(r.id); else if (r.seats.find(s => s.me).ok) await API.rooms.confirm(r.id, false); } catch (e) { console.warn(e.message); }
  }
  function onLobby(e) {
    if (!V.wr || V.route !== 'waiting') return; const mate = e.room.seats.find(s => !s.me && !s.empty);
    if (e.type === 'start') { H.play('together'); showWr(e.room); setTimeout(() => { if (V.route === 'waiting' && V.wr && V.wr.id === e.room.id) openCover(show => A.enterRoom(e.room.id + '|player', null, show)); }, calm() ? 700 : 1000); return; }
    if (e.type === 'joined' && mate) { H.play('ok'); toast(mate.name + '加入了'); } showWr(e.room);
  }
  /* 更新等待畫面：剛確認的座位亮起來，雙方都確認時兩個座位依序亮 */
  function showWr(r) {
    const old = V.wr, key = x => x.status + x.seats.map(s => [s.name, s.ok, s.invited, s.twin].join()).join('|') + !!x.cast + x.visibility; V.wr = r; if (old && key(old) === key(r)) return;
    const go = r.status === 'playing', lit = r.seats.map((s, i) => s.ok && (go || !old || !old.seats[i].ok)); render();
    lit.forEach((on, i) => { if (on) fx(`.wseat:nth-child(${i + 1})`, go && i ? 'fx-seat2' : 'fx-seat', 1100); });
  }
  /* 故事封面從等待畫面放大成全螢幕，房間準備好後淡出 */
  function openCover(enter) { return M.gate(M.pick($('.wcover')), enter); }
  const secText = C.secText = n => n < 60 ? n + ' 秒' : n % 60 ? `${Math.floor(n / 60)} 分 ${n % 60} 秒` : n / 60 + ' 分鐘';
  /* Twin 代選要由玩家自己打開才算同意，每次都從關閉開始；匹配或加入房間都不會自動取得 */
  TIPS.waiting = () => { const r = V.wr || { think_seconds: 60 }; return ['開始之前', '兩個人都在這個畫面時，故事就會開始。先離開的話，會等你回來。', '公開房間會出現在大廳，其他人可以自己加入或觀戰；私人房間不開放觀戰。', `每輪思考時間 ${secText(r.think_seconds)}，每人每輪可以延長一次 60 秒。`, 'Twin 只有在你打開時，才會在這個房間逾時代選。']; };
  const twinRow = (on, a) => swRow('逾時由 Twin 代選', '關閉時，逾時由同伴決定', on, a);
  /* 邀請名單直接放在等待畫面，點一下就送出 */
  async function loadAsk(r) {
    const known = S.chats.filter(x => x.type === 'human' && x.userId && !x.flower && !x.closing_at).map(x => ({ id: x.userId, name: x.name, hue: x.hue, tag: '聊過天' })), c = await API.playmatch.candidates({ scope: 'one', ids: [r.script.id] }).catch(e => { console.warn(e.message); return { list: [] }; });
    if (!V.wr || V.wr.id !== r.id) return; V.wrAsk = known.concat(c.list.filter(p => p.eligible && !known.some(k => k.id === p.id)).map(p => ({ id: p.id, name: p.name, hue: p.hue, tag: `劇本契合度${p.score == null ? '未知' : ' ' + p.score + '%'}` }))); if (V.route === 'waiting') render();
  }
  const askList = (r, invited) => `${invited ? `<details class="enode wask"><summary>改邀其他人${ic('down')}</summary>` : '<section class="wask"><h2 class="pmh">邀請誰一起玩？</h2>'}${r.cast ? `<button class="srow caste" data-a="castStop" data-v="${r.id}" aria-label="招募廣播中，點一下停止"><i>${ic('horn')}</i><span class="grow"><b>招募廣播中</b></span><span class="ract">停止</span></button>` : C.CAST.entry(r.script.id, true)}
    ${!V.wrAsk ? '<div class="skel" aria-label="載入中"><i></i><i></i></div>' : V.wrAsk.map(p => { const on = p.name === invited; return `<button class="srow" data-a="roomAskOne" data-v="${esc(p.id)}" ${on ? 'disabled' : ''}>${av(p.name, p.hue, 44)}<span class="grow"><b>${esc(p.name)}</b><span class="small mute">${on ? '已邀請' : esc(p.tag)}</span></span>${ic(on ? 'tick' : 'send')}</button>`; }).join('')}${invited ? '</details>' : '</section>'}`;
  VIEWS.waiting = () => {
    const r = V.wr; if (!r) return ''; const me = r.seats.find(s => s.me), mate = mateOf(r), going = r.status === 'playing', ask = r.is_owner && !going && mate.empty;
    return `<div class="lib">${subTop('等待開始', 'data-a="wrBack"', visTag(r) + qm('waiting'))}<div class="pad stack">
      <div class="wcover">${img(coverUrl(r.script), '')}<h1>${esc(r.script.title)}<small>房號 ${esc(r.id.toUpperCase())}</small></h1></div>
      <div class="wseats">${r.seats.map(s => `<div class="wseat ${s.ok ? 'ok' : ''}">${s.empty ? `<span class="wempty">${ic('user')}</span>` : av(s.name, s.hue, 56)}<b>${s.empty ? s.invited ? '已邀請' + esc(s.invited) : '等待玩家' : esc(s.name) + (s.me ? '（你）' : '')}</b><span class="small mute">${esc(s.role)}</span>${s.empty ? '' : `<span class="small ${s.ok ? 'okt' : 'mute'}">${s.ok ? s.twin ? '準備好了・Twin 可代選' : '準備好了' : s.me ? '準備中' : '暫時不在'}</span>`}</div>`).join('')}</div>
      ${going ? '<p class="wgo" role="status">兩人都到齊了，故事開始</p>' : `${V.wrFail ? '<button class="btn block" data-a="roomOk">準備好了</button>' : ''}${r.twin_ready ? twinRow(me.twin, 'waitTwin') : ''}${ask ? (mate.invited ? '' : swRow('公開房間', '其他人可以自己加入和觀戰', r.visibility === 'public', 'waitPub')) + askList(r, mate.invited) : ''}<button class="tlink" data-a="roomQuit">${r.is_owner ? '關閉房間' : '離開房間'}</button>`}</div></div>`;
  };
  const upWr = async f => { const id = V.wr.id; try { const r = await f(id); if (V.wr && V.wr.id === r.id) { V.wrFail = false; showWr(r); } } catch (e) { if (V.wr && V.wr.id === id) { V.wrFail = !V.wr.seats.find(s => s.me).ok; render(); } failToast(e); } };
  A.roomOk = async () => { const id = V.wr.id, ok = await needAI(); if (!V.wr || V.wr.id !== id) return; if (!ok) { V.wrFail = true; return render(); } return upWr(() => API.rooms.confirm(id, true, false)); };
  A.waitTwin = () => { const on = !V.wr.seats.find(s => s.me).twin; return upWr(id => API.rooms.confirm(id, true, on)); };
  A.waitPub = () => { const to = V.wr.visibility === 'public' ? 'private' : 'public'; return upWr(async id => { const r = await API.rooms.setVisibility(id, to); if (to === 'public') API.rooms.watch(id).catch(console.warn); return r; }); };
  const wrTo = f => f === 'rooms' ? A.roomsOpen(RL.tab) : show(['home', 'pmatch'].includes(f) ? f : 'scripts');
  A.wrBack = async () => { const f = V.wrFrom; await leaveWaiting(); return wrTo(f); };
  A.roomQuit = async () => { const r = V.wr, f = V.wrFrom; V.wr = null; if (V.wrOff) V.wrOff(); V.wrOff = null; try { await API.rooms.quit(r.id); toast(r.is_owner ? '房間已關閉' : '已離開房間'); } catch (e) { failToast(e); } return wrTo(f); };
  A.roomAskOne = async id => { await upWr(x => API.rooms.invite(x, id)); };
  C.waitIn = waitIn; C.showWr = showWr; C.duos = duos;

  /* ---------- 聊天室裡的房間邀請 ---------- */
  C.inviteCard = m => {
    const s = scriptById(m.script), st = m.status, b = (a, v, t, k = '') => `<button class="btn sm grow ${k}" data-a="${a}" data-v="${esc(v)}">${t}</button>`;
    const act = !s.id || !s.rights.play ? '<p class="note">這部作品目前無法體驗</p>' : m.room_id && st === 'accepted' ? b('goRoom', m.room_id, '前往房間') : m.room_id && m.me ? `<p class="small">等待對方回覆</p>${b('goRoom', m.room_id, '前往房間')}` : st === 'pending' ? b('inviteYes', m.invite_id, '接受邀請') + b('inviteNo', m.invite_id, '婉拒', 'glass') : `${st === 'declined' ? '<p class="small">已婉拒</p>' : ''}${b('openScript', s.id, '看這部劇本')}`;
    return `<div class="inv ${m.me ? 'me' : ''}"><div class="im">${img(coverUrl(s), '')}</div><div class="in">${m.from ? `<span class="small" style="color:#a9c4ff">${esc(m.from)} ${st ? '邀請你一起玩' : '分享了劇本'}</span><br>` : ''}<b>${esc(s.title)}</b><p class="small" style="color:#c3cbe0">${esc((s.genres || []).join('・'))}・${esc(s.mode)}${st ? '・' + (m.room === 'public' ? '公開房間，可觀戰' : '私人房間') : ''}</p><div class="row iact">${act}</div>${C.brandMark()}</div></div>`;
  };
  A.inviteYes = async id => { try { const r = await API.rooms.respondInvite(id, true); closeChat(); waitIn(r); } catch (e) { failToast(e); } };
  A.inviteNo = async id => { try { await API.rooms.respondInvite(id, false); toast('已婉拒邀請'); } catch (e) { failToast(e); } };
  A.goRoom = async id => { try { const r = await API.rooms.get(id); if (V.route === 'chatroom') closeChat(); r.can.enter ? await A.enterRoom(id + '|player') : waitIn(r); } catch (e) { failToast(e); } };
  A.shareTo = async chatId => {
    const id = V.sheet.script, s = scriptById(id), c = S.chats.find(x => x.id === chatId), person = c.type === 'human' || c.type === 'group';
    let room = null; try { if (s.mode === '雙人' && person) room = (await API.rooms.inviteByChat(id, chatId, 'private')).room; else await API.chat.send(chatId, { kind: 'invite', script: id }); } catch (e) { return failToast(e); }
    V.sheet = null; S.chats = await API.chat.list(); if (room && V.route !== 'chatroom') return waitIn(room); await openChat(chatId); toast(s.mode === '雙人' && person ? '已送出邀請' : '已分享劇本');
  };

  /* =====================================================================
   * 房間內：遊玩、觀戰、留言、投票、接替
   * ===================================================================== */
  const speaker = (R, w) => {
    if (w === 'host') return ['host', '主持人']; if (w === 'side') return ['sys sideh', '']; if (/^[np]:/.test(w)) return ['', w.slice(2) + '・劇中角色'];
    if (w === 'partner') { const p = R.as === 'spectator' ? R.seats[1] || R.left : R.partner; return ['', p ? p.name + '・' + p.role : (R.story.roles || {}).partner || '同伴']; } return ['', ''];
  };
  const adoptRoom = (R, r) => Object.assign(R, { as: r.as, seat: r.seat, role: r.role, owner: r.is_owner, partner: r.partner, seats: r.seats, state: r.state, need: r.need, clock: r.clock });
  const voteRows = v => v.options.map((o, i) => { const pct = v.total ? Math.round(v.counts[i] / v.total * 100) : 0, spec = V.room.as === 'spectator' && !v.closed;
    return spec ? `<button class="choice ${V.room.myVote === i ? 'on' : ''}" data-a="vote" data-v="${i}" aria-pressed="${V.room.myVote === i}"><span class="bar" style="width:${pct}%"></span><span>${esc(o)}<span class="pct">${pct}%</span></span></button>`
      : `<div class="vrow"><div class="row between"><span>${esc(o)}</span><b class="pct">${pct}%</b></div><div class="b"><i class="bar" style="width:${pct}%"></i></div></div>`; }).join('');
  const secLeft = v => Math.max(0, Math.ceil((v.ends_at - Date.now()) / 1000)), leftText = v => { const n = secLeft(v); return n >= 60 ? `剩 ${Math.floor(n / 60)} 分 ${n % 60} 秒` : `剩 ${n} 秒`; };
  function votePanel(R) {
    const v = R.vote, player = R.as === 'player'; if (R.type !== 'public' || R.phase === 'end') return '';
    if (!v) return '';
    return `<div class="vote"><div class="row between"><b>${esc(v.question)}</b><span class="small" id="v-left">${v.closed ? '已結束' : leftText(v)}</span></div><p class="small vsub">${esc(v.by)}發起・${v.applies === 'choice' ? '參考用於這一輪的選擇' : '一般意見'}・共 <span id="v-total">${v.total}</span> 票</p>${voteRows(v)}
      <p class="note">只給玩家參考，不會自動改變劇情。${!player && !v.closed ? '結束前可以改票。' : ''}</p>${player && !v.closed ? '<button class="btn sm glass" data-a="voteEnd">提前結束投票</button>' : ''}</div>`;
  }
  /* 投票進行中只更新數字，避免按鈕在點擊途中被換掉 */
  function paintVote(old) {
    const R = V.room, box = $('#r-vote'); if (!R || !box) return; const v = R.vote;
    if (!old || !v || old.id !== v.id || old.closed !== v.closed) { box.innerHTML = votePanel(R); return; }
    box.querySelectorAll('.pct').forEach((el, i) => { const p = v.total ? Math.round(v.counts[i] / v.total * 100) : 0; el.textContent = p + '%'; box.querySelectorAll('.bar')[i].style.width = p + '%'; }); $('#v-total').textContent = v.total;
  }
  const tick = setInterval(() => { const R = V.room, el = $('#v-left'); if (R && el && R.vote && !R.vote.closed) el.textContent = leftText(R.vote); }, 1000); void tick;
  const crowdMsgs = R => R.comments.filter(c => c.channel === R.chan && !(R.hideComments && c.from === 'spectator' && !c.me)).slice(-5);
  const crowdList = R => crowdMsgs(R).map(c => `<div><b>${esc(c.by)}${c.from === 'player' ? '（玩家）' : ''}</b> ${esc(c.text)}</div>`).join('') || `<p class="note">${R.hideComments ? '已遮蔽觀戰留言' : '還沒有留言'}</p>`;
  const crowdPanel = R => { if (R.type !== 'public') return ''; const can = R.chan === 'public' || R.as === 'spectator';
    return `<section class="crowd" aria-label="留言"><div class="seg" role="tablist">${[['public', '公開頻道'], ['spectator', '觀戰頻道']].map(([k, t]) => `<button role="tab" aria-selected="${R.chan === k}" class="${R.chan === k ? 'on' : ''}" data-a="roomChan" data-v="${k}">${t}</button>`).join('')}</div><div class="comments" id="r-msgs">${crowdList(R)}</div>
      ${can ? `<form class="row" data-s="roomMsg"><input class="inp grow" id="msg-in" name="t" maxlength="100" autocomplete="off" placeholder="${R.chan === 'public' ? '在公開頻道留言' : '在觀戰頻道留言'}" aria-label="留言"><button class="ibtn" type="submit" aria-label="送出">${ic('send')}</button></form>` : '<p class="note">觀戰頻道只有觀戰者可以發言。</p>'}</section>`; };
  /* 揭曉：自己的選項亮起來，下面接著同伴面對的事與選擇 */
const tagsOf = l => l.length ? `<i class="ctags">${l.map(w => `<i class="${w.me ? 'me' : ''}">${esc(w.name)}</i>`).join('')}</i>` : '', whoOf = R => (R.reveal && R.reveal.who) || [];
  const whoTags = (R, i) => tagsOf(whoOf(R).filter(w => w.me && w.idx === i));
  const shownAs = (R, i) => whoOf(R).some(w => w.me && w.idx === i) ? 'won' : 'lost';
  const ownRows = R => whoOf(R).filter(w => w.t && (!w.me || w.idx < 0)).map(w => `<div class="choice won ${w.me ? '' : 'mate'}"><span>${tagsOf([w])}${w.me ? '<em class="key">＋</em>' : w.facing ? `<small>${esc(w.facing)}</small>` : ''}${esc(w.t)}</span></div>`).join('');
  const mine = R => R.as === 'player' && R.need.includes(R.seat);
  const vacancy = R => {
    if (!R.left) return ''; const head = `<b>${esc(R.left.name)}（${esc(R.left.role)}）已離開</b>`;
    if (R.as === 'spectator') return `<div class="vote gap">${head}<p class="small">${R.asked ? `已送出申請，等待房主${esc(R.ownerName || '')}確認…` : '角色開放接替。接替後會沿用原角色與故事，不會重來。'}</p><button class="btn block" data-a="takeover" ${R.asked ? 'disabled' : ''}>${ic('hand')}${R.asked ? '等待房主確認' : '申請接替角色'}</button></div>`;
    return `<div class="vote gap">${head}<p class="small">${R.owner ? '你是房主，選一位觀戰者接替後就能繼續。' : '等待房主確認接替的人。'}</p>${R.owner ? R.applicants.map(a => `<div class="appl">${av(a.name, a.hue, 40)}<span class="grow"><b>${esc(a.name)}</b><span class="small">${esc(a.bio || '沒有開放個人簡介')}</span></span><button class="btn sm" data-a="seatYes" data-v="${esc(a.id)}">同意</button><button class="btn sm glass" data-a="seatNo" data-v="${esc(a.id)}">婉拒</button></div>`).join('') || '<p class="note">等待觀戰者申請…</p>' : ''}</div>`;
  };
  /* 每部作品與每個場景有自己的色調，只用在小面積的標示 */
  const TINT = { SC001: '#b9c3ea', SC002: '#b7c4c2', SC003: '#e2b48f', SC004: '#e9bdb0', SC005: '#b9acd6', SC006: '#dfba8c', SC007: '#a9b9e6' };
  C.tint = a => `--ac:${TINT[a && a.scene_asset_id] || '#c9ced8'}`;
  /* 思考時間：平時是一條慢慢縮短的細線，最後 10 秒才加重 */
  const clockLeft = c => Math.max(0, Math.ceil((c.ends_at - Date.now()) / 1000)), mmss = n => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
  const clockHint = (R, n) => R.as === 'spectator' ? '玩家思考中' : n > 10 || !mine(R) ? '思考時間' : '沒有選的話，你的角色先維持原狀';
  function clockBar(R) {
    const c = R.clock; if (!c || c.node !== R.node || R.reveal || R.phase !== 'choose' || R.left) return ''; const n = clockLeft(c), used = R.as === 'player' && c.used[R.seat];
    return `<div class="clock ${n <= 10 ? 'low' : ''}"><i class="cl"><i style="width:${n / c.total * 100}%"></i></i><span class="ct" role="timer">${mmss(n)}</span><span class="ch">${clockHint(R, n)}</span>${R.as === 'player' ? `<button data-a="extend" ${used ? 'disabled' : ''}>${used ? '已延長' : '延長 60 秒'}</button>` : ''}</div>`;
  }
  const paintClock = () => { const R = V.room, box = $('#r-clock'); if (R && box) box.innerHTML = clockBar(R); };
  setInterval(() => {
    const R = V.room, box = $('#r-clock .clock'); if (!R || !box || !R.clock) return; const n = clockLeft(R.clock);
    box.classList.toggle('low', n <= 10); box.querySelector('.ct').textContent = mmss(n); box.querySelector('.ch').textContent = clockHint(R, n); box.querySelector('.cl i').style.width = n / R.clock.total * 100 + '%'; if (R.as === 'player') FEEL.clock(n, box.querySelector('.ct'));
  }, 500);
  A.extend = async () => { try { await API.rooms.extendTime(V.room.id); } catch (e) { failToast(e); } };
  A.simExtend = async () => { V.sheet = null; renderSheet(); try { await API.rooms.simulateExtend(V.room.id); } catch (e) { failToast(e); } };
  A.simIdle = async () => { V.sheet = null; renderSheet(); try { await API.rooms.simulateIdle(V.room.id); toast('同伴下一次不會選，等時間到就會繼續'); } catch (e) { failToast(e); } };
  const lineHtml = l => !l.t ? '' : l.cls === 'away' ? `<div class="line away">${l.who ? `<span class="who">${esc(l.who)}</span>` : ''}${esc(l.t)}</div>` : `<div class="line ${l.cls}">${l.who && l.cls !== 'host' ? `<span class="who">${esc(l.who.replace('・劇中角色', ''))}</span>` : ''}${esc(l.t)}</div>`;
  /* 畫面只留這一輪的文字，之前的內容收在「前情」 */
  VIEWS.room = () => {
    const R = V.room; if (!R) return ''; const s = R.script, node = R.story.nodes[R.node] || {}, pub = R.type === 'public', spec = R.as === 'spectator', end = R.phase === 'end';
    const choosing = R.phase === 'choose' && !R.left && mine(R), tool = (a, v, i, t) => `<button data-a="${a}"${v ? ` data-v="${v}"` : ''}>${ic(i)}<span>${t}</span></button>`;
    return `<div class="room ${end ? 'fin' : ''}" style="${C.tint(R.scene.asset)}"><div class="fg"><header class="rtop"><button class="ibtn" data-a="exitRoom" aria-label="離開房間">${ic('back')}</button>
       <div class="t"><b>${esc(s.title)}</b><span>${end ? '' : `<b class="rno">第 ${R.round} 輪</b>・`}${spec ? '觀戰中' : esc(R.role)}</span></div>${pub ? `<span class="eyes" aria-label="${R.spectators} 人觀戰">${ic('eye')}${R.spectators}</span>` : ''}${C.musicBtn()}<button class="ibtn" data-a="sheet" data-v="roomMenu" aria-label="房間選單">${ic('more')}</button></header>
     <div class="bgspace"></div>
     <div class="story" aria-live="polite">${R.log.slice(R.from).filter(l => !(end && l.cls === 'sys' && l.t.startsWith('結局：'))).map(lineHtml).join('')}</div>
     ${end ? `<div class="finale"><span>結局</span><h1>${esc(R.endTitle)}</h1><button class="btn block" data-a="${spec ? 'leaveRoom' : 'toSummary'}">${spec ? '離開房間' : '回顧這段故事'}</button></div>` : ''}
     ${!end && node.groups && R.phase !== 'settle' ? node.groups.map(g => `<div class="choices watch"><p class="facing"><b>${esc(g.name)}</b>${esc(g.facing)}</p>${g.choices.map((c, i) => `<div class="choice ${R.reveal ? R.reveal.picks.some(p => p.name === g.name && p.t === c) ? 'won' : 'lost' : ''}"><span><em class="key">${'ABCD'[i]}</em>${esc(c)}</span></div>`).join('')}</div>`).join('') + `<div id="r-clock">${clockBar(R)}</div>` : ''}
     ${!end && !node.groups && node.asking && R.phase !== 'settle' ? `${node.facing && mine(R) ? `<p class="facing">${esc(node.facing)}</p>` : ''}<div class="choices ${R.reveal ? 'shown' : ''}">${node.choices.map((c, i) => `<button class="choice ${R.reveal ? shownAs(R, i) : R.pick === i ? 'on' : ''}" ${choosing ? `data-a="choose" data-v="${i}"` : 'disabled'}><span>${whoTags(R, i)}<em class="key">${'ABCD'[i]}</em>${esc(c.t)}</span></button>`).join('')}${R.reveal ? ownRows(R) : ''}
        ${R.reveal && R.reveal.rule ? `<p class="ruled" role="status">${esc(R.reveal.rule)}</p>` : !R.reveal && R.phase === 'wait' && R.pick === -1 ? `<p class="hintl">你的行動：${esc(R.own)}</p>` : ''}${!R.reveal && R.phase === 'wait' && !spec && !R.solo ? `<p class="hintl">等待${esc((R.partner || { name: '對方' }).name)}選擇…</p>` : ''}${!R.reveal && R.phase === 'choose' && !spec && !mine(R) ? `<p class="hintl">這部劇本由${esc((R.partner || { name: '同伴' }).name)}做選擇…</p>` : ''}</div>
        ${choosing ? `<form class="stcomp rown" data-s="roomOwn"><label class="sr" for="r-own">自訂行動</label><textarea class="inp" id="r-own" rows="2" maxlength="200" placeholder="或者，寫下你自己的行動" data-i="roomOwn">${esc(R.text)}</textarea><button class="btn">行動</button></form>` : ''}<div id="r-clock">${clockBar(R)}</div>` : ''}
     ${R.phase === 'settle' && !R.left ? R.err ? `<div class="stnote rset" role="alert"><p>${esc(R.err)}</p><p class="note">${spec ? '再試一次會從這一輪繼續。' : '選擇已經存好，再試一次會從這裡繼續。'}</p><button class="btn sm" data-a="roomRetry">再試一次</button></div>` : `<p class="stthink rset" role="status">${!R.node || R.node === 'r0' ? '故事正在開始' : spec || !R.solo ? '故事正在回應兩個人的選擇' : '故事正在回應你的選擇'}</p>` : ''}
     ${vacancy(R)}<div id="r-vote">${votePanel(R)}</div>
     <nav class="rtools" aria-label="房間工具">${tool('sheet', 'recap', 'book', '前情')}${tool('sheet', 'storyState', 'layers', '狀態')}${pub ? tool('toCrowd', '', 'chat', '觀眾席') : ''}${pub && !spec && !end ? tool('voteNew', '', 'hand', '投票') : ''}</nav></div>${crowdPanel(R)}</div>`;
  };
  A.toCrowd = () => { const el = $('.crowd'); if (el) el.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'end' }); };
  SHEETS.recap = () => { const R = V.room, l = R.log.slice(0, R.from); return `<h3>前情</h3><div class="recap">${l.map(lineHtml).join('') || '<p class="mute">故事才剛開始。</p>'}</div>`; };
  SHEETS.storyState = () => {
    const x = V.room.state, Q = { active: '進行中', done: '已完成', failed: '失敗' }, C2 = { active: '', left: '已離場', dead: '已死亡' }, li = l => l.map(([k, v]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`).join('');
    const rows = [['現在', [x.place && ['地點', x.place], x.time && ['時間', x.time]].filter(Boolean)], ['目標', x.quests.map(q => [q.name, Q[q.status] || ''])], ['遇過的人', x.characters.map(c => [c.name, [C2[c.status], c.place, c.attitude].filter(Boolean).join('・')])], ['已經知道的事', x.facts.map(f => [f.key, f.value])]].filter(r => r[1].length);
    return `<h3>故事狀態</h3>${x.situation ? `<p>${esc(x.situation)}</p>` : ''}<p class="small mute">屬於角色與故事。有人接替時會完整保留，前一位玩家的個人資料不會交接。</p>${rows.map(([t, l]) => `<h4 class="qh">${t}</h4><ul class="sstate">${li(l)}</ul>`).join('')}`;
  };
  SHEETS.roomMenu = () => {
    const R = V.room, pub = R.type === 'public', sc = R.scene;
    return `<h3>故事選單</h3><p class="small mute">${R.solo ? '單人劇本' : pub ? '公開房間：開放觀戰、投票與留言' : '私人房間：只有受邀玩家，不開放觀戰'}。</p>
      ${R.solo ? '' : `<ul class="sstate">${R.seats.map((p, i) => `<li><span>玩家 ${'AB'[i]}・${p ? esc(p.name) + (p.owner ? '（房主）' : '') : '空位'}</span><b>${p ? esc(p.role) : ''}</b></li>`).join('')}</ul><p class="note">房主只負責邀請、審核接替和關閉房間。${R.need.length < 2 ? '作者設定這部劇本只由其中一位玩家選擇。' : '你們在同一個世界，各自面對自己的處境，只替自己的角色選。兩邊的選擇都會影響對方和這個世界。'}</p>`}
      ${pub ? swRow('遮蔽觀戰留言', '兩個頻道都不顯示觀戰者的留言', R.hideComments, 'hideComments') : ''}
      ${C.READ.rows()}<div class="setgrp"><div>${C.feelRows()}</div></div>
      ${sc.failed ? '<p class="note">背景載入失敗，已改用中性背景，劇情照常進行</p>' : ''}
      ${R.as === 'player' && R.partner && !R.tryout ? '<button class="btn ghost block" style="margin-top:14px" data-a="rsSwitch">換到這個聊天室的其他故事</button>' : ''}
      <div class="row pair" style="margin-top:14px">${R.as === 'player' && R.phase !== 'end' ? '<button class="btn glass grow" data-a="endStory">結束故事</button>' : ''}<button class="btn danger grow" data-a="leaveRoom">離開房間</button></div>
      ${API.isMock ? `<details class="rdev"><summary>原型測試工具</summary>${swRow('模擬背景圖片載入失敗', '測試用：劇情與選項仍可正常操作', R.simFail, 'simFail')}
      ${API.isMock && R.as === 'player' && R.owner && pub && !R.left && R.phase === 'choose' ? '<button class="btn line block" style="margin-top:8px" data-a="simLeave">測試用：讓同伴離開</button>' : ''}
      ${API.isMock && R.as === 'player' && R.partner && R.clock && !R.clock.used[R.seat === 'A' ? 'B' : 'A'] ? '<button class="btn line block" style="margin-top:8px" data-a="simExtend">測試用：讓同伴延長時間</button>' : ''}
      ${R.as === 'player' && R.partner && R.phase === 'choose' ? '<button class="btn line block" style="margin-top:8px" data-a="simIdle">測試用：讓同伴這一輪不選</button>' : ''}
      <p class="small" style="margin-top:12px">場景檢索結果</p><pre class="prompt" style="font-size:12px;margin-top:8px">${esc(JSON.stringify({ need: sc.need, result: sc.asset ? { scene_asset_id: sc.asset.scene_asset_id, source: sc.source, fallback: sc.fallback, match_score: sc.bg.match_score, effects: sc.bg.effects, usage_rights: sc.asset.usage_rights } : { fallback: 'neutral' } }, null, 2))}</pre></details>` : ''}`;
  };
  /* 只有公開房間離開後回不來，才需要先問；其他情況進度會保留，直接離開。想結束故事從「故事選單」 */
  SHEETS.exitRoom = () => { const R = V.room;
    return `<h3>要離開這個故事嗎？</h3><p class="small mute">離開後不能回來續玩，角色會開放給觀戰者接替。</p><div class="stack" style="margin-top:16px"><button class="btn danger block" data-a="leaveRoom">離開</button><button class="btn line block" data-a="endStory">${R && R.partner ? `問${esc(R.partner.name)}要不要一起結束` : '結束故事，看結算'}</button></div>`; };

  /* show：進入鏡子的動畫還在播時，先把劇情、場景和圖都載好，等它走進鏡子再換畫面。這段時間收到的房間事件先留著，換好畫面後依序處理 */
  async function openRoom(room, show) {
    const sc = scriptById(room.script_id), { now, intro } = room.story, story = { ...room.story, nodes: { r0: intro } }, first0 = now || intro; if (now) story.nodes[now.id] = now; let held = show ? [] : null, first = null;
    const unsub = API.realtime.subscribe('room:' + room.id, e => held ? held.push(e) : onRoomEvent(e));
    if (show) { let ok = false; try { first = await askScene(first0.scene); await M.ready(API.scenes.url(first.asset)); ok = await show(); } finally { if (!ok) unsub(); } if (!ok) return; }
    V.sheet = null; leaveWaiting();
    const R = V.room = adoptRoom({ id: room.id, sid: room.story_id, script: sc, story, type: room.type, solo: room.solo, tryout: room.tryout, round: room.round || 1, from: 0, spectators: room.spectators, log: [], picks: [], phase: 'choose', pick: null, text: '', own: '', err: '', busy: false, vote: null, myVote: null, comments: [], chan: 'public', hideComments: false, simFail: false, left: null, asked: false, applicants: [], scene: { url: '', asset: null, fallback: 'neutral', bg: null } }, room);
    if (room.tryout) R.log.push({ cls: 'sys', t: '作者試玩：同伴由程式模擬，不會建立房間。' }); else if (!room.solo && R.as === 'player') R.log.push({ cls: 'sys', t: `${room.type === 'private' ? '私人房間' : '公開房間'}：你和${R.partner.name}都到齊了，故事開始。` });
    R.unsub = unsub; freshRoute(); V.route = 'room';
    const p = room.progress; if (p) { R.log = p.log; R.picks = p.picks; }
    if (now) {   // 接著玩、或進到已經開始的房間。有紀錄就從上一輪的決定之後開始顯示
      const i = R.log.reduce((a, l, n) => l.k === 'rule' ? n : a, -1); R.from = p ? Math.max(0, i) : 0; await enterNode(now.id, !!p, first);
    } else if (p) { const ends = R.log.map((l, n) => l.k === 'rule' || (l.cls === 'sys' && /^(你們|意見|你逾時|單人|Twin).*：/.test(l.t)) ? n : -1).filter(n => n >= 0); R.from = ends.length > 1 ? ends[ends.length - 2] + 1 : 0; R.round = p.picks.length + 1; await setScene(R, intro.scene, first); render(); proceed(R); }
    else { if (intro.me) intro.lines = intro.lines.concat({ who: 'role', t: `你扮演${intro.me}。` }); await enterNode('r0', false, first); }
    if (held) { const l = held; held = null; if (V.room === R) l.forEach(onRoomEvent); }
  }
  async function into(get, src, show) { if (src) return M.gate(src, s => into(get, null, s)); if (!show) V.sheet = null; if (V.route === 'chatroom') closeChat(); if (V.room) leaveRoom(); const room = await get(); if (!show) leaveWaiting(); await ensureScript(room.script_id); await openRoom(room, show); }
  /* 從面板或列表直接走進故事時，入口從那張封面打開 */
  const doorOf = el => { if (!el || V.route === 'waiting') return null; const box = el.closest('.panel') ? $('#sheet .poster') : el.closest('.rmrow') || el.closest('.cover'); return M.pick(box); };
  A.enterRoom = async (v, el, show) => { const [id, as] = v.split('|'); if (!await needAI()) return; try { await into(() => API.rooms.enter(id, as), doorOf(el), show); } catch (e) { if (show && show.off) return; failToast(e); if (V.route === 'waiting') return A.roomsOpen('mine'); } };
  /* 單人劇本、作者試玩與接續私人進度直接進入；雙人劇本要先建立房間。resume 是要接續的故事編號，沒有就是全新的故事 */
  A.startRoom = async (v, el) => { const [id, , resume] = v.split('|'), s = await ensureScript(id); if (s.mode === '雙人' && !resume && !s.mine) return A.roomNew(id); if (!await needAI()) return; try { await into(() => API.rooms.solo(id, resume || ''), doorOf(el)); } catch (e) { failToast(e); } };
  /* 挑不到背景、或背景庫沒有回應時用中性背景，劇情照常進行 */
  const NONE = { asset: null, fallback: 'neutral', source: 'library', background: { effects: {} } }, askScene = need => API.scenes.resolve(need).catch(e => { console.warn(e.message); return { ...NONE, session: { need } }; });
  async function setScene(R, need, got) { const res = got || await askScene(need); if (V.room !== R) return false; R.scene = { asset: res.asset, fallback: res.fallback, source: res.source, url: API.scenes.url(res.asset), backup: API.scenes.url(res.background.backup_uri), failed: false, bg: res.background, need: { ...need, ...res.session.need, prev: undefined } }; return true; }
  /* 進入一輪。r0 是 AI 還在寫第一輪時的開場；resumed：接續進度時，這一輪的台詞已經在紀錄裡 */
  async function enterNode(nid, resumed, scene) {
    const R = V.room; if (!R) return; const node = R.story.nodes[nid], wait = !node.round; if (!await setScene(R, node.scene, scene)) return;
    R.node = nid; R.round = node.round || 1; R.pick = null; R.own = ''; R.text = ''; R.reveal = null; if (node.state) R.state = node.state;
    if (R.vote && R.vote.closed) R.vote = null;
    if (!resumed) { const n = R.log.length; R.from = n && R.log[n - 1].cls === 'sys' ? n - 1 : n; }   // 上一輪的決定留一行，接得上前後
    if (!resumed) node.lines.forEach(l => { if (l.who === 'role') return R.log.push({ cls: 'sys', k: 'role', t: l.t }); const [cls, who] = speaker(R, l.who); R.log.push({ cls, who, t: l.t }); });
    if (node.end) { R.phase = 'end'; R.endTitle = node.end; R.log.push({ cls: 'sys', t: '結局：' + node.end }); } else if (wait) R.phase = 'settle'; else { R.phase = 'choose'; API.rooms.sync(R.id, nid); }
    render(); $('#view').scrollTop = 0; M.beat($('#view'), !resumed && R.round === 1); if (node.end && !resumed) FEEL.ending(() => $('.finale h1')); else FEEL.turn(node.scene, $('#stage'), resumed || wait);
    if (!resumed) await keepProgress(R); if (wait) proceed(R);
  }
  const keepProgress = async (R, add = []) => { if (!canKeep(R)) return; try { await API.rooms.saveProgress(R.id, { picks: R.picks, log: R.log.concat(add) }); S.cont = await API.home.continueStories(); } catch (e) { console.error(e); } };
  /* 請 AI 寫下一輪。失敗時停在這裡，選擇已經存好，可以再試 */
  async function proceed(R) {
    if (R.busy) return; R.busy = true; R.err = ''; R.phase = 'settle'; R.reveal = null; render(); { const v = $('#view'); if (R.node !== 'r0') v.scrollTop = v.scrollHeight; }
    let n = null; try { n = await API.rooms.advance(R.id); } catch (e) { console.warn(e.message); R.err = e.message; }
    R.busy = false; if (V.room !== R) return; if (!n) return render(); R.story.nodes[n.id] = n; return enterNode(n.id);
  }
  A.roomRetry = () => { if (V.room) proceed(V.room).catch(console.error); };
  /* 私人房間做過選擇後，每一輪自動保留進度；公開房間不能中途續玩 */
  const canKeep = R => R.type === 'private' && R.as === 'player' && R.phase !== 'end' && R.picks.length > 0;
  A.choose = (v, el) => send({ index: +v }, el);
  C.I.roomOwn = el => { if (V.room) V.room.text = el.value; };
  F.roomOwn = f => { const t = f.querySelector('textarea').value.trim(); if (!t) return toast('先寫下你想做的事'); return send({ text: t }); };
  async function send(d, el) {
    const R = V.room, nid = R.node; if (R.phase !== 'choose' || R.left || !mine(R)) return; if (el) FEEL.pick(el); else H.play('pick'); R.pick = d.text ? -1 : d.index; R.own = d.text || ''; R.phase = 'wait'; render();
    let res; try { res = await API.rooms.choose(R.id, nid, d); } catch (e) { if (V.room === R) { R.phase = 'choose'; R.pick = null; render(); failToast(e); } return; }
    if (V.room === R) return settleRound(R, nid, R.pick, res);
  }
  /* 揭曉這一輪的選擇。i 為 null 表示沒有選（逾時，或作者設定由同伴選），-1 是自訂行動 */
  async function settleRound(R, nid, i, res) {
    const cs = R.story.nodes[nid].choices, me = '你', own = i == null ? '' : i < 0 ? R.own : cs[i].t; R.phase = 'wait'; R.pick = i;
    R.picks.push({ me: i, mine: own, apart: res.others.length > 0, others: res.others.map(({ lines, ...o }) => o), decided: res.decided, rule: res.rule, texts: cs.map(c => c.t) });
    /* 同伴那邊的劇情，選完才接上來；等 AI 寫下一輪的時候正好可以讀 */
    const away = res.others.flatMap(o => (o.lines || []).map((l, n) => ({ cls: 'away', who: n ? '' : o.name + '那邊', t: l.who === 'host' ? l.t : `${l.who.slice(2)}：「${l.t}」` })));
    const add = away.concat(i == null ? [] : [{ cls: 'me', who: me + '・' + R.role, t: own }], res.others.filter(o => o.t).map(o => ({ cls: '', k: 'mate', who: o.name + '・' + o.role, t: o.t })), { cls: 'sys', k: 'rule', t: res.rule });
    await keepProgress(R, add); if (V.room !== R) return;   // 先存好選擇，揭曉之後才接到畫面的文字裡
    if (res.others.length) { R.reveal = { decided: res.decided, rule: res.rule, who: (i == null ? [] : [{ name: me, me: true, idx: i, t: own }]).concat(res.others) }; const rv = R.reveal; render(); FEEL.reveal($('#view'), rv.who, () => V.room === R && R.reveal === rv); await M.wait(2300); if (V.room !== R) return; }
    R.log.push(...add); if (!res.others.length) { render(); await M.wait(500); } if (V.room === R) return proceed(R);
  }
  function onRoomEvent(e) {
    const R = V.room; if (!R) return;
    if (e.type === 'vote') { const old = R.vote; if (!old || old.id !== e.vote.id) R.myVote = null; R.vote = e.vote; return paintVote(old); }
    if (e.type === 'clock') { R.clock = e.clock; paintClock(); if (e.by) toast(e.by + '延長了 60 秒'); return; }
    if (e.type === 'timeout') { if (e.nodeId === R.node && R.phase === 'choose') { if (!e.auto) toast('時間到'); settleRound(R, e.nodeId, e.me, e).catch(console.error); } return; }
    if (e.type === 'comment') { R.comments = R.comments.concat(e).slice(-60); const el = $('#r-msgs'); if (el) el.innerHTML = crowdList(R); return; }
    if (e.type === 'player-left') { H.play('warn'); R.left = e; R.applicants = []; R.asked = false; const o = R.seats.find(p => p && p.owner); R.ownerName = o ? o.name : ''; R.seats = R.seats.map(p => p && p.seat === e.seat ? null : p); if (R.as === 'player') R.partner = null; R.log.push({ cls: 'sys', t: `${e.name}（${e.role}）已離開，角色開放接替。` }); }
    else if (e.type === 'takeover-request') { if (R.left) R.applicants.push(e.applicant); }
    else if (e.type === 'seat-filled') { adoptRoom(R, e.room); R.left = null; R.log.push({ cls: 'sys', t: `房主同意由${e.name}接替，故事繼續。` }); }
    else if (e.type === 'decided' && e.nodeId === R.node && R.as === 'spectator') {
      R.reveal = { picks: e.picks, rule: e.rule }; R.picks.push({ me: null, mine: e.picks.map(p => `${p.name}：${p.t}`).join('／'), others: [], decided: null, before: true, apart: true, rule: '', texts: [] });
      R.phase = 'wait'; setTimeout(() => { if (V.room !== R) return; R.log.push(...e.picks.map(p => ({ cls: '', k: 'mate', who: p.name + '・' + p.role, t: p.t })), { cls: 'sys', k: 'rule', t: e.rule }); proceed(R); }, 2200);
    }
    else if (e.type === 'takeover') { H.play('ok'); adoptRoom(R, e.room); R.left = null; R.asked = false; if (e.room.story.now) R.story.nodes[e.room.story.now.id] = e.room.story.now; R.phase = R.phase === 'settle' ? 'settle' : 'choose'; R.log.push({ cls: 'sys', t: `房主${e.by}同意了。你接替「${R.role}」，沿用原本的角色狀態與故事紀錄，從這一輪繼續。` }); toast('接替成功'); }
    if (V.route === 'room') render();
  }
  /* 投票 */
  A.vote = async i => { const R = V.room, was = R.myVote; H.play('tap'); R.myVote = +i; document.querySelectorAll('#r-vote .choice').forEach((b, n) => { b.classList.toggle('on', n === +i); b.setAttribute('aria-pressed', n === +i); }); try { await API.rooms.vote(R.id, R.vote.id, +i); } catch (e) { R.myVote = was; failToast(e); } };
  A.voteNew = () => { const R = V.room; if (R.vote && !R.vote.closed) return toast('目前的投票結束後，才能發起下一個'); const cs = (R.story.nodes[R.node].choices || []).map(c => c.t.slice(0, 30)); sheet({ k: 'voteNew', opts: cs, n: Math.max(2, cs.length) }); };
  SHEETS.voteNew = s => `<h3>發起觀戰投票</h3><p class="small mute">觀戰者投票後，由你決定要不要採用。</p><form class="stack" data-s="voteNew" novalidate><label class="f" for="vq">題目</label><input class="inp" id="vq" name="q" maxlength="40" value="這一輪我該怎麼做？">
    <fieldset class="vopts"><legend class="f">選項（2 到 4 個）</legend>${[0, 1, 2, 3].map(i => `<input class="inp" name="o" maxlength="30" value="${esc(s.opts[i] || '')}" placeholder="選項 ${i + 1}${i > 1 ? '（選填）' : ''}" aria-label="選項 ${i + 1}">`).join('')}</fieldset>
    <div class="two2"><div><label class="f" for="vs">時間</label><select class="inp" id="vs" name="s"><option value="30">30 秒</option><option value="60" selected>1 分鐘</option><option value="120">2 分鐘</option><option value="300">5 分鐘</option></select></div><div><label class="f" for="va">適用決策</label><select class="inp" id="va" name="a"><option value="choice">這一輪的選擇</option><option value="none">一般意見</option></select></div></div>
    <p class="note ferr" id="v-err" role="alert"></p><button class="btn block" type="submit">開始投票</button></form>`;
  F.voteNew = async f => { const d = new FormData(f); try { await API.rooms.startVote(V.room.id, { question: d.get('q'), options: d.getAll('o'), seconds: +d.get('s'), applies: d.get('a') }); V.sheet = null; render(); } catch (e) { $('#v-err').textContent = e.message; } };
  A.voteEnd = () => API.rooms.endVote(V.room.id);
  /* 留言 */
  A.roomChan = k => { V.room.chan = k; const i = $('#msg-in'); if (i) i.value = ''; render(); };
  F.roomMsg = async f => { const i = f.elements.namedItem('t'), t = i.value.trim(); if (!t) return; i.value = ''; try { await API.rooms.comment(V.room.id, V.room.chan, t); } catch (e) { i.value = t; failToast(e); } };
  A.hideComments = () => { V.room.hideComments = !V.room.hideComments; render(); };
  A.simFail = () => { V.room.simFail = !V.room.simFail; V.room.scene.failed = false; V.sheet = null; render(); };
  /* 接替 */
  A.takeover = async () => { const R = V.room; try { await API.rooms.requestTakeover(R.id); if (V.room === R && R.left) { R.asked = true; render(); } } catch (e) { failToast(e); } };
  A.simLeave = async () => { V.sheet = null; await API.rooms.simulateLeave(V.room.id); render(); };
  A.seatYes = async id => { const R = V.room; try { const x = await API.rooms.decideTakeover(R.id, id, true); if (V.room !== R) return; adoptRoom(R, x.room); R.left = null; R.applicants = []; R.log.push({ cls: 'sys', t: `你同意由${R.partner.name}接替「${R.partner.role}」。角色狀態與故事紀錄都保留，從這一輪繼續。` }); render(); } catch (e) { failToast(e); } };
  A.seatNo = async id => { const R = V.room; try { await API.rooms.decideTakeover(R.id, id, false); R.applicants = R.applicants.filter(a => a.id !== id); render(); } catch (e) { failToast(e); } };

  async function leaveRoom(ended) {
    const R = V.room; if (!R) return null; V.room = null; FEEL.reset(); if (R.unsub) R.unsub();
    const by = ended || (R.phase === 'end' ? 'ending' : ''); if (by && R.as === 'player' && R.type === 'private') S.cont = S.cont.filter(c => c.id !== R.sid);
    const x = by && R.as === 'player' ? await API.rooms.finish(R.id, by, { log: R.log, rounds: R.picks, end: R.endTitle || '', picks: R.picks.filter(p => !p.before && p.me != null).map(p => p.mine || p.texts[p.me]) }).catch(e => { console.error(e); return null; }) : null;
    API.rooms.leave(R.id); return x;
  }
  A.exitRoom = () => { const R = V.room; if (!R || R.as !== 'player' || R.phase === 'end' || R.type !== 'public') return A.leaveRoom(); sheet({ k: 'exitRoom' }); };
  A.endStory = async () => {
    const R = V.room; if (!R || !R.partner) return A.toSummary('player'); const s = { k: 'endWait', name: R.partner.name }; sheet(s);
    const x = await API.rooms.requestEnd(R.id).catch(e => { failToast(e); return { agreed: false }; }); if (V.room !== R) return;
    if (V.sheet !== s) return API.rooms.cancelEnd(R.id); if (x.agreed) { toast(`${s.name}同意結束故事`); return A.toSummary('player'); } V.sheet = null; renderSheet();
  };
  SHEETS.endWait = s => `<div class="pmwait" aria-live="polite"><i class="spin"></i><h3>等${esc(s.name)}同意結束</h3><p class="small mute">雙方都同意，才算一起玩到結束。</p><button class="btn line block" data-a="closeSheet">取消，繼續玩</button></div>`;
  A.leaveRoom = () => { const R = V.room, kept = R && canKeep(R), back = R && R.type === 'public'; V.sheet = null; if (back) return A.roomsOpen(); go('scripts'); if (kept) toast('已保留進度，可以從首頁接著玩'); };
  A.toSummary = async by => {
    const R = V.room; V.sum = { script: R.script, story: R.story, picks: R.picks, end: R.endTitle || '故事停在這裡', self: !R.endTitle, partner: R.partner ? R.partner.name : '', hue: R.partner ? R.partner.hue : 210, roomId: R.id, bg: R.scene.failed ? '' : R.scene.url };
    const sid = R.sid, x = await leaveRoom(by === 'player' ? by : ''); V.sheet = null; V.sum.sid = x ? sid : ''; V.sum.session = x && x.id; V.sum.mate = x && x.mate; await C.FRIENDS.load(V.sum); V.sum.can = !!x && !R.script.mine && R.script.publication_status !== 'draft'; if (V.sum.can) { startRate(R.script.id, (await API.reviews.list(R.script.id)).mine); V.rate.quick = true; }
    V.route = 'summary'; freshRoute(); render(); M.stagger($('.sum').children, { delay: 260, step: 70, y: 12 }); refreshScripts();
  };
  /* 保存故事時一起放進「共同回憶」，不另外要使用者按 */
  C.keepMemory = async id => { const R = V.sum; if (V.route !== 'summary' || !R || R.sid !== id) return; try { await API.rooms.saveMemory(R.roomId, { script: R.script.id, end: R.end, with: R.partner || '' }); S.memories = await API.rooms.memories(); } catch (e) { console.warn(e.message); } };

  /* =====================================================================
   * 劇本匹配：找一起玩的真人玩家
   * ===================================================================== */
  const PM = { scope: 'any', ids: [], res: null, set: { show: true, profile: true }, skip: [] }, LV = { high: '高', mid: '中', low: '低', unknown: '未知' };
  const crit = () => ({ scope: PM.scope, ids: PM.ids }), ready = () => PM.scope === 'any' || PM.ids.length > 0;
  const partsRow = (p, brief) => { const no = brief ? [] : p.parts.filter(x => x.level === 'unknown'); return `<ul class="pparts">${p.parts.filter(x => x.level !== 'unknown').map(x => `<li class="${x.level}">${x.label}<b>${LV[x.level]}</b></li>`).join('')}${no.length ? `<li class="unknown">未知：${no.map(x => x.label).join('、')}</li>` : ''}</ul>`; };
  TIPS.pmatch = ['劇本匹配', '找真人玩家一起玩劇本。', '劇本契合度和交友配對的相容度是兩套分數，互不影響。', '玩家評分 3 星以上且劇本完成率 50% 以上的人優先，再依契合度排序。新玩家不受影響。', '對方答應後就會開始。', '不會自動取得任何人的 AI Twin 授權，也不會公開 Persona 的私有資料。'];
  const recRow = r => `<dl class="prec"><div><dt>劇本完成率</dt><dd>${r.completion ? `<b>${r.completion.rate}%</b><small>${r.completion.total} 場</small>` : '<span>尚無紀錄</span>'}</dd></div><div><dt>玩家評分</dt><dd>${r.rating ? `<b>${ic('starf')}${r.rating.avg.toFixed(1)}</b><small>${r.rating.count} 人</small>` : '<span>尚無紀錄</span>'}</dd></div></dl>`;
  const pmCard = p => `<article class="pmc"><div class="row">${av(p.name, p.hue, 52)}<div class="grow"><b>${esc(p.name)}</b><span class="small mute">${p.online ? '<i class="on"></i>在線' : '目前不在線'}</span></div><div class="pfit"><b>${p.score == null ? '未知' : p.score + '%'}</b><span>劇本契合度</span></div></div>
    <p class="small">${p.shared.length ? '共同想玩：' + p.shared.slice(0, 3).map(s => `《${esc(s.title)}》`).join('') : p.eligible ? '還沒有共同喜歡的劇本' : '對方沒有這些劇本的體驗授權'}</p>${recRow(p.record)}${partsRow(p)}
    <div class="row"><button class="btn sm glass grow" data-a="pmProfile" data-v="${p.id}" ${p.profile_open ? '' : 'disabled'}>${p.profile_open ? '查看簡介' : '未開放簡介'}</button><button class="btn sm grow" data-a="pmAsk" data-v="${p.id}" ${p.eligible ? '' : 'disabled'}>邀請一起玩</button></div></article>`;
  const pmList = () => { if (!ready()) return '<p class="note">先選劇本，就會列出適合的玩家。</p>'; const r = PM.res; if (PM.err) return '<div class="empty"><p>玩家名單沒有載入成功</p><button class="btn sm glass" data-a="pmReload">再試一次</button></div>'; if (!r) return '<div class="skel" aria-label="尋找中"><i></i><i></i><i></i></div>'; if (r.hidden) return `<p class="empty">${r.hidden === 'me' ? '你關閉了「顯示匹配契合者」，不會列出候選玩家。仍可使用即時配對。' : '這部劇本的作者不開放列出候選玩家，請使用即時配對。'}</p>`;
    return (r.restricted && r.restricted.length ? `<p class="note">作者不開放列出候選玩家的劇本沒有列入：${r.restricted.map(t => `《${esc(t)}》`).join('')}</p>` : '') + (r.list.map(pmCard).join('') || '<p class="empty">目前沒有符合的玩家</p>'); };
  const paintPm = () => { const el = $('#pm-list'); if (el) el.innerHTML = pmList(); };
  let pmN = 0; async function loadPm() { const n = ++pmN; PM.res = null; PM.err = false; paintPm(); if (!ready()) return; let r = null; try { r = await API.playmatch.candidates(crit()); } catch (e) { console.warn(e.message); } if (n === pmN) { PM.res = r; PM.err = !r; paintPm(); } }
  A.pmReload = () => loadPm();
  /* 選了劇本就在下面顯示它的小封面，幫忙確認沒選錯。一次一張：最後點的那部；換一部時高度不變 */
  const pickedCover = () => { const id = PM.scope === 'any' ? '' : PM.ids[PM.ids.length - 1] || '', was = PM.cov || ''; PM.cov = id; if (!id) return ''; const w = scriptById(id);
    return `<div class="pmcov${calm() || id === was ? '' : was ? ' swap' : ' in'}" role="status"><span class="th">${img(coverUrl(w), '')}</span><span class="grow"><b>${esc(w.title)}</b><span class="small mute">${esc((w.genres || []).join('・'))}</span></span></div>`; };
  VIEWS.pmatch = () => `<div class="lib">${subTop('劇本匹配', 'data-a="go" data-v="scripts"', `${qm('pmatch')}<button class="ibtn" data-a="sheet" data-v="pmSet" aria-label="匹配隱私設定">${ic('gear')}</button>`)}<div class="pad">
    <h2 class="pmh">想玩什麼</h2><div class="seg" role="radiogroup" aria-label="匹配條件">${[['one', '單一劇本'], ['many', '多個劇本'], ['any', '不限劇本']].map(([k, t]) => `<button role="radio" aria-checked="${PM.scope === k}" class="${PM.scope === k ? 'on' : ''}" data-a="pmScope" data-v="${k}">${t}</button>`).join('')}</div>
    ${PM.scope === 'any' ? '<p class="note" style="margin-top:12px">只找目前在線的同好，配對到後再選玩哪一部。</p>' : `<div class="chips" style="margin-top:12px" role="group" aria-label="劇本">${duos().map(s => `<button class="chip ${PM.ids.includes(s.id) ? 'on' : ''}" aria-pressed="${PM.ids.includes(s.id)}" data-a="pmPick" data-v="${s.id}">${esc(s.title)}</button>`).join('')}</div>${pickedCover()}`}
    <button class="btn block" style="margin-top:16px" data-a="pmAuto" ${ready() ? '' : 'disabled'}>${ic('bolt')}即時配對</button><h2 class="pmh">或自己挑選玩家</h2><div id="pm-list">${pmList()}</div></div></div>`;
  A.pmOpen = async id => { PM.scope = id ? 'one' : 'any'; PM.ids = id ? [id] : []; PM.skip = []; PM.cov = ''; [PM.set, PM.rec] = await Promise.all([API.playmatch.settings(), API.playmatch.myRecord()]); show('pmatch'); return loadPm(); };
  A.pmScope = k => { PM.scope = k; if (k === 'one') PM.ids = PM.ids.slice(0, 1); render(); return loadPm(); };
  A.pmPick = id => { const on = PM.ids.includes(id); PM.ids = PM.scope === 'one' ? on ? [] : [id] : on ? PM.ids.filter(x => x !== id) : PM.ids.concat(id); render(); return loadPm(); };
  SHEETS.pmSet = () => `<h3>匹配隱私</h3>${swRow('顯示匹配契合者', '關閉後不列出候選玩家，你也不會出現在別人的候選名單', PM.set.show, 'pmToggle', 'show')}${swRow('允許他人查看個人簡介', '別人可以看到你在個人簡介公開的內容', PM.set.profile, 'pmToggle', 'profile')}${PM.rec ? `<h4 class="qh">別人看到的你</h4>${recRow(PM.rec)}<p class="note">玩到結局、完成目標或任務，或雙方同意結束，都算玩到結束。因同伴離開而結束的場次不列入。</p>` : ''}<p class="note">劇本作者有另外限制時，以作者的設定為準。Persona 不會顯示給其他玩家。</p>`;
  A.pmToggle = async k => { PM.set = await API.playmatch.saveSettings({ ...PM.set, [k]: !PM.set[k] }); renderSheet(); await refreshMates(); if (V.route === 'pmatch') return loadPm(); };
  const known = id => ((PM.res || {}).list || []).concat(S.mates || []).find(p => p.id === id);
  A.pmProfile = async id => { const p = known(id); try { sheet({ k: 'pmProfile', p: await API.playmatch.profile(id, p && p.script && p.script.id), ask: p && p.eligible }); } catch (e) { failToast(e); } };
  SHEETS.pmProfile = ({ p, ask }) => `<div class="row" style="margin-bottom:12px">${C.PROFILE.face(p.card.avatar, p.name, 60)}<div><h3 style="margin:0">${esc(p.name)}</h3><span class="small mute">${p.online ? '在線' : '目前不在線'}</span></div></div>${recRow(p.record)}<div class="pview" style="margin-top:12px">${C.PROFILE.body(p.card)}</div>
    <h4 class="qh">遊玩風格</h4><p>${esc(p.style.join('、'))}</p>${p.favs.length ? `<h4 class="qh">想玩的劇本</h4><p>${p.favs.map(t => `《${esc(t)}》`).join('')}</p>` : ''}${ask ? `<button class="btn block" style="margin-top:18px" data-a="pmAsk" data-v="${p.id}">邀請一起玩</button>` : ''}`;
  /* 只有一部能玩時點「邀請一起玩」就送出；有好幾部時，點哪一部就送出哪一部 */
  A.pmAsk = id => { const p = known(id); if (!p || !p.script) return toast('對方目前沒有可以一起玩的劇本'); return p.scripts.length > 1 ? sheet({ k: 'pmAsk', p }) : A.pmSend(p.id + '|' + p.script.id); };
  SHEETS.pmAsk = s => `<h3>和${esc(s.p.name)}玩哪一部？</h3><div class="stack">${s.p.scripts.map(w => `<button class="srow" data-a="pmSend" data-v="${esc(s.p.id)}|${esc(w.id)}"><span class="th">${img(coverUrl(scriptById(w.id)), '')}</span><span class="grow"><b>${esc(w.title)}</b></span>${ic('send')}</button>`).join('')}</div>`;
  const pickScript = (p, id) => p.scripts.length > 1 ? `<div class="chips" role="radiogroup" aria-label="選擇劇本">${p.scripts.map(s => `<button class="chip ${s.id === id ? 'on' : ''}" role="radio" aria-checked="${s.id === id}" data-a="pmScript" data-v="${s.id}">${esc(s.title)}</button>`).join('')}</div>` : `<p>《${esc(p.script.title)}》</p>`;
  A.pmScript = id => { V.sheet.id = id; renderSheet(); };
  let asking = false; const propose = async (...a) => { if (asking) return; asking = true; try { if (await needAI()) waitIn(await API.playmatch.propose(...a)); } catch (e) { failToast(e); } finally { asking = false; } };
  A.pmSend = v => { const [uid, sid] = v.split('|'); return propose(uid, sid, true, false); };
  /* 即時配對 */
  A.pmAuto = async () => {
    if (!await needAI()) return;
    const s = { k: 'pmFind', st: 'search' }; sheet(s); let r; try { r = await API.playmatch.auto(crit(), PM.skip); } catch (e) { if (V.sheet === s) V.sheet = null; renderSheet(); return failToast(e); }
    if (V.sheet !== s) return; if (r.status === 'found') Object.assign(s, { st: 'found', p: r.player, id: r.player.script.id }); else s.st = 'none'; renderSheet();
  };
  A.pmStop = async () => { await API.playmatch.cancel(); V.sheet = null; renderSheet(); };
  A.pmNext = () => { PM.skip.push(V.sheet.p.id); return A.pmAuto(); };
  A.pmRetry = () => { PM.skip = []; return A.pmAuto(); };
  A.pmTwin = () => { V.sheet.twin = !V.sheet.twin; renderSheet(); };
  A.pmYes = () => { const s = V.sheet; return propose(s.p.id, s.id, true, !!s.twin); };
  /* 從劇本直接配對這一部，不用先到匹配頁 */
  A.pmNow = id => { PM.scope = 'one'; PM.ids = [id]; PM.skip = []; return A.pmAuto(); };
  SHEETS.pmFind = s => s.st === 'search' ? `<div class="pmwait" aria-live="polite"><i class="spin"></i><h3>正在尋找在線玩家</h3><button class="btn line block" data-a="pmStop">取消</button></div>`
    : s.st === 'none' ? `<h3>目前沒有合適的在線玩家</h3><div class="stack" style="margin-top:14px"><button class="btn block" data-a="pmRetry">再找一次</button>${PM.scope === 'one' && PM.ids[0] ? C.CAST.entry(PM.ids[0]) : ''}</div>`
      : `<div class="row pmgot">${av(s.p.name, s.p.hue, 60)}<div class="grow"><h3>找到${esc(s.p.name)}</h3><p class="small mute">劇本契合度${s.p.score == null ? '未知' : ' ' + s.p.score + '%'}</p></div></div>${recRow(s.p.record)}${partsRow(s.p, true)}<div class="onerow" data-keep="pmrow" style="margin-top:12px">${pickScript(s.p, s.id)}</div>${S.twin && (S.twin.paused || S.twin.revoked) ? '' : twinRow(s.twin, 'pmTwin')}<div class="stack" style="margin-top:10px"><button class="btn block" data-a="pmYes">一起玩</button><button class="btn ghost block" data-a="pmNext">換一位</button></div>`;

  async function refreshMates() { const r = await API.playmatch.candidates({ scope: 'any' }).catch(e => { console.warn(e); return { list: [] }; }); S.mates = r.list.filter(p => p.eligible); }
  $('#view').addEventListener('scroll', () => { if (V.route === 'room') FEEL.depth($('#view'), $('#stage')); }, { passive: true });
  const sceneNow = () => V.room && V.room.scene.need, still = () => { $('#stage').style.translate = ''; };
  return { leaveRoom, leaveWaiting, refreshMates, sceneNow, still };
};
