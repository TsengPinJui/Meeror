/* =====================================================================
 * 鏡伴 Meeror｜劇本創作與 AI 遊玩的服務層
 * ---------------------------------------------------------------------
 * 瀏覽器與伺服器共用。store 負責儲存、model 負責 AI，兩者都可以替換。
 * store：{ get(table,id), find(table,where), batch([{ put|del, row|id }]) }，batch 要全部成功或全部不寫。
 * ROUTES 同時產生伺服器的路由與前端的 HTTP 呼叫，介面只定義一次。
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./schema.js'), require('./llm.js'), require('./interview.js'), require('./story.js'), require('./tracks.js'), require('./turns.js'), require('./mates.js'), require('./themes.js'), require('./covers.js'), require('./upgrade.js'), require('./looks.js')); else { const E = root.MeerorEngine; E.service = make(E.schema, E.llm, E.interview, E.story, E.tracks, E.turns, E.mates, E.themes, E.covers, E.upgrade, E.looks); }
})(typeof self !== 'undefined' ? self : this, function (S, L, I, T, TR, TN, MT, TH, CV, UP, LK) {
  const ROUTES = [
    ['GET', '/status', 'status'],
    ['GET', '/scripts', 'list'], ['POST', '/scripts', 'create'], ['GET', '/scripts/:id', 'get'], ['DELETE', '/scripts/:id', 'remove'],
    ['PATCH', '/scripts/:id/modules/:module', 'patch'], ['POST', '/scripts/:id/characters', 'addCharacter'], ['PATCH', '/scripts/:id/characters/:cid', 'patchCharacter'], ['DELETE', '/scripts/:id/characters/:cid', 'removeCharacter'],
    ['POST', '/scripts/:id/tracks', 'addTrack'], ['PATCH', '/scripts/:id/tracks/:tid', 'patchTrack'], ['DELETE', '/scripts/:id/tracks/:tid', 'removeTrack'], ['POST', '/scripts/:id/infos', 'addInfo'], ['PATCH', '/scripts/:id/infos/:iid', 'patchInfo'], ['DELETE', '/scripts/:id/infos/:iid', 'removeInfo'],
    ['POST', '/scripts/:id/assist', 'assist'], ['POST', '/scripts/:id/suggestions/:sid', 'decide'],
    ['GET', '/scripts/:id/interview', 'interview'], ['POST', '/scripts/:id/interview', 'startInterview'], ['POST', '/scripts/:id/interview/answers', 'answer'], ['PATCH', '/scripts/:id/interview/answers/:seq', 'editAnswer'],
    ['POST', '/scripts/:id/interview/skip', 'skip'], ['POST', '/scripts/:id/interview/facts', 'setFact'], ['POST', '/scripts/:id/interview/finish', 'finishInterview'], ['POST', '/scripts/:id/interview/apply', 'applyInterview'],
    ['POST', '/scripts/:id/generate', 'generate'], ['POST', '/scripts/:id/revise', 'revise'], ['GET', '/scripts/:id/public', 'publicView'],
    ['GET', '/stories', 'myStories'], ['GET', '/scripts/:id/stories', 'stories'], ['POST', '/scripts/:id/stories', 'startStory'], ['POST', '/stories/join', 'join'], ['GET', '/stories/:id', 'story'],
    ['POST', '/stories/:id/choices', 'choose'], ['POST', '/stories/:id/timeout', 'timeout'], ['POST', '/stories/:id/extend', 'extend'], ['POST', '/stories/:id/away', 'answerAway'], ['POST', '/stories/:id/back', 'comeBack'], ['POST', '/stories/:id/fallen', 'fallen'], ['POST', '/stories/:id/advance', 'advance'], ['POST', '/stories/:id/end', 'end']
  ];
  const CHARS = 'abcdefghjkmnpqrstuvwxyz23456789', MULTI = Object.entries(S.MODULES).filter(([, M]) => !M.many).map(([m]) => m);
  class UserError extends Error { constructor(message, status) { super(message); this.status = status || 400; this.user = true; } }
  const no = (m, s) => { throw new UserError(m, s); };

  /* 給玩家看的劇本介紹。不含角色秘密、隱藏內容與結局條件 */
  function describe(s, bp) {
    const pick = (m, o) => Object.entries(S.MODULES[m].fields).filter(([k, d]) => !d.hidden && S.applies(d, s) && !S.isEmpty(o[k]) && !['cover', 'name'].includes(k)).map(([k, d]) => ({ label: d.label, text: S.show(d, o[k]) }));
    return { id: s.id, title: s.basic.title, intro: bp ? bp.intro : '', canon: s.canon, world: pick('world', s.world), characters: s.characters.map(c => ({ name: c.name, identity: c.identity, appearance: c.appearance, personality: c.personality })), opening: s.story.opening, goal: s.story.goal, players: [s.story.player_a].concat(S.isDuo(s) ? [s.story.player_b] : []).filter(Boolean), interaction: pick('interaction', s.interaction), ai: pick('ai', s.ai) };
  }

  return { ROUTES, UserError, describe, create: function ({ store, model, random, options }) {
    const opt = Object.assign({ online: false, mode: 'local', scenes: null, music: null, covers: null, wiped: null }, options), rnd = random || Math.random;
    const bytes = n => { const c = typeof crypto !== 'undefined' && crypto.getRandomValues; if (!c) throw new Error('需要 crypto'); return crypto.getRandomValues(new Uint8Array(n)); };
    const id = (p, n = 14) => p + [...bytes(n)].map(b => CHARS[b % CHARS.length]).join(''), now = () => new Date().toISOString();
    const put = (t, row) => ({ put: t, row }), del = (t, i) => ({ del: t, id: i }), busy = new Set();
    /* 同一個故事或訪談同時只能有一個 AI 請求。用記憶體鎖，多台伺服器時要改用資料庫鎖 */
    async function lock(key, fn) { if (busy.has(key)) no('AI 還在處理上一個動作，請稍候', 409); busy.add(key); try { return await fn(); } finally { busy.delete(key); } }
    const ownBg = (s, round) => opt.scenes && opt.scenes.own ? opt.scenes.own(s.basic, round) : null;   // 作者替這部劇本選的背景
    const mustAI = async () => { const r = await model.ready(); if (!r.ready) throw L.fail('ai_unavailable'); };

    /* ---------- 讀取整部劇本：把各模組組起來 ---------- */
    async function load(sid) {
      const row = await store.get('scripts', sid); if (!row) no('找不到這部劇本', 404); const s = { id: sid, owner_id: row.owner_id, status: row.status, parent_id: row.parent_id, parent_title: row.parent_title, canon: row.canon, source_id: row.source_id, created_at: row.created_at, updated_at: row.updated_at };
      for (const m of MULTI) { const r = m === 'basic' ? row : await store.get(S.MODULES[m].table, sid); s[m] = Object.assign(S.blank(m), r ? Object.fromEntries(Object.keys(S.MODULES[m].fields).filter(k => r[k] != null).map(k => [k, r[k]])) : {}); }
      s.characters = (await store.find('script_characters', { script_id: sid })).sort((a, b) => a.pos - b.pos).map(c => Object.assign({ id: c.id }, S.blank('characters'), Object.fromEntries(Object.keys(S.MODULES.characters.fields).filter(k => c[k] != null).map(k => [k, c[k]]))));
      const rows = async t => (await store.find(t, { script_id: sid })).sort((a, b) => a.pos - b.pos); s.tracks = (await rows('state_definitions')).map(x => x.visibility === 'author' ? { ...x, visibility: 'ai' } : x); s.infos = await rows('script_information');   // 追蹤項目與作者寫的故事資訊，和劇本一起鎖定
      return s;
    }
    const own = async (u, sid) => { const s = await load(sid); if (s.owner_id !== u) no('只有作者可以查看或修改這部劇本', 403); return s; };
    const editing = async (u, sid) => { const s = await own(u, sid); if (s.status !== 'editing') no('生成後的劇本不能直接修改，請用「調整並重新生成」'); return s; };
    const touch = async sid => put('scripts', { ...(await store.get('scripts', sid)), updated_at: now() });
    const mark = (sid, module, field, source, quote) => put('script_confirmations', { id: `${sid}:${module}:${field}`, script_id: sid, module, field, source, quote: quote || '', at: now() });
    /* 作者看到的完整內容 */
    async function full(sid) {
      const s = await load(sid), conf = await store.find('script_confirmations', { script_id: sid }), sug = await store.find('script_suggestions', { script_id: sid, status: 'pending' }), iv = await store.get('interview_sessions', sid), bp = await store.get('script_blueprints', sid);
      return { ...s, confirmed: Object.fromEntries(conf.map(c => [c.module + '.' + c.field, { source: c.source, quote: c.quote }])), suggestions: sug.map(x => ({ id: x.id, module: x.module, field: x.field, value: x.value, reason: x.reason })), interview: iv ? iv.status : '', blueprint: bp ? { intro: bp.intro, issues: bp.issues, provider: bp.provider } : null, missing: S.missing(s) };
    }

    /* ---------- 訪談 ---------- */
    const session = async (u, sid) => { const s = await editing(u, sid), x = await store.get('interview_sessions', sid); if (!x) no('還沒有開始訪談', 404); x.canon = s.canon; return { s, x }; };
    const saveSession = x => { const { canon, ...row } = x; return put('interview_sessions', { ...row, updated_at: now() }); };
    const messages = async sid => (await store.find('interview_messages', { session_id: sid })).sort((a, b) => a.seq - b.seq);
    const msgRow = (sid, seq, role, text) => put('interview_messages', { id: sid + ':' + seq, session_id: sid, seq, role, text, edited: 0 });
    async function viewInterview(sid) {
      const x = await store.get('interview_sessions', sid); if (!x) return null; const msgs = await messages(sid), item = (p, o) => ({ path: p, label: I.labelOf(p), text: S.show(I.defOf(p), o.value), value: o.value, quote: o.quote || '', reason: o.reason || '', source: o.source || '' });
      return { status: x.status, messages: msgs.map(m => ({ seq: m.seq, role: m.role, text: m.text, edited: !!m.edited })), question: x.question, waiting: msgs.length > 0 && msgs[msgs.length - 1].role === 'user', facts: Object.entries(x.facts).filter(([p]) => I.defOf(p)).map(([p, o]) => item(p, o)), guesses: Object.entries(x.guesses).map(([p, o]) => item(p, o)), todo: I.plan(x).map(p => ({ path: p, label: I.labelOf(p) })) };
    }
    /* 讓 AI 回應最後一則使用者訊息。失敗時訊息還在，可以再試一次 */
    async function respond(x, note) {
      await mustAI(); const msgs = await messages(x.id), r = await I.turn(model, x, msgs, note), last = msgs[msgs.length - 1].seq;
      await store.batch([saveSession(x), msgRow(x.id, last + 1, 'ai', [r.reply, x.question ? x.question.text : ''].filter(Boolean).join('\n'))]); return viewInterview(x.id);
    }
    const clip = t => { const s = S.text(t, 1000); if (!s) no('請先輸入內容'); return s; };

    /* ---------- 遊玩 ---------- */
    /* 同一個故事的選擇、逾時與回來依序處理，兩個人同時按才不會互相蓋掉 */
    const queue = new Map(), inTurn = (key, fn) => { const p = (queue.get(key) || Promise.resolve()).catch(() => {}).then(fn); queue.set(key, p); p.catch(() => {}).then(() => { if (queue.get(key) === p) queue.delete(key); }); return p; };
    const timed = st => st.mode === 'duo' && st.link === 'online', secOf = (st, s) => timed(st) ? +s.interaction.think_seconds || 60 : 0;
    /* 這一輪的狀態：{ s 劇本, state, turn, need 等誰選, chosen 誰選好了 }。有這個功能以前就開始的那一輪沒有期限，用開始的時間補上 */
    async function roundOf(st) {
      const s = await load(st.script_id), state = await store.get('story_states', st.id), old = !st.turn && st.round && st.phase === 'choosing', base = TN.clean(st.turn), need = TN.needOf(s, state, base), turn = old ? TN.open(base, { need, script: s, state, sec: secOf(st, s), now: st.updated_at }) : base;
      const done = (await store.find('decision_log', { story_id: st.id, round: st.round })).map(x => x.seat); return { s, state, turn, need, chosen: need.filter(x => done.includes(x)) };
    }
    /* AI 替沒有回應的人選：用寫選項時就標好的那一個，不必再問一次 AI */
    async function autoRows(st, seats) { const r = await store.get('story_rounds', `${st.id}:${st.round}`); return seats.map(seat => { const p = TN.safePick(T.sideOf(r, seat)); return put('decision_log', { id: `${st.id}:${st.round}:${seat}`, story_id: st.id, round: st.round, seat, kind: 'auto', choice: p.idx, text: p.text, at: now() }); }); }
    /* 兩個人用連線一起玩完：記下是哪兩位，之後用來算能不能看對方的個人卡片。算不算數由 mates.js 判斷，故事刪除時這筆留著 */
    async function paired(st, ended_by, turn) { if (!MT.counts({ status: 'completed', ended_by, alone: !!TN.clean(turn).solo })) return []; const u = [...new Set((await store.find('story_players', { story_id: st.id })).map(p => p.user_id))]; return u.length === 2 ? [put('play_pairs', { id: st.id, pair_key: MT.pairKey(...u), at: now() })] : []; }
    const nameOf = (v, blank) => { const n = S.text(v, S.NAME_RAW).replace(/\s+/g, ' '), e = S.nameErr(n); if (e) no(e); return n || blank; };
    const seatsOf = (players, u) => players.filter(p => p.user_id === u).map(p => p.seat);
    async function openStory(u, stid) { const st = await store.get('stories', stid); if (!st) no('找不到這個故事', 404); const players = (await store.find('story_players', { story_id: stid })).sort((a, b) => a.seat < b.seat ? -1 : 1), mine = seatsOf(players, u); if (!mine.length) no('你沒有參與這個故事', 403); return { st, players, mine }; }
    /* 玩家看到的內容。不包含隱藏內容、角色秘密、結局條件與對方還沒結算的選擇 */
    async function viewStory(u, stid) {
      const { st, players, mine } = await openStory(u, stid), state = await store.get('story_states', stid), rounds = (await store.find('story_rounds', { story_id: stid })).sort((a, b) => a.round - b.round), dec = await store.find('decision_log', { story_id: stid }), { s, turn, need, chosen } = await roundOf(st), ledger = await ledgerOf(stid, s), history = (await store.find('state_history', { story_id: stid })).sort((a, b) => b.round - a.round || a.seq - b.seq).slice(0, 80), fallen = (T.view(state).fallen || []).map(x => ({ ...x, out: TN.out(s, state, x.seat), stay: turn.stay[x.seat] == null ? null : !!turn.stay[x.seat] })), watching = mine.length === 1 && TN.out(s, state, mine[0]);
      const shown = d => d.round < st.round || st.phase === 'settling' || (mine.length === 1 && mine.includes(d.seat));
      /* 各自的部分：自己的隨時看得到，對方的等這一輪都選完才看得到。角色死亡、留下來觀戰的人兩邊都看得到 */
      const open = (r, x) => watching || mine.includes(x) || r.round < st.round || st.status !== 'playing' || st.phase === 'settling', sides = r => r.sides ? Object.fromEntries(['A', 'B'].filter(x => open(r, x)).map(x => { const { beats, choices, facing, place } = r.sides[x]; return [x, { beats, choices, facing, place }]; })) : null;
      const last = rounds[rounds.length - 1], solo = mine.length === 1 ? mine[0] : '', apart = solo === 'B' && T.sideOf(last, 'B').scene;
      const background = opt.scenes ? (apart && await opt.scenes.view(stid + ':B')) || await opt.scenes.view(stid, ownBg(s, 0)) : null;   // 背景跟著故事走，兩人在一起時讀到同一張，分開時第二位玩家讀自己那邊的
      const music = opt.music && st.status === 'playing' ? await opt.music.view(stid, s.basic) : '';   // 音樂也跟著故事走，兩位玩家聽到的永遠是同一首
      return { background, music, id: st.id, script_id: st.script_id, title: st.title, look: LK.of(s.basic), mode: st.mode, decision: st.decision, room_id: st.room_id || null, link: st.link, join_code: st.link === 'online' && st.owner_id === u ? st.join_code : '', status: st.status, phase: st.phase, round: st.round, ended_by: st.ended_by || '', mine, need, updated_at: st.updated_at, think_seconds: st.mode === 'duo' ? +s.interaction.think_seconds : 0,
        players: players.map(p => ({ seat: p.seat, name: p.name, me: p.user_id === u, identity: p.seat === 'A' ? s.story.player_a : s.story.player_b, wants_end: !!p.wants_end })), chosen, fallen,
        /* 雙人的輪次：倒數、要不要問同伴、誰自己繼續。now 給畫面校正時鐘用。missed 是上次親自選擇之後，AI 替自己選了什麼 */
        now: now(), turn: st.mode === 'duo' ? { clock: turn.clock, ask: st.status === 'playing' && st.phase === 'choosing' ? TN.ask(turn, need, chosen) : null, answer: turn.answer, solo: turn.solo, back: turn.back, paused: timed(st) && st.phase === 'choosing' && TN.paused(turn, need) } : null,
        missed: mine.length === 1 ? TN.recap(dec, mine[0]) : [],
        rounds: rounds.map(r => ({ round: r.round, beats: r.beats, choices: r.choices, sides: sides(r), scene: r.scene, moves: (r.dice || {}).moves || [], params: r.params, decisions: dec.filter(d => d.round === r.round && (shown(d) || st.status !== 'playing')).map(d => ({ seat: d.seat, kind: d.kind, text: d.text })) })),
        state: T.view(state, solo), book: TR.view({ script: s, state, ledger }, { seats: mine, history, names: Object.fromEntries(players.map(p => [p.seat, p.user_id === u && mine.length === 1 ? '你' : S.shortName(p.name)])) }),
        ending: state.ending_state.reached ? { type: state.ending_state.type, name: state.ending_state.name, reason: state.ending_state.reason } : null };
    }
    /* 這一次故事的追蹤項目與故事資訊 */
    const ledgerOf = async (stid, s) => { const [v, i, p] = await Promise.all(['story_track_values', 'story_information', 'story_information_permissions'].map(t => store.find(t, { story_id: stid }))); return TR.fromRows(v, i, p, s.infos, S.isDuo(s) ? ['A', 'B'] : ['A']); };
    async function advanceStory(st) {
      return lock('story:' + st.id, async () => {
        const sid = st.id, cur = await store.get('stories', sid); if (cur.status !== 'playing' || cur.phase !== 'settling') return;
        await mustAI(); const script = await load(cur.script_id), bp = await store.get('script_blueprints', cur.script_id), state = await store.get('story_states', sid), rounds = (await store.find('story_rounds', { story_id: sid })).sort((a, b) => a.round - b.round);
        const events = (await store.find('event_log', { story_id: sid })).sort((a, b) => a.round - b.round || a.seq - b.seq), decisions = (await store.find('decision_log', { story_id: sid })).sort((a, b) => a.round - b.round || (a.seat < b.seat ? -1 : 1)), ledger = await ledgerOf(sid, script), turn = TN.next(cur.turn, script, state);
        const r = await T.run(model, { script, blueprint: bp, story: cur, turn, state, ledger, rounds, events, decisions, scenes: opt.scenes ? { ...await opt.scenes.brief(sid, ownBg(script, 0)), now_b: cur.mode === 'duo' ? ((await opt.scenes.brief(sid + ':B')) || {}).now : null } : null }, undefined, rnd), done = r.state.ending_state.reached, at = now();
        await inTurn(sid, async () => {
        const still = await store.get('stories', sid); if (!still || still.status !== 'playing') return;   // 等待 AI 時故事已經結束，或聊天室已經關閉
        const mine = ownBg(script, r.round.round), bg = opt.scenes ? await opt.scenes.plan({ story_id: sid, script_id: cur.script_id, round: r.round.round, need: r.round.scene, own: mine }) : { ops: [], scene: r.round.scene }, b = (r.round.sides || {}).B, bgB = opt.scenes && b && b.scene ? await opt.scenes.plan({ story_id: sid + ':B', script_id: cur.script_id, round: r.round.round, need: b.scene, from: sid, log_id: sid, own: mine }) : { ops: opt.scenes ? [del('scene_sessions', sid + ':B')] : [] };   // 會合後刪掉第二位玩家的那一份，下次分開從共同的重新接續
        const tune = opt.music ? await opt.music.plan({ story_id: sid, script: script.basic, round: r.round.round, need: r.round.scene, apart: b && b.scene }) : { ops: [] };
        /* 等 AI 的時候按了「回到故事」，或角色死亡後選了要不要留下，寫回去時不能蓋掉 */
        const late = TN.clean(still.turn), opened = TN.open(turn, { need: TN.needOf(script, r.state, turn), script, state: r.state, sec: secOf(cur, script), now: at }), next = { ...opened, stay: late.stay, back: opened.solo && late.back !== TN.clean(cur.turn).back ? late.back : '' };
        await store.batch([...bg.ops, ...bgB.ops, ...tune.ops, ...(done ? await paired(still, 'ending', turn) : []), ...(r.auto && cur.round ? [put('decision_log', { id: `${sid}:${cur.round}:${r.auto.seat}`, story_id: sid, round: cur.round, seat: r.auto.seat, kind: 'auto', choice: -1, text: r.auto.text, at })] : []), ...TR.toOps(sid, r.ledger, ledger, at, script.tracks, r.history), put('story_states', { ...state, ...r.state, updated_at: at }), put('story_rounds', { id: `${sid}:${r.round.round}`, story_id: sid, sides: null, ...r.round, scene: bg.scene, result: '', created_at: at }),
          ...r.events.map((e, i) => put('event_log', { id: `${sid}:${r.round.round}:${i}`, story_id: sid, round: r.round.round, seq: i, ...e })), put('stories', { ...still, turn: next, round: r.round.round, phase: done ? 'ended' : 'choosing', status: done ? 'completed' : 'playing', ended_by: done ? 'ending' : '', updated_at: at })]); });
      });
    }

    const api = {
      async status() { const r = await model.ready(); return { ai: r, mode: opt.mode, online: !!opt.online }; },
      async list(u) {
        const rows = (await store.find('scripts', { owner_id: u, status: 'editing' })).sort((a, b) => a.updated_at < b.updated_at ? 1 : -1), out = [];
        for (const r of rows) { const iv = await store.get('interview_sessions', r.id); out.push({ id: r.id, title: r.title || '', parent_title: r.parent_title || '', cover: r.cover || '', theme: r.theme || '', interview: iv && iv.status !== 'applied' ? iv.status : '', facts: iv ? Object.keys(iv.facts).length : 0, updated_at: r.updated_at }); }
        return out;
      },
      /* parent：衍生的來源，{ id, title, canon, theme, tags, look, mode, cover }。引擎裡有原作時，核心世界觀與授權以原作為準 */
      async create(u, d) {
        const p = d && d.parent, sid = id('sc'), at = now(), row = { id: sid, owner_id: u, status: 'editing', parent_id: null, parent_title: '', canon: '', source_id: null, created_at: at, updated_at: at, ...S.blank('basic') }, inter = S.blank('interaction');
        if (p) {
          const o = await store.get('scripts', String(p.id || '')); row.parent_id = S.text(p.id, 60); row.parent_title = S.text(p.title, 40); row.canon = S.text(p.canon, 1200); row.title = S.text(row.parent_title + '：', 40);
          if (o) { const os = await load(o.id); if (os.owner_id !== u && (os.license.publication !== 'public' || os.license.license_policy === 'no_derive')) no('原作的授權不允許衍生', 403); row.parent_title = os.basic.title; row.canon = canonOf(os); }
          row.theme = S.clean(S.field('basic', 'theme'), p.theme); row.tags = S.clean(S.field('basic', 'tags'), p.tags); row.look = S.clean(S.field('basic', 'look'), p.look) || (row.theme ? LK.forTheme(row.theme) : ''); row.cover = CV.keyOf(p.cover) ? '' : S.text(p.cover, 40);   // 原作者上傳的封面不帶過來，由衍生的作者自己上傳
          if (S.clean(S.field('interaction', 'mode'), p.mode)) inter.mode = S.clean(S.field('interaction', 'mode'), p.mode);
        }
        await store.batch([put('scripts', row), ...MULTI.filter(m => m !== 'basic').map(m => put(S.MODULES[m].table, { id: sid, script_id: sid, ...(m === 'interaction' ? inter : S.blank(m)) }))]); return full(sid);
      },
      async get(u, sid) { await own(u, sid); return full(sid); },
      async remove(u, sid) {
        const s = await own(u, sid); if (s.status === 'generated' && s.license.publication === 'public') no('公開中的作品不能刪除'); const ops = [del('scripts', sid), del('interview_sessions', sid), del('script_blueprints', sid), ...MULTI.filter(m => m !== 'basic').map(m => del(S.MODULES[m].table, sid))];
        for (const [t, k] of [['script_characters', 'script_id'], ['state_definitions', 'script_id'], ['script_information', 'script_id'], ['script_suggestions', 'script_id'], ['script_confirmations', 'script_id'], ['interview_messages', 'session_id']]) (await store.find(t, { [k]: sid })).forEach(r => ops.push(del(t, r.id)));
        const gone = (await store.find('stories', { script_id: sid })).map(x => x.id); for (const x of gone) ops.push(...await wipe(x));
        await store.batch(ops); await wiped(gone); return { ok: true };
      },
      /* 只更新一個模組裡有送來的欄位。授權在生成後仍然可以修改 */
      async patch(u, sid, module, data) {
        const M = S.module(module); if (!M || M.many) no('沒有這個設定模組', 404); if (M.locked) no('收費設定還沒有開放'); const s = module === 'license' || (module === 'basic' && Object.keys(data || {}).every(k => S.isDress(module, k))) ? await own(u, sid) : await editing(u, sid);   // 封面、背景、音樂與介面風格不影響劇情，生成後還能換
        const d = S.cleanModule(module, data), row = module === 'basic' ? await store.get('scripts', sid) : (await store.get(M.table, sid)) || { id: sid, script_id: sid, ...S.blank(module) }, ops = [], keys = Object.keys(d).filter(k => JSON.stringify(d[k]) !== JSON.stringify(s[module][k]) || !S.isEmpty(d[k])); if (!keys.length) return full(sid);
        if (module === 'basic' && d.cover && d.cover !== s.basic.cover && !(opt.covers && await opt.covers.owns(u, d.cover))) no('找不到這張封面，請重新上傳'); if (d.music && !/^MU\d+$/.test(d.music)) no('找不到這首音樂'); if (d.backdrop && !/^(SC|BG)\d+$/.test(d.backdrop)) no('找不到這張背景');
        Object.entries(d).forEach(([k, v]) => { row[k] = S.isEmpty(v) && M.fields[k].fallback ? M.fields[k].fallback : v; ops.push(S.isEmpty(v) ? del('script_confirmations', `${sid}:${module}:${k}`) : mark(sid, module, k, 'user')); });
        if (module === 'basic') ops.push(put('scripts', { ...row, updated_at: now() })); else ops.push(put(M.table, row), await touch(sid)); await store.batch(ops); return full(sid);
      },
      async addCharacter(u, sid, data) {
        const s = await editing(u, sid); if (s.characters.length >= S.MODULES.characters.limit) no(`最多 ${S.MODULES.characters.limit} 位角色`); const cid = id('ch', 8), d = S.cleanModule('characters', data);
        await store.batch([put('script_characters', { id: cid, script_id: sid, pos: Date.now(), ...S.blank('characters'), ...d }), await touch(sid)]); return { ...(await full(sid)), added: cid };
      },
      async patchCharacter(u, sid, cid, data) {
        const s = await editing(u, sid), c = await store.get('script_characters', cid); if (!c || c.script_id !== sid) no('找不到這位角色', 404); const d = S.cleanModule('characters', data); if (d.name && s.characters.some(o => o.id !== cid && o.name === d.name)) no('已經有同名的角色');
        const named = d.name && c.name && d.name !== c.name ? s.tracks.filter(x => x.targets.includes(c.name)).map(x => put('state_definitions', { ...x, targets: x.targets.map(n => n === c.name ? d.name : n) })) : [];
        await store.batch([put('script_characters', { ...c, ...d }), ...named, await touch(sid)]); return full(sid);
      },
      async removeCharacter(u, sid, cid) { await editing(u, sid); const c = await store.get('script_characters', cid); if (!c || c.script_id !== sid) no('找不到這位角色', 404); const sug = await store.find('script_suggestions', { script_id: sid, module: 'characters.' + cid }); await store.batch([del('script_characters', cid), ...sug.map(x => del('script_suggestions', x.id)), await touch(sid)]); return full(sid); },

      /* 追蹤項目與作者寫的故事資訊。只有草稿可以改；正式生成後和其他設定一起鎖定 */
      async addTrack(u, sid, data) { const s = await editing(u, sid); if (s.tracks.length >= TR.LIMIT.defs) no(`最多 ${TR.LIMIT.defs} 個追蹤項目`); const d = TR.clean(data), e = TR.problem(d, s.tracks), tid = id('sd', 8); if (e) no(e); await store.batch([defRow(sid, tid, d, 'user'), await touch(sid)]); return { ...(await full(sid)), added: tid }; },
      async patchTrack(u, sid, tid, data) { const s = await editing(u, sid), o = s.tracks.find(x => x.id === tid); if (!o) no('找不到這個追蹤項目', 404); const d = TR.clean({ ...o, ...data }), e = TR.problem({ ...d, id: tid }, s.tracks); if (e) no(e); await store.batch([put('state_definitions', { ...o, ...d }), await touch(sid)]); return full(sid); },
      async removeTrack(u, sid, tid) { const s = await editing(u, sid); if (!s.tracks.some(x => x.id === tid)) no('找不到這個追蹤項目', 404); await store.batch([del('state_definitions', tid), await touch(sid)]); return full(sid); },
      async addInfo(u, sid, data) { const s = await editing(u, sid); if (s.infos.length >= TR.LIMIT.script_info) no(`最多 ${TR.LIMIT.script_info} 則故事資訊`); const d = TR.cleanInfo(data), e = TR.infoProblem(d), iid = id('si', 8); if (e) no(e); await store.batch([put('script_information', { id: iid, script_id: sid, pos: Date.now(), ...d, created_at: now() }), await touch(sid)]); return { ...(await full(sid)), added: iid }; },
      async patchInfo(u, sid, iid, data) { const s = await editing(u, sid), o = s.infos.find(x => x.id === iid); if (!o) no('找不到這則資訊', 404); const d = TR.cleanInfo({ ...o, ...data }), e = TR.infoProblem(d); if (e) no(e); await store.batch([put('script_information', { ...o, ...d }), await touch(sid)]); return full(sid); },
      async removeInfo(u, sid, iid) { const s = await editing(u, sid); if (!s.infos.some(x => x.id === iid)) no('找不到這則資訊', 404); await store.batch([del('script_information', iid), await touch(sid)]); return full(sid); },

      /* AI 協助填寫：只產生提議，等作者決定。d：{ module, field?, character_id? } */
      async assist(u, sid, d) {
        const s = await editing(u, sid), module = d && d.module, M = S.module(module);
        if (module === 'tracks') { await mustAI(); return lock('assist:' + sid, async () => {
          const l = await TR.suggest(model, s, I.outline(s), s.tracks), old = await store.find('script_suggestions', { script_id: sid, module, status: 'pending' }); await editing(u, sid);
          await store.batch([...old.map(x => del('script_suggestions', x.id)), ...l.map(x => put('script_suggestions', { id: id('sg', 10), script_id: sid, module, field: '+', value: x.d, reason: x.reason, status: 'pending', created_at: now() }))]); return full(sid);
        }); }
        if (!M || M.locked || module === 'license') no('這一步沒有 AI 協助'); await mustAI();
        return lock('assist:' + sid, async () => {
          let got = {}, base = module;
          if (M.many && !d.character_id) { const c = await I.newCharacter(model, s); got = { '+': c }; }
          else {
            const c = M.many ? s.characters.find(c => c.id === d.character_id) : null; if (M.many && !c) no('找不到這位角色', 404); if (M.many && !c.name) no('先填角色名稱，AI 才知道是誰'); base = M.many ? 'characters.' + c.id : module; const cur = c || s[module], pre = c ? `characters.${c.name}.` : module + '.';
            const conf = await store.find('script_confirmations', { script_id: sid, module }), asked = d.field && S.field(module, d.field) && !S.isDress(module, d.field) ? [d.field] : Object.keys(M.fields).filter(k => !S.isDress(module, k) && S.applies(M.fields[k], s) && (M.fields[k].fallback ? !conf.some(x => x.field === k) : S.isEmpty(cur[k]))); if (!asked.length) no('這一步都填好了');
            const r = await I.suggest(model, s, asked.map(k => pre + k), d.field && !S.isEmpty(cur[d.field]) ? '這個欄位已經有內容，請提出另一個不同但一致的版本。' : ''); Object.entries(r).forEach(([p, v]) => { got[p.slice(pre.length)] = v; });
          }
          const old = await store.find('script_suggestions', { script_id: sid, module: base, status: 'pending' });
          await store.batch([...old.filter(x => got[x.field]).map(x => del('script_suggestions', x.id)), ...Object.entries(got).map(([field, v]) => put('script_suggestions', { id: id('sg', 10), script_id: sid, module: base, field, value: v.value, reason: v.reason, status: 'pending', created_at: now() }))]); return full(sid);
        });
      },
      /* 採用或不要一個提議。採用後才寫進模組，並記錄來源是 AI 提議、由作者確認 */
      async decide(u, sid, gid, d) {
        const s = await editing(u, sid), g = await store.get('script_suggestions', gid); if (!g || g.script_id !== sid || g.status !== 'pending') no('這個提議已經處理過了', 404); const ops = [put('script_suggestions', { ...g, status: d && d.accept ? 'accepted' : 'dismissed' })];
        if (d && d.accept) {
          if (g.module === 'tracks') { if (s.tracks.length >= TR.LIMIT.defs) no('追蹤項目已經到達上限'); const t = TR.clean(g.value), e = TR.problem(t, s.tracks); if (e) no(e); ops.push(defRow(sid, id('sd', 8), t, 'ai_accepted')); }
          else if (g.module === 'characters') { if (s.characters.length >= S.MODULES.characters.limit) no('角色已經到達上限'); if (s.characters.some(c => c.name === g.value.name)) no('已經有同名的角色'); ops.push(put('script_characters', { id: id('ch', 8), script_id: sid, pos: Date.now(), ...S.blank('characters'), ...S.cleanModule('characters', g.value) })); }
          else if (g.module.startsWith('characters.')) { const c = await store.get('script_characters', g.module.slice(11)); if (!c) no('找不到這位角色', 404); ops.push(put('script_characters', { ...c, [g.field]: g.value })); }
          else { const M = S.MODULES[g.module], row = await store.get(M.table, sid); ops.push(put(M.table, { ...row, [g.field]: g.value }), mark(sid, g.module, g.field, 'ai_accepted')); }
        }
        await store.batch(ops); await store.batch([await touch(sid)]); return full(sid);
      },

      async interview(u, sid) { await own(u, sid); return viewInterview(sid); },
      async startInterview(u, sid, d) {
        const s = await editing(u, sid), text = clip(d && d.idea); if (await store.get('interview_sessions', sid)) no('這部劇本已經有訪談，可以接著聊'); await mustAI();
        /* 已經填好的欄位直接帶進來，不重複詢問 */
        const facts = {}, conf = await store.find('script_confirmations', { script_id: sid }); conf.forEach(c => { const v = s[c.module] && s[c.module][c.field]; if (I.defOf(c.module + '.' + c.field) && !S.isEmpty(v)) facts[c.module + '.' + c.field] = { value: v, quote: '', msg: 0, source: 'user' }; }); s.characters.forEach(c => Object.keys(S.MODULES.characters.fields).forEach(k => { if (c.name && !S.isEmpty(c[k])) facts[`characters.${c.name}.${k}`] = { value: c[k], quote: '', msg: 0, source: 'user' }; }));
        if (s.parent_id && s.basic.theme) { facts['basic.theme'] = { value: s.basic.theme, quote: '', msg: 0, source: 'parent' }; if (s.basic.tags.length) facts['basic.tags'] = { value: s.basic.tags, quote: '', msg: 0, source: 'parent' }; facts['interaction.mode'] = { value: s.interaction.mode, quote: '', msg: 0, source: 'parent' }; }
        const x = { id: sid, script_id: sid, owner_id: u, status: 'active', facts, guesses: {}, skipped: s.canon ? ['world.background'] : [], asked: [], question: null, created_at: now() };
        await store.batch([saveSession(x), msgRow(sid, 1, 'user', text)]); x.canon = s.canon; return lock('iv:' + sid, () => respond(x));
      },
      /* d：{ text }；沒有 text 時表示重試上一則 */
      async answer(u, sid, d) {
        const { x } = await session(u, sid); return lock('iv:' + sid, async () => {
          const msgs = await messages(sid), last = msgs[msgs.length - 1]; if (d && d.text) { if (last && last.role === 'user') no('上一則回答還沒有得到回應，請先再試一次'); await mustAI(); await store.batch([msgRow(sid, last.seq + 1, 'user', clip(d.text))]); } else if (!last || last.role !== 'user') return viewInterview(sid);
          if (x.status !== 'active') x.status = 'active'; return respond(x);
        });
      },
      /* 修改先前的回答：由那一則得到的設定先撤回，再依新的內容重新整理 */
      async editAnswer(u, sid, seq, d) {
        const { x } = await session(u, sid), text = clip(d && d.text); return lock('iv:' + sid, async () => {
          await mustAI(); const m = await store.get('interview_messages', sid + ':' + (+seq)); if (!m || m.role !== 'user') no('只能修改自己的回答'); const was = m.text; Object.keys(x.facts).forEach(p => { if (x.facts[p].msg === m.seq) delete x.facts[p]; });
          const msgs = await messages(sid), tail = msgs[msgs.length - 1]; if (tail.role === 'user' && tail.seq !== m.seq) no('上一則回答還沒有得到回應，請先再試一次');
          await store.batch([put('interview_messages', { ...m, text, edited: 1 }), saveSession(x)]); return respond(x, `創作者剛剛修改了先前的一則回答。\n<data>原本：${was}\n現在：${text}</data>\n請依現在的內容重新整理相關的設定，quote 抄錄現在的內容。和它矛盾的舊設定放進 removed。`);
        });
      },
      /* 跳過目前這一題，由程式直接換下一題，不需要呼叫 AI */
      async skip(u, sid) {
        const { x } = await session(u, sid); if (x.question) x.skipped = [...new Set(x.skipped.concat(x.question.path))]; const p = I.plan(x)[0], q = p && (I.defOf(p) || {}); x.question = p ? { path: p, text: q.ask || '除了玩家，故事裡還有哪些重要的角色？', options: q.type === 'pick' ? q.options.map(o => o[1]) : [] } : null; if (p) x.asked.push(p);
        const msgs = await messages(sid); await store.batch([saveSession(x), msgRow(sid, msgs.length ? msgs[msgs.length - 1].seq + 1 : 1, 'ai', x.question ? '好，這題先跳過。\n' + x.question.text : '好，這題先跳過。要談的都談過了，可以看看整理好的設定。')]); return viewInterview(sid);
      },
      /* 直接改一項設定。d：{ path, value }、{ path, accept:true } 採用推測、{ path, remove:true } 移除 */
      async setFact(u, sid, d) {
        const { x } = await session(u, sid), p = String((d && d.path) || ''), def = I.defOf(p); if (!def) no('沒有這個欄位', 404);
        if (d.remove) { delete x.facts[p]; delete x.guesses[p]; } else if (d.accept) { const g = x.guesses[p]; if (!g) no('這個推測已經處理過了', 404); x.facts[p] = { value: g.value, quote: '', msg: 0, source: 'ai_accepted' }; delete x.guesses[p]; } else { const v = S.clean(def, d.value); if (S.isEmpty(v)) no('請先輸入內容'); x.facts[p] = { value: v, quote: '', msg: 0, source: 'user' }; delete x.guesses[p]; }
        await store.batch([saveSession(x)]); return viewInterview(sid);
      },
      /* 整理：還空著的重要欄位請 AI 各提一個建議，仍然是推測。已經有推測的不重複產生 */
      async finishInterview(u, sid) {
        const { s, x } = await session(u, sid); return lock('iv:' + sid, async () => {
          const draft = build(s, x.facts), duo = S.isDuo(draft), want = ['basic.title', 'basic.summary', 'basic.theme', 'basic.tags', 'basic.keywords', 'world.background', 'world.rules', 'story.player_a', 'story.player_b', 'story.goal', 'story.opening', 'story.stages', 'story.endings', 'ai.pov', 'ai.style', 'ai.pace', 'ai.detail'].filter(p => !x.facts[p] && !x.guesses[p] && (duo || !I.defOf(p).duo) && !(p === 'world.background' && s.canon));
          if (want.length) { await mustAI(); Object.assign(x.guesses, await I.suggest(model, draft, want, '這是訪談後的整理。')); } x.status = 'review'; await store.batch([saveSession(x)]); return viewInterview(sid);
        });
      },
      /* 逐項確認後寫入各模組。d.items：[{ path, value? }] 只有列在裡面的才會寫入 */
      async applyInterview(u, sid, d) {
        const { s, x } = await session(u, sid), items = Array.isArray(d && d.items) ? d.items : [], rows = {}, ops = [], chars = {};
        items.forEach(it => {
          const p = String((it && it.path) || ''), def = I.defOf(p), src = x.facts[p] || x.guesses[p]; if (!def || (!src && it.value == null)) return; const v = S.clean(def, it.value == null ? src.value : it.value); if (S.isEmpty(v)) return;
          const { m, name, k } = I.split(p), same = src && JSON.stringify(v) === JSON.stringify(src.value), source = !same ? 'user' : x.facts[p] ? src.source === 'ai_accepted' ? 'ai_accepted' : src.source === 'user' ? 'user' : 'interview' : 'ai_accepted';
          if (m === 'characters') { (chars[name] = chars[name] || {})[k] = v; return; } (rows[m] = rows[m] || {})[k] = v; ops.push(mark(sid, m, k, source, same ? src.quote : ''));
        });
        for (const m of Object.keys(rows)) ops.push(put(S.MODULES[m].table, { ...(await store.get(S.MODULES[m].table, sid)), ...rows[m], ...(m === 'basic' ? { updated_at: now() } : {}) }));
        let pos = Date.now(), room = S.MODULES.characters.limit - s.characters.length; for (const [name, c] of Object.entries(chars)) { const old = s.characters.find(o => o.name === name), row = old && await store.get('script_characters', old.id); if (row) ops.push(put('script_characters', { ...row, ...c })); else if (room-- > 0) ops.push(put('script_characters', { id: id('ch', 8), script_id: sid, pos: pos++, ...S.blank('characters'), name, ...c })); }
        x.status = 'applied'; ops.push(saveSession(x)); await store.batch(ops); return full(sid);
      },

      /* 正式生成。成功才會定稿；失敗時草稿不變。本次不處理扣點 */
      async generate(u, sid) {
        const s = await editing(u, sid), miss = S.missing(s); if (miss.length) no('還缺少：' + [...new Set(miss.map(x => x.label))].join('、')); const names = s.characters.map(c => c.name); if (new Set(names).size !== names.length) no('有同名的角色，請先改名'); const wrong = s.tracks.map(t => TR.problem(t, s.tracks)).find(Boolean); if (wrong) no('追蹤項目：' + wrong); await mustAI();
        return lock('gen:' + sid, async () => { const bp = await T.blueprint(model, s, I.outline(s)), r = await model.ready(); await editing(u, sid); await store.batch([put('script_blueprints', { id: sid, script_id: sid, ...bp, provider: r.provider, created_at: now() }), put('scripts', { ...(await store.get('scripts', sid)), status: 'generated', updated_at: now() })]); return full(sid); });
      },
      /* 生成後不能直接修改：複製一份設定成為新草稿，原作品不變 */
      async revise(u, sid) {
        const s = await own(u, sid); if (s.status !== 'generated') no('這部劇本還是草稿，可以直接修改'); const nid = id('sc'), at = now(), ops = [put('scripts', { ...(await store.get('scripts', sid)), id: nid, status: 'editing', source_id: sid, created_at: at, updated_at: at })];
        for (const m of MULTI.filter(m => m !== 'basic')) { const r = await store.get(S.MODULES[m].table, sid); ops.push(put(S.MODULES[m].table, { ...r, id: nid, script_id: nid, ...(m === 'license' ? { publication: 'private' } : {}) })); }
        (await store.find('script_characters', { script_id: sid })).forEach(c => ops.push(put('script_characters', { ...c, id: id('ch', 8), script_id: nid }))); (await store.find('script_confirmations', { script_id: sid })).forEach(c => ops.push(put('script_confirmations', { ...c, id: `${nid}:${c.module}:${c.field}`, script_id: nid })));
        s.tracks.forEach(x => ops.push(put('state_definitions', { ...x, id: id('sd', 8), script_id: nid }))); s.infos.forEach(x => ops.push(put('script_information', { ...x, id: id('si', 8), script_id: nid })));
        await store.batch(ops); return full(nid);
      },
      /* 給玩家看的介紹。不含秘密、隱藏內容與結局條件 */
      async publicView(u, sid) {
        const s = await load(sid); if (s.status !== 'generated' || (s.owner_id !== u && s.license.publication !== 'public')) no('這部劇本沒有公開', 403); return { ...describe(s, await store.get('script_blueprints', sid)), stats: await stats(sid) };
      },

      /* 這位使用者參與的所有故事，不分劇本 */
      async myStories(u) {
        const out = []; for (const p of await store.find('story_players', { user_id: u })) { if (out.some(o => o.id === p.story_id)) continue; const st = await store.get('stories', p.story_id); if (!st || !st.round) continue; const mate = (await store.find('story_players', { story_id: st.id })).find(x => x.seat !== p.seat), e = (await store.get('story_states', st.id)).ending_state;
          out.push({ id: st.id, script_id: st.script_id, title: st.title, mode: st.mode, status: st.status, round: st.round, end: e.reached ? e.name : '', mate: st.mode === 'duo' && mate ? mate.name : '', room_id: st.room_id || null, updated_at: st.updated_at }); }
        return out.sort((a, b) => a.updated_at < b.updated_at ? 1 : -1);
      },
      async stories(u, sid) { const out = []; for (const p of await store.find('story_players', { user_id: u })) { const st = await store.get('stories', p.story_id); if (st && st.script_id === sid && !out.some(o => o.id === st.id)) out.push({ id: st.id, status: st.status, round: st.round, mode: st.mode, link: st.link, updated_at: st.updated_at }); } return { items: out.sort((a, b) => a.updated_at < b.updated_at ? 1 : -1), stats: await stats(sid) }; },
      /* d：{ link: 'local'｜'online', name, room_id }。雙人 local 是同一台裝置輪流選擇；online 需要伺服器。
         room_id 是聊天室：故事暫存在那裡，只有聊天室裡的對方能加入 */
      async startStory(u, sid, d) {
        const s = await load(sid); if (s.status !== 'generated') no('正式生成之後才能遊玩'); if (s.owner_id !== u && s.license.publication !== 'public') no('你沒有這部劇本的體驗授權', 403); const duo = S.isDuo(s), online = duo && d && d.link === 'online'; if (online && !opt.online) no('雙人連線需要接上伺服器');
        const room = d && d.room_id ? String(d.room_id) : null; if (room) { if (!online) no('聊天室裡的故事要用連線方式一起玩'); await mustRoom(u, room); } await mustAI();
        const stid = id('st'), at = now(), name = nameOf(d && d.name, '第一位玩家');
        const st = { id: stid, script_id: sid, title: s.basic.title, owner_id: u, mode: duo ? 'duo' : 'solo', decision: duo ? s.interaction.decision : '', decider: duo ? s.interaction.decider : 'A', link: online ? 'online' : 'local', join_code: online ? id('', 8).toUpperCase() : '', status: 'playing', phase: online ? 'waiting' : 'settling', round: 0, ended_by: '', created_at: at, updated_at: at, room_id: room }, seat = (x, uid, nm) => put('story_players', { id: stid + ':' + x, story_id: stid, seat: x, user_id: uid, name: nm, wants_end: 0 });
        await store.batch([put('stories', st), put('story_states', { id: stid, story_id: stid, ...T.init(s), updated_at: at }), ...TR.toOps(stid, TR.init(s, s.tracks, s.infos), null, at, s.tracks), seat('A', u, name), ...(duo && !online ? [seat('B', u, nameOf(d && d.name_b, '第二位玩家'))] : [])]); return viewStory(u, stid);
      },
      async join(u, d) {
        const code = S.text(d && d.code, 12).toUpperCase(), st = code && (await store.find('stories', { join_code: code }))[0]; if (!st || st.status !== 'playing') no('找不到這個邀請碼', 404); if (st.room_id) await mustRoom(u, st.room_id);
        return lock('join:' + st.id, async () => { const ps = await store.find('story_players', { story_id: st.id }); if (ps.some(p => p.user_id === u)) return viewStory(u, st.id); if (ps.length > 1) no('這個故事已經有兩位玩家了', 409); await store.batch([put('story_players', { id: st.id + ':B', story_id: st.id, seat: 'B', user_id: u, name: nameOf(d.name, '第二位玩家'), wants_end: 0 }), put('stories', { ...st, phase: 'settling', updated_at: now() })]); return viewStory(u, st.id); });
      },
      async story(u, stid) { return viewStory(u, stid); },
      /* d：{ seat?, index } 選 AI 的選項，或 { seat?, text } 自訂行動。指定玩家都選完才會進入結算 */
      async choose(u, stid, d) { return inTurn(stid, async () => {
        const { st, mine } = await openStory(u, stid); if (st.status !== 'playing' || st.phase !== 'choosing') no('現在不能選擇', 409); let { s, state, turn, need, chosen } = await roundOf(st); const seat = (d && d.seat) || mine.find(x => need.includes(x)) || mine[0]; if (!mine.includes(seat)) no('不能替另一位玩家選擇', 403);
        if (TN.out(s, state, seat)) no('這個角色已經死亡，不能再行動', 403); if (turn.solo && turn.solo !== seat) no('同伴正在自己繼續，按「回到故事」後從下一輪接上', 409); if (!need.includes(seat)) no('這部劇本由另一位玩家做決定', 403);
        if (d.round != null && +d.round !== st.round) no('這一輪已經結算了', 409); const key = `${stid}:${st.round}:${seat}`, was = await store.get('decision_log', key); if (was) no(was.kind === 'auto' ? 'AI 剛剛已經替你選擇了，下一輪就能接上' : '這一輪已經選好了', 409); const r = await store.get('story_rounds', `${stid}:${st.round}`), custom = S.text(d.text, T.LIMIT.choice), i = Number(d.index), text = custom || (Number.isInteger(i) ? T.sideOf(r, seat).choices[i] : ''); if (!text) no('請選一個行動');
        turn = TN.chose(turn, seat); chosen = chosen.concat(seat); const all = need.every(x => chosen.includes(x)); if (!all && !turn.clock) turn = TN.open(turn, { need, script: s, state, sec: secOf(st, s), now: now() });   // 停下來等人時，有人回來選了，重新開始倒數
        await store.batch([put('decision_log', { id: key, story_id: stid, round: st.round, seat, kind: custom ? 'custom' : 'ai', choice: custom ? -1 : i, text, at: now() }), put('stories', { ...st, turn, ...(all ? { phase: 'settling' } : {}), updated_at: now() })]); return viewStory(u, stid);
      }); },
      /* 倒數完了，由還在線上的人請伺服器往下走。沒有選的人由 AI 選最保守的行動；時間由伺服器判斷。d：{ round } */
      async timeout(u, stid, d) { return inTurn(stid, async () => {
        const { st } = await openStory(u, stid); if (st.status !== 'playing' || !timed(st) || st.phase !== 'choosing' || (d && d.round != null && +d.round !== st.round)) return viewStory(u, stid);
        const { turn, need, chosen } = await roundOf(st); if (!turn.clock) return viewStory(u, stid); if (!TN.due(turn, now())) no('時間還沒到', 409); const miss = need.filter(x => !chosen.includes(x));
        await store.batch([...await autoRows(st, miss), put('stories', { ...st, turn: TN.missed(turn, miss, !chosen.length && !turn.answer), phase: 'settling', updated_at: now() })]); return viewStory(u, stid);
      }); },
      /* 延長這一輪的時間，每人每輪一次。兩位玩家共用同一個期限 */
      async extend(u, stid, d) { return inTurn(stid, async () => {
        const { st, mine } = await openStory(u, stid), { turn, chosen } = await roundOf(st), seat = mine[0]; if (st.status !== 'playing' || st.phase !== 'choosing' || !turn.clock || (d && d.round != null && +d.round !== st.round) || TN.due(turn, now())) no('這一輪已經結束', 409); if (chosen.includes(seat)) no('你已經選好了', 409); if (!TN.canExtend(turn, seat)) no('這一輪已經延長過了', 409);
        await store.batch([put('stories', { ...st, turn: TN.extend(turn, seat) })]); return viewStory(u, stid);
      }); },
      /* 同伴連續沒有回應時，在場的人怎麼決定。d：{ round, answer }，answer：ai、wait（第二輪），solo、end（第三輪起） */
      async answerAway(u, stid, d) { return inTurn(stid, async () => {
        const { st, mine } = await openStory(u, stid); if (st.status !== 'playing' || st.phase !== 'choosing' || (d && d.round != null && +d.round !== st.round)) return viewStory(u, stid); const { turn, need, chosen } = await roundOf(st), q = TN.ask(turn, need, chosen), a = d && d.answer;
        if (!q || !mine.includes(q.to)) no('同伴已經回來，或這一輪已經結束', 409); if (!TN.ANSWERS[q.kind].includes(a)) no('沒有這個選項'); if (now() < q.at) no('再等同伴一下', 409); const all = need.every(x => x === q.seat || chosen.includes(x)), save = (t, more, rows = []) => store.batch([...rows, put('stories', { ...st, turn: t, ...more, updated_at: now() })]);
        if (a === 'wait') await save({ ...turn, answer: 'wait' });
        else if (a === 'ai') await save({ ...TN.missed(turn, [q.seat]), answer: 'ai' }, all ? { phase: 'settling' } : {}, await autoRows(st, [q.seat]));
        else if (a === 'solo') await save(TN.goSolo(turn, q.to), chosen.includes(q.to) ? { phase: 'settling' } : {});
        else await save({ ...turn, answer: 'end' }, { status: 'completed', phase: 'ended', ended_by: 'away' });
        return viewStory(u, stid);
      }); },
      /* 離開的人回來了。同伴正在自己繼續時，下一輪接上；兩個人都離開而停下來時，從這一輪重新倒數 */
      async comeBack(u, stid) { return inTurn(stid, async () => {
        const { st, mine } = await openStory(u, stid); if (st.status !== 'playing') return viewStory(u, stid); const { s, state, turn, need } = await roundOf(st), seat = mine[0]; if (TN.out(s, state, seat)) no('這個角色已經死亡，不能再行動', 403);
        const t = turn.solo ? TN.comeBack(turn, seat) : st.phase === 'choosing' && TN.paused(turn, need) ? TN.open(TN.chose(turn, seat), { need, script: s, state, sec: secOf(st, s), now: now() }) : null; if (t) await store.batch([put('stories', { ...st, turn: t })]); return viewStory(u, stid);
      }); },
      /* 角色死亡、劇本又沒有復活環節：d.stay 是留在房間觀戰，否則是退出遊戲。位置都保留，別人不能取代，之後也能再回來看 */
      async fallen(u, stid, d) { return inTurn(stid, async () => {
        const { st, mine } = await openStory(u, stid), { s, state, turn } = await roundOf(st), seat = mine.find(x => TN.out(s, state, x)); if (!seat) no('你的角色還在故事裡'); await store.batch([put('stories', { ...st, turn: { ...turn, stay: { ...turn.stay, [seat]: !!(d && d.stay) } } })]); return viewStory(u, stid);
      }); },
      /* 進行結算並產生下一輪。失敗時停在 settling，玩家的選擇保留，可以再呼叫一次 */
      async advance(u, stid) { const { st } = await openStory(u, stid); if (st.phase === 'settling') await advanceStory(st); return viewStory(u, stid); },
      /* 玩家自己結束。連線的雙人故事要兩位都同意；d.cancel 收回。角色已經死亡、或離開而由同伴自己繼續的人，不需要他同意 */
      async end(u, stid, d) { return inTurn(stid, async () => {
        const { st, players, mine } = await openStory(u, stid); if (st.status !== 'playing') return viewStory(u, stid); const { s, state, turn } = await roundOf(st), free = x => TN.out(s, state, x) || !!turn.solo && turn.solo !== x, next = players.map(p => mine.includes(p.seat) ? { ...p, wants_end: d && d.cancel ? 0 : 1 } : p), ops = next.map(p => put('story_players', p));
        if (next.some(p => p.wants_end) && next.every(p => p.wants_end || free(p.seat))) ops.push(...await paired(st, 'player', turn), put('stories', { ...st, status: 'completed', phase: 'ended', ended_by: 'player', updated_at: now() })); await store.batch(ops); return viewStory(u, stid);
      }); }
    };
    /* 聊天室還開著、而且自己在裡面，才能在那裡開始或加入故事。由聊天室的模組檢查 */
    const mustRoom = async (u, room) => { if (!opt.room) no('這裡沒有聊天室'); await opt.room(u, room); };
    /* 通知外面這些故事已經刪除。筆記本由它自己的模組處理，這裡碰不到筆記 */
    const wiped = ids => opt.wiped && ids.length ? opt.wiped(ids) : null;
    const defRow = (sid, tid, d, source) => put('state_definitions', { id: tid, script_id: sid, pos: Date.now() + Math.random(), ...d, source, created_at: now() });
    /* 刪除一個故事的所有資料 */
    async function wipe(stid) { const ops = [del('stories', stid), del('story_states', stid), ...(opt.scenes ? [...await opt.scenes.wipe(stid), ...await opt.scenes.wipe(stid + ':B')] : []), ...(opt.music ? opt.music.wipe(stid) : [])]; for (const t of ['story_players', 'story_rounds', 'event_log', 'decision_log', 'story_track_values', 'state_history', 'story_information', 'story_information_permissions']) (await store.find(t, { story_id: stid })).forEach(r => ops.push(del(t, r.id))); return ops; }
    /* 給聊天室的模組呼叫，沒有網址 */
    const system = {
      /* 兩個人一起玩完幾場 */
      async together(a, b) { return a === b ? 0 : (await store.find('play_pairs', { pair_key: MT.pairKey(a, b) })).length; },
      /* 有人退出：進行中的故事停在目前的地方，內容留到聊天室關閉 */
      async stopRoom(room) { const l = await store.find('stories', { room_id: room, status: 'playing' }); if (l.length) await store.batch(l.map(st => put('stories', { ...st, status: 'completed', phase: 'ended', ended_by: 'left', updated_at: now() }))); return l.length; },
      /* 聊天室關閉：暫存在裡面的故事全部刪除。自己保存的副本在 story_records，不受影響 */
      async wipeRoom(room) { const l = await store.find('stories', { room_id: room }); for (const st of l) await store.batch(await wipe(st.id)); await wiped(l.map(st => st.id)); return l.length; }
    };
    /* 平均體驗輪數：只計算已經結束、至少玩過一輪的故事 */
    async function stats(sid) { const l = (await store.find('stories', { script_id: sid, status: 'completed' })).filter(x => x.round > 0 && !['left', 'away'].includes(x.ended_by)); return { finished: l.length, avg_rounds: l.length ? Math.round(l.reduce((a, b) => a + b.round, 0) / l.length * 10) / 10 : null }; }
    function canonOf(s) { return S.text([s.canon, `《${s.basic.title}》`, ...['era', 'geography', 'background', 'conflict', 'rules', 'limits'].filter(k => !S.isEmpty(s.world[k])).map(k => S.MODULES.world.fields[k].label + '：' + S.show(S.MODULES.world.fields[k], s.world[k]))].filter(Boolean).join('\n'), 1200); }
    /* 訪談中的設定暫時組成劇本，給 AI 整理時參考；不寫入資料庫 */
    function build(s, facts) { const o = JSON.parse(JSON.stringify(s)); Object.entries(facts).forEach(([p, f]) => { const { m, name, k } = I.split(p); if (m !== 'characters') o[m][k] = f.value; else { let c = o.characters.find(c => c.name === name); if (!c) { c = { ...S.blank('characters'), name }; o.characters.push(c); } c[k] = f.value; } }); return o; }
    /* 舊的劇本類型只在第一次使用時轉換，轉完才開始服務 */
    let ready = null; const init = () => ready || (ready = UP.scripts(store).then(() => UP.looks(store)).catch(e => { ready = null; throw e; })), after = o => Object.keys(o).forEach(k => { const f = o[k]; o[k] = async (...a) => { await init(); return f(...a); }; }); after(api); after(system);
    return { api, system, forUser: u => Object.fromEntries(Object.keys(api).map(k => [k, (...a) => api[k](u, ...a)])) };
  } };
});
