/* =====================================================================
 * 鏡伴 Meeror｜個人簡介、Persona、Twin、聊天與紀錄的伺服器
 * 權限在這裡檢查，不依賴畫面隱藏。每個方法的第一個參數都是已驗證的使用者。
 * system 裡的方法給伺服器自己的其他模組用，沒有網址：
 *   openRoom 由配對成功時呼叫，玩完劇本加朋友時第三個參數傳 'story'；openFlower 由送花時呼叫；twinContext 與 twinPost 由產生 Twin 回覆的程式呼叫；purge 與 organizeAll 由排程呼叫。
 * ===================================================================== */
const R = require('../js/engine/social.js'), { UserError } = require('../js/engine/service.js'), { ask } = require('../js/engine/llm.js'), PA = require('../js/engine/persona-ai.js'), IMP = require('../js/engine/import.js'), HINT = require('../js/engine/hints.js'), ST = require('../js/engine/stories.js'), MT = require('../js/engine/mates.js');
const no = (m, s) => { throw new UserError(m, s); }, now = () => new Date().toISOString(), put = (t, row) => ({ put: t, row });

const ROUTES = [
  ['GET', '/profile', 'profile'], ['PUT', '/profile/draft', 'saveDraft'], ['DELETE', '/profile/draft', 'dropDraft'], ['POST', '/profile/publish', 'publish'], ['POST', '/profile/compose', 'compose'], ['GET', '/users/:id/profile', 'cardOf'],
  ['GET', '/persona', 'persona'], ['PUT', '/persona', 'savePersona'], ['DELETE', '/persona/learned/:id', 'forget'], ['GET', '/persona/public-preview', 'personaPublic'], ['POST', '/persona/import/parse', 'importParse'],
  ['GET', '/hints', 'hints'], ['POST', '/hints', 'markHint'], ['PUT', '/hints', 'setHints'],
  ['GET', '/twin/settings', 'twin'], ['PUT', '/twin/settings', 'saveTwin'], ['GET', '/twin/log', 'twinLog'],
  ['GET', '/twin/memories', 'memories'], ['POST', '/twin/memories', 'addMemory'], ['DELETE', '/twin/memories/:id', 'removeMemory'], ['DELETE', '/twin/memory', 'clearMemory'],
  ['GET', '/chats', 'chats'], ['PUT', '/chats/twin-mode', 'modeAll'], ['GET', '/chats/:id/messages', 'messages'], ['POST', '/chats/:id/messages', 'send'], ['POST', '/chats/:id/read', 'read'], ['PUT', '/chats/:id/twin-mode', 'mode'], ['POST', '/chats/:id/leave', 'leave']
];

/* onLeave(room)、onClose(room)：有人退出、聊天室關閉時，讓故事的模組停下或刪除裡面的故事
 * onMatch(送花的人, 收花的人, room)：收花的人本人回應，視同配對成功，由配對服務記錄
 * together(a, b)：兩個人一起玩完幾場，由劇本的服務回答。沒有接上時一律是 0，卡片不會開放 */
function create({ store, model, together = async () => 0, clock = Date.now, zone = PA.ZONE, onLeave = async () => {}, onClose = async () => {}, onMatch = async () => {} }) {
  const at = () => new Date(clock()).toISOString(), wrap = f => async (...a) => { try { return await f(...a); } catch (e) { if (e.user && !(e instanceof UserError)) no(e.message); throw e; } };
  /* 同一間聊天室的寫入依序處理，避免模式剛改掉、舊的 Twin 回覆又寫進來 */
  const chains = new Map(), lock = (k, f) => { const p = (chains.get(k) || Promise.resolve()).then(f, f), q = p.catch(() => {}); chains.set(k, q); q.then(() => { if (chains.get(k) === q) chains.delete(k); }); return p; };
  const loadProfile = async u => await store.get('user_profiles', u) || Object.assign({ id: u }, R.blankProfile(''));
  async function loadPersona(u) {
    const [base, vals, perms, dig] = await Promise.all([store.get('personas', u), store.find('persona_fields', { user_id: u }), store.find('persona_field_permissions', { user_id: u }), store.get('persona_digests', u)]);
    const level = id => (perms.find(x => x.field === id) || {}).level, value = id => (vals.find(x => x.field === id) || {}).value || '';
    return { fields: R.PERSONA_FIELDS.map(d => Object.assign({}, d, { value: value(d.id), priv: level(d.id) || d.priv })), desc: base ? base.description : '', descPriv: base ? base.desc_priv : 'twin', traits: base ? base.traits : [], learned: dig ? dig.learned || [] : [], digest: { at: dig ? dig.at : null, day: dig ? dig.day : null } };
  }
  const loadTwin = async u => { const [t, a] = await Promise.all([store.get('twins', u), store.get('twin_authorizations', u)]); return R.cleanTwin(Object.assign({}, R.AUTH0, R.pick(t, R.TWIN_KEYS), R.pick(a, R.AUTH_KEYS))); };
  const seat = async (u, room) => { const r = await store.get('chat_rooms', room), l = r && !ST.isDue(r.closing_at, clock()) ? await store.find('chat_members', { room_id: room }) : [], me = l.find(x => x.user_id === u); if (!me) no('找不到這間聊天室', 404); return { room: r, me, mate: l.find(x => x.user_id !== u) || null }; };
  const alive = async (room, u) => { const min = R.cutoff(clock()); return (await store.find('chat_messages', { room_id: room })).filter(m => m.sent_at >= min && R.visibleTo(m, u)).sort((a, b) => a.sent_at < b.sent_at ? -1 : a.sent_at > b.sent_at ? 1 : 0); };
  /* 能不能看對方的個人卡片：在配對頁認識（有配對或送花開的聊天室）就可以，其他人要一起玩完幾場。回傳 null 是可以看，否則是 { left, need } */
  async function lockOf(u, id) { if (u === id) return null; const r = (await store.find('chat_rooms', { pair_key: MT.pairKey(u, id) }))[0]; return r && r.met !== 'story' && !ST.isDue(r.closing_at, clock()) ? null : MT.lock(await together(u, id)); }
  const log = (s, u, o) => put('twin_activity_logs', R.activity({ owner_id: u, room_id: s.room.id, partner_id: s.mate && s.mate.user_id, at: at(), ...o }));

  async function setMode(u, room, mode) {
    if (!R.MODES.includes(mode)) no('沒有這個模式'); const s = await seat(u, room); if (s.room.kind !== 'human') no('這個聊天室沒有 Twin 模式'); if (s.room.closing_at) no(R.CLOSING, 409); if (s.room.flower) no(R.FLOWER_TWIN, 409);
    const act = R.modeAction(s.me.mode, mode); await store.batch([put('chat_members', { ...s.me, mode })].concat(act ? [log(s, u, { mode, action: act })] : [])); return { mode };
  }
  const today = () => PA.dayOf(clock(), zone), saveHints = async (u, state) => { await store.batch([put('user_hints', { id: u, state, updated_at: at() })]); return state; };
  /* 沒有紀錄的人從註冊那天算起；已經和自己的 Twin 說過話的人不再提示 */
  async function loadHints(u) {
    const row = await store.get('user_hints', u), made = row ? null : store.users.since && store.users.since(u), s = HINT.clean(row ? row.state : HINT.fresh(made ? PA.dayOf(Date.parse(made), zone) : today()), today()); if (s.done.twin) return s;
    for (const x of await store.find('chat_members', { user_id: u })) { const r = await store.get('chat_rooms', x.room_id); if (r && r.kind === 'twin-self' && (await store.find('chat_messages', { room_id: r.id })).some(m => m.sender_id === u && !m.by_twin)) return saveHints(u, HINT.mark(s, 'twin', 'done', '', today())); } return s;
  }
  const api = {
    async profile(u) { const p = await loadProfile(u); const mine = await store.get('profile_drafts', u); return Object.assign(p, { draft: R.draftProfile(await loadPersona(u)), pending: mine ? mine.content : null }); },
    /* 卡片草稿另存一張表，profileOf 不讀它，所以別人和別人的 Twin 都拿不到。按公開才寫進 user_profiles */
    async saveDraft(u, d) { await store.batch([put('profile_drafts', { id: u, content: R.cleanProfile(d, true), updated_at: at() })]); return { ok: true }; },
    async dropDraft(u) { await store.batch([{ del: 'profile_drafts', id: u }]); return api.profile(u); },
    async publish(u) { const x = await store.get('profile_drafts', u); if (!x) no('沒有還沒公開的修改'); const p = Object.assign({ id: u }, R.publishable(x.content, await store.get('user_profiles', u)), { updated_at: at() }); await store.batch([put('user_profiles', p), { del: 'profile_drafts', id: u }]); return api.profile(u); },
    async saveProfile(u, d) { const p = Object.assign({ id: u }, R.cleanProfile(d, false, ((await store.get('user_profiles', u)) || {}).nickname), { updated_at: at() }); await store.batch([put('user_profiles', p)]); return api.profile(u); },
    /* 魔法棒：只回傳生成的卡片，由畫面存進草稿 */
    async compose(u, d) { return R.composeCard({ model, ask }, d, await loadPersona(u), await loadTwin(u)); },
    /* 看別人的個人卡片：先檢查場數，再給公開的內容 */
    async cardOf(u, id) { const p = await api.profileOf(u, id), lock = await lockOf(u, id); if (lock) throw Object.assign(new UserError(MT.say(R.shortName(p.nickname) || '對方', lock), 403), { lock }); return p; },
    /* 沒有網址，只給這個檔案用。只回傳公開的個人簡介。沒存過的人用公開的 Persona 欄位代擬，其他權限的欄位不會進到這裡 */
    async profileOf(u, id) { if (!store.users.has(id)) no('找不到這位使用者', 404); return R.publicProfile(id, await loadProfile(id), await loadPersona(id)); },

    persona: loadPersona,
    async savePersona(u, d) {
      const p = R.cleanPersona(d), t = at(), key = f => u + ':' + f.id;
      await store.batch([put('personas', { id: u, description: p.desc, desc_priv: p.descPriv, traits: p.traits, updated_at: t })].concat(p.fields.flatMap(f => [put('persona_fields', { id: key(f), user_id: u, field: f.id, value: f.value, updated_at: t }), put('persona_field_permissions', { id: key(f), user_id: u, field: f.id, level: f.priv, updated_at: t })])));
      return loadPersona(u);
    },
    async personaPublic(u) { const p = await loadPersona(u); return { fields: p.fields.filter(f => f.priv === 'public' && f.value).map(f => ({ label: f.label, value: f.value, unit: f.unit })), desc: p.descPriv === 'public' ? p.desc : '' }; },

    /* 讀其他 AI 的回答，只回傳整理好的項目，原文不保存；要留下哪些由本人勾選後另外存 */
    importParse: async (u, d) => IMP.parse(d && d.text),

    /* 小提示的紀錄。出現、關閉、做過都記在帳號上，換裝置也一樣 */
    hints: u => lock('hints:' + u, () => loadHints(u)),
    markHint: (u, d) => lock('hints:' + u, async () => saveHints(u, HINT.mark(await loadHints(u), d.id, d.event, d.spot, today()))),
    setHints: (u, d) => lock('hints:' + u, async () => saveHints(u, HINT.turn(await loadHints(u), !!d.on, today()))),

    /* 刪掉一則從聊天整理出來的內容 */
    async forget(u, id) { return lock('digest:' + u, async () => { const d = await store.get('persona_digests', u), l = d ? d.learned || [] : []; if (!l.some(x => x.id === id)) no('找不到這則內容', 404); await store.batch([put('persona_digests', { ...d, learned: l.filter(x => x.id !== id) })]); return loadPersona(u); }); },

    twin: loadTwin,
    async saveTwin(u, d) {
      const t = R.cleanTwin(d, await loadTwin(u)), when = at();
      await store.batch([put('twins', { id: u, ...R.pick(t, R.TWIN_KEYS), updated_at: when }), put('twin_authorizations', { id: u, ...R.pick(t, R.AUTH_KEYS), updated_at: when })]); return loadTwin(u);
    },
    /* 自己的 Twin 做過的事。回覆內容從聊天訊息讀，訊息到期後 content 是 null */
    async twinLog(u) {
      const min = R.cutoff(clock()), l = (await store.find('twin_activity_logs', { owner_id: u })).sort((a, b) => a.at < b.at ? 1 : -1);
      return Promise.all(l.map(async x => { const m = x.message_id && await store.get('chat_messages', x.message_id), ok = m && m.sent_at >= min, p = x.partner_id && await loadProfile(x.partner_id); return { ...x, partner: p ? R.shortName(p.nickname) : '', content: ok ? m.content.text || '' : null, expired: !!x.message_id && !ok }; }));
    },
    async memories(u) { return (await store.find('persona_memories', { user_id: u })).sort((a, b) => a.created_at < b.created_at ? 1 : -1); },
    async addMemory(u, d) {
      if ((await loadTwin(u)).memory === false) no('你沒有允許 Twin 保留長期記憶', 403);
      const content = R.cleanMemory(d.content), was = (await store.find('persona_memories', { user_id: u })).find(m => m.content === content); if (was) return was;
      const m = { id: R.id('pm'), user_id: u, content, source: 'user_confirmed', created_at: at() }; await store.batch([put('persona_memories', m)]); return m;
    },
    async removeMemory(u, id) { const m = await store.get('persona_memories', id); if (!m || m.user_id !== u) no('找不到這則記憶', 404); await store.batch([{ del: 'persona_memories', id }]); return { ok: true }; },
    async clearMemory(u) { return lock('digest:' + u, async () => { const d = await store.get('persona_digests', u); await store.batch((await store.find('persona_memories', { user_id: u })).map(m => ({ del: 'persona_memories', id: m.id })).concat(d ? [put('persona_digests', { ...d, learned: [] })] : [])); return { ok: true }; }); },

    async chats(u) {
      const auth = await loadTwin(u), l = (await Promise.all((await store.find('chat_members', { user_id: u })).map(async x => {
        const s = await seat(u, x.room_id).catch(e => { if (e.status === 404) return null; throw e; }); if (!s) return null;   // 剛到期、還沒清掉的聊天室
        const msgs = await alive(x.room_id, u), last = msgs[msgs.length - 1] || null, theirs = msgs.filter(m => s.mate && m.sender_id === s.mate.user_id), p = s.mate && await api.profileOf(u, s.mate.user_id), mateAuth = s.mate && await loadTwin(s.mate.user_id);
        return { id: x.room_id, type: s.room.kind, userId: s.mate ? s.mate.user_id : null, name: p ? p.nickname : '', avatar: p ? p.avatar : null, lock: s.mate ? await lockOf(u, s.mate.user_id) : null, mode: s.room.kind === 'human' ? R.effectiveMode(x.mode, auth) : undefined, partnerTwin: !!s.mate && ['watch', 'assist'].includes(R.effectiveMode(s.mate.mode, mateAuth)), flower: s.room.flower ? { by: s.room.flower.by === u ? 'me' : 'mate', sent: s.room.flower.sent } : null, last, last_at: last ? last.sent_at : s.room.created_at, closing_at: s.room.closing_at || null, left_by: s.room.left_by ? s.room.left_by === u ? 'me' : 'mate' : '', unread: theirs.filter(m => m.sent_at > (x.read_at || '')).length };
      }))).filter(Boolean);
      return l.sort((a, b) => (b.type === 'twin-self') - (a.type === 'twin-self') || (a.last_at < b.last_at ? 1 : -1));
    },
    async messages(u, room) { await seat(u, room); return alive(room, u); },
    /* sender_id、by_twin 與 AI 標示都由伺服器決定，送來的值不採用 */
    async send(u, room, d) {
      let giver = null; const sent = await lock(room, async () => {
        const s = await seat(u, room); if (s.room.closing_at) no(R.CLOSING, 409); const type = d.type || 'text', mode = s.room.kind === 'human' ? R.effectiveMode(s.me.mode, await loadTwin(u)) : '';
        if (!R.canSend(s.room.kind, mode, type)) no(R.whySend(s.room.kind, mode), 403);
        const f = s.room.flower, own = !!f && f.by === u, why = R.flowerWhy(f, own, type); if (why) no(why, 409);
        const m = R.message({ room_id: room, sender_id: u, type, content: R.cleanContent(type, d.content), sent_at: at(), visible_to: mode === 'assist' && type === 'text' ? u : null });
        await store.batch([put('chat_messages', m)].concat(f ? [put('chat_rooms', { ...s.room, flower: own ? { ...f, sent: (f.sent || 0) + 1 } : null })] : [])); if (f && !own) giver = f.by; return m;
      });
      if (giver) await onMatch(giver, u, room); return sent;   // 放在鎖外面，配對服務才能接著處理同一間聊天室
    },
    async read(u, room) { const s = await seat(u, room); await store.batch([put('chat_members', { ...s.me, read_at: at() })]); return { ok: true }; },
    /* 退出聊天室：從這一刻起 72 小時後關閉。已經在倒數時不會重新計時，另一方之後再退出也一樣 */
    async leave(u, room) {
      return lock(room, async () => {
        const s = await seat(u, room); if (s.room.kind !== 'human') no('這個聊天室不能退出'); if (s.room.closing_at) return { closing_at: s.room.closing_at };
        const closing_at = ST.closingAt(clock()); await store.batch([put('chat_rooms', { ...s.room, left_by: u, closing_at })]); await onLeave(room); return { closing_at };
      });
    },
    mode: (u, room, d) => lock(room, () => setMode(u, room, d.mode)),
    async modeAll(u, d) {
      const on = !!d.on; await api.saveTwin(u, { autoChat: on });
      for (const x of await store.find('chat_members', { user_id: u })) { const r = x.mode && await store.get('chat_rooms', x.room_id); if (r && !r.closing_at && !r.flower) await lock(x.room_id, () => setMode(u, x.room_id, on ? 'watch' : 'takeover')); } return { on };
    }
  };

  /* 關閉一間聊天室：聊天內容、成員與暫存的故事都刪除，之後不能再讀取。Twin 活動只剩時間與結果，和訊息到期時相同 */
  async function close(room) {
    await onClose(room); const [m, l] = await Promise.all([store.find('chat_messages', { room_id: room }), store.find('chat_members', { room_id: room })]);
    await store.batch(m.map(x => ({ del: 'chat_messages', id: x.id })).concat(l.map(x => ({ del: 'chat_members', id: x.id })), { del: 'chat_rooms', id: room }));
  }
  /* 兩個人只有一間聊天室。giver 是送花的人，沒有就是配對成功，met 是 story 時是玩完劇本加朋友。先玩劇本、後來配對成功的，改記成配對 */
  function pairRoom(a, b, giver, met = 'match') {
    const key = MT.pairKey(a, b); return lock('pair:' + key, async () => {
      const was = (await store.find('chat_rooms', { pair_key: key }))[0], self = a === b;
      if (was && !ST.isDue(was.closing_at, clock())) return lock(was.id, async () => { const r = await store.get('chat_rooms', was.id); if (!r) return was.id; const free = !!r.flower && r.flower.by !== giver, paired = r.met === 'story' && met === 'match'; if (free || paired) await store.batch([put('chat_rooms', { ...r, ...(free ? { flower: null } : {}), ...(paired ? { met } : {}) })]); return was.id; });
      if (was) await close(was.id); const id = R.id('c'), modes = await Promise.all([a, b].map(async u => !giver && (await loadTwin(u)).autoChat ? 'watch' : 'takeover'));
      await store.batch([put('chat_rooms', { id, kind: self ? 'twin-self' : 'human', pair_key: key, created_at: at(), met: self ? null : met, flower: giver ? { by: giver, at: at(), sent: 0 } : null })].concat((self ? [a] : [a, b]).map((u, i) => put('chat_members', { id: id + ':' + u, room_id: id, user_id: u, mode: self ? null : modes[i], read_at: '' })))); return id;
    });
  }
  const system = {
    member: async (u, room) => !!(await seat(u, room).catch(e => { if (e.status === 404) return null; throw e; })),
    /* 還能在這間聊天室開始或加入故事：在裡面，而且沒有人退出 */
    async canPlay(u, room) { const s = await seat(u, room); if (s.room.kind !== 'human') no('這個聊天室不能玩故事'); if (s.room.closing_at) no(R.CLOSING, 409); if (s.room.flower) no('對方回應送花後，才能一起玩故事', 409); return s; },
    /* 關閉期限已到的聊天室 */
    async closeDue() { const l = await store.due('chat_rooms', 'closing_at', at()); for (const r of l) await lock(r.id, () => close(r.id)); return l.length; },
    openRoom: (a, b, met) => pairRoom(a, b, null, met === 'story' ? 'story' : 'match'),
    /* a 送花給 b：開一間等待回應的聊天室。已經有聊天室時直接用原本的，則數不會重新計算；b 先送過花就是互相喜歡，直接解除限制 */
    async openFlower(a, b) { if (a === b) no('不能送花給自己'); return pairRoom(a, b, a); },
    /* 產生回覆前，只能從這裡拿資料。完全私人的欄位在這一步就已經拿掉 */
    async twinContext(u) { const [p, t, m] = await Promise.all([loadPersona(u), loadTwin(u), store.find('persona_memories', { user_id: u })]); return R.twinView(p, t, m); },
    /* Twin 送出訊息。模式、授權、話題與未公開資料都在寫入前檢查；被擋下時記錄原因，不保存被擋的內容 */
    async twinPost(u, room, text) {
      return lock(room, async () => {
        const s = await seat(u, room), [persona, auth, card, draft] = await Promise.all([loadPersona(u), loadTwin(u), store.get('user_profiles', u), store.get('profile_drafts', u)]), human = s.room.kind === 'human', mode = human ? R.effectiveMode(s.me.mode, auth) : 'watch'; if (s.room.closing_at) return { sent: false, reason: 'stopped' }; if (s.room.flower) return { sent: false, reason: 'flower' };
        if (human && mode !== 'watch' && mode !== 'assist') return { sent: false, reason: mode === 'takeover' ? 'takeover' : 'stopped' };
        const g = human ? R.guard(text, { persona, auth, hidden: R.hiddenBasics(card, draft && draft.content) }) : { ok: !R.stopped(auth), reason: 'stopped' };
        if (!g.ok) { if (human) await store.batch([log(s, u, { mode, action: 'blocked', stop_reason: g.reason })]); return { sent: false, reason: g.reason }; }
        const m = R.message({ room_id: room, sender_id: u, content: R.cleanContent('text', { text }), sent_at: at(), by_twin: true }); await store.batch([put('chat_messages', m)].concat(human ? [log(s, u, { mode, action: 'reply', message_id: m.id })] : [])); return { sent: true, message: m };
      });
    },
    /* 每日整理一個人。回傳 done｜none（沒有聊天）｜off（沒有允許）｜wait（今天已試過或沒有 AI） */
    async organize(u) {
      return lock('digest:' + u, async () => {
        const row = await store.get('persona_digests', u) || { id: u, learned: [], tries: 0 }, span = PA.pendingDays(row.day, clock(), zone); if (!span) return 'wait';
        /* 沒有允許時直接跳過這幾天，之後重新打開也不會回頭讀 */
        const skip = async why => { await store.batch([put('persona_digests', { ...row, day: span.to, tries: 0 })]); return why; }; if (!PA.allowed(await loadTwin(u))) return skip('off');
        const rows = [], min = R.cutoff(clock()); for (const x of await store.find('chat_members', { user_id: u })) rows.push(...(await store.find('chat_messages', { room_id: x.room_id })).filter(m => m.sent_at >= min));
        const words = PA.ownWords(rows, u, span, zone); if (!words.length) return skip('none');
        const tries = row.tried === span.to ? +row.tries || 0 : 0; if (tries >= PA.TRIES || !model || !(await model.ready()).ready) return 'wait';
        const persona = await loadPersona(u); let r;
        try { r = await PA.organize({ model, ask }, { persona, learned: row.learned || [], words, day: span.to, now: at() }); } catch (e) { await store.batch([put('persona_digests', { ...row, tried: span.to, tries: tries + 1 })]); throw e; }
        /* AI 處理期間本人可能改了權限、描述或刪了內容，寫入前重新讀一次 */
        if (!PA.allowed(await loadTwin(u))) return skip('off'); const base = await store.get('personas', u), same = !!base && base.description === persona.desc && base.desc_priv === persona.descPriv;
        await store.batch([put('persona_digests', { ...row, day: span.to, at: r.added ? at() : row.at, learned: r.learned, tries: 0 })].concat(same && r.desc !== persona.desc ? [put('personas', { ...base, description: r.desc, updated_at: at() })] : [])); return 'done';
      });
    },
    /* 所有人依序整理。一個人失敗不影響其他人 */
    async organizeAll() { let done = 0; for (const u of await store.users.all()) { try { if (await system.organize(u) === 'done') done++; } catch (e) { console.error('[每日整理]', e.message); } } return done; },
    /* 刪除超過 90 天的聊天訊息。Persona、AI 記憶、Twin 活動與劇本紀錄都不動 */
    async purge() { return store.removeBefore('chat_messages', 'sent_at', R.cutoff(clock())); }
  };
  Object.keys(api).forEach(k => { api[k] = wrap(api[k]); }); Object.keys(system).forEach(k => { system[k] = wrap(system[k]); });
  return { api, system };
}
module.exports = { ROUTES, create };
