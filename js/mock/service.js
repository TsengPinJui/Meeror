/* =====================================================================
 * 鏡伴 Meeror｜模擬後端（MockApi）
 * ---------------------------------------------------------------------
 * 介面與 js/api.js 的 Http 版本完全相同。這裡用瀏覽器 localStorage
 * 假裝是資料庫，用計時器假裝是即時推播（對方選擇、觀戰投票、留言、回覆）。
 * 接上真實後端後可整個刪除。
 * ===================================================================== */
window.MockApi = (function () {
  const D = window.MOCK_DATA;
  const KEY = 'meeror.mockdb.v1';
  const clone = o => JSON.parse(JSON.stringify(o));
  const wait = (ms = 250) => new Promise(r => setTimeout(r, ms));
  const rnd = n => Math.floor(Math.random() * n);

  let db = null;
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!db) db = fresh();
  db.blocked = Array.isArray(db.blocked) ? db.blocked : [];
  db.reports = Array.isArray(db.reports) ? db.reports : [];
  (db.chats || []).forEach(c => {
    const initial = D.chats.find(x => x.id === c.id);
    if (!c.userId && initial && initial.userId) c.userId = initial.userId;
  });
  function fresh() {
    return { user: null, persona: Object.assign(clone(D.persona), { descPriv: 'public' }), ideal: clone(D.ideal), twin: clone(D.twin),
      interests: null, favs: ['s2'], acted: {}, chats: clone(D.chats), memories: [], blocked: [], reports: [] };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} }

  /* ---------- 簡易事件匯流排（模擬 WebSocket 推播） ---------- */
  const subs = {};
  const emit = (ch, data) => (subs[ch] || []).forEach(f => { try { f(data); } catch (e) { console.error(e); } });
  const timers = {};
  const later = (key, ms, fn) => { (timers[key] = timers[key] || []).push(setTimeout(fn, ms)); };
  const every = (key, ms, fn) => { (timers[key] = timers[key] || []).push(setInterval(fn, ms)); };
  const stop = key => { (timers[key] || []).forEach(t => { clearTimeout(t); clearInterval(t); }); delete timers[key]; };

  /* ---------- 配對演算法（模擬：必要條件雙向篩選 → 加分排序 → 推薦理由） ---------- */
  const goalOk = {
    '交朋友': ['交朋友', '都可以'], '曖昧探索': ['曖昧探索', '認真交往', '都可以'],
    '認真交往': ['認真交往', '長期關係', '曖昧探索', '都可以'], '長期關係': ['長期關係', '認真交往', '都可以'],
    '都可以': ['交朋友', '曖昧探索', '認真交往', '長期關係', '都可以']
  };
  function pval(id) { const f = db.persona.fields.find(x => x.id === id); return f ? f.value : ''; }
  function computeMatches() {
    const items = db.ideal.items, must = items.filter(i => i.tier === 'must'), nice = items.filter(i => i.tier === 'nice');
    const slack = Math.round((100 - db.ideal.strict) / 25);            // 條件彈性：放寬年齡 0–4 歲
    const myAge = +pval('age') || 26, myGender = pval('gender'), myCity = pval('city');
    const out = [], excluded = [];
    D.candidates.forEach(c => {
      const why = [];
      must.forEach(m => {
        if (m.id === 'gender' && m.value !== '不限' && c.gender !== m.value) why.push('性別偏好');
        if (m.id === 'age' && (c.age < m.value[0] - slack || c.age > m.value[1] + slack)) why.push('年齡範圍');
        if (m.id === 'city' && m.value !== '不限' && db.ideal.strict >= 40 && c.city !== m.value) why.push('居住地');
        if (m.id === 'goal' && !(goalOk[m.value] || []).includes(c.goal)) why.push('關係目標');
        if (m.kind === 'tag' && !c.tags.includes(m.label)) why.push(m.label);
      });
      // 雙向：也要符合對方的必要條件
      const w = c.wants, back = [];
      if (w.gender !== '不限' && w.gender !== myGender) back.push('性別');
      if (myAge < w.age[0] || myAge > w.age[1]) back.push('年齡');
      if (w.city !== '不限' && w.city !== myCity) back.push('居住地');
      if (why.length || back.length) { excluded.push({ id: c.id, mine: why, theirs: back }); return; }
      const hit = nice.filter(n => c.tags.includes(n.label));
      const niceMax = nice.reduce((s, n) => s + n.w, 0) || 1, niceSum = hit.reduce((s, n) => s + n.w, 0);
      const score = Math.min(97, Math.round(48 + 30 * niceSum / niceMax + c.base));
      const reasons = ['雙方必要條件相容：你符合對方設定的條件，對方也符合你的'];
      if (hit.length) reasons.push('符合你 ' + hit.length + ' 項加分條件：' + hit.slice(0, 3).map(h => h.label).join('、'));
      reasons.push('劇本偏好接近：都喜歡' + c.genres.join('、') + '題材，' + c.style);
      if (c.common.length) reasons.push('共同興趣：' + c.common.join('、'));
      out.push(Object.assign(clone(c), { score, reasons, hit: hit.map(h => h.label), acted: db.acted[c.id] || null }));
    });
    out.sort((a, b) => b.score - a.score);
    const blocked = db.blocked || [];
    for (let i = out.length - 1; i >= 0; i--) if (blocked.includes(out[i].id)) out.splice(i, 1);
    return { results: out, excludedCount: excluded.length };
  }

  /* ---------- 場景檢索（規格書 16.2） ---------- */
  function resolveScene(need) {
    let best = null, bestScore = 0;
    D.sceneLibrary.forEach(a => {
      let s = 0;
      if (a.category === need.category) s += 5;
      if (a.time_of_day === need.time_of_day) s += 2;
      if (need.weather && a.weather === need.weather) s += 1;
      if (a.mood === need.mood) s += 2;
      (need.genre_tags || []).forEach(g => { if (a.genre_tags.includes(g)) s += 1; });
      if (s > bestScore) { bestScore = s; best = a; }
    });
    if (best && bestScore >= 6) return { asset: clone(best), fallback: 'none', score: bestScore, source: 'library' };
    const g = (need.genre_tags || []).find(x => D.genreDefaults[x]);
    if (g) return { asset: clone(D.sceneLibrary.find(a => a.scene_asset_id === D.genreDefaults[g])), fallback: 'genre', score: bestScore, source: 'library' };
    return { asset: null, fallback: 'neutral', score: bestScore, source: 'library' };
  }

  /* ---------- 房間 ---------- */
  const rooms = {};
  function chatPreview(c) {
    const m = c.msgs[c.msgs.length - 1] || {};
    if (m.kind === 'invite') { const s = D.scripts.find(x => x.id === m.script); return (m.from ? m.from + '：' : '') + '分享了劇本《' + (s ? s.title : '') + '》'; }
    return (m.from ? m.from + '：' : '') + (m.t || '');
  }
  const sensitive = /見面|地址|住哪|電話|承諾|答應|交往|在一起|錢|借/;

  return {
    auth: {
      async login({ email }) { await wait(); db.user = db.user && db.user.email === email ? db.user : { name: email.split('@')[0] || '旅人', email }; save(); return { user: db.user, token: 'mock' }; },
      async signup({ name, email }) { await wait(); db = fresh(); db.user = { name: name || '旅人', email, isNew: true }; save(); return { user: db.user, token: 'mock' }; },
      async logout() { db.user = null; save(); },
      async me() { return db.user; }
    },
    persona: {
      async get() { return clone(db.persona); },
      async save(p) { db.persona = clone(p); save(); return clone(db.persona); },
      async generate() {
        await wait(300);
        const v = id => pval(id);
        const desc = `我住在${v('city') || '台灣'}，平常喜歡${v('interests') || '探索新事物'}。${v('mbti') ? '朋友說我很有 ' + v('mbti') + ' 的味道：' : ''}理性、好奇，也重視深度交流。比起熱鬧的場合，我更喜歡和少數人慢慢聊，一起把一段故事走完。`;
        return { desc, traits: db.persona.traits };
      },
      async importParse(text) { await wait(900); return clone(D.importResult); },   // 原始文字不保存
      async publicView() {
        await wait(150);
        const p = db.persona;
        return { fields: p.fields.filter(f => f.priv === 'public').map(f => ({ label: f.label, value: f.value, unit: f.unit })), desc: p.descPriv === 'public' ? p.desc : '', traits: p.traits };
      },
      async exportData() { return { persona: db.persona, ideal: db.ideal, twin: db.twin, interests: db.interests, exportedAt: new Date().toString() }; },
      async deleteMemory() { await wait(); return { ok: true }; },
      async deleteAll() { try { localStorage.removeItem(KEY); } catch (e) {} db = fresh(); return { ok: true }; }
    },
    ideal: { async get() { return clone(db.ideal); }, async save(d) { db.ideal = clone(d); save(); return computeMatches().results.length; } },
    twin: { async get() { return clone(db.twin); }, async save(d) { db.twin = clone(d); save(); return true; }, async log() { return clone(D.twinLog); } },
    interests: { async get() { return clone(db.interests); }, async save(d) { db.interests = clone(d); if (db.user) db.user.isNew = false; save(); return true; } },
    home: { async feed() { return clone(D.feed); }, async notifications() { return clone(D.notifications); }, async continueStories() { return clone(D.continueStories); } },
    match: {
      async list() { await wait(200); return computeMatches(); },
      async act(id, action) { db.acted[id] = action; save(); return { mutual: action === 'like' && id === 'u1' }; }
    },
    scripts: {
      async list() { return D.scripts.map(s => Object.assign(clone(s), { fav: db.favs.includes(s.id), coverAsset: clone(D.sceneLibrary.find(a => a.scene_asset_id === s.cover)) })); },
      async story(id) {
        if (D.stories[id]) return clone(D.stories[id]);
        const s = D.scripts.find(x => x.id === id), sc = D.sceneLibrary.find(a => a.scene_asset_id === s.cover);
        const need = { category: sc.category, time_of_day: sc.time_of_day, mood: sc.mood, genre_tags: s.genres };
        return { roles: { me: '旅人', partner: '同伴' }, partner: s.mode === '單人' ? null : '思妤', start: 'g1', trial: true,
          nodes: { g1: { scene: need, lines: [{ who: 'host', t: s.desc }, { who: 'host', t: '（試玩版）故事才剛開始，你們會怎麼做？' }], choices: [{ t: '大膽往前走', next: 'g2' }, { t: '先停下來觀察', next: 'g3' }] },
                   g2: { end: '勇敢的開場', scene: need, lines: [{ who: 'host', t: '你們選擇了前進，故事在這裡留下第一個印記。' }] },
                   g3: { end: '安靜的伏筆', scene: need, lines: [{ who: 'host', t: '你們發現了一個別人錯過的細節。' }] } },
          questions: ['你平常做決定比較快還是比較慢？', '下一次想一起玩什麼類型的故事？'] };
      },
      async fav(id, on) { db.favs = db.favs.filter(x => x !== id); if (on) db.favs.push(id); save(); return on; }
    },
    scenes: {
      async resolve(need) { await wait(120); return resolveScene(need); },
      url: asset => asset ? window.MOCK_SCENES.toUrl(asset.asset_uri) : ''
    },
    rooms: {
      async join(scriptId, as) {
        await wait(300);
        const s = D.scripts.find(x => x.id === scriptId), st = D.stories[scriptId];
        const id = 'r' + Date.now();
        const r = rooms[id] = { id, scriptId, type: s.room, as: as || 'player', spectators: s.spectators || 0,
          players: s.mode === '多人' ? (st ? st.players : []) : [] };
        if (r.type === 'public') {
          every(id, 2600, () => emit('room:' + id, { type: 'comment', text: D.spectatorComments[rnd(D.spectatorComments.length)], by: '觀眾' + (rnd(90) + 10) }));
          if (r.as === 'spectator') later(id, 9000, () => emit('room:' + id, { type: 'player-left', name: '阿哲', role: '助手' }));
        }
        return clone(r);
      },
      async sync(roomId, nodeId, n) {           // 進入新節點：伺服器開啟這一輪投票
        const r = rooms[roomId]; if (!r) return;
        r.node = nodeId; r.counts = Array.from({ length: n }, () => 5 + rnd(20)); r.open = true; r.myVote = null;
        stop(roomId + ':tally');
        if (r.type === 'public') every(roomId + ':tally', 900, () => {
          if (!r.open) return;
          r.counts[rnd(n)] += 1 + rnd(3); if (rnd(3) === 0) r.counts[0] += 1;
          emit('room:' + roomId, { type: 'tally', nodeId, counts: r.counts.slice(), total: r.counts.reduce((a, b) => a + b, 0) });
        });
        if (r.as === 'spectator') later(roomId + ':tally', 11000, () => {   // 觀戰者：由伺服器推播玩家的決定
          r.open = false; const c = r.counts, d = c.indexOf(Math.max(...c));
          emit('room:' + roomId, { type: 'decided', nodeId, decided: d, rule: '玩家已完成本回合決定' });
        });
      },
      async vote(roomId, nodeId, idx) {
        const r = rooms[roomId]; if (!r || !r.open || r.node !== nodeId) return { ok: false };
        if (r.myVote !== null) r.counts[r.myVote]--;                    // 截止前可改票
        r.myVote = idx; r.counts[idx]++;
        emit('room:' + roomId, { type: 'tally', nodeId, counts: r.counts.slice(), total: r.counts.reduce((a, b) => a + b, 0) });
        return { ok: true };
      },
      async choose(roomId, nodeId, idx, n) {
        await wait(1300);
        const r = rooms[roomId], st = D.stories[r.scriptId] || {};
        const pick = () => (Math.random() < .6 ? idx : rnd(n));
        let others, decided, rule;
        if (r.players.length) {                  // 多人：玩家多數決，平票時看觀戰投票
          others = r.players.filter(p => !p.left).map(p => ({ name: p.name, role: p.role, idx: pick() }));
          const tally = Array(n).fill(0); tally[idx]++; others.forEach(o => tally[o.idx]++);
          const max = Math.max(...tally), top = tally.map((v, i) => v === max ? i : -1).filter(i => i >= 0);
          if (top.length === 1) { decided = top[0]; rule = '玩家多數決'; }
          else { const c = r.counts || []; decided = top.sort((a, b) => (c[b] || 0) - (c[a] || 0))[0]; rule = '玩家平票，依觀戰投票較高者決定'; }
        } else if (st.partner || r.scriptId !== 's6') {
          const p = pick();
          others = [{ name: st.partner || '思妤', role: (st.roles || {}).partner || '同伴', idx: p }];
          r.turn = (r.turn || 0) + 1;
          decided = p === idx ? idx : (r.turn % 2 ? p : idx);
          rule = p === idx ? '你們意見一致' : '意見不同，本回合由' + (r.turn % 2 ? '對方' : '你') + '決定（雙人房輪流擁有決定權）';
        } else { others = []; decided = idx; rule = '單人劇本'; }
        r.open = false; stop(roomId + ':tally');
        return { others, decided, rule };
      },
      async requestTakeover(roomId, role) {
        later(roomId, 2500, () => emit('room:' + roomId, { type: 'takeover', status: 'approved', role }));
        const r = rooms[roomId]; if (r) r.players.forEach(p => { if (p.role === role) p.left = true; });
        return { status: 'queued', position: 1 };
      },
      async becomePlayer(roomId, role) { const r = rooms[roomId]; if (r) { r.as = 'player'; r.players = r.players.filter(p => p.role !== role); } return true; },
      async leave(roomId) { stop(roomId); stop(roomId + ':tally'); delete rooms[roomId]; },
      async saveMemory(roomId, summary) { db.memories.push(summary); save(); return true; }
    },
    chat: {
      async list() { return db.chats.filter(c => !(db.blocked || []).includes(c.userId)).map(c => ({ id: c.id, userId: c.userId, type: c.type, name: c.name, hue: c.hue, members: c.members, partner: c.partner, unread: c.unread, time: c.time, preview: chatPreview(c), mode: c.mode || 'watch' })); },
      async messages(id) { const c = db.chats.find(x => x.id === id); return c ? clone(c.msgs) : []; },
      async read(id) { const c = db.chats.find(x => x.id === id); if (c) { c.unread = 0; save(); } },
      async openWith(name, hue) {
        let c = db.chats.find(x => x.type === 'human' && x.name === name);
        if (!c) { c = { id: 'c' + Date.now(), type: 'human', name, hue: hue || 200, unread: 0, time: '剛剛', msgs: [] }; db.chats.unshift(c); save(); }
        return c.id;
      },
      async send(id, msg) {
        const c = db.chats.find(x => x.id === id); if (!c) return;
        const now = new Date(), hm = now.getHours() + ':' + String(now.getMinutes()).padStart(2, '0');
        const m = Object.assign({ me: true, time: hm }, msg);
        if (c.type === 'twin-pair') m.who = (c.mode === 'takeover') ? 'me' : 'note';
        c.msgs.push(m); c.time = '剛剛'; save();
        const push = (mm, ms) => later('chat' + id, ms, () => { c.msgs.push(mm); save(); emit('chat:' + id, { type: 'message', msg: mm }); });
        if (c.type === 'human' || c.type === 'group') {
          later('chat' + id, 500, () => emit('chat:' + id, { type: 'typing' }));
          push({ me: false, from: c.type === 'group' ? '思妤' : undefined, t: D.replies[rnd(D.replies.length)], time: hm }, 1600);
        } else if (c.type === 'twin-self') {
          push({ me: false, t: sensitive.test(msg.t || '') ? '這涉及個人承諾或私人資訊，我不會替你對外回答；需要時我會請你本人處理。' : D.twinSelfReplies[rnd(D.twinSelfReplies.length)], time: hm }, 1200);
        } else if (c.type === 'twin-pair') {
          if (c.mode === 'takeover') push({ who: 'partner-human', t: '收到，你本人來了！', time: hm }, 1500);
          else if (sensitive.test(msg.t || '')) push({ who: 'system', t: 'Twin 偵測到這涉及個人承諾或私人資訊，已停止代答，請你本人接管後再回覆。', time: hm }, 900);
          else push({ who: 'mine', t: '（依你的補充）' + '主人想讓你知道：' + msg.t, time: hm }, 1300);
        }
        return m;
      },
      async twinMode(id, mode) {
        const c = db.chats.find(x => x.id === id); if (!c) return;
        c.mode = mode; save(); stop('twin' + id);
        if (mode === 'watch' && c.script && c.script.length) {
          c.script.forEach((line, i) => later('twin' + id, 2200 * (i + 1), () => {
            if (c.mode !== 'watch') return;
            const mm = Object.assign({ time: '剛剛' }, line); c.msgs.push(mm); c.script.shift(); save(); emit('chat:' + id, { type: 'message', msg: mm });
          }));
        }
        return mode;
      }
    },
    safety: {
      async listBlocked() {
        await wait(100);
        return (db.blocked || []).map(userId => {
          const c = db.chats.find(x => x.userId === userId);
          const candidate = D.candidates.find(x => x.id === userId);
          return { userId, name: c ? c.name : candidate ? candidate.name : '已封鎖的使用者' };
        });
      },
      async block(userId) {
        await wait(120);
        db.blocked = db.blocked || [];
        if (!db.blocked.includes(userId)) db.blocked.push(userId);
        save();
        return { ok: true };
      },
      async unblock(userId) {
        await wait(120);
        db.blocked = (db.blocked || []).filter(id => id !== userId);
        save();
        return { ok: true };
      },
      async report(userId, reason, details) {
        await wait(180);
        db.reports = db.reports || [];
        db.reports.push({ userId, reason, details: String(details || '').slice(0, 1000), createdAt: new Date().toISOString() });
        save();
        return { ok: true, receipt: 'MR-' + Date.now().toString(36).toUpperCase() };
      }
    },
    realtime: {
      subscribe(ch, fn) { (subs[ch] = subs[ch] || []).push(fn); return () => { subs[ch] = (subs[ch] || []).filter(f => f !== fn); }; }
    }
  };
})();
