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

  /* ---------- 理想型：每項條件的儲存格式 ---------- */
  const DEF = {}; D.idealSchema.conditions.forEach(d => { DEF[d.condition_id] = d; });
  const emptyCond = d => ({ condition_id: d.condition_id, category: d.category, condition_type: d.condition_type,
    selected_value: d.condition_type === 'multi' || d.condition_type === 'tags' ? [] : d.condition_type === 'range' ? null : '',
    min_value: null, max_value: null, preference_level: 'no_preference', is_public: false });
  /* 補齊定義裡有、但存檔沒有的條件，之後新增條件類型時舊資料不用改 */
  function fillIdeal(x) { return { version: 2, strict: x.strict == null ? 100 : x.strict, conditions: D.idealSchema.conditions.map(d => Object.assign(emptyCond(d), (x.conditions || []).find(c => c.condition_id === d.condition_id))) }; }
  function defaultIdeal() {
    return fillIdeal({ strict: D.ideal.strict, conditions: D.ideal.preset.map(([condition_id, preference_level, v, min_value = null, max_value = null]) => ({ condition_id, preference_level, selected_value: clone(v), min_value, max_value })) });
  }
  /* 舊版（items[]）轉成新版；對不上的條件併入補充說明，不丟資料 */
  function migrateIdeal(old) {
    if (old && old.version === 2) return fillIdeal(old);
    if (!old || !Array.isArray(old.items)) return defaultIdeal();
    const out = {}, rest = [], lv = i => i.tier === 'must' ? 'must_have' : 'nice_to_have';
    const put = (id, i, o) => { out[id] = Object.assign(out[id] || { condition_id: id }, { preference_level: lv(i), is_public: !!i.pub }, o); };
    const add = (id, i, v) => put(id, i, { selected_value: ((out[id] || {}).selected_value || []).concat(v) });
    old.items.forEach(i => {
      if (i.id === 'age' && Array.isArray(i.value)) put('age', i, { min_value: i.value[0], max_value: i.value[1] });
      else if (i.id === 'gender') put('gender', i, { selected_value: i.value });
      else if (i.id === 'city') { if (i.value && i.value !== '不限') add('city', i, i.value); }
      else if (i.id === 'goal') { if (i.value && i.value !== '都可以') add('goal', i, i.value); }
      else if (i.label === '不抽菸') add('habits', i, '不抽菸');
      else if (i.label === '喜歡旅行') add('interests', i, '旅行');
      else if (i.label === '愛運動') add('interests', i, '運動');
      else if (i.label === '自律上進') put('attitude', i, { selected_value: '積極上進' });
      else if (i.label === '幽默感') put('humor', i, { selected_value: '喜歡幽默' });
      else if (i.label === 'MBTI 直覺型（N）') add('mbti', i, DEF.mbti.options.filter(x => x[1] === 'N'));
      else rest.push(i.value || i.label);
    });
    if (rest.length) out.note = { condition_id: 'note', preference_level: 'nice_to_have', selected_value: rest.join('、') };
    return fillIdeal({ strict: old.strict, conditions: Object.values(out) });
  }

  let db = null;
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!db) db = fresh();
  db.blocked = Array.isArray(db.blocked) ? db.blocked : [];
  db.reports = Array.isArray(db.reports) ? db.reports : [];
  db.ideal = migrateIdeal(db.ideal);
  /* 喜歡／略過／配對：swipes 是我對別人的動作，likesIn 是別人對我的喜歡，matches 是互相喜歡 */
  db.swipes = db.swipes || []; db.saved = db.saved || []; db.likesIn = db.likesIn || clone(D.likesReceived); db.matches = db.matches || [];
  (db.chats || []).forEach(c => {
    const initial = D.chats.find(x => x.id === c.id);
    if (!c.userId && initial && initial.userId) c.userId = initial.userId;
  });
  function fresh() {
    return { user: null, persona: Object.assign(clone(D.persona), { descPriv: 'public' }), ideal: defaultIdeal(), twin: clone(D.twin),
      interests: null, favs: ['s2'], swipes: [], saved: [], likesIn: clone(D.likesReceived), matches: [], chats: clone(D.chats), memories: [], blocked: [], reports: [] };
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
  function pval(id) { const f = db.persona.fields.find(x => x.id === id); return f ? f.value : ''; }
  /* 只讀公開欄位；未公開或沒填一律回傳 undefined，後面會變成「未知」 */
  const theirs = (c, k) => { const v = c[k] == null ? c.traits[k] : c[k]; return (c.priv[k] && c.priv[k] !== 'public') || v == null || v === '' ? undefined : v; };
  const mine = id => { const f = db.persona.fields.find(x => x.id === id); return f && f.priv === 'public' && f.value ? f.value : undefined; };
  /* 條件結果：status 是 yes｜no｜unknown；unknown 再用 why 區分 missing（未提供）與 unclear（無法判斷） */
  const item = (id, label, ok, detail, more) => Object.assign({ id, label, status: ok === undefined ? 'unknown' : ok ? 'yes' : 'no', detail }, ok === undefined ? { why: 'missing' } : {}, more);

  /* 方向 A：對方是否符合我的條件。回傳陣列，因為標籤會拆成逐項；無偏好、沒設內容或選「不限」都回傳空陣列 */
  function checkMine(x, c, strict) {
    const d = DEF[x.condition_id], sel = x.selected_value, id = x.condition_id;
    if (!d || x.preference_level === 'no_preference') return [];
    const v = d.field && theirs(c, d.field);
    if (d.condition_type === 'range') {
      const a = x.min_value, b = x.max_value; if (a == null && b == null) return [];
      const lo = a == null ? -Infinity : a, hi = b == null ? Infinity : b, slack = Math.round(d.slack * (100 - strict) / 100), ok = v === undefined ? undefined : v >= lo && v <= hi;
      return [item(id, d.label, ok, v === undefined ? '' : `${id === 'distance' ? '相距' : '對方'} ${v} ${d.unit}，你設定 ${a}–${b} ${d.unit}`, { relaxed: ok === false && v >= lo - slack && v <= hi + slack })];
    }
    if (d.condition_type === 'text') return String(sel || '').trim() ? [item(id, d.label, undefined, '自由文字不會自動比對，可以在聊天時了解', { why: 'unclear' })] : [];
    if (d.condition_type === 'tags') {
      return (sel || []).map((t, i) => {
        const label = (d.prefix || '') + t;
        if (Array.isArray(v)) return item(id + ':' + i, label, v.includes(t) ? true : undefined, v.includes(t) ? '' : '對方的公開資料沒有提到', v.includes(t) ? {} : { why: 'unclear' });
        return item(id + ':' + i, label, v && Object.prototype.hasOwnProperty.call(v, t) ? v[t] : undefined, '');
      });
    }
    if (!sel || !sel.length || sel === d.any) return [];
    if (d.rank) return [item(id, d.label, v === undefined ? undefined : d.options.indexOf(v) >= d.options.indexOf(sel), v === undefined ? '' : `對方是${v}，你設定${sel}以上`)];
    const want = Array.isArray(sel) ? sel : [sel], has = v === undefined ? [] : [v].concat((d.covers || {})[v] || []);
    const ok = v === undefined ? undefined : want.some(w => has.includes(w));
    return [item(id, d.label, ok, v === undefined ? '' : `對方是「${v}」${ok ? '' : `，你設定${want.join('、')}`}`, { relaxed: ok === false && id === 'city' && strict < 40 })];
  }
  /* 方向 B：我是否符合對方的條件。只用我公開的資料；shown 為 false 的條件對方沒有公開，不回傳給畫面 */
  function checkTheirs(c) {
    const w = c.wants, age = mine('age'), g = mine('gender'), city = mine('city');
    const must = [
      item('gender', '性別', w.gender === '不限' ? true : g && g === w.gender, w.gender === '不限' ? '對方沒有限制' : ''),
      item('age', '年齡', age && (+age >= w.age[0] && +age <= w.age[1]), `對方設定 ${w.age[0]}–${w.age[1]} 歲`),
      item('city', '居住地', w.city === '不限' ? true : city && city === w.city, w.city === '不限' ? '對方沒有限制' : `對方設定${w.city}`)
    ].map(x => Object.assign(x, { shown: w.pub.includes(x.id) }));
    const nice = w.nice.map((n, i) => {
      const v = n.field && mine(n.field), hit = v && String(v).includes(n.has);
      if (v && !hit && n.field !== 'mbti') return item('w' + i, n.label, undefined, '你的公開資料沒有提到', { why: 'unclear' });
      return item('w' + i, n.label, v ? !!hit : undefined, '');
    });
    return { must, nice };
  }
  /* 回傳給畫面的人物資料：白名單組成，私人與僅 Twin 可用的欄位不會帶出去 */
  function profile(c, ideal = db.ideal) {
    const run = lv => ideal.conditions.filter(x => x.preference_level === lv).map(x => checkMine(x, c, ideal.strict));
    const must = run('must_have').flat(), groups = run('nice_to_have'), nice = groups.flat();
    const back = checkTheirs(c);
    // 未知的加分條件不列入分母，不會拉低分數。相容度不含「我符合對方」的結果，那個方向另外呈現
    // 每項加分條件權重相同；標籤條件以其中已知項目的符合比例計分
    let got = 0, all = 0; groups.forEach(g => { const k = g.filter(n => n.status !== 'unknown'); if (k.length) { all++; got += k.filter(n => n.status === 'yes').length / k.length; } });
    const f = c.fit, base = (f.persona + f.relation + f.interest) / 3;
    const score = Math.min(99, Math.round(all ? base * .6 + got / all * 40 : base));
    const swipe = db.swipes.find(x => x.to === c.id), pf = [['goal', '關係目標'], ['mbti', 'MBTI'], ['job', '職業']];
    const strip = l => l.filter(x => x.shown !== false).map(({ shown, ...x }) => x);
    return {
      card: {
        id: c.id, name: c.name, age: theirs(c, 'age'), gender: theirs(c, 'gender'), city: theirs(c, 'city'), job: theirs(c, 'job') || '', hue: c.hue, photo: c.photo, online: c.online, isNew: c.isNew,
        bio: c.bio, common: c.common.slice(), genres: c.genres.slice(), score,
        persona: { summary: c.persona.summary, traits: c.persona.traits.slice(), fields: pf.filter(([k]) => theirs(c, k)).map(([k, label]) => ({ label, value: c[k] })) },
        reasons: [`人格相容性 ${f.persona}、關係相容性 ${f.relation}、興趣相容性 ${f.interest}`, `劇本偏好：喜歡${c.genres.join('、')}題材，${c.style}`],
        conditions: { theyFitMe: { must, nice }, iFitThem: { must: strip(back.must), nice: strip(back.nice) } },
        action: swipe ? swipe.action : null, saved: db.saved.includes(c.id)
      },
      blockedByMust: must.concat(back.must).some(x => x.status === 'no' && !x.relaxed)
    };
  }
  const visible = c => !(db.blocked || []).includes(c.id);
  function computeMatches(ideal) {
    const all = D.candidates.filter(visible).map(c => profile(c, ideal)), ok = all.filter(x => !x.blockedByMust);   // 必要條件雙向硬篩選；未知不排除
    return { results: ok.map(x => x.card).sort((a, b) => b.score - a.score), excludedCount: all.length - ok.length };
  }
  function likedMe() {
    const ids = [...new Set(db.matches.map(m => m.userId).concat(db.likesIn.map(l => l.from)))];
    return ids.map(id => {
      const c = D.candidates.find(x => x.id === id); if (!c || !visible(c)) return null;
      const m = db.matches.find(x => x.userId === id), card = profile(c).card;
      if (!m && card.action === 'pass') return null;
      return { user: card, status: m ? 'matched' : 'pending', at: (m || db.likesIn.find(l => l.from === id)).at };
    }).filter(Boolean);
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
      async signup({ name, email }) { await wait(); db = fresh(); db.user = { name: name || '旅人', email, isNew: true }; db.onboarding = { persona: '', stories: '' }; save(); return { user: db.user, token: 'mock' }; },
      async oauth() { return { unavailable: true }; },        // 原型沒有串接第三方登入
      async forgot() { await wait(); return { ok: true }; },   // 不會寄信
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
    ideal: {
      async schema() { return clone(D.idealSchema); },
      async get() { return clone(db.ideal); },
      async save(d) { await wait(150); db.ideal = fillIdeal(clone(d)); save(); return clone(db.ideal); },
      async preview(d) { return { count: computeMatches(fillIdeal(clone(d))).results.length }; }   // 試算，不儲存
    },
    twin: { async get() { return clone(db.twin); }, async save(d) { db.twin = clone(d); save(); return true; }, async log() { return clone(D.twinLog); } },
    interests: { async get() { return clone(db.interests); }, async save(d) { db.interests = clone(d); if (db.user) db.user.isNew = false; save(); return true; } },
    onboarding: {
      /* 舊版本機資料沒有這筆紀錄：曾跳過故事喜好的人補上提醒，其餘不提醒 */
      async get() { return clone(db.onboarding || (db.interests && db.interests.skipped ? { persona: 'done', stories: 'skipped' } : null)); },
      async save(d) { db.onboarding = clone(d); save(); return true; }
    },
    home: { async feed() { return clone(D.feed); }, async notifications() { return clone(D.notifications); }, async continueStories() { return clone(D.continueStories); },
      async shortcuts() { return clone(db.shortcuts || null); }, async saveShortcuts(list) { db.shortcuts = clone(list); save(); return true; } },
    match: {
      async list() { await wait(200); return computeMatches(); },
      async likedMe() { await wait(120); return likedMe(); },
      /* action：like｜pass｜save。回傳 { status: liked｜matched｜passed｜saved｜unsaved, match? } */
      async act(id, action) {
        await wait(80);
        if (action === 'save') { const on = !db.saved.includes(id); db.saved = db.saved.filter(x => x !== id); if (on) db.saved.push(id); save(); return { status: on ? 'saved' : 'unsaved' }; }
        const at = new Date().toISOString();
        db.swipes = db.swipes.filter(x => x.to !== id); db.swipes.push({ to: id, action, at });
        let match = null;
        if (action === 'like' && db.likesIn.some(l => l.from === id)) { match = db.matches.find(m => m.userId === id); if (!match) { match = { id: 'm' + Date.now(), userId: id, at }; db.matches.push(match); } }
        save();
        return match ? { status: 'matched', match: clone(match) } : { status: action === 'like' ? 'liked' : 'passed' };
      },
      async resetPasses() { db.swipes = db.swipes.filter(x => x.action !== 'pass'); save(); return { ok: true }; }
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
        if (!c) { c = { id: 'c' + Date.now(), type: 'human', userId: (D.candidates.find(x => x.name === name) || {}).id, name, hue: hue || 200, unread: 0, time: '剛剛', msgs: [] }; db.chats.unshift(c); save(); }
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
