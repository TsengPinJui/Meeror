/* =====================================================================
 * 鏡伴 Meeror｜畫面：劇本房間系統與劇本匹配系統（規格書 V1.7 第 11、12 章）
 * 劇本推薦在 app.js 的劇本庫。三個模組各自獨立，分數與資料不共用。
 * 由 app.js 啟動時呼叫，把頁面與動作掛到共用的 VIEWS、SHEETS、A、F。
 * ===================================================================== */
window.MEEROR_PLAY = function (C) {
  const { H, FEEL, M, API, S, V, VIEWS, SHEETS, A, F, $, esc, ic, av, img, TIPS, qm, coverUrl, scriptById, ensureScript, refreshScripts, subTop, toast, failToast, render, renderSheet, go, openChat, closeChat, startRate, sleep, fx, calm, freshRoute } = C;
  const sheet = s => { V.sheet = s; renderSheet(); }, show = r => { V.sheet = null; freshRoute(); go(r); };
  const swRow = (t, d, on, a, v) => `<div class="row between swrow"><span class="grow"><b>${t}</b><br><span class="small mute">${d}</span></span><button class="sw ${on ? 'on' : ''}" role="switch" aria-checked="${!!on}" aria-label="${t}" data-a="${a}"${v ? ` data-v="${v}"` : ''}></button></div>`;
  const duos = () => S.scripts.concat(S.works.filter(w => !S.scripts.some(s => s.id === w.id))).filter(s => s.engine !== 'ai' && s.mode === '雙人' && s.publication_status !== 'draft' && s.rights.play); C.duos = duos; const SCAPE = window.MEEROR_SCAPE(C), PRO = C.PRO;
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
  VIEWS.rooms = () => `<div class="lib rooms">${subTop('房間大廳', 'data-a="go" data-v="scripts"', `${qm('rooms')}<button class="ibtn" data-a="roomsReload" aria-label="重新整理">${ic('redo')}</button>`)}<div class="pad">
    <div class="tabs" role="tablist">${[['public', '公開房間'], ['mine', '我的房間']].map(([k, t]) => `<button role="tab" aria-selected="${RL.tab === k}" class="${RL.tab === k ? 'on' : ''}" data-a="roomTab" data-v="${k}">${t}</button>`).join('')}</div>
    <div class="row rfind"><div class="rsearch grow">${ic('search')}<input class="inp" data-i="roomQ" value="${esc(RL.q)}" placeholder="劇本名稱或房號" aria-label="搜尋房間"></div><button class="btn" data-a="roomNew">${ic('plus')}建立房間</button></div><div id="rm-list">${roomsBody()}</div>${C.recs()}</div></div>`;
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
  /* 建立房間：點一下就開好，先是私人房間，邀請名單與「公開房間」開關都收在等待畫面的按鍵裡 */
  let making = false;
  A.roomNew = async id => { if (!id) return sheet({ k: 'roomNew' }); if (making) return; making = true; try { if (await needAI()) waitIn(await API.rooms.create(id, 'private')); } catch (e) { failToast(e); } finally { making = false; } };
  SHEETS.roomNew = () => `<h3>選一部雙人劇本</h3><div class="stack">${duos().map(w => `<button class="srow" data-a="roomNew" data-v="${w.id}"><span class="th">${img(coverUrl(w), '')}</span><span class="grow"><b>${esc(w.title)}</b><span class="small mute">${esc(C.TH.brief(w).join('・'))}・${esc(w.stage)}</span></span>${ic('chev')}</button>`).join('')}</div>`;

  /* ---------- 等待畫面：邀請、公開房間與招募廣播都走這裡。同伴到了以後，兩人各按一次「準備」才開始；離開時取消準備 ----------
   * 即時配對不經過這裡，找到人就直接開始（見最下面）。畫面在 js/scape.js */
  function waitIn(r) {
    const from = V.route === 'waiting' ? V.wrFrom : V.route; leaveWaiting(r.id); S.other[r.script.id] = r.script; V.wr = r; V.wrGo = ''; V.wrFrom = from; V.wrAsk = null; V.wrOff = API.realtime.subscribe('lobby:' + r.id, onLobby); SCAPE.forget(); PRO.load(r.script.id); show('waiting'); API.rooms.watch(r.id).catch(console.warn);
    if (r.status === 'playing') return A.enterRoom(r.id + '|player');
    if (r.is_owner && mateOf(r).empty) loadAsk(r);
  }
  const mateOf = r => r.seats.find(s => !s.me), meOf = r => r.seats.find(s => s.me);
  /* 沒邀請任何人的私人房間，離開就關閉，不留在「我的房間」 */
  async function leaveWaiting(next) {
    const r = V.wr; if (V.wrOff) V.wrOff(); V.wrOff = null; V.wr = null; if (!r || r.id === next || r.status !== 'waiting') return; const m = mateOf(r);
    try { if (r.is_owner && m.empty && !m.invited && !r.cast && r.visibility === 'private') await API.rooms.quit(r.id); else if (meOf(r).ok) await API.rooms.confirm(r.id, false); } catch (e) { console.warn(e.message); }
  }
  function onLobby(e) {
    if (!V.wr || V.route !== 'waiting' || V.wrGo) return; if (e.type === 'start') return begin(e.room);
    if (e.type === 'declined') toast(`${e.name}這次不方便，可以晚點再約，或邀其他人`); if (e.type === 'left') toast(`${e.name}離開了，可以再邀一次`);
    const was = mateOf(V.wr).empty, mate = mateOf(e.room); if (was && !mate.empty) { V.sheet = null; H.play('ok'); } showWr(e.room); if (was && !mate.empty) SCAPE.pop();
  }
  function showWr(r) {
    if (V.wrGo) return; if (r.status === 'playing') return begin(r);
    const old = V.wr, key = x => x.status + x.seats.map(s => [s.name, s.ok, s.invited].join()).join('|') + !!x.cast + x.visibility; V.wr = r; if (!old || key(old) !== key(r)) render();
  }
  /* 兩人都準備好了 */
  async function begin(r) {
    if (V.wrGo) return; V.wrGo = r.id; V.wr = r; V.sheet = null; render(); const live = () => V.route === 'waiting' && V.wrGo === r.id; await SCAPE.pause(700); if (live()) await walk(r.id, live);
  }
  /* 兩道光相遇，走進雕花鏡框，到故事裡。等太久先返回，或沒有載入成功時，房間還留在「我的房間」 */
  async function walk(id, live) {
    PRO.mark(scriptNow()); await SCAPE.meet(live); if (!live()) return; await M.gate(SCAPE.src(), sh => A.enterRoom(id + '|player', null, sh)); if (!live()) return; const s = V.sheet; A.roomsOpen('mine'); if (s) sheet(s);
  }
  const secText = C.secText = n => n < 60 ? n + ' 秒' : n % 60 ? `${Math.floor(n / 60)} 分 ${n % 60} 秒` : n / 60 + ' 分鐘';
  TIPS.waiting = () => { const r = V.wr || { think_seconds: 60 }; return ['開始之前', '同伴到了以後，兩個人都按「準備」，故事就會開始。', '公開房間會出現在大廳，其他人可以自己加入或觀戰；私人房間不開放觀戰。', `每輪思考時間 ${secText(r.think_seconds)}，每人每輪可以延長一次 60 秒。時間到還沒送出行動，由 AI 替他選最保守的。`]; };
  /* 可以邀請的人：聊過天的，加上推薦玩家 */
  async function loadAsk(r) {
    const known = S.chats.filter(x => x.type === 'human' && x.userId && !x.flower && !x.closing_at).map(x => ({ id: x.userId, name: x.name, hue: x.hue, tag: '聊過天' })), c = await API.playmatch.candidates({ scope: 'one', ids: [r.script.id] }).catch(e => { console.warn(e.message); return { list: [] }; });
    if (!V.wr || V.wr.id !== r.id) return; V.wrAsk = known.concat(c.list.filter(p => p.eligible && !known.some(k => k.id === p.id)).map(p => ({ id: p.id, name: p.name, hue: p.hue, tag: `劇本契合度${p.score == null ? '未知' : ' ' + p.score + '%'}` }))); if (V.sheet && V.sheet.k === 'wrAsk') renderSheet();
  }
  SHEETS.wrAsk = () => { const r = V.wr; if (!r) return ''; const invited = mateOf(r).invited;
    return `<h3>邀請</h3>${r.cast ? `<button class="srow caste" data-a="castStop" data-v="${r.id}" aria-label="招募廣播中，點一下停止"><i>${ic('horn')}</i><span class="grow"><b>招募廣播中</b></span><span class="ract">停止</span></button>` : C.CAST.entry(r.script.id, true)}
    ${!V.wrAsk ? '<div class="skel" aria-label="載入中"><i></i><i></i></div>' : V.wrAsk.map(p => { const on = p.name === invited; return `<button class="srow" data-a="roomAskOne" data-v="${esc(p.id)}" ${on ? 'disabled' : ''}>${av(p.name, p.hue, 44)}<span class="grow"><b>${esc(p.name)}</b><span class="small mute">${on ? '已邀請' : esc(p.tag)}</span></span>${ic(on ? 'tick' : 'send')}</button>`; }).join('')}`; };
  SHEETS.wrMore = () => { const r = V.wr; if (!r) return ''; const m = mateOf(r);
    return `<div class="hqm"><h3>房間設定</h3>${qm('waiting')}</div>${r.is_owner && m.empty && !m.invited ? swRow('公開房間', '其他人可以自己加入和觀戰', r.visibility === 'public', 'waitPub') : ''}<p class="rcode"><span>房號</span><b>${esc(r.id.toUpperCase())}</b></p><button class="tlink" data-a="roomQuit">${r.is_owner ? '關閉房間' : '離開房間'}</button>`; };
  VIEWS.waiting = () => {
    const r = V.wr; if (!r) return ''; const me = meOf(r), m = mateOf(r), nm = esc(m.name || ''), busy = m.invited || r.cast || r.visibility === 'public';
    const status = V.wrGo ? '故事開始' : !m.empty ? me.ok ? `等${nm}準備` : m.ok ? `${nm}準備好了` : `${nm}到了` : m.invited ? `已邀請${esc(m.invited)}，等對方答應` : r.cast ? '招募廣播中' : r.visibility === 'public' ? '公開房間，等人加入' : r.is_owner ? '等你邀請同伴' : '等同伴回來';
    const act = V.wrGo ? '' : !m.empty ? me.ok ? '' : '<button class="btn" data-a="roomOk">準備</button>' : r.is_owner ? `<button class="btn ${busy ? 'glass' : ''}" data-a="sheet" data-v="wrAsk">${ic('send')}${busy ? '邀請其他人' : '邀請'}</button>` : '';
    return SCAPE.lights({ s: r.script, seat: me.seat, back: V.wrGo ? '' : 'wrBack', head: V.wrGo ? '' : `${C.musicBtn()}<button class="ibtn" data-a="sheet" data-v="wrMore" aria-label="房間設定">${ic('more')}</button>`, me, mate: { name: m.name || m.invited, on: !m.empty, ok: m.ok }, status, act });
  };
  const upWr = async f => { const id = V.wr.id; try { const r = await f(id); if (V.wr && V.wr.id === r.id) { showWr(r); if (V.sheet) renderSheet(); } return true; } catch (e) { failToast(e); return false; } };
  let okBusy = false; A.roomOk = async () => { if (okBusy || !V.wr) return; okBusy = true; try { const id = V.wr.id, ok = await needAI(); if (ok && V.wr && V.wr.id === id) await upWr(() => API.rooms.confirm(id, true)); } finally { okBusy = false; } };
  A.waitPub = () => { const to = V.wr.visibility === 'public' ? 'private' : 'public'; return upWr(async id => { const r = await API.rooms.setVisibility(id, to); if (to === 'public') API.rooms.watch(id).catch(console.warn); return r; }); };
  const wrTo = f => f === 'rooms' ? A.roomsOpen(RL.tab) : f === 'summary' && V.sum ? show('summary') : show(['home', 'pmatch'].includes(f) ? f : 'scripts');
  A.wrBack = async () => { const f = V.wrFrom; await leaveWaiting(); return wrTo(f); };
  A.roomQuit = async () => { const r = V.wr, f = V.wrFrom; V.wr = null; if (V.wrOff) V.wrOff(); V.wrOff = null; try { await API.rooms.quit(r.id); toast(r.is_owner ? '房間已關閉' : '已離開房間'); } catch (e) { failToast(e); } return wrTo(f); };
  A.roomAskOne = async id => { if (await upWr(x => API.rooms.invite(x, id))) { V.sheet = null; renderSheet(); } };
  C.waitIn = waitIn; C.showWr = showWr; const scriptNow = () => V.route === 'waiting' ? V.wr && V.wr.script.id : V.sk && V.sk.id;

  /* ---------- 聊天室裡的房間邀請 ---------- */
  C.inviteCard = m => {
    const s = scriptById(m.script), st = m.status, b = (a, v, t, k = '') => `<button class="btn sm grow ${k}" data-a="${a}" data-v="${esc(v)}">${t}</button>`;
    const act = !s.id || !s.rights.play ? '<p class="note">這部作品目前無法體驗</p>' : m.room_id && st === 'accepted' ? b('goRoom', m.room_id, '前往房間') : m.room_id && m.me ? `<p class="small">等待對方回覆</p>${b('goRoom', m.room_id, '前往房間')}` : st === 'pending' ? b('inviteYes', m.invite_id, '接受邀請') + b('inviteNo', m.invite_id, '婉拒', 'glass') : `${st === 'declined' ? '<p class="small">已婉拒</p>' : ''}${b('openScript', s.id, '看這部劇本')}`;
    return `<div class="inv ${m.me ? 'me' : ''}"><div class="im">${img(coverUrl(s), '')}</div><div class="in">${m.from ? `<span class="small" style="color:#a9c4ff">${esc(m.from)} ${st ? '邀請你一起玩' : '分享了劇本'}</span><br>` : ''}<b>${esc(s.title)}</b><p class="small" style="color:#c3cbe0">${esc(C.TH.brief(s).join('・'))}・${esc(s.mode)}${st ? '・' + (m.room === 'public' ? '公開房間，可觀戰' : '私人房間') : ''}</p><div class="row iact">${act}</div>${C.brandMark()}</div></div>`;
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
  const adoptRoom = (R, r) => Object.assign(R, { as: r.as, seat: r.seat, role: r.role, owner: r.is_owner, partner: r.partner, seats: r.seats, state: r.state, book: r.book, sid: r.story_id, need: r.need, clock: r.clock, turn: r.turn || {}, fallen: r.fallen || [], missed: r.missed || [] });
  /* 新的一輪，或同伴離開、回來時，把輪次的狀態換成後端給的 */
  const takeTurn = (R, n) => ['turn', 'fallen', 'missed', 'need'].forEach(k => { if (n[k]) R[k] = n[k]; }), T = C.TURN, foe = R => (R.partner || {}).name || '同伴', meDown = R => R.as === 'player' && R.fallen.find(f => f.me), mateDown = R => R.fallen.find(f => !f.me);
  const soloMe = R => R.as === 'player' && !!R.turn.solo && R.turn.solo === R.seat, leftOut = R => R.as === 'player' && !!R.turn.solo && R.turn.solo !== R.seat;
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
  const TINT = { SC001: '#b9c3ea', SC002: '#b7c4c2', SC003: '#e2b48f', SC004: '#e9bdb0', SC005: '#b9acd6', SC006: '#dfba8c', SC007: '#a9b9e6', BG016: '#e0b196' };
  C.tint = a => `--ac:${TINT[a && (a.base_id || a.scene_asset_id)] || '#c9ced8'}`;
  /* 思考時間：平時是一條慢慢縮短的細線，最後 10 秒才加重 */
  const clockLeft = c => Math.max(0, Math.ceil((c.ends_at - Date.now()) / 1000)), mmss = n => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
  const clockHint = (R, n) => R.as === 'spectator' ? '玩家思考中' : n > 10 || !mine(R) || R.phase !== 'choose' ? '思考時間' : '沒有送出行動，AI 會替你選最保守的';
  function clockBar(R) {
    const c = R.clock; if (!c || c.node !== R.node || R.reveal || !['choose', 'wait'].includes(R.phase) || R.left) return ''; const n = clockLeft(c), used = R.as === 'player' && c.used[R.seat];
    return `<div class="clock ${n <= 10 ? 'low' : ''}"><i class="cl"><i style="width:${n / c.total * 100}%"></i></i><span class="ct" role="timer">${mmss(n)}</span><span class="ch">${clockHint(R, n)}</span>${R.as === 'player' && R.phase === 'choose' && mine(R) ? `<button data-a="extend" ${used ? 'disabled' : ''}>${used ? '已延長' : '延長 60 秒'}</button>` : ''}</div>`;
  }
  const paintClock = () => { const R = V.room, box = $('#r-clock'); if (R && box) box.innerHTML = clockBar(R); };
  setInterval(() => {
    const R = V.room, box = $('#r-clock .clock'); if (!R || !box || !R.clock) return; const n = clockLeft(R.clock);
    box.classList.toggle('low', n <= 10); box.querySelector('.ct').textContent = mmss(n); box.querySelector('.ch').textContent = clockHint(R, n); box.querySelector('.cl i').style.width = n / R.clock.total * 100 + '%'; if (R.as === 'player' && R.phase === 'choose') FEEL.clock(n, box.querySelector('.ct'));
  }, 500);
  A.extend = async () => { try { await API.rooms.extendTime(V.room.id); } catch (e) { failToast(e); } };
  A.simExtend = async () => { V.sheet = null; renderSheet(); try { await API.rooms.simulateExtend(V.room.id); } catch (e) { failToast(e); } };
  A.simIdle = async () => { V.sheet = null; renderSheet(); try { await API.rooms.simulateIdle(V.room.id); toast('同伴這一輪不會選，倒數完由 AI 代選'); } catch (e) { failToast(e); } };
  A.simAway = async () => { const R = V.room; V.sheet = null; renderSheet(); R.simGone = !R.simGone; try { await API.rooms.simulateAway(R.id, R.simGone); toast(R.simGone ? '同伴離開了，接下來都不會回應' : '同伴回來了'); } catch (e) { failToast(e); } };
  A.simAns = async v => { const R = V.room; R.simAns = v; renderSheet(); try { await API.rooms.simulateAnswer(R.id, v); } catch (e) { failToast(e); } };
  A.simFall = async v => { const R = V.room; V.sheet = null; renderSheet(); try { const n = await API.rooms.simulateFall(R.id, v === 'me'); if (V.room !== R) return; R.story.nodes[n.id] = n; if (n.end) return enterNode(n.id); takeTurn(R, n); R.sel = null; R.log.push(...fellLines(R, n)); render(); } catch (e) { failToast(e); } };
  const lineHtml = l => !l.t ? '' : l.cls === 'away' ? `<div class="line away">${l.who ? `<span class="who">${esc(l.who)}</span>` : ''}${esc(l.t)}</div>` : `<div class="line ${l.cls}">${l.who && l.cls !== 'host' ? `<span class="who">${esc(l.who.replace('・劇中角色', ''))}${l.auto ? '<i class="autot">AI 代選</i>' : ''}</span>` : ''}${esc(l.t)}</div>`;
  /* 同伴上一輪那邊的劇情。等 AI 的時間可能不夠讀完，下一輪開頭留一行可以打開 */
  const lastAway = R => { let n = R.from - 1; const l = R.log; while (n >= 0 && (l[n].k === 'mate' || l[n].cls === 'me')) n--; const e = n + 1; while (n >= 0 && l[n].cls === 'away') n--; const a = l.slice(n + 1, e); return a.length ? `<details class="lastaway"${R.awayOpen === R.round ? ' open' : ''}><summary data-a="awayFold">回看${esc(a[0].who || '同伴那邊')}${ic('down')}</summary>${a.map((x, i) => lineHtml(i ? x : { ...x, who: '' })).join('')}</details>` : ''; };
  A.awayFold = (v, el) => { const R = V.room, on = R.awayOpen !== R.round; R.awayOpen = on ? R.round : 0; el.parentNode.open = on; };
  /* 這一輪有人的角色死亡時，紀錄裡留一行 */
  const fellLines = (R, n) => (n.fallen || []).filter(f => f.round === n.round && !(R.fell || (R.fell = {}))[f.seat + f.round] && (R.fell[f.seat + f.round] = 1)).map(f => ({ cls: 'sys', k: 'fall', t: `${f.me && R.as === 'player' ? '你' : f.name}的角色死亡了${f.cause ? '：' + f.cause : ''}` }));
  /* 輪次的提示：同伴自己繼續、停下來等人、角色死亡。只給玩家看 */
  function turnNote(R) {
    if (R.as !== 'player' || R.phase === 'end' || R.left || R.reveal) return ''; const me = meDown(R), mate = mateDown(R);
    return (me ? T.fallen(me, true) : '') + (mate && R.partner ? T.fallen(mate, false, foe(R)) : '') + (leftOut(R) && !(me && me.out) ? T.away(foe(R), R.turn.back === R.seat) : soloMe(R) && !(mate && mate.out) ? T.alone(foe(R), !!R.turn.back) : '') + (R.turn.paused && R.phase === 'choose' && mine(R) ? T.paused : '');
  }
  const askNow = R => R.as === 'player' && R.turn.ask && R.clock && ['choose', 'wait'].includes(R.phase) && !R.reveal && !R.left ? T.ask({ ...R.turn.ask, name: R.turn.ask.name || foe(R), ends_at: R.clock.ends_at }) : '';
  T.use('room', {
    get: () => { const R = V.room; return R && R.phase === 'choose' && !R.left && mine(R) ? { sel: R.sel == null ? null : R.sel, text: R.text } : null; }, set: o => Object.assign(V.room, o), send: (d, el) => send(d, el),
    async answer(a) { const R = V.room; await API.rooms.answerAway(R.id, a); if (V.room !== R) return; if (a === 'end') return A.toSummary('away'); R.turn = { ...R.turn, ask: null }; render(); },
    async back() { const R = V.room, t = await API.rooms.comeBack(R.id); if (V.room !== R) return; R.turn = t; toast('下一輪就會接上'); render(); },
    async fall(stay) { const R = V.room; if (!stay) return A.toSummary('fallen'); await API.rooms.stayWatch(R.id); if (V.room === R) { const f = meDown(R); if (f) f.stay = true; render(); toast('你會留在房間觀戰，位置替你留著'); } }
  });
  /* 等 AI 寫的時候先看的內容（js/prologue-view.js）。R.lead：new 第一輪還在寫，先看劇本背景；back 接續的故事，先看前情提要。R.next：寫好了，但人還在看，等他按「開始」
   * 開始之後收成一行：第一輪是劇本背景，剛接續的那一輪（R.back）是前情提要 */
  const about = (R, o) => PRO.html(R.script.id, { seat: R.as === 'player' ? R.seat : '', bare: true, ...o }), past = R => PRO.recap({ rows: PRO.fromRoom(R.picks), state: R.lead ? R.state : null }, R.script.id);
  const leadTop = R => R.lead === 'back' ? past(R) : R.lead || R.phase === 'settle' || R.phase === 'end' ? '' : (R.back === R.round && PRO.fold(R.id + R.round, '前情提要', past(R))) || (R.round === 1 ? PRO.fold(R.id + 1, '劇本背景', about(R)) : '');
  const nextLeft = () => { const R = V.room; return R && R.next && R.clock && R.clock.node === R.next.id ? clockLeft(R.clock) : null; }; PRO.use('room', nextLeft);
  const leadBar = R => PRO.bar({ err: R.err, note: R.lead === 'new' || R.as === 'spectator' ? '再試一次就會繼續。' : '選擇已經存好，再試一次會從這裡繼續。', retry: 'roomRetry', text: writing(R), ready: !!R.next, more: R.lead === 'back', go: 'roomGo', left: nextLeft() });
  const writing = R => R.lead === 'new' ? '故事正在開始' : R.as === 'spectator' || !R.solo && !soloMe(R) && !leftOut(R) && !R.fallen.some(f => f.out) ? '故事正在回應兩個人的選擇' : leftOut(R) || (meDown(R) || {}).out ? '故事正在繼續' : '故事正在回應你的選擇';
  A.roomGo = () => { const R = V.room, n = R && R.next; if (!n) return null; R.next = null; return enterNode(n.id); };
  /* 畫面只留這一輪的文字，之前的內容收在「前情」 */
  VIEWS.room = () => {
    const R = V.room; if (!R) return ''; const s = R.script, node = R.story.nodes[R.node] || {}, pub = R.type === 'public', spec = R.as === 'spectator', end = R.phase === 'end';
    const choosing = R.phase === 'choose' && !R.left && mine(R), tool = (a, v, i, t) => `<button data-a="${a}"${v ? ` data-v="${v}"` : ''}>${ic(i)}<span>${t}</span></button>`;
    return `<div class="room ${end ? 'fin' : ''}" style="${C.tint(R.scene.asset)}"><div class="fg"><header class="rtop"><button class="ibtn" data-a="exitRoom" aria-label="離開房間">${ic('back')}</button>
       <div class="t"><b>${esc(s.title)}</b><span>${end ? '' : `<b class="rno">第 ${R.round} 輪</b>・`}${spec || (meDown(R) || {}).stay ? '觀戰中' : esc(R.role)}</span></div>${pub ? `<span class="eyes" aria-label="${R.spectators} 人觀戰">${ic('eye')}${R.spectators}</span>` : ''}${C.musicBtn()}<button class="ibtn" data-a="sheet" data-v="roomMenu" aria-label="房間選單">${ic('more')}</button></header>
     <div class="bgspace"></div>
     ${!end && !spec && ['choose', 'wait'].includes(R.phase) && !R.reveal ? T.recap(R.missed) : ''}<div class="story"${R.lead ? '' : ' aria-live="polite"'}>${leadTop(R)}${['choose', 'end'].includes(R.phase) ? lastAway(R) : ''}${R.log.slice(R.from).filter(l => !(end && l.cls === 'sys' && l.t.startsWith('結局：'))).map(lineHtml).join('')}${R.lead === 'new' ? PRO.slot(s.id, { seat: spec ? '' : R.seat, role: false, skip: (R.story.nodes.r0.lines[0] || {}).t || '' }) : ''}</div>
     ${end && R.endBy === 'away' ? `<div class="finale">${T.over(R.endName)}${T.recap(R.missed, true)}<button class="btn block" ${R.kept ? `data-a="roomRecord"` : 'data-a="goLog"'}>${ic('book')}查看故事紀錄</button><button class="btn glass block" data-a="leaveRoom">離開</button></div>` : end ? `<div class="finale"><span>結局</span><h1>${esc(R.endTitle)}</h1><button class="btn block" data-a="${spec ? 'leaveRoom' : 'toSummary'}">${spec ? '離開房間' : '回顧這段故事'}</button></div>` : ''}
     ${!end && node.groups && R.phase !== 'settle' ? node.groups.map(g => `<div class="choices watch"><p class="facing"><b>${esc(g.name)}</b>${esc(g.facing)}</p>${g.choices.map((c, i) => `<div class="choice ${R.reveal ? (R.reveal.picks || R.reveal.who).some(p => p.name === g.name && p.t === c) ? 'won' : 'lost' : ''}"><span><em class="key">${'ABCD'[i]}</em>${esc(c)}</span></div>`).join('')}</div>`).join('') + `<div id="r-clock">${clockBar(R)}</div>` : ''}
     ${!end && !node.groups && node.asking && R.phase !== 'settle' ? `${node.facing && mine(R) ? `<p class="facing">${esc(node.facing)}</p>` : ''}<div class="choices ${R.reveal ? 'shown' : ''}">${node.choices.map((c, i) => `<button class="choice ${R.reveal ? shownAs(R, i) : (choosing ? R.sel : R.pick) === i ? 'on' : ''}" ${choosing ? `data-a="goPick" data-v="${i}" aria-pressed="${R.sel === i}"` : 'disabled'}><span>${whoTags(R, i)}<em class="key">${'ABCD'[i]}</em>${esc(c.t)}</span></button>`).join('')}${R.reveal ? ownRows(R) : ''}
        ${R.reveal && R.reveal.rule ? `<p class="ruled" role="status">${esc(R.reveal.rule)}</p>` : !R.reveal && R.phase === 'wait' && R.pick === -1 ? `<p class="hintl">你的行動：${esc(R.own)}</p>` : ''}${!R.reveal && R.phase === 'wait' && !spec && !R.solo && !soloMe(R) && !mateDown(R) ? `<p class="hintl">等待${esc((R.partner || { name: '對方' }).name)}選擇…</p>` : ''}${!R.reveal && R.phase === 'choose' && !spec && !mine(R) && !leftOut(R) ? `<p class="hintl">這部劇本由${esc((R.partner || { name: '同伴' }).name)}做選擇…</p>` : ''}</div>
        ${choosing ? `<div class="rown">${T.composer({ sel: R.sel == null ? null : R.sel, text: R.text })}</div>` : ''}<div id="r-clock">${clockBar(R)}</div>` : ''}
     ${R.phase !== 'settle' || R.left ? '' : R.lead ? `<div id="r-lead" class="goslot">${leadBar(R)}</div>` : R.err ? `<div class="stnote rset" role="alert"><p>${esc(R.err)}</p><p class="note">${spec ? '再試一次會從這一輪繼續。' : '選擇已經存好，再試一次會從這裡繼續。'}</p><button class="btn sm" data-a="roomRetry">再試一次</button></div>` : `<p class="stthink rset" role="status">${writing(R)}</p>`}
     <div id="r-turn">${turnNote(R)}</div>${vacancy(R)}<div id="r-ask" class="goslot">${askNow(R)}</div><div id="r-vote">${votePanel(R)}</div>
     <nav class="rtools" aria-label="房間工具">${C.LED.button({ id: R.sid || R.id }, '', '手冊')}${pub ? tool('toCrowd', '', 'chat', '觀眾席') : ''}${pub && !spec && !end ? tool('voteNew', '', 'hand', '投票') : ''}</nav></div>${crowdPanel(R)}</div>`;
  };
  A.toCrowd = () => { const el = $('.crowd'); if (el) el.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'end' }); };
  /* 手冊（js/ledger.js）：狀態、資訊、筆記與前情。觀戰者沒有筆記 */
  C.LED.use('room', () => { const R = V.room; if (!R) return null; const nm = s => { const p = R.seats.find(p => p && p.seat === s); return p ? p.name : ''; }; return { id: R.sid || R.id, book: R.book, state: R.state, round: R.round, mine: R.as === 'player' ? [R.seat] : [], names: { A: nm('A'), B: nm('B') }, notes: R.as === 'player' && !!R.sid, about: () => about(R), log: () => { const l = R.log.slice(0, R.phase === 'end' ? undefined : R.from); return l.length ? `<div class="recap">${l.map(lineHtml).join('')}</div>` : ''; } }; });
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
      ${R.as === 'player' && R.partner && R.phase === 'choose' && !R.simGone ? '<button class="btn line block" style="margin-top:8px" data-a="simIdle">測試用：讓同伴這一輪不選</button>' : ''}
      ${R.as === 'player' && R.partner && R.phase !== 'end' ? `<button class="btn line block" style="margin-top:8px" data-a="simAway">測試用：${R.simGone ? '讓同伴回來' : '讓同伴離開一陣子'}</button>
      ${R.phase === 'choose' && !meDown(R) ? '<button class="btn line block" style="margin-top:8px" data-a="simFall" data-v="me">測試用：讓你的角色死亡</button>' : ''}${R.phase === 'choose' && !mateDown(R) ? '<button class="btn line block" style="margin-top:8px" data-a="simFall" data-v="mate">測試用：讓同伴的角色死亡</button>' : ''}
      <p class="small" style="margin-top:12px" id="sim-ans">你離開到第三輪時，同伴會選</p><div class="seg" role="group" aria-labelledby="sim-ans">${[['end', '結束並保存'], ['solo', '自己繼續']].map(([k, t]) => `<button class="${(R.simAns || 'end') === k ? 'on' : ''}" aria-pressed="${(R.simAns || 'end') === k}" data-a="simAns" data-v="${k}">${t}</button>`).join('')}</div>` : ''}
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
    const R = V.room = adoptRoom({ id: room.id, sid: room.story_id, script: sc, story, type: room.type, solo: room.solo, tryout: room.tryout, round: room.round || 1, from: 0, spectators: room.spectators, log: [], picks: [], phase: 'choose', lead: now ? '' : room.progress ? 'back' : 'new', next: null, back: 0, pick: null, text: '', own: '', err: '', busy: false, vote: null, myVote: null, comments: [], chan: 'public', hideComments: false, simFail: false, left: null, asked: false, applicants: [], music: first0.music || '', scene: { url: '', asset: null, fallback: 'neutral', bg: null } }, room);
    if (room.tryout) R.log.push({ cls: 'sys', t: '作者試玩：同伴由程式模擬，不會建立房間。' }); else if (!room.solo && R.as === 'player') R.log.push({ cls: 'sys', t: `${room.type === 'private' ? '私人房間' : '公開房間'}：你和${R.partner.name}都到齊了，故事開始。` });
    R.unsub = unsub; freshRoute(); V.route = 'room';
    const p = room.progress; if (p) { R.log = p.log; R.picks = p.picks; }
    if (now) {   // 接著玩、或進到已經開始的房間。有紀錄就從上一輪的決定之後開始顯示
      const i = R.log.reduce((a, l, n) => l.k === 'rule' ? n : a, -1); R.from = p ? Math.max(0, i) : 0; if (p) R.back = now.round; await enterNode(now.id, !!p, first);
    } else if (p) { const ends = R.log.map((l, n) => l.k === 'rule' || (l.cls === 'sys' && /^(你們|意見|你逾時|單人|Twin).*：/.test(l.t)) ? n : -1).filter(n => n >= 0); R.from = ends.length > 1 ? ends[ends.length - 2] + 1 : 0; R.round = R.back = p.picks.length + 1; await setScene(R, intro.scene, first); render(); proceed(R); }
    else { if (intro.me) intro.lines = intro.lines.concat({ who: 'role', t: `你扮演${intro.me}。` }); await enterNode('r0', false, first); }
    if (held) { const l = held; held = null; if (V.room === R) l.forEach(onRoomEvent); }
  }
  async function into(get, src, show) { if (src) return M.gate(src, s => into(get, null, s)); if (!show) V.sheet = null; if (V.route === 'chatroom') closeChat(); if (V.room) leaveRoom(); const room = await get(); if (!show) leaveWaiting(); await ensureScript(room.script_id); PRO.load(room.script_id); await openRoom(room, show); }
  /* 從面板或列表直接走進故事時，入口從那張封面打開 */
  const doorOf = el => { if (!el || V.route === 'waiting' || V.route === 'seek') return null; const box = el.closest('.panel') ? $('#sheet .poster') : el.closest('.rmrow') || el.closest('.cover'); return M.pick(box); };
  A.enterRoom = async (v, el, show) => { const [id, as] = v.split('|'); if (!await needAI()) return; try { await into(() => API.rooms.enter(id, as), doorOf(el), show); } catch (e) { if (show && show.off) return; failToast(e); if (V.route === 'waiting' || V.route === 'seek') return A.roomsOpen('mine'); } };
  /* 單人劇本、作者試玩與接續私人進度直接進入；雙人劇本要先建立房間。resume 是要接續的故事編號，沒有就是全新的故事 */
  A.startRoom = async (v, el) => { const [id, , resume] = v.split('|'), s = await ensureScript(id); if (s.mode === '雙人' && !resume && !s.mine) return A.roomNew(id); if (!await needAI()) return; PRO.load(id); try { await into(() => API.rooms.solo(id, resume || ''), doorOf(el)); } catch (e) { failToast(e); } };
  /* 挑不到背景、或背景庫沒有回應時用中性背景，劇情照常進行 */
  const NONE = { asset: null, fallback: 'neutral', source: 'library', background: { effects: {} } }, askScene = need => API.scenes.resolve(need).catch(e => { console.warn(e.message); return { ...NONE, session: { need } }; });
  async function setScene(R, need, got) { const res = got || await askScene(need); if (V.room !== R) return false; R.scene = { asset: res.asset, fallback: res.fallback, source: res.source, url: API.scenes.url(res.asset), backup: API.scenes.url(res.background.backup_uri), failed: false, bg: res.background, need: { ...need, ...res.session.need, prev: undefined } }; return true; }
  /* 進入一輪。r0 是 AI 還在寫第一輪時的開場；resumed：接續進度時，這一輪的台詞已經在紀錄裡 */
  async function enterNode(nid, resumed, scene) {
    const R = V.room; if (!R) return; const node = R.story.nodes[nid], wait = !node.round; if (!await setScene(R, node.scene, scene)) return;
    R.node = nid; R.music = node.music || ''; if (!wait) R.lead = ''; R.round = node.round || 1; R.pick = null; R.sel = null; R.own = ''; R.text = ''; R.reveal = null; takeTurn(R, node); if (node.state) { R.state = node.state; R.book = node.book; }
    if (R.vote && R.vote.closed) R.vote = null;
    if (!resumed) { const n = R.log.length; R.from = n && R.log[n - 1].cls === 'sys' ? n - 1 : n; }   // 上一輪的決定留一行，接得上前後
    if (!resumed) node.lines.forEach(l => { if (l.who === 'role') return R.log.push({ cls: 'sys', k: 'role', t: l.t }); const [cls, who] = speaker(R, l.who); R.log.push({ cls, who, t: l.t }); });
    if (!resumed && node.auto) { const k = R.picks[R.picks.length - 1], o = k && k.others && k.others[0]; if (k && node.auto.me) Object.assign(k, { mine: node.auto.t, auto: true }); else if (o && !o.t) Object.assign(o, { t: node.auto.t, auto: true }); R.log.push({ cls: 'sys', k: 'auto', t: `${node.auto.name}不在，AI 讓${node.auto.name}的角色：${node.auto.t}` }); }
    if (!resumed) R.log.push(...fellLines(R, node));
    if (node.end) { R.phase = 'end'; R.endTitle = node.end; R.log.push({ cls: 'sys', t: '結局：' + node.end }); } else if (wait) R.phase = 'settle'; else { R.phase = 'choose'; API.rooms.sync(R.id, nid); }
    render(); $('#view').scrollTop = 0; if (!wait || !PRO.back(R.script.id)) M.beat($('#view'), !resumed && !wait && R.round === 1, wait ? { lines: '.story .line,.story .prs>section' } : {}); if (node.end && !resumed) FEEL.ending(() => $('.finale h1')); else FEEL.turn(node.scene, $('#stage'), resumed || wait);
    if (!resumed && !wait) C.LED.turn({ id: R.sid || R.id, book: R.book, round: R.round, mine: [] });
    if (!resumed) await keepProgress(R); if (wait) proceed(R);
  }
  const keepProgress = async (R, add = []) => { if (!canKeep(R)) return; try { await API.rooms.saveProgress(R.id, { picks: R.picks, log: R.log.concat(add) }); S.cont = await API.home.continueStories(); } catch (e) { console.error(e); } };
  /* 請 AI 寫下一輪。失敗時停在這裡，選擇已經存好，可以再試 */
  async function proceed(R) {
    if (R.busy) return; R.busy = true; R.err = ''; R.phase = 'settle'; R.reveal = null; render(); { const v = $('#view'); if (!R.lead) v.scrollTop = v.scrollHeight; }
    let n = null; try { n = await API.rooms.advance(R.id); } catch (e) { console.warn(e.message); R.err = e.message; }
    R.busy = false; if (V.room !== R) return; if (!n) return render(); R.story.nodes[n.id] = n;
    /* 已經往下看背景或前情提要的人，不把他正在看的文字換掉 */
    if (R.lead && V.route === 'room' && PRO.reading()) { R.next = n; H.play('ok'); if (R.type === 'public') toast(R.lead === 'back' ? '下一輪寫好了' : '第一輪寫好了'); return render(); } return enterNode(n.id);
  }
  A.roomRetry = () => { if (V.room) proceed(V.room).catch(console.error); };
  /* 私人房間做過選擇後，每一輪自動保留進度；公開房間不能中途續玩 */
  const canKeep = R => R.type === 'private' && R.as === 'player' && R.phase !== 'end' && R.picks.length > 0;
  async function send(d, el) {
    const R = V.room, nid = R.node; if (R.phase !== 'choose' || R.left || !mine(R)) return; if (el) FEEL.pick(el); else H.play('pick'); R.pick = d.text ? -1 : d.index; R.own = d.text || ''; R.phase = 'wait'; render();
    let res; try { res = await API.rooms.choose(R.id, nid, d); } catch (e) { if (V.room === R && R.phase === 'wait' && !R.reveal) { R.phase = 'choose'; R.pick = null; render(); failToast(e); } return; }
    if (V.room === R) return settleRound(R, nid, R.pick, res);
  }
  /* 揭曉這一輪的選擇。i 為 null 表示這一輪不由你選，-1 是自訂行動。res.mine.auto：你沒有送出，由 AI 代選 */
  async function settleRound(R, nid, i, res) {
    const cs = R.story.nodes[nid].choices, me = '你', auto = !!(res.mine && res.mine.auto), own = i == null ? '' : res.mine ? res.mine.t : i < 0 ? R.own : cs[i].t; R.phase = 'wait'; R.pick = i; R.turn = { ...R.turn, ask: null };
    R.picks.push({ me: i, mine: own, ...(auto ? { auto } : (meDown(R) || {}).out ? { down: true } : {}), apart: res.others.length > 0, others: res.others.map(({ lines, ...o }) => o), decided: res.decided, rule: res.rule, texts: cs.map(c => c.t) });
    /* 同伴那邊的劇情，選完才接上來；等 AI 寫下一輪的時候正好可以讀 */
    const away = res.others.flatMap(o => (o.lines || []).map((l, n) => ({ cls: 'away', who: n ? '' : o.name + '那邊', t: l.who === 'host' ? l.t : `${l.who.slice(2)}：「${l.t}」` })));
    const add = away.concat(i == null ? [] : [{ cls: 'me', who: me + '・' + R.role, t: own, ...(auto ? { auto } : {}) }], res.others.filter(o => o.t).map(o => ({ cls: '', k: 'mate', who: o.name + '・' + o.role, t: o.t, ...(o.auto ? { auto: true } : {}) })), { cls: 'sys', k: 'rule', t: res.rule });
    await keepProgress(R, add); if (V.room !== R) return;   // 先存好選擇，揭曉之後才接到畫面的文字裡
    if (res.others.length) { R.reveal = { decided: res.decided, rule: res.rule, who: (i == null ? [] : [{ name: auto ? 'AI 替你選' : me, me: true, idx: i, t: own }]).concat(res.others.map(o => o.auto ? { ...o, name: 'AI 替' + o.name + '選' } : o)) }; const rv = R.reveal; render(); FEEL.reveal($('#view'), rv.who, () => V.room === R && R.reveal === rv); await M.wait(2300); if (V.room !== R) return; }
    R.log.push(...add); if (!res.others.length) { render(); await M.wait(500); } if (V.room === R) return proceed(R);
  }
  function onRoomEvent(e) {
    const R = V.room; if (!R) return;
    /* 寫好了但還在看背景時，有人離開、時間到了這類會改變這一輪的事，先進到這一輪再處理 */
    if (R.next) { if (e.type === 'turn') takeTurn(R.next, e); else if (!['vote', 'clock', 'comment', 'mate-back'].includes(e.type)) return A.roomGo().then(() => onRoomEvent(e)).catch(console.error); }
    if (e.type === 'vote') { const old = R.vote; if (!old || old.id !== e.vote.id) R.myVote = null; R.vote = e.vote; return paintVote(old); }
    if (e.type === 'clock') { R.clock = e.clock; paintClock(); if (R.next) T.slot('r-lead', leadBar(R)); if (R.turn.ask) T.slot('r-ask', askNow(R)); if (e.by) toast(e.by + '延長了 60 秒'); return; }
    if (e.type === 'timeout') { if (e.nodeId === R.node && R.phase === 'choose') { if (e.mine && e.mine.auto) toast(e.rule); settleRound(R, e.nodeId, e.me, e).catch(console.error); } return; }
    if (e.type === 'turn') { const was = R.need.join(); takeTurn(R, e); if (V.route !== 'room') return; if (R.need.join() !== was) return render(); T.slot('r-turn', turnNote(R)); return T.slot('r-ask', askNow(R)); }
    if (e.type === 'mate-back') return toast(e.name + '回來了，下一輪接上');
    if (e.type === 'ended-away') return endedAway(R, e).catch(console.error);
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

  /* 你一直沒有回應，同伴選了「結束並保存」。故事直接存進我的故事，回來時看到結束的畫面 */
  async function endedAway(R, e) {
    Object.assign(R, { phase: 'end', endBy: 'away', endName: e.name, missed: e.missed || [], sel: null, closed: true, turn: {} }); R.log.push({ cls: 'sys', t: `${e.name}選擇結束並保存，故事停在這裡。` }); S.cont = S.cont.filter(c => c.id !== R.sid); if (V.route === 'room') { render(); $('#view').scrollTop = 0; }
    const x = await API.rooms.finish(R.id, 'away', ended0(R)).catch(er => { console.error(er); return null; }), r = x && await C.keepStory('tree', x.id); if (r && V.room === R) { R.kept = r.id; if (V.route === 'room') render(); }
  }
  A.roomRecord = () => { const id = V.room.kept; leaveRoom(); return A.srOpen(id); };
  const ended0 = R => ({ log: R.log, rounds: R.picks, end: R.endTitle || '', picks: R.picks.filter(p => !p.before && !p.auto && p.me != null).map(p => p.mine || p.texts[p.me]) });
  async function leaveRoom(ended) {
    const R = V.room; if (!R) return null; V.room = null; FEEL.reset(); if (R.unsub) R.unsub();
    const by = R.closed ? '' : ended || (R.phase === 'end' ? 'ending' : ''); if (by && R.as === 'player' && R.type === 'private') S.cont = S.cont.filter(c => c.id !== R.sid);
    const x = by && R.as === 'player' ? await API.rooms.finish(R.id, by, ended0(R)).catch(e => { console.error(e); return null; }) : null;
    API.rooms.leave(R.id); return x;
  }
  A.exitRoom = () => { const R = V.room; if (!R || R.as !== 'player' || R.phase === 'end' || R.type !== 'public') return A.leaveRoom(); sheet({ k: 'exitRoom' }); };
  A.endStory = async () => {
    const R = V.room; if (!R || !R.partner || soloMe(R) || (mateDown(R) || {}).out) { if (R && R.partner) await API.rooms.requestEnd(R.id); return A.toSummary('player'); } const s = { k: 'endWait', name: R.partner.name }; sheet(s);
    const x = await API.rooms.requestEnd(R.id).catch(e => { failToast(e); return { agreed: false }; }); if (V.room !== R) return;
    if (V.sheet !== s) return API.rooms.cancelEnd(R.id); if (x.agreed) { toast(`${s.name}同意結束故事`); return A.toSummary('player'); } V.sheet = null; renderSheet();
  };
  SHEETS.endWait = s => `<div class="pmwait" aria-live="polite"><i class="spin"></i><h3>等${esc(s.name)}同意結束</h3><p class="small mute">雙方都同意，才算一起玩到結束。</p><button class="btn line block" data-a="closeSheet">取消，繼續玩</button></div>`;
  A.leaveRoom = () => { const R = V.room, kept = R && canKeep(R), back = R && R.type === 'public'; V.sheet = null; if (back) return A.roomsOpen(); go('scripts'); if (kept) toast('已保留進度，可以從首頁接著玩'); };
  A.toSummary = async by => {
    const R = V.room; V.sum = { script: R.script, story: R.story, picks: R.picks, end: R.endTitle || '故事停在這裡', self: !R.endTitle, by: R.endTitle ? '' : by, alone: !R.partner || soloMe(R) || !!(mateDown(R) || {}).out, partner: R.partner ? R.partner.name : '', hue: R.partner ? R.partner.hue : 210, roomId: R.id, bg: R.scene.failed ? '' : R.scene.url };
    const sid = R.sid, x = await leaveRoom(['player', 'away', 'fallen'].includes(by) ? by : ''); V.sheet = null; V.sum.sid = x ? sid : ''; V.sum.session = x && x.id; V.sum.mate = by === 'away' ? null : x && x.mate; if (x && by === 'away') { const r = await C.keepStory('tree', sid); if (r) toast('已結束，故事存進我的故事了'); } await C.FRIENDS.load(V.sum); V.sum.can = !!x && !R.script.mine && R.script.publication_status !== 'draft'; if (V.sum.can) { startRate(R.script.id, (await API.reviews.list(R.script.id)).mine); V.rate.quick = true; }
    V.route = 'summary'; freshRoute(); render(); M.stagger($('.sum').children, { delay: 260, step: 70, y: 12 }); refreshScripts();
  };
  /* 保存故事時一起放進「共同回憶」，不另外要使用者按 */
  C.keepMemory = async id => { const R = V.sum; if (V.route !== 'summary' || !R || R.sid !== id) return; try { await API.rooms.saveMemory(R.roomId, { script: R.script.id, end: R.end, with: R.partner || '' }); S.memories = await API.rooms.memories(); } catch (e) { console.warn(e.message); } };

  /* =====================================================================
   * 劇本匹配：找一起玩的真人玩家
   * ===================================================================== */
  /* 兩條路：即時配對找到人就直接開始；想自己挑人，就從推薦玩家邀請，對方答應後一起進房間，兩人準備好才開始 */
  const PM = { scope: 'one', ids: [], cur: '', set: { show: true, profile: true } };
  const crit = () => PM.scope === 'any' ? { scope: 'any', ids: [] } : { scope: PM.scope, ids: PM.scope === 'one' ? [PM.cur] : PM.ids };
  TIPS.pmatch = ['劇本匹配', '只找目前在線、也在找人玩的玩家，找到就直接開始。', '選了多個或不限劇本時，優先玩兩個人都收藏的，再來是共同想玩的。', '玩家評分 3 星以上且劇本完成率 50% 以上的人優先，再依劇本契合度排序。新玩家不受影響。', '想自己挑人，可以從首頁、劇本庫或劇本房間下面的「推薦玩家」邀請。', '不會自動取得任何人的 AI Twin 授權，也不會公開 Persona 的私有資料。'];
  const recRow = r => `<dl class="prec"><div><dt>劇本完成率</dt><dd>${r.completion ? `<b>${r.completion.rate}%</b><small>${r.completion.total} 場</small>` : '<span>尚無紀錄</span>'}</dd></div><div><dt>玩家評分</dt><dd>${r.rating ? `<b>${ic('starf')}${r.rating.avg.toFixed(1)}</b><small>${r.rating.count} 人</small>` : '<span>尚無紀錄</span>'}</dd></div></dl>`;
  VIEWS.pmatch = () => SCAPE.pickView(PM);
  A.pmOpen = id => { if (id) { PM.scope = 'one'; PM.cur = id; } return show('pmatch'); };
  A.pmScope = k => { if (PM.scope === k) return; PM.scope = k; if (k === 'many' && !PM.ids.length) PM.ids = [PM.cur]; H.play('tick'); SCAPE.mode(); };
  A.pmPick = id => { PM.ids = PM.ids.includes(id) ? PM.ids.filter(x => x !== id) : PM.ids.concat(id); H.play('tick'); SCAPE.marks(); };
  /* 點小封面：換到那一部。多個劇本時順便選起來，再點一次取消 */
  A.pmCover = id => { const many = PM.scope === 'many', here = SCAPE.cover(id); if (many && (here || !PM.ids.includes(id))) A.pmPick(id); };

  /* ---------- 推薦玩家：放在首頁、劇本庫與房間大廳的最下面。點頭像看簡介，點「邀請」就送出卡片上寫的那一部 ---------- */
  C.recs = () => { const l = S.mates || [];
    return `<section class="mates" aria-label="推薦玩家"><div class="sec"><h2>推薦玩家</h2><button class="ibtn" data-a="pmSetOpen" aria-label="推薦玩家的隱私設定">${ic('gear')}</button></div>${l.length ? `<div class="hscroll" data-keep="recs">${l.map(p => `<article class="pcard"><button class="mface" data-a="pmProfile" data-v="${esc(p.id)}" aria-label="看${esc(p.name)}的簡介" ${p.profile_open ? '' : 'disabled'}>${av(p.name, p.hue, 64)}</button><b>${esc(p.name)}</b><p class="mute">契合度 ${p.score == null ? '未知' : p.score + '%'}</p><p class="pw">《${esc(p.script.title)}》</p><button class="btn sm" data-a="pmSend" data-v="${esc(p.id)}|${esc(p.script.id)}" aria-label="邀請${esc(p.name)}一起玩《${esc(p.script.title)}》">邀請</button></article>`).join('')}</div>` : `<p class="mute small none">${S.matesOff ? '你關閉了「顯示匹配契合者」，所以不會列出玩家。' : '目前沒有可以推薦的玩家。'}</p>`}</section>`; };
  A.pmSetOpen = async () => { [PM.set, PM.rec] = await Promise.all([API.playmatch.settings(), API.playmatch.myRecord()]); sheet({ k: 'pmSet' }); };
  SHEETS.pmSet = () => `<h3>匹配隱私</h3>${swRow('顯示匹配契合者', '關閉後不列出候選玩家，你也不會出現在別人的候選名單', PM.set.show, 'pmToggle', 'show')}${swRow('允許他人查看個人簡介', `和你一起玩完 ${window.MeerorEngine.mates.GAMES} 場的人，可以看到你在個人簡介公開的內容`, PM.set.profile, 'pmToggle', 'profile')}${PM.rec ? `<h4 class="qh">別人看到的你</h4>${recRow(PM.rec)}<p class="note">玩到結局、完成目標或任務，或雙方同意結束，都算玩到結束。因同伴離開而結束的場次不列入。</p>` : ''}<p class="note">劇本作者有另外限制時，以作者的設定為準。Persona 不會顯示給其他玩家。</p>`;
  A.pmToggle = async k => { PM.set = await API.playmatch.saveSettings({ ...PM.set, [k]: !PM.set[k] }); await refreshMates(); render(); };
  const known = id => (S.mates || []).find(p => p.id === id);
  A.pmProfile = async id => { const p = known(id); try { sheet({ k: 'pmProfile', p: await API.playmatch.profile(id, p && p.script && p.script.id), ask: p && p.eligible }); } catch (e) { failToast(e); } };
  SHEETS.pmProfile = ({ p, ask }) => `<div class="row" style="margin-bottom:12px">${p.card ? C.PROFILE.face(p.card.avatar, p.name, 60) : av(p.name, p.hue, 60)}<div><h3 style="margin:0">${esc(p.name)}</h3><span class="small mute">${p.online ? '在線' : '目前不在線'}</span></div></div>${recRow(p.record)}${p.card ? `<div class="pview" style="margin-top:12px">${C.PROFILE.body(p.card)}</div>` : `<p class="frnote">${ic('lock')}${esc(C.FRIENDS.say(p.name, p.lock))}</p>`}
    <h4 class="qh">遊玩風格</h4><p>${esc(p.style.join('、'))}</p>${p.favs.length ? `<h4 class="qh">想玩的劇本</h4><p>${p.favs.map(t => `《${esc(t)}》`).join('')}</p>` : ''}${ask ? `<button class="btn block" style="margin-top:18px" data-a="pmAsk" data-v="${p.id}">邀請一起玩</button>` : ''}`;
  /* 只有一部能玩時點「邀請一起玩」就送出；有好幾部時，點哪一部就送出哪一部 */
  A.pmAsk = id => { const p = known(id); if (!p || !p.script) return toast('對方目前沒有可以一起玩的劇本'); return p.scripts.length > 1 ? sheet({ k: 'pmAsk', p }) : A.pmSend(p.id + '|' + p.script.id); };
  SHEETS.pmAsk = s => `<h3>和${esc(s.p.name)}玩哪一部？</h3><div class="stack">${s.p.scripts.map(w => `<button class="srow" data-a="pmSend" data-v="${esc(s.p.id)}|${esc(w.id)}"><span class="th">${img(coverUrl(scriptById(w.id)), '')}</span><span class="grow"><b>${esc(w.title)}</b></span>${ic('send')}</button>`).join('')}</div>`;
  let asking = false; A.pmSend = async v => { if (asking) return; asking = true; const [uid, sid] = v.split('|'); try { if (await needAI()) { const r = await API.playmatch.propose(uid, sid); H.play('ok'); if (V.route === 'chatroom') closeChat(); waitIn(r); } } catch (e) { failToast(e); } finally { asking = false; } };

  /* ---------- 即時配對：找到人就直接開始，不再確認，也不經過等待畫面 ---------- */
  let seeking = false; A.pmAuto = async () => {
    if (seeking) return; seeking = true; try { if (!await needAI()) return; } finally { seeking = false; }
    const s = V.sk = { st: 'find', id: PM.scope === 'many' && !PM.ids.includes(PM.cur) ? PM.ids[0] : PM.cur || (duos()[0] || {}).id, crit: crit(), from: V.route === 'seek' && V.sk ? V.sk.from : V.route }, live = () => V.sk === s && V.route === 'seek'; SCAPE.forget(); if (s.crit.scope === 'one') PRO.load(s.id); show('seek');
    let r; try { r = await API.playmatch.auto(s.crit); } catch (e) { if (live()) { failToast(e); A.skBack(); } return; }
    if (!live()) return; if (r.status !== 'found') { s.st = 'none'; return render(); }
    S.other[r.room.script.id] = r.room.script; Object.assign(s, { st: 'found', id: r.room.script.id, p: r.player, seat: (meOf(r.room) || {}).seat }); PRO.load(s.id); H.play('ok'); render(); SCAPE.pop(); await SCAPE.pause(1900); if (live()) await walk(r.room.id, live);
  };
  VIEWS.seek = () => { const s = V.sk; if (!s) return ''; const got = s.st === 'found', one = s.crit.scope === 'one', w = got || one ? scriptById(s.id) : null;
    return SCAPE.lights({ s: w, seat: s.seat, list: w ? [] : duos().filter(x => s.crit.scope === 'any' || s.crit.ids.includes(x.id)), back: got ? '' : 'skBack', head: got ? '' : C.musicBtn(), cls: s.st === 'find' ? 'finding' : '', me: {}, mate: { name: got ? s.p.name : '', on: got },
      status: got ? `找到${esc(s.p.name)}<small>劇本契合度${s.p.score == null ? '未知' : ' ' + s.p.score + '%'}</small>` : s.st === 'find' ? '正在找一起玩的人' : '目前沒有合適的在線玩家',
      act: got ? '' : s.st === 'find' ? '<button class="tlink" data-a="skBack">取消</button>' : `<button class="btn" data-a="pmAuto">再找一次</button>${one ? C.CAST.entry(s.id) : ''}` }); };
  A.skBack = () => wrTo((V.sk || {}).from);
  const stopSeek = () => { const s = V.sk; V.sk = null; if (s && s.st === 'find') API.playmatch.cancel().catch(e => console.warn(e.message)); };
  /* 從劇本直接配對這一部，不用先到匹配頁 */
  A.pmNow = id => { PM.scope = 'one'; PM.cur = id; return A.pmAuto(); };

  async function refreshMates() { const r = await API.playmatch.candidates({ scope: 'any' }).catch(e => { console.warn(e); return { list: [] }; }); S.mates = r.list.filter(p => p.eligible && p.script); S.matesOff = r.hidden === 'me'; }
  $('#view').addEventListener('scroll', () => { if (V.route === 'room') FEEL.depth($('#view'), $('#stage')); }, { passive: true });
  const sceneNow = () => V.room && window.MEEROR_SCENE.air(V.room.scene.need, V.room.scene.bg), still = () => { $('#stage').style.translate = ''; };
  const scape = () => SCAPE.sync(scriptNow());
  /* 背景音樂用：這一局的劇本，加上這一輪播哪一首 */
  const playing = () => V.room ? { ...V.room.script, key: V.room.id, now: V.room.music || '' } : null;
  return { leaveRoom, leaveWaiting, stopSeek, scape, refreshMates, sceneNow, still, playing };
};
