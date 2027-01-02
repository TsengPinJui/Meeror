/* =====================================================================
 * 鏡伴 Meeror｜模擬後端：劇本房間系統與劇本匹配系統（規格書 V1.7 第 11、12 章）
 * ---------------------------------------------------------------------
 * 由 service.js 呼叫，回傳 { rooms, playmatch } 兩組介面。
 * 其他玩家、觀眾與房主的動作都用計時器模擬；正式版由伺服器執行所有權限檢查。
 * 劇情不是模擬的：每一輪由 js/engine/story.js 交給接上的 AI 寫。沒有接上 AI 時不能開始，不會拿寫好的內容代替。
 * 標「暫定」的是規格書還沒定案、先採用保守做法的地方，都集中在 RULES。
 * ===================================================================== */
window.MOCK_PLAY = function (x) {
  const { friends, D, save, clone, wait, rnd, emit, later, every, stop, work, rights, present, need, taleOf, openSession, closeSession, visibleUser, chatInvite, closingWith } = x;
  const db = () => x.db(), TH = window.MeerorEngine.themes;
  const RULES = {
    MAX_PLAYERS: 2,                       // 已確認
    VOTE_SECONDS: [30, 60, 120, 300],     // 暫定
    VOTE_OPTIONS: [2, 4],                 // 暫定
    GOOD_STARS: 3, GOOD_RATE: 50,          // 已確認：達到兩項的玩家優先匹配。沒有紀錄視為達標為暫定
    THINK_SECONDS: 60,                    // 已確認：作者沒有設定時，每輪 60 秒
    ALONE: 2,                             // 模擬用：你不在時，同伴自己繼續最多幾輪就停下來等你，免得一直用 AI
    CAST_MS: 10 * 60 * 1000,              // 暫定：招募廣播最多 10 分鐘，每人同時一則
    TAKEOVER_MS: 2600                     // 模擬其他房主考慮的時間
  };
  const SEATS = ['A', 'B'], other = s => s === 'A' ? 'B' : 'A';
  const player = id => D.players.find(p => p.id === id) || (c => c && { id: c.id, name: c.name, hue: c.hue })(D.candidates.find(c => c.id === id));
  const roleOf = (scriptId, seat) => { const r = (taleOf(scriptId) || {}).roles || {}; return (seat === 'A' ? r.me : r.partner) || '玩家 ' + seat; };
  /* 體驗授權：雙方都要通過。自己看作品狀態；別人不能玩草稿，也可能沒有這部劇本的授權 */
  function canPlay(userId, scriptId) {
    const w = work(scriptId); if (!w || !rights(w).play) return false; if (userId === 'me') return true;
    return w.publication_status !== 'draft' && !((player(userId) || {}).no_access || []).includes(scriptId);
  }
  const mustPlay = (userId, scriptId) => { if (!canPlay(userId, scriptId)) throw new Error(userId === 'me' ? '你目前沒有這部劇本的體驗授權' : (player(userId) || { name: '對方' }).name + '目前沒有這部劇本的體驗授權'); };
  const duo = id => { const w = need(id, 'play'); if (w.mode !== '雙人') throw new Error('只有雙人劇本可以建立房間'); return w; };
  const seatFor = (userId, scriptId, seat, ok) => { const p = userId === 'me' ? { name: (db().user || {}).name || '你', hue: 220 } : player(userId); return { user_id: userId, name: p.name, hue: p.hue, role: roleOf(scriptId, seat), ok: !!ok }; };
  const thinkOf = id => +(work(id) || {}).think_seconds || RULES.THINK_SECONDS;

  /* ---------- 房間資料 ---------- */
  const open = clone(D.openRooms).map(r => ({ id: r.id, cast: r.cast ? { demo: true } : null, script_id: r.script, visibility: 'public', owner_id: r.seats[0], status: r.seats[1] ? 'playing' : 'waiting', round: r.round || 0, spectators: r.spectators || 0,
    seats: { A: seatFor(r.seats[0], r.script, 'A', true), B: r.seats[1] ? seatFor(r.seats[1], r.script, 'B', true) : null } }));
  /* 進行中的故事以那一次遊玩的編號保存，同一部劇本可以同時有好幾個，各自有進度與選擇 */
  const progOf = r => Object.entries(db().progress).map(([id, p]) => ({ id, p })).find(o => o.p.room === r.id) || null;
  const mustOpen = mate => { if (mate && mate.user_id !== 'me' && closingWith(mate.user_id, mate.name)) throw new Error('你和' + mate.name + '的聊天室正在倒數關閉，這個故事不能再繼續，可以先保存或下載'); };
  const live = {};                        // 進行中的連線狀態，離開就清掉
  const mineRooms = () => db().rooms, find = id => mineRooms().find(r => r.id === id) || open.find(r => r.id === id) || (live[id] || {}).room;
  const get = id => { const r = find(id); if (!r) throw new Error('這個房間已經關閉'); return r; };
  const mySeat = r => SEATS.find(s => r.seats[s] && r.seats[s].user_id === 'me') || null, count = r => SEATS.filter(s => r.seats[s]).length;
  const keep = r => { if (!mineRooms().includes(r)) { const i = open.indexOf(r); if (i >= 0) open.splice(i, 1); mineRooms().unshift(r); } save(); };
  const drop = r => { db().rooms = mineRooms().filter(o => o !== r); save(); };
  const roundNow = p => p.tale ? p.tale.round + (p.tale.due ? 1 : 0) : p.picks.length + 1;
  /* 招募廣播：跟著房間走，房間還缺人、還沒開始、時間沒到才算有效。示範房間的廣播不會到期 */
  const casting = r => !!r.cast && r.status === 'waiting' && count(r) < RULES.MAX_PLAYERS && (r.cast.demo || r.cast.ends_at > Date.now());
  const castEnd = r => r.cast.demo ? Date.now() + RULES.CAST_MS : r.cast.ends_at, castPing = more => emit('broadcasts', Object.assign({ type: 'change' }, more));
  function view(r) {
    const seat = mySeat(r), n = count(r), p = (progOf(r) || {}).p, cont = seat && p;
    return { id: r.id, script: present(work(r.script_id)), visibility: r.visibility, status: r.status, round: cont ? roundNow(p) : r.round,
      players: n, max: RULES.MAX_PLAYERS, spectators: r.visibility === 'public' ? r.spectators || 0 : null, owner_id: r.owner_id, is_owner: r.owner_id === 'me', cast: casting(r) ? { ends_at: castEnd(r) } : null, my_seat: seat, resumable: !!cont, think_seconds: thinkOf(r.script_id),
      seats: SEATS.map(s => r.seats[s] ? { seat: s, name: r.seats[s].name, hue: r.seats[s].hue, role: r.seats[s].role, ok: r.seats[s].ok, me: s === seat, owner: r.seats[s].user_id === r.owner_id } : { seat: s, empty: true, role: roleOf(r.script_id, s), invited: r.invited && s !== seat ? r.invited.name : '' }),
      can: { enter: !!seat && r.status === 'playing', wait: !!seat && r.status === 'waiting', join: !seat && r.status === 'waiting' && (r.visibility === 'public' || casting(r)) && n < RULES.MAX_PLAYERS && canPlay('me', r.script_id), spectate: !seat && r.visibility === 'public' && r.status === 'playing' } };
  }
  const tell = (r, type, more) => emit('lobby:' + r.id, Object.assign({ type, room: view(r) }, more));
  /* 雙方都確認後，故事才成立 */
  function settle(r) {
    if (r.status !== 'waiting' || count(r) < 2 || !SEATS.every(s => r.seats[s].ok && canPlay(r.seats[s].user_id, r.script_id))) return false;
    r.status = 'playing'; r.round = 1; r.invited = null; r.cast = null; save(); tell(r, 'start'); castPing(); return true;
  }
  /* 以前保存的雙人進度沒有房間紀錄，補上一間私人房間 */
  const byName = n => D.players.find(p => p.name === n) || D.candidates.find(p => p.name === n) || D.players[0];
  function adopt() {
    Object.values(db().progress).forEach(p => {
      const id = p.script, w = work(id); if (!w || w.mode !== '雙人' || w.publication_status === 'draft' || (p.room && find(p.room))) return;
      const r = newRoom(id, 'private', 'me'), mate = byName(p.with || (taleOf(id) || {}).partner); r.status = 'playing'; r.round = Math.max(1, p.picks.length); r.seats.A = seatFor('me', id, 'A', true); r.seats.B = seatFor(mate.id, id, 'B', true); p.room = r.id; mineRooms().unshift(r); save();
    });
  }
  const newRoom = (scriptId, visibility, ownerId) => ({ id: Array.from({ length: 6 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[rnd(31)]).join(''), script_id: scriptId, visibility: visibility === 'public' ? 'public' : 'private', owner_id: ownerId, status: 'waiting', round: 0, spectators: 0, seats: { A: null, B: null }, created_at: new Date().toISOString() });
  const alive = (r, fn) => () => { if (find(r.id) === r) fn(); };
  /* 模擬受邀者加入並確認 */
  function simJoin(r, userId, ms, done) {
    later('lobby' + r.id, ms, alive(r, () => {
      if (r.status !== 'waiting' || r.seats.B || !canPlay(userId, r.script_id)) return;
      r.seats.B = seatFor(userId, r.script_id, 'B', false); r.invited = null; save(); if (done) done(); tell(r, 'joined'); if (r.owner_id === 'me') castPing({ type: 'joined', cast: !!r.cast, room_id: r.id, name: r.seats.B.name, title: work(r.script_id).title });
      later('lobby' + r.id, 1300, alive(r, () => { if (!r.seats.B || r.seats.B.user_id !== userId) return; r.seats.B.ok = true; save(); if (!settle(r)) tell(r, 'confirmed'); }));
    }));
  }

  /* ---------- 劇情：兩人在同一個世界，各自面對自己的處境，各有三個 AI 選項加一個自訂行動 ----------
   * tale 是這一次故事的紀錄，和 js/engine/story.js 用的格式相同：
   *   { round 寫到第幾輪, due 是否等著寫下一輪, state, rounds 最近幾輪, events, decisions }
   * 每輪都有摘要，所以全文只留模型會用到的最近幾輪，進度不會越存越大 */
  const AI = () => window.MeerorEngine.story, model = () => window.MeerorEngine.llm.local(window), cut = (l, n) => l.slice(-n);
  const mustAI = async () => { if (!(await model().ready()).ready) throw window.MeerorEngine.llm.fail('ai_unavailable'); };
  const newTale = () => ({ round: 0, due: true, state: null, rounds: [], events: [], decisions: [], ledger: null, history: [], turn: null }), nowOf = l => l.tale.rounds[l.tale.rounds.length - 1], sideNow = (l, seat) => AI().sideOf(nowOf(l), seat), choicesOf = (l, seat) => l.tale.due || isOut(l, seat) ? [] : sideNow(l, seat).choices, seatOf = l => l.as === 'player' ? mySeat(l.room) : null, asking = l => needs(l).some(s => choicesOf(l, s).length);
  /* 逾時、回來與死亡的規則在 js/engine/turns.js，和伺服器的 AI 故事共用。turn 跟著這一次故事存檔 */
  const TN = () => window.MeerorEngine.turns, scriptOf = l => taleOf(l.room.script_id).script, turnOf = l => l.tale.turn || (l.tale.turn = TN().fresh()), isOut = (l, seat) => TN().out(scriptOf(l), stateOf(l), seat), mateSeat = l => other(mySeat(l.room));
  const turnView = l => { const t = turnOf(l), me = seatOf(l); return { solo: t.solo, back: t.back, paused: !l.solo && !l.tale.due && TN().paused(t, needs(l)), ask: l.ask && me === l.ask.to ? { ...l.ask, name: (l.room.seats[l.ask.seat] || {}).name || '' } : null }; };
  const fallenOf = l => AI().view(stateOf(l)).fallen.map(x => { const p = l.room.seats[x.seat] || {}; return { ...x, name: p.name || '', role: p.role || '', me: x.seat === seatOf(l), out: isOut(l, x.seat), stay: turnOf(l).stay[x.seat] == null ? null : !!turnOf(l).stay[x.seat] }; });
  const missedOf = l => seatOf(l) ? TN().recap(l.tale.decisions, seatOf(l)) : [];
  const stateOf = l => l.tale.state || (l.tale.state = AI().init(taleOf(l.room.script_id).script));
  /* 追蹤項目、數值與故事資訊（js/engine/tracks.js），跟著這一次故事走。bookOf 只含這個座位看得到的內容 */
  const TR = () => window.MeerorEngine.tracks, ledgerOf = l => l.tale.ledger || (l.tale.ledger = (x => TR().init(x, x.tracks, x.infos))(taleOf(l.room.script_id).script));
  const bookOf = l => { const seat = seatOf(l), name = s => s === seat ? '你' : (l.room.seats[s] || {}).name || roleOf(l.room.script_id, s); return TR().view({ script: taleOf(l.room.script_id).script, state: stateOf(l), ledger: ledgerOf(l) }, { seats: seat ? [seat] : [], history: (l.tale.history || []).slice().reverse(), names: { A: name('A'), B: name('B') } }); };
  /* 這次故事目前的背景：tale.scene 是背景庫上一次的結果，帶回去就會得到同一張圖 */
  /* scene 是共同的背景；兩人分開時，第二位玩家那邊另外存在 scene_b，會合就拿掉 */
  const SCN = () => window.Api.scenes, sceneNow = l => seatOf(l) === 'B' && l.tale.scene_b || l.tale.scene, ownBg = (l, round) => window.MeerorEngine.scenes.ownOf(scriptOf(l).basic, round);   // 作者選的背景
  const sceneOf = l => ({ ...(sceneNow(l) ? { ...sceneNow(l).need, prev: sceneNow(l) } : (nowOf(l) || taleOf(l.room.script_id)).scene || taleOf(l.room.script_id).scene), own: ownBg(l, l.tale.round) });
  /* 這次故事現在播的音樂：tale.music 是 js/engine/music.js 的 step 上一次的結果。兩個人分開時也是同一首。讀不到素材庫就維持原本那首 */
  const tuneOf = async (l, need, round) => { try { return window.MeerorEngine.music.step(await window.Api.music.list(), scriptOf(l).basic, l.tale.music || null, need, round, l.session || l.room.id); } catch (e) { console.warn('[音樂]', e.message); return l.tale.music || null; } }, musicOf = l => l.tale.music ? l.tale.music.asset_id : '';
  /* 進房間時先決定開場的音樂。這個功能之前的進度沒有紀錄，從目前這一輪接著挑 */
  const openTune = async l => { if (!l.tale.music) l.tale.music = await tuneOf(l, (nowOf(l) || {}).scene || taleOf(l.room.script_id).scene, l.tale.round); };
  const linesOf = l => l.map(b => ({ who: b.who === 'narrator' ? 'host' : 'n:' + b.who, t: b.text }));
  /* 玩家拿到共同的劇情加自己那邊的；同伴的處境與選項要等選完才給。觀戰者兩邊都看得到 */
  function nodeOf(l) {
    const r = nowOf(l), e = stateOf(l).ending_state, seat = seatOf(l), own = x => sideNow(l, x), name = x => (l.room.seats[x] || {}).name || roleOf(l.room.script_id, x), watch = !!seat && isOut(l, seat), both = (!seat || watch) && r.sides;   // 角色死亡後留下來觀戰，兩邊都看得到
    const lines = linesOf(r.beats).concat(both ? SEATS.filter(x => own(x).beats.length).flatMap(x => [{ who: 'side', t: (x === seat ? '你' : name(x)) + '那邊' }].concat(linesOf(own(x).beats))) : seat ? linesOf(own(seat).beats) : [], e.reached && e.reason ? { who: 'host', t: e.reason } : []);
    return { id: 'r' + r.round, round: r.round, scene: sceneOf(l), music: musicOf(l), lines, need: needs(l), turn: turnView(l), fallen: fallenOf(l), missed: missedOf(l), auto: l.tale.auto && l.tale.auto.round === r.round ? { name: l.tale.auto.seat === seat ? '你' : name(l.tale.auto.seat), me: l.tale.auto.seat === seat, t: l.tale.auto.text } : null, facing: seat ? own(seat).facing : '', choices: (seat ? needs(l).includes(seat) ? own(seat).choices : [] : r.choices).map(t => ({ t })), groups: both ? needs(l).filter(x => own(x).choices.length).map(x => ({ name: name(x), facing: own(x).facing, choices: own(x).choices })) : null, asking: asking(l), end: e.reached ? e.name : '', state: AI().view(stateOf(l), seat), book: bookOf(l) };
  }
  /* 寫下一輪。同時呼叫只會寫一次；失敗時 due 不變，選擇還在，可以再試 */
  function writeNext(l) {
    if (l.telling) return l.telling; if (!l.tale.due) return Promise.resolve(nodeOf(l));
    l.telling = (async () => {
      await mustAI(); const t = l.tale, x = taleOf(l.room.script_id), state = stateOf(l), was = turnOf(l), turn = TN().next(was, x.script, state); l.abort = new AbortController();
      const r = await AI().run(model(), { script: x.script, turn, blueprint: x.blueprint, story: { mode: x.script.interaction.mode, round: t.round }, state, ledger: ledgerOf(l), rounds: t.rounds, events: t.events, decisions: t.decisions, scenes: await SCN().vocab().then(async vocab => ({ vocab, now: t.scene ? t.scene.need : ownBg(l, 0) ? (await SCN().resolve({ own: ownBg(l, 0) })).session.need : null, now_b: t.scene_b && t.scene_b.need }), e => { console.warn(e.message); return null; }) }, l.abort.signal), n = r.round.round;
      if (live[l.room.id] !== l) throw window.MeerorEngine.llm.fail('cancelled');   // 等 AI 的時候已經離開，選擇留著，回來再寫
      const { beats, choices, sides, scene } = r.round, before = t.scene, pic = async (need, prev) => { const b = await SCN().resolve({ ...need, prev, own: ownBg(l, n) }); if (SCN().note) await SCN().note({ story_id: l.session || l.room.id, script_id: l.room.script_id, round: n, result: b }); return b.session; }, apart = sides && sides.B.scene; let sa = t.scene, sb = null;
      try { sa = await pic(scene, before); if (apart) sb = await pic(apart, t.scene_b || before); } catch (e) { console.warn('[背景庫]', e.message); }   // 挑不到背景也不影響劇情
      const song = await tuneOf(l, apart ? { ...scene, mood: [...new Set(scene.mood.concat(apart.mood))] } : scene, n);
      if (live[l.room.id] !== l) throw window.MeerorEngine.llm.fail('cancelled'); t.scene = sa; t.scene_b = sb; t.music = song;
      const late = turnOf(l); t.turn = { ...TN().settle(turn, x.script, r.state), stay: late.stay, back: late.back !== was.back ? late.back : '' };   // 等 AI 的時候按了「回到故事」，下一輪照樣接上
      if (r.auto && t.round) { t.decisions = cut(t.decisions.concat({ round: t.round, seat: r.auto.seat, kind: 'auto', text: r.auto.text }), 24); t.auto = { round: n, ...r.auto }; }
      Object.assign(t, { round: n, due: false, state: r.state, ledger: r.ledger, history: cut((t.history || []).concat(r.history), 80), rounds: cut(t.rounds.concat({ round: n, beats, choices, sides, scene }), AI().LIMIT.recent), events: cut(t.events.concat(r.events.map((e, i) => ({ round: n, seq: i, ...e }))), 60) });
      l.node = 'r' + n; l.got = {}; l.closed = null; l.ask = null; l.room.round = n; if (mineRooms().includes(l.room)) save(); return nodeOf(l);
    })().finally(() => { l.telling = null; });
    return l.telling;
  }
  /* 這一輪需要誰選：單人只有自己；雙人依作者設定，預設雙方都選。同伴不在而自己繼續、或角色死亡時會變少 */
  const needs = l => TN().needOf(scriptOf(l), stateOf(l), turnOf(l));
  const keepPicks = (l, rows) => { const t = l.tale; t.decisions = cut(t.decisions.concat(rows.map(r => ({ round: t.round, seat: r.seat, kind: r.kind || (r.idx < 0 ? 'custom' : 'ai'), text: r.t }))), 24); t.due = true; };
  /* 以前固定分支的進度：已經發生的劇情與選擇都留著，還沒選的那一段改由 AI 從上一個選擇接著寫 */
  function convert(p) {
    const n = p.picks.length, last = p.log.reduce((a, l, i) => l.cls === 'sys' && l.t.includes('：') && !/^結局/.test(l.t) && i && ['me', ''].includes(p.log[i - 1].cls) ? i : a, -1), t = newTale(); if (last < 0) return t; p.log = p.log.slice(0, last + 1); t.round = n;
    const c = window.MeerorEngine.stories.fromTree({ log: p.log, picks: p.picks, mate: p.with ? { name: p.with } : null }).content, text = (k, i) => k.texts[i] || '';
    t.rounds = cut(p.picks.map((k, i) => ({ round: i + 1, beats: c.filter(x => x.r === i + 1 && ['narr', 'npc', 'mate_say'].includes(x.k)).map(x => ({ who: x.k === 'narr' ? 'narrator' : x.who, text: x.t })), choices: k.texts })), AI().LIMIT.recent);
    p.picks.forEach((k, i) => { const add = (seat, text) => text && t.decisions.push({ round: i + 1, seat, kind: 'ai', text }); add('A', k.me == null ? '' : text(k, k.me)); (k.others || []).forEach(o => add('B', text(k, o.idx))); t.events.push({ round: i + 1, seq: 0, summary: '決定：' + text(k, k.decided), importance: 2, people: [] }); }); t.decisions = cut(t.decisions, 24); return t;
  }
  /* 接替時交給新玩家的內容。用允許清單逐項取出，前玩家的 Persona、心理測驗、私人偏好、個人記憶與私人聊天都不在內 */
  const handover = (l, seat) => ({ role: roleOf(l.room.script_id, seat), state: AI().view(stateOf(l), seat), node: l.node, round: l.room.round });
  const seen = new Map();                 // 別人公開房間的劇情，這次開啟期間再進去會接著看

  function start(r, as, p) {
    const t = p ? p.tale || (p.tale = convert(p)) : seen.get(r) || newTale(), l = live[r.id] = { room: r, as, tale: clone(t), vote: null, vacant: null, got: {}, ask: null }; l.node = 'r' + l.tale.round;
    /* 接著玩：自己已經在這裡，不算離開。同伴不在、由自己繼續的狀態留著 */
    if (as === 'player') { const me = mySeat(r), k = TN().clean(l.tale.turn), on = k.solo === me; l.tale.turn = { ...k, away: { ...k.away, [me]: 0, ...(on ? {} : { [other(me)]: 0 }) }, solo: on ? me : '', back: on ? k.back : '', clock: null, answer: '', idle: 0 }; l.gone = on && !k.back; } if (open.includes(r)) seen.set(r, l.tale); return l;
  }
  function session(l) {
    const r = l.room, seat = mySeat(r), mate = seat && r.seats[other(seat)], x = taleOf(r.script_id);
    return { id: r.id, story_id: l.session || '', script_id: r.script_id, type: r.visibility, as: l.as, seat, role: seat ? r.seats[seat].role : '', is_owner: r.owner_id === 'me', solo: !!l.solo, tryout: !!l.tryout, clock: clockView(l),
      partner: mate ? { name: mate.name, hue: mate.hue, role: mate.role } : null, seats: SEATS.map(s => r.seats[s] && { seat: s, name: r.seats[s].name, role: r.seats[s].role, owner: r.seats[s].user_id === r.owner_id }),
      spectators: r.spectators || 0, round: l.tale.round || 1, state: AI().view(stateOf(l), seat), book: bookOf(l), need: needs(l), turn: turnView(l), fallen: fallenOf(l), missed: missedOf(l),
      /* now：目前這一輪；還在等 AI 寫的時候是 null，畫面先顯示開場，再呼叫 advance */
      story: { roles: x.roles, partner: x.partner, questions: x.questions, now: l.tale.due ? null : nodeOf(l), intro: { id: 'r0', round: 0, scene: sceneOf(l), music: musicOf(l), lines: [{ who: 'host', t: x.blueprint.intro }], me: seat ? x.script.story[seat === 'A' ? 'player_a' : 'player_b'] : '' } } };
  }
  /* ---------- 每輪思考時間：兩位玩家共用同一個期限，由伺服器計時 ---------- */
  const clockView = l => { const c = turnOf(l).clock; return c && l.clockAt === l.node ? { node: l.node, ends_at: Date.parse(c.ends_at), total: c.total, used: clone(c.used) } : null; };
  const tellClock = (l, by) => ch(l.room, { type: 'clock', clock: clockView(l), by: by || '' }), tellTurn = l => ch(l.room, { type: 'turn', turn: turnView(l), fallen: fallenOf(l), need: needs(l) });
  function stopClock(l) { stop(l.room.id + ':clock'); l.ask = null; const t = turnOf(l); if (!t.clock) return; l.tale.turn = { ...t, clock: null }; tellClock(l); }
  /* 期限到了往下走；同伴連續沒有回應時，最後 20 秒先問在場的人 */
  function armClock(l) {
    const key = l.room.id + ':clock', c = turnOf(l).clock, q = TN().ask(turnOf(l), needs(l), chosenOf(l)); stop(key); l.ask = null;
    if (q) later(key, Math.max(0, Date.parse(q.at) - Date.now()), () => askNow(l, q)); later(key, Math.max(0, Date.parse(c.ends_at) - Date.now()), () => timeUp(l));
  }
  const openTurn = l => { l.tale.turn = TN().open(turnOf(l), { need: needs(l), script: scriptOf(l), state: stateOf(l), sec: thinkOf(l.room.script_id), now: Date.now() }); l.clockAt = l.node; return !!l.tale.turn.clock; };
  function startClock(l) { l.got = {}; l.closed = null; if (l.solo || l.vacant || !asking(l) || !openTurn(l)) { stopClock(l); return tellClock(l); } armClock(l); tellClock(l); }
  function extend(l, seat) {
    if (!clockView(l) || l.closed === l.node || l.got[seat]) throw new Error('這一輪已經結束'); if (!TN().canExtend(turnOf(l), seat)) throw new Error('這一輪已經延長過了');
    l.tale.turn = TN().extend(turnOf(l), seat); armClock(l); tellClock(l, l.room.seats[seat].name); tellTurn(l);
  }
  /* ---------- 收齊這一輪的選擇 ----------
   * got：{ 座位: { idx, t, kind } }，idx 是 -1 代表自訂行動。每人只替自己的角色選，兩邊都交給 AI 寫進下一輪。
   * 同伴的處境、選擇與那邊的劇情，到收齊的時候才交給畫面。房主沒有額外的決策權，觀戰投票也不影響 */
  const chosenOf = l => Object.keys(l.got), mateIn = l => !!l.room.seats[mateSeat(l)] && !l.gone && !l.idle;
  const pickSafe = (l, seat) => { const p = TN().safePick(sideNow(l, seat)); l.got[seat] = { idx: p.idx, t: p.text, kind: 'auto' }; };
  function pickMate(l) { const o = mateSeat(l), cs = choicesOf(l, o), i = rnd(cs.length); if (!l.got[o] && cs.length) { l.got[o] = { idx: i, t: cs[i], kind: 'ai' }; l.tale.turn = TN().chose(turnOf(l), o); } }
  /* 倒數完了：沒有選的人由 AI 選最保守的行動。觀戰時由模擬的玩家自己決定 */
  function timeUp(l) {
    if (l.as !== 'player' || l.vacant || l.closed === l.node || !turnOf(l).clock) return; if (needs(l).includes(mateSeat(l)) && mateIn(l)) pickMate(l);
    const miss = needs(l).filter(s => !l.got[s]), silent = !chosenOf(l).length && !turnOf(l).answer; miss.forEach(s => pickSafe(l, s)); l.tale.turn = TN().missed(turnOf(l), miss, silent); close(l, miss);
  }
  /* 問在場的人。你在場就把問題送到畫面；你不在時，由模擬的同伴決定 */
  function askNow(l, q) {
    if (l.closed === l.node || l.vacant) return; l.ask = q; if (q.to === mySeat(l.room)) return tellTurn(l); if (!mateIn(l)) return;
    later(l.room.id + ':clock', 2500, () => { if (l.ask === q) answer(l, q.to, q.kind === 'ai' ? 'ai' : l.mateGo || 'end'); });
  }
  function answer(l, by, a) {
    const q = l.ask; if (!q || q.to !== by || l.closed === l.node) throw new Error('同伴已經回來，或這一輪已經結束'); if (!TN().ANSWERS[q.kind].includes(a)) throw new Error('沒有這個選項'); l.ask = null;
    if (a === 'wait') { l.tale.turn = { ...turnOf(l), answer: 'wait' }; return tellTurn(l); }
    if (a === 'end') { stopClock(l); l.closed = l.node; l.endOk = true; if (by !== mySeat(l.room)) ch(l.room, { type: 'ended-away', name: l.room.seats[by].name, missed: missedOf(l) }); return; }
    if (a === 'ai') { pickSafe(l, q.seat); l.tale.turn = { ...TN().missed(turnOf(l), [q.seat]), answer: 'ai' }; }
    else { stopClock(l); l.tale.turn = TN().goSolo(turnOf(l), by); l.alone = 0; }
    if (by !== mySeat(l.room)) pickMate(l); if (!settle1(l)) { if (turnOf(l).clock) armClock(l); tellTurn(l); }
  }
  /* 都選好了就往下走 */
  const settle1 = (l, miss) => { if (l.closed === l.node || !needs(l).every(s => l.got[s])) return false; close(l, miss || []); return true; };
  function close(l, miss) {
    const r = l.room, me = mySeat(r), o = other(me), mate = r.seats[o], need = needs(l), mine = l.got[me] || null, his = l.got[o] || null, t = turnOf(l), side = mate && sideNow(l, o), gone = mate && t.solo === me, dead = mate && isOut(l, o); l.closed = l.node; l.idle = false;
    const others = mate && !dead ? [{ name: mate.name, role: mate.role, idx: his ? his.idx : null, t: his ? his.t : '', auto: !!his && his.kind === 'auto', facing: side.facing, lines: isOut(l, me) ? [] : linesOf(side.beats) }] : [], auto = x => x && x.kind === 'auto';
    const rule = !mate ? '單人劇本' : gone ? `${mate.name}不在，${mate.role}這一輪由 AI 決定` : auto(mine) && auto(his) ? '兩個人都沒有回應，AI 各選了最保守的行動' : auto(mine) ? miss.includes(me) ? '時間到了，AI 替你選了最保守的行動' : `${mate.name}請 AI 先替你選了最保守的行動` : auto(his) ? `${mate.name}沒有回應，AI 替${mate.role}選了最保守的行動` : need.length < 2 && !dead && !isOut(l, me) ? `這部劇本由${mine ? '你' : mate.name}選擇` : '';   // 平常不必說明
    const res = { nodeId: l.node, me: mine ? mine.idx : null, mine: mine ? { idx: mine.idx, t: mine.t, auto: auto(mine) } : null, others, decided: mate ? null : mine.idx, rule };
    stopClock(l); keepPicks(l, Object.entries(l.got).map(([seat, g]) => ({ seat, ...g }))); if (mineRooms().includes(r)) save(); if (l.vote && !l.vote.closed && l.vote.applies === 'choice') closeVote(l, 'player');
    const w = l.waiter; l.waiter = null; if (w) w.ok(res); else ch(r, { type: 'timeout', quiet: !need.includes(me), ...res });
  }
  const ch = (r, e) => emit('room:' + r.id, e);
  /* 公開房間的模擬觀眾：兩個頻道各自有留言 */
  function crowd(r) {
    if (r.visibility !== 'public') return; if (!r.spectators) r.spectators = 3 + rnd(9);
    let n = 0; every(r.id, 3400, () => { const c = n++ % 3 === 0 ? 'public' : 'spectator', l = D.spectatorComments; ch(r, { type: 'comment', channel: c, from: 'spectator', by: '觀眾' + (10 + rnd(90)), text: l[rnd(l.length)] }); });
  }
  const running = id => { const l = live[id]; if (!l) throw new Error('連線已中斷，請重新進入房間'); return l; };
  const asPlayer = id => { const l = running(id); if (l.as !== 'player') throw new Error('只有玩家可以這樣做'); return l; };

  /* ---------- 觀戰投票：只供玩家參考，結束後不會改變劇情 ---------- */
  const voteView = v => ({ id: v.id, by: v.by, question: v.question, options: v.options.slice(), applies: v.applies, counts: v.counts.slice(), total: v.counts.reduce((a, b) => a + b, 0), ends_at: v.ends_at, closed: v.closed, closed_by: v.closed_by || '' });
  function closeVote(l, by) { const v = l.vote; if (!v || v.closed) return; v.closed = true; v.closed_by = by; stop(l.room.id + ':vote'); ch(l.room, { type: 'vote', vote: voteView(v) }); }
  function openVote(l, d, by) {
    const q = String(d.question || '').trim().slice(0, 40), opts = [...new Set((d.options || []).map(o => String(o).trim().slice(0, 30)).filter(Boolean))], sec = +d.seconds;
    if (!q) throw new Error('請填寫投票題目'); if (opts.length < RULES.VOTE_OPTIONS[0] || opts.length > RULES.VOTE_OPTIONS[1]) throw new Error('請填寫 2 到 4 個不同的選項'); if (!RULES.VOTE_SECONDS.includes(sec)) throw new Error('請選擇投票時間');
    if (l.vote && !l.vote.closed) throw new Error('目前的投票結束後，才能發起下一個');
    const v = l.vote = { id: 'v' + Date.now().toString(36), by, question: q, options: opts, applies: d.applies === 'choice' ? 'choice' : 'none', counts: opts.map(() => 0), mine: null, ends_at: Date.now() + sec * 1000, closed: false }, key = l.room.id + ':vote';
    stop(key); let left = l.room.spectators || 5;
    every(key, 900, () => { const add = Math.min(left, 1 + rnd(3)); if (add <= 0) return; left -= add; v.counts[rnd(opts.length)] += add; ch(l.room, { type: 'vote', vote: voteView(v) }); });
    later(key, sec * 1000, () => closeVote(l, 'time'));
    ch(l.room, { type: 'vote', vote: voteView(v) }); return voteView(v);
  }

  /* 玩家離開：座位空出來，等觀戰者申請、房主確認後接替 */
  function leaveSeat(l, seat) {
    const r = l.room, p = r.seats[seat]; if (!p) return; r.seats[seat] = null; l.vacant = seat; stopClock(l); l.got = {}; l.closed = null; l.gone = false; l.tale.turn = { ...TN().fresh(), stay: turnOf(l).stay }; if (l.waiter) { const w = l.waiter; l.waiter = null; w.no(new Error('要等新的玩家接替後才能繼續')); } ch(r, { type: 'player-left', seat, name: p.name, role: p.role });
    if (l.as === 'player' && r.owner_id === 'me' && r.visibility === 'public') {                 // 自己是房主：觀戰者的申請會送到這裡等你決定
      l.applicants = D.players.filter(q => q.id !== p.user_id && visibleUser(q.id) && canPlay(q.id, r.script_id)).slice(0, 2);
      l.applicants.forEach((q, i) => later(r.id, 1500 + i * 1600, () => { if (l.vacant) ch(r, { type: 'takeover-request', applicant: { id: q.id, name: q.name, hue: q.hue, bio: q.profile === false ? '' : friends.gate(q.id).open ? q.bio : '喜歡' + q.style.join('、') } }); }));
    }
  }

  /* 只等同伴選的一輪。你不在時，同伴自己走幾輪就停下來等你 */
  function mateTurn(l, ms) {
    const node = l.node, me = mySeat(l.room); if (isOut(l, me) && !turnOf(l).stay[me]) return; if (turnOf(l).solo === mateSeat(l) && !turnOf(l).back && (l.alone = (l.alone || 0) + 1) > RULES.ALONE) return; stop(l.room.id + ':round');
    later(l.room.id + ':round', ms, () => { if (l.vacant || l.node !== node || l.closed === node || l.tale.due || !mateIn(l)) return; pickMate(l); settle1(l); });
  }

  const rooms = {
    /* scope：public 公開房間｜mine 我的房間。狀態只有等待玩家與遊玩中，不會出現暫停 */
    async list(scope, q) {
      await wait(120); adopt(); const k = String(q || '').trim(), hit = r => !k || work(r.script_id).title.includes(k) || r.id.toLowerCase() === k.toLowerCase();
      const all = scope === 'mine' ? mineRooms().filter(r => mySeat(r)) : mineRooms().concat(open).filter(r => r.visibility === 'public');
      return all.filter(r => work(r.script_id) && hit(r) && SEATS.every(s => !r.seats[s] || r.seats[s].user_id === 'me' || visibleUser(r.seats[s].user_id))).map(view);
    },
    async get(id) { return view(get(id)); },
    async create(scriptId, visibility) { await wait(150); duo(scriptId); const r = newRoom(scriptId, visibility, 'me'); r.seats.A = seatFor('me', scriptId, 'A', false); mineRooms().unshift(r); save(); return view(r); },
    /* 等待畫面打開時呼叫：公開房間會有其他人自己加入 */
    async watch(id) { const r = get(id); if (r.owner_id === 'me' && r.visibility === 'public' && r.status === 'waiting' && !r.seats.B && !r.invited) { const p = D.players.find(p => p.online && visibleUser(p.id) && canPlay(p.id, r.script_id)); if (p) simJoin(r, p.id, 9000); } return view(r); },
    async invite(id, userId, done, no) {
      const r = get(id); if (r.owner_id !== 'me') throw new Error('只有房主可以邀請'); if (r.status !== 'waiting' || r.seats.B) throw new Error('房間已滿'); mustPlay('me', r.script_id); mustPlay(userId, r.script_id);
      stop('lobby' + id); r.invited = { user_id: userId, name: player(userId).name }; save(); const p = player(userId);
      /* 示範：declines 為 true 的人會婉拒。邀請收回，房間留著，可以改邀其他人 */
      if (p.declines) later('lobby' + id, 1800, alive(r, () => { if (!r.invited || r.invited.user_id !== userId) return; r.invited = null; save(); if (no) no(); tell(r, 'declined', { name: p.name }); })); else simJoin(r, userId, 1800, done); return view(r);
    },
    /* 從聊天室邀請：先建立私人房間，再把這一間房間的邀請傳過去 */
    async inviteByChat(scriptId, chatId, visibility) {
      const c = chatInvite.target(chatId); duo(scriptId); if (c.userId) mustPlay(c.userId, scriptId);
      const r = newRoom(scriptId, visibility, 'me'); r.seats.A = seatFor('me', scriptId, 'A', false); mineRooms().unshift(r); save();
      const invite_id = 'iv' + r.id, msg = await chatInvite.send(chatId, { kind: 'invite', script: scriptId, room: r.visibility, room_id: r.id, invite_id, status: 'pending' });
      await rooms.invite(r.id, c.userId, () => chatInvite.mark(invite_id, 'accepted'), () => chatInvite.mark(invite_id, 'declined'));
      return { room: view(r), message: msg };
    },
    async respondInvite(inviteId, ok) {
      await wait(200); const m = chatInvite.find(inviteId); if (!m || m.msg.status !== 'pending') throw new Error('這個邀請已經處理過了');
      if (!ok) { chatInvite.mark(inviteId, 'declined'); return null; }
      duo(m.msg.script); mustPlay(m.userId, m.msg.script);
      const r = newRoom(m.msg.script, m.msg.room, m.userId); r.seats.A = seatFor(m.userId, m.msg.script, 'A', true); r.seats.B = seatFor('me', m.msg.script, 'B', false); mineRooms().unshift(r); save(); chatInvite.mark(inviteId, 'accepted', r.id); return view(r);
    },
    async join(id) {
      await wait(200); const r = get(id); if (mySeat(r)) return view(r); if (r.visibility !== 'public' && !casting(r)) throw new Error('私人房間需要邀請才能加入'); if (r.status !== 'waiting' || count(r) >= RULES.MAX_PLAYERS) throw new Error('房間已滿，只能觀戰'); mustPlay('me', r.script_id);
      const s = SEATS.find(s => !r.seats[s]); r.seats[s] = seatFor('me', r.script_id, s, false); keep(r); castPing(); return view(r);
    },
    async confirm(id, on) { const r = get(id), s = mySeat(r); if (!s || r.status !== 'waiting') throw new Error('目前不能確認'); mustPlay('me', r.script_id); r.seats[s].ok = !!on; save(); settle(r); return view(r); },
    /* 開始前由房主切換公開或私人 */
    async setVisibility(id, v) { const r = get(id); if (r.owner_id !== 'me') throw new Error('只有房主可以切換'); if (r.status !== 'waiting') throw new Error('故事開始後不能切換'); r.visibility = v === 'public' ? 'public' : 'private'; if (r.visibility === 'private' && !r.invited && !r.cast) stop('lobby' + id); save(); return view(r); },
    async quit(id) { const r = get(id); stop('lobby' + id); drop(r); castPing(); return true; },          // 開始前離開；房主離開就關閉房間（暫定）
    /* 招募廣播：給所有人看的公開邀請。roomId 用現有的房間，只給 scriptId 就先建立私人房間。私人房間也能廣播，加入的人成為玩家，仍不開放觀戰 */
    async broadcast({ roomId, scriptId }) {
      await wait(150); if (mineRooms().some(r => r.owner_id === 'me' && casting(r))) throw new Error('你已經有一則招募廣播，停止或結束後才能再發送');
      if (roomId) { const r = get(roomId); if (r.owner_id !== 'me') throw new Error('只有房主可以發送招募廣播'); if (r.status !== 'waiting' || count(r) >= RULES.MAX_PLAYERS) throw new Error('房間已滿'); }
      const r = get(roomId || (await rooms.create(scriptId, 'private')).id); mustPlay('me', r.script_id);
      r.cast = { id: r.id + '-' + Date.now(), ends_at: Date.now() + RULES.CAST_MS }; save(); castPing();
      const p = D.players.find(p => p.online && p.listed !== false && visibleUser(p.id) && !closingWith(p.id, p.name) && canPlay(p.id, r.script_id)); if (p) later('lobby' + r.id, 11000, alive(r, () => { if (casting(r)) simJoin(r, p.id, 0); }));
      return view(r);
    },
    async stopBroadcast(id) { const r = get(id); if (r.owner_id !== 'me') throw new Error('只有房主可以停止'); r.cast = null; save(); castPing(); return view(r); },
    /* kind：open 別人的招募｜mine 我的招募｜ready 有人加入我的招募，等我回去確認。封鎖的人和沒有授權的劇本不會出現 */
    async broadcasts() {
      const row = (r, kind) => { const o = r.seats.A, b = r.seats.B; return { id: (r.cast.id || r.id) + kind, kind, room_id: r.id, host: { name: o.name, hue: o.hue }, mate: kind === 'ready' ? b.name : '', script: present(work(r.script_id)), role: roleOf(r.script_id, 'B'), visibility: r.visibility, ends_at: kind === 'ready' ? null : castEnd(r) }; };
      const mine = mineRooms().filter(r => r.owner_id === 'me' && r.cast && r.status === 'waiting' && work(r.script_id));
      return mine.filter(r => r.seats.B).map(r => row(r, 'ready')).concat(mine.filter(casting).map(r => row(r, 'mine')), open.filter(r => casting(r) && visibleUser(r.owner_id) && canPlay('me', r.script_id)).map(r => row(r, 'open')));
    },
    /* 進入進行中的房間。觀戰只限公開房間，由這裡擋下，不只靠畫面 */
    async enter(id, as) {
      await wait(250); const r = get(id), w = need(r.script_id, 'play'), o = progOf(r), p = o && o.p; await mustAI();
      if (as === 'spectator') { if (r.visibility !== 'public') throw new Error('私人房間不開放觀戰'); if (mySeat(r)) throw new Error('你是這個房間的玩家'); if (r.status !== 'playing') throw new Error('故事還沒開始'); }
      else { if (!mySeat(r)) throw new Error(count(r) >= RULES.MAX_PLAYERS ? '房間已滿，只能觀戰' : '你還沒有加入這個房間'); if (r.status !== 'playing') throw new Error('雙方確認後才能開始'); mustPlay('me', w.id); const mate = r.seats[other(mySeat(r))]; if (mate) { mustPlay(mate.user_id, w.id); mustOpen(mate); } }
      const cont = as === 'player' && !!p, l = start(r, as, cont ? p : null);
      if (as === 'player') openSession(l, cont && o.id); crowd(r);
      await openTune(l); const out = session(l); if (cont) out.progress = { log: clone(p.log), picks: clone(p.picks) }; return out;
    },
    /* 不經過大廳的情況：單人劇本、作者試玩、接續以前的私人進度。resume 是故事編號；沒有指定就是全新的故事，從頭開始 */
    async solo(scriptId, resume) {
      await wait(250); adopt(); const w = need(scriptId, 'play'), st = taleOf(scriptId), p = resume ? db().progress[resume] : null, one = w.mode === '單人';
      if (resume && (!p || p.script !== scriptId)) throw new Error('找不到這個故事的進度');
      if (p && p.room && find(p.room)) return rooms.enter(p.room, 'player');
      if (!one && !p && w.creator_user_id !== 'me') throw new Error('雙人劇本要先建立房間'); await mustAI();
      const r = newRoom(scriptId, 'private', 'me'); r.status = 'playing'; r.round = 1; r.seats.A = seatFor('me', scriptId, 'A', true);
      if (!one) { const mate = byName((p || {}).with || st.partner); r.seats.B = seatFor(mate.id, scriptId, 'B', true); }
      const l = Object.assign(start(r, 'player', p), { solo: one, tryout: !one && !p }); openSession(l, p && resume);
      await openTune(l); const out = session(l); if (p) out.progress = { log: clone(p.log), picks: clone(p.picks) }; return out;
    },
    async saveProgress(id, p) {
      const l = live[id]; if (!l || l.room.visibility !== 'private' || l.as !== 'player') return false; const r = l.room, mate = r.seats[other(mySeat(r))]; r.round = l.tale.round;
      db().progress[l.session] = Object.assign(clone(p), { script: r.script_id, node: l.node, tale: clone(l.tale), room: mineRooms().includes(r) ? r.id : undefined, with: mate ? mate.name : '', mate_id: mate ? mate.user_id : '', at: new Date().toISOString() }); save(); return true;
    },
    /* 提前結束要雙方同意。對方的同意由程式模擬。同伴已經離開而由你自己繼續，或他的角色已經死亡，就不必再等他同意 */
    async requestEnd(id) { const l = asPlayer(id), m0 = l.room.seats[other(mySeat(l.room))], mate = m0 && !isOut(l, other(mySeat(l.room))) && turnOf(l).solo !== mySeat(l.room) ? m0 : null, n = l.endAsk = (l.endAsk || 0) + 1; if (mate) await wait(1600); if (live[id] !== l || l.endAsk !== n) return { agreed: false }; l.endOk = true; return { agreed: true, by: mate ? mate.name : '' }; },
    async cancelEnd(id) { const l = live[id]; if (l) { l.endAsk = (l.endAsk || 0) + 1; l.endOk = false; } return true; },
    async finish(id, ended_by, story) {
      const l = live[id]; if (!l || l.as !== 'player') return null; const mate = l.solo ? null : l.room.seats[other(mySeat(l.room))];
      if (ended_by === 'player' && mate && !l.endOk) throw new Error('要雙方都同意才能結束');
      const s = closeSession(l, l.vacant ? 'partner_left' : ended_by === 'player' && mate ? 'agreed' : ended_by, story), x = s && db().sessions.find(x => x.id === s.id); if (x && mate) { x.mate = { id: mate.user_id, name: mate.name }; s.mate = { ...x.mate }; if (turnOf(l).solo) x.alone = true; if (l.tryout) x.tryout = true; else if (!['partner_left', 'away'].includes(x.ended_by)) friends.finished(mate.user_id); save(); }
      /* 玩完的故事先暫存，由玩家決定要不要保存。試玩也一樣 */
      if (s && story && (story.log || []).length) { db().ended[s.id] = { script: l.room.script_id, with: mate ? mate.name : '', mate_id: mate ? mate.user_id : '', log: clone(story.log), picks: clone(story.rounds || []), end: story.end || '', ai: true, ended_by: x.ended_by, at: x.completed_at }; }
      delete db().progress[l.session]; drop(l.room); return s; },
    async leave(id) {
      const l = live[id]; if (l && l.abort) l.abort.abort(); if (l && l.waiter) { const w = l.waiter; l.waiter = null; w.no(window.MeerorEngine.llm.fail('cancelled')); } stop(id); stop(id + ':vote'); stop(id + ':round'); stop(id + ':clock'); delete live[id];
      if (l && l.as === 'player' && l.room.visibility === 'public') drop(l.room);              // 公開房間不能中途續玩（暫定）
      if (l && l.session && !db().progress[l.session] && !db().ended[l.session]) emit('stories', { type: 'gone', id: l.session });
      return true;
    },
    /* 進入新的一輪。觀戰時由程式扮演兩位玩家：先發起投票，再自己做決定 */
    async sync(id, nodeId) {
      const l = live[id]; if (!l || nodeId !== l.node) return; stop(id + ':round'); const open = asking(l); if (l.vote && !l.vote.closed && l.vote.applies === 'choice') closeVote(l, 'round'); startClock(l);
      if (l.as === 'player' && open && !l.vacant && !needs(l).includes(mySeat(l.room))) mateTurn(l, 3000);   // 作者設定只由同伴選、你的角色已經死亡、或同伴正在自己繼續
      if (l.as !== 'spectator' || !open) return; const lead = needs(l)[0], cs = choicesOf(l, lead);
      l.rounds = (l.rounds || 0) + 1;
      if (l.room.script_id === 's2' && l.rounds === 2) {                                           // 示範：第二輪有一位玩家離開，開放接替
        later(id + ':round', 2500, () => leaveSeat(l, 'B'));
        later(id + ':round', 40000, () => { if (!l.vacant || l.asked) return; const seat = l.vacant, p = D.players.find(q => !SEATS.some(s => l.room.seats[s] && l.room.seats[s].user_id === q.id) && visibleUser(q.id) && canPlay(q.id, l.room.script_id)); l.vacant = null; l.room.seats[seat] = seatFor(p.id, l.room.script_id, seat, true); ch(l.room, { type: 'seat-filled', name: p.name, room: session(l) }); rooms.sync(id, nodeId); });
        return;
      }
      later(id + ':round', 1500, () => { if (!l.vote || l.vote.closed) openVote(l, { question: `${l.room.seats[lead].role}這一輪該怎麼做？`, options: cs.map(t => t.slice(0, 30)), seconds: 30, applies: 'choice' }, l.room.seats.A.name); });
      later(id + ':round', 13000, () => { if (l.vacant) return; closeVote(l, 'player'); const rows = needs(l).map(seat => { const c = choicesOf(l, seat), i = rnd(c.length); return { seat, idx: i, t: c[i] }; }); stopClock(l); keepPicks(l, rows); ch(l.room, { type: 'decided', nodeId, picks: rows.map(x => ({ name: l.room.seats[x.seat].name, role: l.room.seats[x.seat].role, t: x.t })), rule: '' }); });
    },
    /* d：{ index } 選 AI 的選項，或 { text } 自訂行動。等到這一輪收齊才回傳；同伴沒有回應時，期間會用 turn 事件來問你要怎麼辦 */
    async choose(id, nodeId, d) {
      const l = asPlayer(id), r = l.room, seat = mySeat(r), mate = r.seats[other(seat)], text = String((d && d.text) || '').trim().slice(0, AI().LIMIT.choice), i = d && Number.isInteger(d.index) ? d.index : -1, cs = choicesOf(l, seat); if (!l.solo && !mate) throw new Error('要等新的玩家接替後才能繼續');
      if (nodeId !== l.node || l.tale.due || l.closed === nodeId || l.got[seat]) throw new Error('這一輪已經結束'); if (isOut(l, seat)) throw new Error('你的角色已經死亡，不能再行動'); if (!needs(l).includes(seat)) throw new Error(turnOf(l).solo ? '同伴正在自己繼續，按「回到故事」後從下一輪接上' : '這部劇本由同伴做選擇'); if (!text && !cs[i]) throw new Error('請選一個行動');
      l.got[seat] = text ? { idx: -1, t: text, kind: 'custom' } : { idx: i, t: cs[i], kind: 'ai' }; l.tale.turn = TN().chose(turnOf(l), seat); const done = new Promise((ok, no) => { l.waiter = { ok, no }; }), pair = mate && needs(l).includes(other(seat));
      if (pair && !mateIn(l)) { if (!turnOf(l).clock && openTurn(l)) tellClock(l); armClock(l); if (l.ask) tellTurn(l); }            // 同伴不在：繼續倒數
      else { if (pair) stop(id + ':clock'); later(id + ':pick', pair ? 1300 : 300, () => { if (live[id] !== l || l.closed === nodeId || l.vacant) return; if (pair) pickMate(l); settle1(l); }); }   // 期限前送出就算數，等同伴時不再計時
      return done;
    },
    /* 同伴連續沒有回應時，在場的人怎麼決定：ai、wait（第二輪），solo、end（第三輪起） */
    async answerAway(id, a) { const l = asPlayer(id); answer(l, mySeat(l.room), a); return turnView(l); },
    /* 同伴正在自己繼續時按「回到故事」，下一輪接上。停下來等人時，從這一輪重新倒數 */
    async comeBack(id) {
      const l = asPlayer(id), me = mySeat(l.room), t = turnOf(l); if (t.solo && t.solo !== me) { l.tale.turn = TN().comeBack(t, me); if (!l.tale.due && l.closed !== l.node) mateTurn(l, 1500); } else if (TN().paused(t, needs(l)) && !l.tale.due) { l.tale.turn = TN().chose(t, me); if (openTurn(l)) { armClock(l); tellClock(l); } }
      tellTurn(l); return turnView(l);
    },
    /* 角色死亡、劇本沒有復活環節：留在房間觀戰，位置保留，不開放接替。退出遊戲是 finish(id, 'fallen') */
    async stayWatch(id) { const l = asPlayer(id), me = mySeat(l.room); if (!isOut(l, me)) throw new Error('你的角色還在故事裡'); l.tale.turn = { ...turnOf(l), stay: { ...turnOf(l).stay, [me]: true } }; if (mineRooms().includes(l.room)) save(); tellTurn(l); if (asking(l)) mateTurn(l, 1500); return true; },
    /* 由 AI 寫下一輪。每一輪結束後由畫面呼叫；已經寫好的話直接回傳目前這一輪 */
    async advance(id) { return writeNext(running(id)); },
    async ai() { return model().ready(); },
    /* 延長這一輪的思考時間，兩位玩家與觀戰者的畫面同步更新 */
    async extendTime(id) { const l = asPlayer(id); extend(l, mySeat(l.room)); return clockView(l); },
    /* 原型測試用：讓同伴下一次不選，體驗第一輪逾時 */
    async simulateIdle(id) { asPlayer(id).idle = true; return true; },
    /* 原型測試用：讓同伴離開一陣子，再叫他回來 */
    async simulateAway(id, on) {
      const l = asPlayer(id), o = mateSeat(l), t = turnOf(l); l.gone = !!on; if (on) return true;
      if (t.solo === mySeat(l.room)) { l.tale.turn = TN().comeBack(t, o); ch(l.room, { type: 'mate-back', name: l.room.seats[o].name }); tellTurn(l); } else if (l.got[mySeat(l.room)] && !l.got[o]) { stop(id + ':clock'); l.ask = null; tellTurn(l); later(id + ':pick', 1200, () => { if (l.closed !== l.node) { pickMate(l); settle1(l); } }); } return true;
    },
    /* 原型測試用：你離開到第三輪時，同伴會怎麼選 */
    async simulateAnswer(id, a) { asPlayer(id).mateGo = a === 'solo' ? 'solo' : 'end'; return true; },
    /* 原型測試用：讓其中一位的角色在這一輪死亡 */
    async simulateFall(id, mine) { const l = asPlayer(id), seat = mine ? mySeat(l.room) : mateSeat(l), ss = stateOf(l).story_state; if (l.tale.due || l.got[mySeat(l.room)]) throw new Error('等這一輪選完再試'); ss.players = { ...ss.players, [seat]: { ...(ss.players || {})[seat], status: 'dead', cause: '測試用：在這一輪死亡', round: l.tale.round } }; if (TN().dead(stateOf(l), seat) && !TN().alive(scriptOf(l), stateOf(l)).length) Object.assign(stateOf(l).ending_state, { reached: true, id: 'death', type: 'fail', name: '故事的終點', reason: '測試用：在這一輪死亡' }); stop(id + ':round'); rooms.sync(id, l.node); return nodeOf(l); },
    /* 原型測試用：讓同伴按下延長時間 */
    async simulateExtend(id) { const l = asPlayer(id); extend(l, other(mySeat(l.room))); return true; },
    /* 投票：玩家 A、B 才能發起與提前結束，觀戰者只能投票 */
    async startVote(id, d) { const l = asPlayer(id); if (l.room.visibility !== 'public') throw new Error('只有公開房間可以發起觀戰投票'); return openVote(l, d, '你'); },
    async endVote(id) { closeVote(asPlayer(id), 'player'); return true; },
    async vote(id, voteId, idx) {
      const l = running(id), v = l.vote; if (l.as !== 'spectator') throw new Error('玩家不能參與觀戰投票'); if (!v || v.id !== voteId || v.closed || !(idx in v.counts)) throw new Error('這個投票已經結束');
      if (v.mine !== null) v.counts[v.mine]--; v.mine = idx; v.counts[idx]++; ch(l.room, { type: 'vote', vote: voteView(v) }); return { ok: true };
    },
    /* 留言頻道（發言與閱讀範圍為暫定）：公開頻道玩家與觀眾都能發言；觀戰頻道只有觀眾能發言 */
    async comment(id, channel, text) {
      const l = running(id), t = String(text || '').trim().slice(0, 100); if (l.room.visibility !== 'public') throw new Error('私人房間沒有觀戰留言'); if (!t) return null; if (channel === 'spectator' && l.as !== 'spectator') throw new Error('觀戰頻道只有觀戰者可以發言');
      const e = { type: 'comment', channel: channel === 'spectator' ? 'spectator' : 'public', from: l.as, by: '你', me: true, text: t }; ch(l.room, e); return clone(e);
    },
    /* ---------- 離開與接替 ---------- */
    /* 原型測試用：讓同伴離開，體驗房主審核接替 */
    async simulateLeave(id) { const l = asPlayer(id); if (l.solo) return false; leaveSeat(l, other(mySeat(l.room))); return true; },
    async requestTakeover(id) {
      const l = running(id), r = l.room; if (l.as !== 'spectator' || !l.vacant) throw new Error('目前沒有可以接替的角色'); mustPlay('me', r.script_id); if (l.asked) return { status: 'queued' }; l.asked = true;
      const owner = r.seats[other(l.vacant)];
      later(id, RULES.TAKEOVER_MS, () => {
        if (!l.vacant) return; const seat = l.vacant, give = handover(l, seat); l.vacant = null; l.as = 'player'; r.seats[seat] = seatFor('me', r.script_id, seat, true); keep(r); openSession(l);
        ch(r, { type: 'takeover', status: 'approved', by: owner.name, room: session(l), handover: give }); rooms.sync(id, l.node);
      });
      return { status: 'queued', owner: owner.name };
    },
    async decideTakeover(id, userId, ok) {
      const l = asPlayer(id), r = l.room; if (r.owner_id !== 'me') throw new Error('只有房主可以審核接替'); if (!l.vacant || !(l.applicants || []).some(a => a.id === userId)) throw new Error('這個申請已經失效');
      if (!ok) { l.applicants = l.applicants.filter(a => a.id !== userId); return { status: 'declined' }; }
      mustPlay(userId, r.script_id); const seat = l.vacant, give = handover(l, seat); l.vacant = null; l.applicants = []; r.seats[seat] = seatFor(userId, r.script_id, seat, true); save(); rooms.sync(id, l.node);
      return { status: 'approved', room: session(l), handover: give };
    }
  };

  /* =====================================================================
   * 劇本匹配：找一起玩的真人玩家。和交友配對的相容度是兩套分數，互不讀取
   * ===================================================================== */
  const setting = () => Object.assign({ show: true, profile: true }, db().playmatch);              // 兩項設定預設開啟（已確認）
  const limit = id => Object.assign({ hide_candidates: false, hide_profiles: false }, (work(id) || {}).match_limits);   // 劇本作者的限制優先
  const pub = id => { const f = db().persona.fields.find(f => f.id === id); return f && f.priv === 'public' && f.value ? f.value : null; };   // 只讀公開欄位
  const theirs = (p, k) => (p.persona[k] || [])[1] === 'public' ? p.persona[k][0] : null;
  function taste() {
    const g = new Set(TH.cleanLikes((db().interests || {}).picks)), no = (db().interests || {}).avoid || []; db().favs.concat(db().sessions.filter(s => s.status === 'completed').map(s => s.script_id)).forEach(id => { const w = work(id); if (w) TH.tasteOf(w).forEach(k => g.add(k)); }); no.forEach(k => g.delete(k)); return g;
  }
  const playable = ids => D.scripts.concat(db().works).filter(w => w.mode === '雙人' && w.publication_status !== 'draft' && canPlay('me', w.id) && x.listed(work(w.id)) && (!ids || ids.includes(w.id))).map(w => w.id);
  /* 共同想玩（已確認）：雙方都有興趣才列。同一個主題或標籤兩人都喜歡，或一方收藏（自己主動選的也算）而另一方收藏或喜歡其中一個。都收藏的排最前 */
  function wanted(p, ids, picked) {
    const g = taste(), favs = db().favs, both = id => favs.includes(id) && p.favs.includes(id);
    return (picked ? ids : mild(ids)).filter(id => {
      const l = TH.tasteOf(work(id)), mine = l.some(k => g.has(k)), his = l.some(k => p.genres.includes(k)), sure = picked || favs.includes(id), fav = p.favs.includes(id);
      return l.some(k => g.has(k) && p.genres.includes(k)) || sure && (fav || his) || fav && mine;
    }).sort((a, b) => both(b) - both(a) || p.favs.includes(b) - p.favs.includes(a));
  }
  /* 四個方向各 0 到 1，沒有資料就不列入；四項同等重要（權重暫定）。shared 是共同想玩的劇本；沒有的話該項為 0，還不知道自己喜好時不列入 */
  function fit(p, shared, picked) {
    const g = taste(), gs = shared.map(id => TH.tasteOf(work(id))).filter(l => l.length), like = new Set(p.genres), d = {};
    /* 標籤分得比較細，一部裡有兩個是對方喜歡的就算滿分 */
    const a = gs.length ? gs.reduce((n, l) => n + Math.min(1, l.filter(k => like.has(k)).length / Math.min(2, l.length)), 0) / gs.length : !shared.length && (picked || g.size) ? 0 : null, b = g.size ? p.genres.filter(k => g.has(k)).length / p.genres.length : null; d.script = a == null ? b : b == null ? a : (a + b) / 2;
    const keys = ['extraversion', 'emotion', 'maturity', 'humor', 'attitude', 'social'].filter(k => pub(k) && theirs(p, k)); d.persona = keys.length ? keys.filter(k => pub(k) === theirs(p, k)).length / keys.length : null;
    const mine = (((db().interests || {}).picks) || []).filter(k => D.playStyles.includes(k)); d.style = mine.length ? Math.min(1, p.style.filter(k => mine.includes(k)).length / Math.min(mine.length, 2)) : null;
    d.talk = pub('communication') && theirs(p, 'communication') ? (pub('communication') === theirs(p, 'communication') ? 1 : .4) : null;
    const k = Object.values(d).filter(v => v != null);
    return { score: k.length ? Math.round((k.reduce((s, v) => s + v, 0) / k.length) * 100) : null, parts: [['script', '共同劇本興趣'], ['persona', 'AI Persona'], ['style', '遊玩風格'], ['talk', '溝通習慣']].map(([id, label]) => ({ id, label, level: d[id] == null ? 'unknown' : d[id] >= .67 ? 'high' : d[id] >= .34 ? 'mid' : 'low' })) };
  }
  /* 完成率與玩家評分會影響優先順序，但不列入契合度分數。沒有紀錄時回傳 null，不回傳 0
     玩到結束：到達結局、完成目標或任務，或雙方同意結束。因對方離開而結束的場次不列入（暫定） */
  const ratio = (done, total) => total ? { rate: Math.round(done / total * 100), done, total } : null;
  function record(p) {
    const mine = db().sessions.filter(s => s.mate && s.mate.id === p.id && s.mate.stars), n = p.stars[1] + mine.length;
    return { completion: ratio(p.games[0], p.games[1]), rating: n ? { avg: Math.round((p.stars[0] * p.stars[1] + mine.reduce((t, s) => t + s.mate.stars, 0)) / n * 10) / 10, count: n } : null };
  }
  function myRecord() {
    const kept = Object.values(db().progress).map(p => p.session), on = Object.values(live).map(l => l.session);
    const l = db().sessions.filter(s => { const w = work(s.script_id); return w && w.mode === '雙人' && w.creator_user_id !== 'me' && !['partner_left', 'away'].includes(s.ended_by) && (s.status === 'completed' || !kept.includes(s.id) && !on.includes(s.id)); });
    return { completion: ratio(l.filter(s => s.status === 'completed').length, l.length), rating: null };   // 原型沒有其他真人，所以不會有人評你
  }
  function card(p, ids, picked) {
    const ok = ids.filter(id => canPlay(p.id, id)), shared = wanted(p, ok, picked), best = shared[0] || ok.slice().sort((a, b) => p.favs.includes(b) - p.favs.includes(a))[0], f = fit(p, shared, picked);
    return { id: p.id, name: p.name, hue: p.hue, online: p.online, record: record(p), score: f.score, parts: f.parts, eligible: ok.length > 0, shared: shared.map(id => ({ id, title: work(id).title })), script: best ? { id: best, title: work(best).title } : null, scripts: ok.map(id => ({ id, title: work(id).title })), profile_open: p.profile !== false && !(best && limit(best).hide_profiles) };
  }
  /* 先看體驗資格，再看是否達標，再依契合度；同分時共同想玩的劇本多的在前。未達標只是排在後面，仍可匹配 */
  const good = r => (!r.rating || r.rating.avg >= RULES.GOOD_STARS) && (!r.completion || r.completion.done / r.completion.total * 100 >= RULES.GOOD_RATE);
  const order = l => l.sort((a, b) => b.eligible - a.eligible || good(b.record) - good(a.record) || (b.score || 0) - (a.score || 0) || b.shared.length - a.shared.length);
  const people = c => D.players.filter(p => visibleUser(p.id) && p.listed !== false && (c.scope !== 'any' || p.online));
  const mild = l => { const no = (db().interests || {}).avoid || [], k = l.filter(id => db().favs.includes(id) || !TH.tasteOf(work(id)).some(x => no.includes(x))); return k.length ? k : l; };   // 不限劇本時，先不挑有不想看到的內容的；全部都有才照原本的
  const idsOf = c => c.scope === 'any' ? mild(playable()) : playable(c.ids || []);
  let search = 0;
  const playmatch = {
    async settings() { return setting(); },
    async saveSettings(d) { db().playmatch = { show: !!d.show, profile: !!d.profile }; save(); return setting(); },
    async myRecord() { return myRecord(); },
    /* 玩完後給同伴 1 到 5 星。只有一起玩到結束的人可以評，每場一次，可以修改 */
    async ratePlayer(sessionId, stars) {
      const s = db().sessions.find(s => s.id === sessionId); if (!s || s.status !== 'completed' || !s.mate) throw new Error('一起玩到結束後才能評分'); if (![1, 2, 3, 4, 5].includes(stars)) throw new Error('請選擇 1 到 5 顆星');
      s.mate.stars = stars; save(); return { stars };
    },
    async scripts() { return playable().map(id => present(work(id))); },
    /* criteria：{ scope: one｜many｜any, ids } */
    async candidates(c) {
      await wait(200); if (!setting().show) return { hidden: 'me', list: [] };
      const all = idsOf(c), ids = all.filter(id => !limit(id).hide_candidates); if (all.length && !ids.length) return { hidden: 'author', list: [] };
      return { hidden: '', restricted: all.filter(id => !ids.includes(id)).map(id => work(id).title), list: ids.length ? order(people(c).map(p => card(p, ids, c.scope !== 'any'))) : [] };
    },
    async profile(userId, scriptId) {
      const p = D.players.find(p => p.id === userId); if (!p || !visibleUser(userId)) throw new Error('找不到這位玩家'); if (p.profile === false) throw new Error(p.name + '沒有開放個人簡介'); if (scriptId && limit(scriptId).hide_profiles) throw new Error('這部劇本的作者不開放查看玩家簡介');
      const g = friends.gate(p.id, scriptId); if (!g.open && !g.lock) throw new Error(g.why);   // 場數還不夠時，只給挑玩伴要看的紀錄、風格和想玩的劇本
      return { id: p.id, name: p.name, hue: p.hue, online: p.online, record: record(p), lock: g.lock, card: g.open ? x.publicProfile(p.id, p.card) : null, style: p.style.slice(), favs: p.favs.filter(id => work(id)).map(id => work(id).title) };
    },
    /* 和這個人可以一起玩的劇本，還沒一起玩過的在前，再來是共同想玩的。done 是一起玩完過 */
    async scriptsWith(userId) {
      if (!visibleUser(userId)) throw new Error('找不到這位玩家'); const ids = playable().filter(id => canPlay(userId, id)), p = D.players.find(p => p.id === userId), want = p ? wanted(p, ids) : [], done = id => db().sessions.some(s => s.status === 'completed' && s.script_id === id && s.mate && s.mate.id === userId), at = id => want.includes(id) ? want.indexOf(id) : want.length;
      return ids.sort((a, b) => done(a) - done(b) || at(a) - at(b)).map(id => ({ id, title: work(id).title, done: done(id) }));
    },
    /* 即時自動配對：找在線、雙方都有體驗授權、依同一套順序排最前的人。雙方都按了即時配對，所以找到就直接開始，不再確認；玩 card 選出的那一部（都收藏的優先，再來是共同想玩的）。Twin 代選維持關閉 */
    async auto(c) {
      const me = ++search, ids = idsOf(c); if (!ids.length) throw new Error('沒有可以一起玩的劇本'); await wait(2400); if (me !== search) return { status: 'cancelled' };
      const hit = order(people(c).filter(p => p.online).map(p => card(p, ids, c.scope !== 'any'))).find(p => p.eligible); if (!hit) return { status: 'none' };
      const r = newRoom(hit.script.id, 'private', 'me'); r.seats.A = seatFor('me', hit.script.id, 'A', true); r.seats.B = seatFor(hit.id, hit.script.id, 'B', true); r.status = 'playing'; r.round = 1; mineRooms().unshift(r); save(); return { status: 'found', player: hit, room: view(r) };
    },
    async cancel() { search++; return true; },
    /* 推薦玩家：建立私人房間並邀請對方。對方答應後，兩人都按準備才會開始 */
    async propose(userId, scriptId) {
      duo(scriptId); mustPlay('me', scriptId); mustPlay(userId, scriptId); const r = await rooms.create(scriptId, 'private'); return rooms.invite(r.id, userId);
    }
  };
  /* 這個故事裡有哪些玩家，給筆記本確認身分用。同伴是模擬的 */
  const party = sid => { const l = Object.values(live).find(l => l.session === sid && l.as === 'player'), p = db().progress[sid] || db().ended[sid]; if (!l && !p) throw new Error('找不到這個故事'); const mate = l ? l.room.seats[other(mySeat(l.room))] : p.with ? { user_id: p.mate_id || 'mate', name: p.with } : null; return { players: [{ user_id: 'me', name: '你' }].concat(mate ? { user_id: mate.user_id, name: mate.name } : []) }; };
  return { party, rooms, playmatch, roundNow, applyRules: RULES };
};
