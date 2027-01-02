/* =====================================================================
 * 鏡伴 Meeror｜模擬後端（MockApi）
 * ---------------------------------------------------------------------
 * 介面與 js/api.js 的 Http 版本完全相同。這裡用瀏覽器 localStorage
 * 假裝是資料庫，用計時器假裝是即時推播（對方選擇、觀戰投票、留言、回覆）。
 * 接上真實後端後可整個刪除。
 * ===================================================================== */
window.MockApi = (function () {
  const D = window.MOCK_DATA, R = window.MeerorEngine.social, PA = window.MeerorEngine.personaAi, DAY = window.MeerorEngine.day, LIB = window.MeerorEngine.library, TH = window.MeerorEngine.themes, TS = window.MeerorEngine.taste, CV = window.MeerorEngine.covers, IMP = window.MeerorEngine.importer, HINT = window.MeerorEngine.hints, LK = window.MeerorEngine.looks;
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

  let db = null, had = true;
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!db) { db = fresh(); had = false; }
  db.blocked = Array.isArray(db.blocked) ? db.blocked : [];
  db.reports = Array.isArray(db.reports) ? db.reports : [];
  db.ideal = migrateIdeal(db.ideal);
  /* 喜歡／略過／配對：swipes 是我對別人的動作，likesIn 是別人對我的喜歡，matches 是互相喜歡 */
  db.swipes = db.swipes || []; delete db.saved; db.skipped = db.skipped || {}; db.likesIn = db.likesIn || clone(D.likesReceived); db.matches = db.matches || []; db.passesIn = db.passesIn || [];
  db.works = db.works || clone(D.works); db.links = db.links || []; db.takedowns = db.takedowns || [];
  db.progress = db.progress || sampleProgress();
  /* 進行中的故事改成以每一次遊玩為單位。舊資料以劇本為單位，每部只有一份 */
  Object.entries(db.progress).forEach(([k, p]) => { if (p.script) return; delete db.progress[k]; const id = p.session || 'ps-' + k; delete p.session; db.progress[id] = Object.assign(p, { script: k }); });
  db.ended = db.ended || {};   // 玩完、還沒有保存的故事
  db.rooms = db.rooms || [];
  /* 玩家上限改為 2 人：舊的多人作品改成雙人，原設定留在 legacy */
  db.works.forEach(w => { if (w.mode === '多人') { w.legacy = { mode: '多人' }; w.mode = '雙人'; if (w.story && !w.story.partner) w.story.partner = '思妤'; } });
  if (db.interests && db.interests.picks) db.interests.picks = db.interests.picks.filter(k => k !== '多人合作');
  /* 劇本類型改成主題與分類標籤（js/engine/themes.js）。示範作品照 data.js 的分類，自己做的依規則轉換；原本的類型留在 legacy。故事喜好只轉一次，v 是格式版本 */
  db.works.filter(w => !w.theme).forEach(w => { const d = D.works.find(x => x.id === w.id), { genres, themes, ...rest } = w; Object.keys(w).forEach(k => delete w[k]); Object.assign(w, rest, d ? { theme: d.theme, tags: clone(d.tags) } : TH.fromGenres(genres), { theme: d ? d.theme : TH.fromGenres(genres).theme || TH.OTHER,  keywords: themes || [], legacy: { ...rest.legacy, genres, themes } }); });
  if (db.interests && db.interests.picks && db.interests.v !== 2) Object.assign(db.interests, { picks: TH.upPicks(db.interests.picks), v: 2 });
  [db.profile, db.profileDraft].forEach(p => { if (p && Array.isArray(p.genres)) p.genres = TH.cleanLikes(p.genres); });
  (db.chats || []).forEach(c => (c.msgs || []).forEach((m, i) => { if (m.kind === 'invite' && !m.invite_id) { m.invite_id = 'iv-' + c.id + '-' + i; m.status = m.me || c.type === 'twin-pair' ? 'expired' : 'pending'; } }));
  db.views = db.views || {}; db.demoFavs = db.demoFavs || (db.favs.includes('s2') ? ['s2'] : []);
  db.sessions = db.sessions || []; db.reviews = db.reviews || []; db.helpful = db.helpful || []; db.reviewReports = db.reviewReports || [];
  /* 補上新版欄位：相處風格、Twin 的選項式個性（舊版是 0–100 數值） */
  db.persona.fields.forEach(f => { if (['age', 'height', 'weight'].includes(f.id) && /^\d+\.\d+$/.test(f.value)) f.value = String(Math.round(f.value)); });   // 舊資料的小數改成整數
  D.persona.fields.forEach((f, i) => { if (!db.persona.fields.some(x => x.id === f.id)) db.persona.fields.splice(i, 0, clone(f)); });
  if (!db.twin.style) {
    const lv = n => n == null ? 'mid' : n < 34 ? 'low' : n > 66 ? 'high' : 'mid', t = db.twin;
    t.style = { proactive: lv(t.proactive), share: lv(t.share), humor: lv(t.humor), emotion: lv(t.emotion), warmth: 'mid', privacy: 'low' };
    ['proactive', 'share', 'humor', 'emotion'].forEach(k => delete t[k]);
    if (t.autoChat == null) t.autoChat = true; if (t.contact == null) t.contact = false;
  }
  /* 個人聊天室統一成一種，每間都有 Twin 模式。舊資料：Twin 對話併入同一個人的聊天室；
     原本只有真人的聊天室維持本人回覆，不會突然改由 Twin 代聊 */
  (db.chats || []).filter(c => c.type === 'twin-pair').forEach(c => {
    const mode = c.mode || (db.twin.autoChat === false ? 'paused' : 'watch'), h = db.chats.find(x => x.type === 'human' && x.name === c.partner);
    if (h) { h.msgs = c.msgs.concat(h.msgs); h.script = c.script; h.mode = mode; h.unread = (h.unread || 0) + (c.unread || 0); db.chats = db.chats.filter(x => x !== c); }
    else Object.assign(c, { type: 'human', name: c.partner, userId: c.userId || (D.candidates.concat(D.players).find(p => p.name === c.partner) || {}).id, mode });
  });
  (db.chats || []).forEach(c => { if (c.type === 'human' && !c.mode) c.mode = 'takeover'; });
  /* 劇本最多 2 位玩家，舊的 4 人「劇本小隊」改稱劇迷群 */
  (db.chats || []).forEach(c => { if (c.name === '劇本小隊｜霧之記憶') { c.name = '劇迷群｜霧之記憶'; (c.msgs || []).forEach(x => { if (x.t === '我選 B 線看看！') x.t = '我也想看，開好叫我！'; }); } });
  (db.chats || []).forEach(c => {
    const initial = D.chats.find(x => x.id === c.id);
    if (!c.userId && initial && initial.userId) c.userId = initial.userId;
  });
  /* 舊版的聊天內容放在 chats[].msgs，搬到獨立的 messages（ChatMessage），並補上 Twin 活動 */
  db.messages = db.messages || []; db.activity = db.activity || []; db.aiMemories = db.aiMemories || [];
  db.chats.forEach(split); seedFlowers();
  db.twin = R.cleanTwin(db.twin); db.profile = db.profile || R.blankProfile((db.user || {}).name);
  /* 改版後的預設隱私比較嚴格。只收緊還停在舊預設的欄位，使用者自己調整過的不動 */
  if (had && db.privacy !== 2) {
    const old = { weight: 'twin', build: 'private', edu: 'twin', extra: 'twin' }, rank = l => R.LEVELS.indexOf(l);
    db.persona.fields.forEach(f => { const d = R.PERSONA_FIELDS.find(x => x.id === f.id); if (d && f.priv === (old[f.id] || 'public') && rank(d.priv) > rank(f.priv)) f.priv = d.priv; });
    if ((db.persona.descPriv || 'public') === 'public') db.persona.descPriv = 'twin';
  }
  db.privacy = 2; db.digest = db.digest || { day: PA.shift(PA.dayOf(Date.now()), -1), since: new Date().toISOString(), at: null, learned: [], tries: 0 }; purge(); save();
  function split(c) {
    if (!c.msgs) return;
    const now = new Date(), back = { '剛剛': 1, '15 分鐘前': 15, '1 小時前': 60, '2 小時前': 120, '昨天': 1440 }[c.time] || 1, list = c.msgs, mins = t => { const m = /^(\d+):(\d+)$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
    /* 舊資料只有「20:31」這樣的時間，沒有日期：最後一則以列表上的時間為準，往前保留間隔 */
    let at = +now - back * 6e4, next = null; const when = [];
    for (let i = list.length - 1; i >= 0; i--) { const m = list[i], t = mins(m.time); if (m.d) { when[i] = DAY.startOf(DAY.shift(DAY.dayOf(now), -m.d)) + t * 6e4 + i * 1e3; continue; } if (next != null) at -= Math.max(1, t == null ? 1 : Math.min(30, (next - t + 1440) % 1440)) * 6e4; next = t == null ? next : t; when[i] = at; }
    const mate = c.type === 'human' ? c.userId || 'name:' + c.name : null, rows = list.map((m, i) => {
      const { me, who, t, kind, from, time, d, stop, ...rest } = m, twin = who === 'mine' || who === 'theirs' || (c.type === 'twin-self' && !me), own = me || ['mine', 'me', 'note', 'system'].includes(who) || c.type === 'twin-self', pid = from && (D.candidates.concat(D.players).find(p => p.name === from) || {}).id;
      return R.message({ room_id: c.id, sender_id: own ? 'me' : c.type === 'group' ? pid || 'name:' + from : mate, type: who === 'system' ? 'system' : kind || 'text', content: kind ? rest : Object.assign({ text: t || '' }, rest.quick ? { quick: rest.quick } : {}), sent_at: new Date(when[i]).toISOString(), by_twin: twin && who !== 'system', visible_to: who === 'note' || who === 'system' ? 'me' : null });
    });
    rows.forEach((r, i) => { if (c.type === 'human' && (list[i].who === 'mine' || r.type === 'system')) db.activity.push(R.activity({ owner_id: 'me', room_id: c.id, partner_id: mate, message_id: list[i].who === 'mine' ? r.id : null, at: r.sent_at, mode: 'watch', action: list[i].who === 'mine' ? 'reply' : 'blocked', stop_reason: list[i].who === 'mine' ? null : list[i].stop || 'promise' })); });
    const theirs = rows.filter(r => r.sender_id !== 'me'), n = c.unread || 0; c.read_at = n ? new Date(+new Date((theirs[theirs.length - n] || rows[0] || { sent_at: now }).sent_at) - 1).toISOString() : now.toISOString();
    db.messages = db.messages.concat(rows); c.created_at = c.created_at || (rows[0] || {}).sent_at || now.toISOString(); delete c.msgs; delete c.time; delete c.unread;
  }
  /* 90 天以前的聊天訊息會刪除，圖片一起刪。Persona、AI 記憶、Twin 活動與劇本紀錄不受影響 */
  function purge() { const min = R.cutoff(), gone = db.messages.filter(m => m.sent_at < min); if (!gone.length) return 0; db.messages = db.messages.filter(m => m.sent_at >= min); const l = gone.filter(m => m.type === 'image').map(m => m.content.image); if (l.length) setTimeout(() => idb('readwrite', o => l.forEach(k => o.delete(k))).catch(() => {}), 0); return gone.length; }
  /* 未完成的故事：{ script, with, node, picks, log, tale }，tale 是 AI 接著寫需要的紀錄（js/mock/play.js） */
  function sampleProgress() { return window.MOCK_TALES.sample(); }
  /* 示範：送花給我的人先傳來的訊息。每個人只建立一次 */
  function seedFlowers() {
    db.likesIn.filter(l => l.kind === 'flower' && !l.seeded).forEach(l => {
      l.seeded = true; const p = D.candidates.find(c => c.id === l.from), msgs = (D.likesReceived.find(x => x.from === l.from) || {}).msgs || [];
      if (!p || db.matches.some(m => m.userId === p.id) || db.chats.some(c => c.type === 'human' && (c.userId === p.id || c.name === p.name))) return;
      const t = i => new Date(Date.now() - (40 - i) * 6e4).toISOString(), c = { id: 'fl-' + p.id, type: 'human', userId: p.id, name: p.name, hue: p.hue, mode: 'takeover', partnerTwin: false, created_at: t(0), read_at: '', script: [], flower: { by: 'mate', at: t(0), sent: msgs.length } };
      db.chats.push(c); msgs.forEach((text, i) => db.messages.push(R.message({ room_id: c.id, sender_id: p.id, content: { text }, sent_at: t(i + 1) })));
    });
  }
  function fresh() {
    return { user: null, privacy: 2, profile: R.blankProfile(''), messages: [], activity: [], aiMemories: [], digest: { day: PA.shift(PA.dayOf(Date.now()), -1), since: new Date().toISOString(), at: null, learned: [], tries: 0 }, persona: Object.assign(clone(D.persona), { descPriv: 'twin' }), ideal: defaultIdeal(), twin: clone(D.twin),
      works: clone(D.works), links: [], takedowns: [], progress: sampleProgress(), ended: {}, rooms: [], sessions: [], reviews: [], helpful: [], reviewReports: [],
      interests: null, favs: ['s2'], demoFavs: ['s2'], views: {}, swipes: [], deck: null, skipped: {}, likesIn: clone(D.likesReceived), passesIn: [], matches: [], chats: clone(D.chats), memories: [], blocked: [], reports: [] };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch (e) { return false; } }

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
  /* 卡片上只寫對方放在個人簡介裡的值。Persona 公開的資料可以用來比對，但不會因此被展示出來 */
  const shown = (c, k) => { const b = c.card.basics[k]; return !!(b && b.show && b.value); };
  /* 條件結果：status 是 yes｜no｜unknown；unknown 再用 why 區分 missing（未提供）與 unclear（無法判斷） */
  const item = (id, label, ok, detail, more) => Object.assign({ id, label, status: ok === undefined ? 'unknown' : ok ? 'yes' : 'no', detail }, ok === undefined ? { why: 'missing' } : {}, more);

  /* 選項條件的符合程度：依該維度的映射表判斷 core／ok／edge／out，多選取最高的一項；值未知回傳 undefined */
  function grade(id, want, v) {
    if (v === undefined) return undefined;
    const map = D.compat[id], rule = D.compat.rule; let best = { zone: 'out', degree: 0 };
    want.forEach(w => {
      const p = map ? map[w] || {} : { core: [w] }, zone = ['core', 'ok', 'edge'].find(z => (p[z] || []).includes(v));
      if (zone && rule[zone] > best.degree) best = { zone, degree: rule[zone] };
    });
    return best;
  }

  /* 方向 A：對方是否符合我的條件。回傳陣列，因為標籤會拆成逐項；無偏好、沒設內容或選「不限」都回傳空陣列 */
  /* 共同興趣：我公開的興趣和對方公開的興趣相同的有哪些。我的興趣是自由輸入，所以用包含與同義詞比對；任一方沒有公開就是 undefined */
  function sharedInterests(c) {
    const me = mine('interests'), l = theirs(c, 'interests'); if (!me || !Array.isArray(l) || !l.length) return undefined;
    const al = DEF.interests.aliases, words = String(me).split(/[、，,；;\n]/).map(x => x.trim().toLowerCase()).filter(Boolean);
    return l.filter(t => words.some(w => w.includes(t.toLowerCase()) || Object.keys(al).some(k => al[k] === t && w.includes(k))));
  }
  function checkMine(x, c, strict) {
    const d = DEF[x.condition_id], sel = x.selected_value, id = x.condition_id;
    if (!d || x.preference_level === 'no_preference') return [];
    let v = d.field && theirs(c, d.field); if (d.open && !shown(c, d.field)) v = undefined;   // open：只用對方公開的值，沒公開就是未知，不能從結果推出來
    if (d.condition_type === 'shared') { const l = sharedInterests(c); return [item(id, d.label, l && l.length > 0, l && l.length ? '你們都喜歡' + l.join('、') : l ? '目前沒有相同的興趣' : mine('interests') ? '' : '你還沒有公開自己的興趣', { shared: l || [] })]; }
    if (d.condition_type === 'range') {
      const a = x.min_value, b = x.max_value; if (a == null && b == null || R.rangeFull(d, a, b)) return [];
      const lo = a == null ? -Infinity : a, hi = b == null || d.over && b >= d.max ? Infinity : b, slack = Math.round(d.slack * (100 - strict) / 100), ok = v === undefined ? undefined : v >= lo && v <= hi;
      if (v !== undefined && id !== 'distance' && !shown(c, d.field)) return [item(id, d.label, ok, '對方沒有把這項放在個人簡介', { relaxed: ok === false && v >= lo - slack && v <= hi + slack })];
      return [item(id, d.label, ok, v === undefined ? '' : `${id === 'distance' ? '相距' : '對方'} ${v} ${d.unit}，你設定 ${R.rangeText(d, a, b)}`, { relaxed: ok === false && v >= lo - slack && v <= hi + slack })];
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
    if (d.rank) return [item(id, d.label, v === undefined ? undefined : d.options.indexOf(v) >= d.options.indexOf(sel), v === undefined ? '' : shown(c, d.field) ? `對方是${v}，你設定${sel}以上` : `你設定${sel}以上`)];
    const want = Array.isArray(sel) ? sel : [sel], g = grade(id, want, v), ok = g && g.zone !== 'out';
    return [item(id, d.label, ok, v === undefined ? '' : shown(c, d.field) ? `對方是「${v}」${g.zone === 'core' ? '' : `，你設定${want.join('、')}`}` : `你設定${want.join('、')}`, { zone: g && g.zone, degree: g && g.degree, relaxed: ok === false && id === 'city' && strict < 40 })];
  }
  /* 方向 B：我是否符合對方的條件。只用我公開的資料；shown 為 false 的條件對方沒有公開，不回傳給畫面 */
  function checkTheirs(c) {
    const w = c.wants, age = mine('age'), g = mine('gender'), city = mine('city');
    const must = [
      item('gender', '性別', w.gender === '不限' ? true : g && g === w.gender, w.gender === '不限' ? '對方沒有限制' : '', { any: w.gender === '不限' }),
      item('age', '年齡', age && (+age >= w.age[0] && +age <= w.age[1]), `對方設定 ${w.age[0]}–${w.age[1]} 歲`),
      item('city', '居住地', w.city === '不限' ? true : city && city === w.city, w.city === '不限' ? '對方沒有限制' : `對方設定${w.city}`, { any: w.city === '不限' })
    ].map(x => Object.assign(x, { shown: w.pub.includes(x.id) }));
    const nice = w.nice.map(n => {
      if (n.from) { const x = (db.profile.basics || {}).income || {}; return item(n.id, n.label, x.show && x.value ? +x.value >= n.from : undefined, ''); }   // 只看我公開在卡片上的年薪
      if (n.want) { const g = grade(n.field, [n.want], mine(n.field)); return item(n.id, n.label, g && g.zone !== 'out', '', { zone: g && g.zone, degree: g && g.degree }); }
      const v = n.field && mine(n.field), hit = v && String(v).includes(n.has);
      if (v && !hit && n.field !== 'mbti') return item(n.id, n.label, undefined, '你的公開資料沒有提到', { why: 'unclear' });
      return item(n.id, n.label, v ? !!hit : undefined, '');
    }).map((x, i) => Object.assign(x, { shown: w.nice[i].pub !== false }));
    return { must, nice };
  }
  /* 回傳給畫面的人物資料：白名單組成，私人與僅 Twin 可用的欄位不會帶出去 */
  /* 相容度的權重都是暫定值：必要條件一項抵兩項加分條件；雙方理想型佔 70%，雙方公開的個人簡介佔 30% */
  const WEIGHT = { must: 2, nice: 1, ideal: .7, bio: .3, bioOf: { interests: 3, topics: 2, tags: 1 } };
  /* 個人簡介比對：只讀兩張公開卡片，不讀 Persona。目前是關鍵字與標籤比對，沒有使用 AI 模型，看不懂語意相近但用字不同的內容。
     兩邊都有內容的項目才列入；喜歡的主題和標籤屬於劇本契合度，不列入 */
  const WORDS = (() => { const m = {}; ['interests', 'habits'].forEach(k => { const d = DEF[k]; (d.options || []).forEach(o => { m[o.toLowerCase()] = o; }); Object.entries(d.aliases || {}).forEach(([a, o]) => { m[a.toLowerCase()] = o; }); }); return Object.entries(m); })();
  const wordsIn = s => { const x = String(s || '').toLowerCase(); return [...new Set(WORDS.filter(([k]) => x.includes(k)).map(([, o]) => o))]; };
  const norm = l => [...new Set(l.flatMap(x => { const w = wordsIn(x); return w.length ? w : [String(x).trim().toLowerCase()]; }))];
  function bioMatch(a, b) {
    const text = p => wordsIn([p.bio, p.recent].concat(p.topics, p.extras.map(x => x.value)).join('\n')), got = { interests: [], topics: [], tags: [] }; let sum = 0, all = 0;
    const add = (k, x, y) => { if (!x.length || !y.length) return; got[k] = y.filter(v => x.includes(v)); all += WEIGHT.bioOf[k]; sum += WEIGHT.bioOf[k] * got[k].length / Math.min(x.length, y.length); };
    add('interests', norm(a.interests), norm(b.interests)); add('topics', text(a), text(b)); add('tags', norm(a.tags), norm(b.tags));
    return { score: all ? sum / all : null, got };
  }
  /* 一個方向的符合程度，0 到 1。每組是一項條件（標籤條件以其中已知項目的比例計分），邊界選項只拿部分分數；
     未知的不列入分母，全部未知就是 null */
  function degree(must, nice) {
    let got = 0, all = 0;
    [[must, WEIGHT.must], [nice, WEIGHT.nice]].forEach(([l, w]) => l.forEach(g => { const k = g.filter(n => n.status !== 'unknown' && !n.any); if (k.length) { all += w; got += w * k.reduce((a, n) => a + (n.status === 'yes' ? n.degree || 1 : 0), 0) / k.length; } }));
    return all ? got / all : null;
  }
  function profile(c, ideal = db.ideal) {
    const run = lv => ideal.conditions.filter(x => x.preference_level === lv).map(x => checkMine(x, c, ideal.strict));
    const gm = run('must_have'), gn = run('nice_to_have'), must = gm.flat(), nice = gn.flat(), back = checkTheirs(c), one = l => l.map(x => [x]);
    /* 兩個方向取幾何平均，只有單方面符合時分數會明顯較低。對方沒公開的條件也參與計算，但不會出現在任何回傳內容 */
    const a = degree(gm, gn), b = degree(one(back.must), one(back.nice)), both = a == null ? b : b == null ? a : Math.sqrt(a * b);
    const swipe = swipeOn(c.id), pub = clone(R.publicProfile(c.id, c.card)), show = k => (pub.basics.find(b => b.id === k) || {}).value;
    const bio = bioMatch(R.publicProfile('me', db.profile, db.persona), pub), parts = [[both, WEIGHT.ideal], [bio.score, WEIGHT.bio]].filter(x => x[0] != null);
    const score = parts.length ? Math.min(99, Math.round(100 * parts.reduce((s, x) => s + x[0] * x[1], 0) / parts.reduce((s, x) => s + x[1], 0))) : 0;   // 沒有資料的一邊不列入
    const strip = l => l.filter(x => x.shown === true).map(({ shown, any, ...x }) => x), open = { must: strip(back.must), nice: strip(back.nice) }, common = sharedInterests(c) || [];
    /* 推薦依據只寫實際算進去的項目。反方向只數對方公開的條件，不提有沒有未公開的 */
    const tally = (l, t) => l.length ? `${t} ${l.filter(x => x.status === 'yes').length}/${l.length}` : '';
    const line = (head, x) => { const l = x.must.concat(x.nice), u = l.filter(n => n.status === 'unknown').length; return l.length > u ? `${head}：${[tally(x.must, '必要條件'), tally(x.nice, '加分條件')].filter(Boolean).join('、')}${u ? `，其中 ${u} 項未知不列入計算` : ''}` : ''; };
    const reasons = [line('對方符合你的理想型', { must, nice }), line('你符合對方公開的理想型', { must: strip(back.must.filter(x => !x.any)), nice: open.nice }), bio.got.interests.length ? `個人簡介有相同的興趣：${bio.got.interests.join('、')}` : '', bio.got.topics.length ? `個人簡介的文字都提到：${bio.got.topics.join('、')}` : '', bio.got.tags.length ? `相同的個人標籤：${bio.got.tags.join('、')}` : ''].filter(Boolean);
    return {
      card: {
        id: c.id, name: pub.nickname, avatar: pub.avatar, age: show('age'), gender: show('gender'), city: show('city'), job: show('job') || '', hue: c.hue, photo: c.photo, online: c.online, isNew: c.isNew,
        bio: pub.bio, common, score, profile: pub,
        reasons,
        conditions: { theyFitMe: { must, nice }, iFitThem: open },
        action: swipe ? swipe.action : null, flower: !!(swipe && swipe.gift === 'flower'), room_id: swipe && swipe.gift === 'flower' && (flowerRoom(c.id, 'me') || {}).id || null
      },
      blockedByMust: must.concat(back.must).some(x => x.status === 'no' && !x.relaxed)
    };
  }
  const GONE = '已註銷的使用者', isGone = id => (db.gone || []).includes(id);
  /* 封鎖、檢舉或已註銷的人不會再出現在任何配對清單 */
  const visible = c => !c.deleted && !isGone(c.id) && !(db.blocked || []).includes(c.id) && !(db.reports || []).some(r => r.userId === c.id);
  /* 配對失敗：任一方按略過。滿 7 日可以再出現，再略過一次就從那時重新計時。喜歡後還沒有回應是等待中，不算失敗。
   * 對方略過我（passesIn）不回傳也不通知。我喜歡的人略過我時，7 日內畫面維持「已喜歡」，滿 7 日後那次喜歡失效，可以重新選擇 */
  const RETRY = 7 * 864e5, within = at => Date.now() - Date.parse(at) < RETRY, nowIso = () => new Date(Date.now()).toISOString();
  const lapsed = x => db.passesIn.some(p => p.from === x.to && !within(p.at) && Date.parse(x.at) < Date.parse(p.at) + RETRY);   // 滿 7 日後才按的喜歡是新的一次，不受影響
  function swipeOn(id) { const x = db.swipes.find(s => s.to === id); return x && (x.action === 'pass' ? within(x.at) : !lapsed(x)) ? x : null; }
  const isMatched = id => db.matches.some(m => m.userId === id), turnedDown = id => db.passesIn.some(x => x.from === id && within(x.at));
  const openCards = l => l.filter(c => !c.action && !isMatched(c.id) && !turnedDown(c.id));
  function computeMatches(ideal) {
    const all = D.candidates.filter(visible).map(c => profile(c, ideal)), ok = all.filter(x => !x.blockedByMust);   // 必要條件雙向硬篩選；未知不排除
    const loose = c => c.conditions.theyFitMe.must.some(x => x.relaxed) ? 1 : 0;   // 放寬條件後才出現的人排在完全符合的人後面
    return { results: ok.map(x => x.card).sort((a, b) => loose(a) - loose(b) || b.score - a.score), excludedCount: all.length - ok.length };
  }
  const DECK = 10, TOP = 3, deckSig = () => JSON.stringify([db.ideal.conditions, db.ideal.strict]);
  /* 精選對象：目前沒有配對失敗的相容度前 3 名，首頁與配對頁同一份。day 是日期，00:00 換日（js/engine/day.js）。
   * 略過一位就由下一名補上；當天喜歡或配對成功的人留到當天結束並標示。理想型改了就重選。
   * 對方今天才略過我時，當天的名單不變 */
  function topNow(day) {
    const l = computeMatches().results, d = db.daily || {}, same = d.day === day && d.sig === deckSig();
    const ids = (same ? d.ids : []).filter(id => l.some(c => c.id === id && c.action !== 'pass'));
    openCards(l).forEach(c => { if (ids.length < TOP && !ids.includes(c.id)) ids.push(c.id); });
    if (!same || ids.join() !== d.ids.join()) { db.daily = { day, sig: deckSig(), ids }; save(); }
    return { day, none: !ids.length, items: l.filter(c => ids.includes(c.id)).map(c => ({ user: c, status: isMatched(c.id) ? 'matched' : c.action === 'like' ? 'liked' : 'none' })) };
  }
  /* 推薦一次一組，最多 10 位，從第 4 名開始；其他人不到 10 位時，精選對象才會補在最後面。
   * 每天 00:00 依當時的相容度重新發一組；昨天已經選過的不受影響，只是不能再反悔。
   * 沒看完就換組的人記在 skipped，下次排到後面。done 是這一組選過的紀錄，依順序，反悔時從最後一筆往回退 */
  function dealable(l) {
    const now = DAY.today(), top = topNow(db.daily && db.daily.day > now ? db.daily.day : now).items.map(x => x.user.id), open = openCards(l), rest = open.filter(c => !top.includes(c.id));
    return rest.length < DECK ? rest.concat(open.filter(c => top.includes(c.id))) : rest;
  }
  function deal() {
    const n = c => db.skipped[c.id] || 0, l = dealable(computeMatches().results).map((c, i) => [c, i]).sort((a, b) => n(a[0]) - n(b[0]) || a[1] - b[1]);
    db.deck = { day: DAY.today(), sig: deckSig(), ids: l.slice(0, DECK).map(([c]) => c.id), done: [] }; save();
  }
  /* turn：讀取推薦時才換日。跨過 00:00 還在看同一組的人，反悔與刷新仍照原本那一組 */
  function deckNow(turn) {
    if (!db.deck || db.deck.sig !== deckSig() || (turn && db.deck.day !== DAY.today())) { db.skipped = {}; deal(); }   // 理想型條件改了，就依新的條件重新發一組
    let l, can, cards; const load = () => { l = computeMatches().results; can = dealable(l); const top = db.daily.ids; cards = db.deck.ids.map(id => l.find(c => c.id === id)).filter(c => c && !c.action && !isMatched(c.id) && (!top.includes(c.id) || can.some(x => x.id === c.id))); };
    load(); if (!cards.length && !db.deck.done.length && can.length) { deal(); load(); }
    const who = id => D.candidates.find(c => c.id === id); db.deck.done = db.deck.done.filter(x => who(x.id) && visible(who(x.id)));
    return { cards, done: db.deck.done.map(x => ({ user: profile(who(x.id)).card, action: x.action, flower: !!x.flower, status: isMatched(x.id) ? 'matched' : x.status, talked: ((flowerRoom(x.id, 'me') || {}).flower || {}).sent > 0 })), more: can.filter(c => !cards.some(x => x.id === c.id)).length, passed: db.swipes.filter(x => x.action === 'pass' && within(x.at)).length };
  }
  function likedMe() {
    const ids = [...new Set(db.matches.map(m => m.userId).concat(db.likesIn.map(l => l.from)))];
    return ids.map(id => {
      const c = D.candidates.find(x => x.id === id); if (!c || !visible(c)) return null;
      const m = db.matches.find(x => x.userId === id), card = profile(c).card;
      if (!m && db.swipes.some(s => s.to === id && s.action === 'pass')) return null;
      return { user: card, status: m ? 'matched' : 'pending', kind: (db.likesIn.find(l => l.from === id) || {}).kind || 'like', ...(r => r && !m ? { room_id: r.id, message: rowsOf(r).length ? chatPreview(r) : '' } : {})(flowerRoom(id, 'mate')), at: (m || db.likesIn.find(l => l.from === id)).at };
    }).filter(Boolean);
  }

  /* ---------- 作品、授權與譜系（規格書 24） ---------- */
  const LIC = ['no_derive', 'derive_private', 'derive_public'];
  /* 封面只收上傳的圖，或以前從素材庫選的；音樂只收素材庫的編號 */
  const coverIn = v => CV.keyOf(v) || D.sceneLibrary.some(x => x.scene_asset_id === v) ? v : '', musicIn = v => /^MU\d+$/.test(v || '') ? v : '', backdropIn = v => /^(SC|BG)\d+$/.test(v || '') ? v : '', lookIn = v => LK.get(v) ? v : '', scopeIn = v => v === 'open' ? 'open' : v === 'all' ? 'all' : '';
  const official = s => Object.assign({ creator_user_id: 'meeror', parent_script_id: null, origin_script_id: s.id, derivation_depth: 0, license_policy: 'derive_public', publication_status: 'public', share_permission: true }, s);
  const work = id => db.works.find(x => x.id === id) || (D.scripts.find(x => x.id === id) ? official(D.scripts.find(x => x.id === id)) : null);
  const allWorks = () => D.scripts.map(official).concat(db.works);
  const creatorName = id => id === 'me' ? '你' : id === 'meeror' ? '鏡伴編輯部' : isGone(id) ? '已註銷的作者' : (D.candidates.find(c => c.id === id) || {}).name || '已註銷的作者';
  /* 由直接父作品一路往上到原始作品 */
  function ancestors(w) { const l = []; let p = w && w.parent_script_id && work(w.parent_script_id); while (p && !l.includes(p)) { l.push(p); p = p.parent_script_id && work(p.parent_script_id); } return l; }
  /* 上游授權上限：沿譜系取最嚴格的一層，下游不能放寬 */
  function limits(w) {
    const up = ancestors(w), lic = Math.min(2, ...up.map(x => LIC.indexOf(x.license_policy)));
    return { license: LIC[lic], share: up.every(x => x.share_permission), publish: !up.length || lic === 2 };
  }
  /* 作品狀態與有效授權決定目前能做的事 */
  function rights(w) {
    const mine = w.creator_user_id === 'me', st = w.publication_status, lim = limits(w), bad = st === 'violation', open = st === 'public' || st === 'delisted';
    const lic = Math.min(LIC.indexOf(w.license_policy), LIC.indexOf(lim.license));
    return { read: open || mine || bad, play: !bad && (open || mine), derive: open && lic > 0, share: open && w.share_permission && lim.share, effective_license: LIC[lic], limits: lim };
  }
  const coverOf = w => clone(CV.asset(w, D.sceneLibrary));
  function present(w) {
    const p = w.parent_script_id && work(w.parent_script_id), o = work(w.origin_script_id);
    const brief = x => x && { id: x.id, title: x.title, creator: creatorName(x.creator_user_id) };
    const { answers, story, ...pub } = clone(w);
    return Object.assign(pub, { fav: db.favs.includes(w.id), coverAsset: coverOf(w), creator: creatorName(w.creator_user_id), mine: w.creator_user_id === 'me',
      derivation_type: w.parent_script_id ? 'derivative' : 'original', origin_creator_user_id: o ? o.creator_user_id : null, parent: brief(p) || null, origin: brief(o) || null, rights: rights(w), rounds: roundStats(w), published_at: bornAt(w), popular: popular(w) }, recommend(w));
  }
  /* 劇本庫「優先顯示」用的兩項資料（排序規則在 js/engine/library.js）。示範作品的數字寫在 data.js；舊版存檔裡的示範作品沒有這兩欄，從 data.js 補 */
  const demoOf = w => D.scripts.concat(D.works).find(x => x.id === w.id) || {};
  const bornAt = w => w.published_at || demoOf(w).published_at || (w.publication_status === 'draft' ? null : w.created_at || null);
  function popular(w) {
    const p = demoOf(w).popular || { plays: 0, favs: 0 }, at = [(db.played || {})[w.id]].concat(db.sessions.filter(x => x.script_id === w.id).map(x => x.started_at || x.completed_at));
    return { plays: p.plays + (at.some(t => LIB.recent(t)) ? 1 : 0), favs: p.favs + (db.favs.includes(w.id) && !db.demoFavs.includes(w.id) ? 1 : 0) };   // 本人也算一位
  }
  /* 平均體驗輪數：只算玩到結束、至少一輪的紀錄。示範評價的玩家沒有遊玩紀錄，用 js/mock/tales.js 的示範輪數代替；AI 劇本的紀錄在 js/engine */
  function roundStats(w) {
    if (w.engine === 'ai') return null; const n = db.sessions.filter(x => x.script_id === w.id && x.status === 'completed' && !['away', 'fallen'].includes(x.ended_by) && ((x.picks || []).length || x.rounds)).map(x => x.picks.length || x.rounds), t = taleOf(w.id);
    if (t && t.rounds) sampleReviews.filter(r => r.script_id === w.id).forEach(() => n.push(t.rounds));
    return { finished: n.length, avg_rounds: r1(mean(n)) };
  }
  /* ---------- 評價與推薦（規格書 28） ---------- */
  /* 本人在劇本庫的行為，每部一筆。預設收藏是示範資料，使用者自己按過收藏才算 */
  function scriptActs() {
    if (db.twin.scriptPersonal === false) return []; const view = Object.keys(db.views), fav = db.favs.filter(x => !db.demoFavs.includes(x)), play = Object.keys(db.played || {}).concat(db.sessions.map(x => x.script_id));
    return [...new Set(view.concat(fav, play))].map(work).filter(w => w && w.creator_user_id !== 'me').map(w => ({ likes: TH.tasteOf(w), view: view.includes(w.id), fav: fav.includes(w.id), play: play.includes(w.id) }));
  }
  const ASPECTS = ['worldbuilding', 'character', 'story', 'interaction'];
  const sampleReviews = D.reviews.map(([sid, uid, overall, a, text, helpful, day], i) => ({ review_id: 'sample' + i, script_id: sid, script_version_id: sid + '@1', user_id: uid, overall_rating: overall,
    ratings: Object.fromEntries(ASPECTS.map((k, n) => [k, a[n]])), comment_text: text, helpful, created_at: day + 'T12:00:00Z', updated_at: day + 'T12:00:00Z' }));
  const reviewsOf = id => db.reviews.filter(r => r.script_id === id).concat(sampleReviews.filter(r => r.script_id === id && !(db.blocked || []).includes(r.user_id)));
  const mean = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : null, r1 = n => n == null ? null : Math.round(n * 10) / 10;
  function summary(id) {
    const l = reviewsOf(id);
    return { average: r1(mean(l.map(r => r.overall_rating))), count: l.length, aspects: Object.fromEntries(ASPECTS.map(k => { const v = l.map(r => r.ratings[k]).filter(Boolean); return [k, { average: r1(mean(v)), count: v.length }]; })) };
  }
  /* 推薦＝原本依 Persona 與興趣算的契合度，加上作品品質訊號（評價少時往平均靠攏）與個人偏好訊號（自己的評價、遊玩、收藏）。權重為暫定。
   * 自己的低分只影響自己的推薦；關閉「依劇本行為個人化推薦」時不使用個人偏好訊號，滑過的劇本卡片也不算
   * 再加上故事喜好（js/engine/taste.js）：自己選的主題、標籤、人數、不想看到的，以及滑過的劇本。同一部只算一次：玩過或評過的看真的紀錄，不看滑卡；滑過的不再另外算收藏 */
  const heard = id => db.sessions.some(x => x.script_id === id && x.status === 'completed') || db.reviews.some(r => r.script_id === id);
  function taste() { const t = TS.clean(db.interests); if (db.twin.scriptPersonal === false) t.cards = []; return t; }
  function recommend(w) {
    const s = summary(w.id), quality = (((s.average || 4) * s.count + 4 * 5) / (s.count + 5) - 4) * 8, reasons = [];
    let personal = 0; const mind = taste(), L = TS.lean(mind, { find: work, heard });
    if (db.twin.scriptPersonal !== false) {
      const share = id => { const o = work(id); return o && o.id !== w.id && TH.tasteOf(o).some(g => TH.tasteOf(w).includes(g)); };
      const mine = db.reviews.filter(r => share(r.script_id)), own1 = db.reviews.find(r => r.script_id === w.id), liked = mean(mine.map(r => r.overall_rating - 3));
      if (liked != null) personal += liked * 3;
      if (own1) personal += (own1.overall_rating - 3) * 3;
      if (liked > 0) reasons.push('你喜歡過同類型的劇本');
      else if (db.sessions.some(x => x.status === 'completed' && share(x.script_id))) { personal += 2; reasons.push('你玩過同類型的劇本'); }
      else if (db.favs.some(id => !L.cards.has(id) && share(id))) { personal += 1; reasons.push('和你收藏的劇本相近'); }
    }
    if (!reasons.length && s.count >= 3 && s.average >= 4.5) reasons.push('玩家評價很高');
    const base = Math.max(30, Math.min(99, w.match + quality + personal)), r = TS.apply(w, base, L);
    return { match: r.match, fit: r.fit, base_match: base, hits: r.hits, avoid: r.avoid, card: r.card, match_reasons: r.reasons.concat(reasons), rating: { average: s.average, count: s.count } };
  }
  const need = (id, right) => { const w = work(id); if (!w) throw new Error('找不到作品'); if (right && !rights(w)[right]) throw new Error('目前的作品狀態或授權不允許這個操作'); return w; };
  const own = id => { const w = need(id); if (w.creator_user_id !== 'me') throw new Error('只有作者可以修改'); return w; };
  /* 只有公開且上游都允許公開的作品會進公開劇本庫 */
  const listed = w => w.publication_status === 'public' && limits(w).publish && !(db.blocked || []).includes(w.creator_user_id);
  const descendants = id => allWorks().filter(w => ancestors(w).some(a => a.id === id));

  /* 內建示範劇本與以前做的作品，都轉成 AI 劇本的設定，由 js/engine/story.js 逐輪寫出劇情。創作區生成的（engine 是 ai）設定在 studio，這裡沒有 */
  const taleOf = id => { const w = work(id); if (!w || w.engine === 'ai') return null; const p = w.parent_script_id && work(w.parent_script_id) ? taleOf(w.parent_script_id) : null; return window.MOCK_TALES.make(w, p && baseOf(p), D.sceneLibrary.find(x => x.scene_asset_id === CV.sceneOf(w)) || D.sceneLibrary[0]); };
  const baseOf = t => { const s = t.script; return { roles: [t.roles.me, t.roles.partner], mate: t.partner, players: [s.story.player_a, s.story.player_b], bond: s.story.bond, era: s.world.era, geo: s.world.geography, bg: s.world.background, rules: s.world.rules, chars: s.characters.map(c => [c.name, c.identity, c.personality, c.goal, c.secret]) }; };

  /* ---------- 房間 ---------- */
  /* 聊天圖片放在 IndexedDB，避免塞滿 localStorage；無法使用時只在這次開啟期間保留 */
  const pics = {};
  const idb = (mode, fn) => new Promise((ok, no) => {
    const r = indexedDB.open('meeror.images', 1); r.onupgradeneeded = () => r.result.createObjectStore('i'); r.onerror = () => no(r.error);
    r.onsuccess = () => { const t = r.result.transaction('i', mode), q = fn(t.objectStore('i')); t.oncomplete = () => { r.result.close(); ok(q.result); }; t.onerror = t.onabort = () => { r.result.close(); no(t.error); }; };
  });
  const picUrl = async id => { if (!pics[id]) { const b = await idb('readonly', o => o.get(id)).catch(() => null); if (b) pics[id] = URL.createObjectURL(b); } return pics[id] || ''; };
  const clearPics = () => { Object.keys(pics).forEach(k => { URL.revokeObjectURL(pics[k]); delete pics[k]; }); return idb('readwrite', o => o.clear()).catch(() => {}); };
  /* 體驗紀錄：接續進度時沿用原本那一次 */
  const openSession = (l, id) => { if (id && db.sessions.some(x => x.id === id)) { l.session = id; return; } const sid = l.room.script_id, w = work(sid); l.session = id || 'ps' + Date.now().toString(36) + rnd(1000); db.sessions.push({ id: l.session, script_id: sid, script_version_id: sid + '@' + (w.version || 1), status: 'playing', started_at: new Date().toISOString() }); save(); };
  /* 玩家自行結束或走到結局，都算完成這次體驗，取得評價資格 */
  const closeSession = (l, ended_by, story) => {
    const x = db.sessions.find(x => x.id === l.session); if (!x) return null;
    if (x.status !== 'completed') { x.status = 'completed'; x.ended_by = ended_by; x.end = (story || {}).end || ''; x.picks = (story || {}).picks || []; x.completed_at = new Date().toISOString(); save(); }
    return clone(x);
  };
  /* 聊天室裡的房間邀請：狀態為 pending｜accepted｜declined｜expired */
  const personId = n => (D.candidates.concat(D.players).find(p => p.name === n) || {}).id;
  /* Twin 代聊：旁觀與協作補充算開，真人接管與暫停算關。總設定由各聊天室推算，
     全部一致時記在 twin.autoChat，混合（自訂）時沿用上一次的全開或全關，決定新配對的預設 */
  const twinOn = c => c.mode === 'watch' || c.mode === 'assist', twinOff = () => !!(db.twin.paused || db.twin.revoked);
  /* 送花後先開的聊天室，c.flower 是 { by: me｜mate, at, sent }，配對成功就拿掉。收花的人略過後，這間聊天室在自己的列表隱藏，不告訴對方 */
  const flowerRoom = (id, by) => db.chats.find(c => c.userId === id && c.flower && c.flower.by === by);
  const flowerHidden = c => !!c.flower && c.flower.by === 'mate' && db.swipes.some(s => s.to === c.userId && s.action === 'pass');
  function sendFlower(p, renew) {
    let c = chatWith(p.id, p.name); const f = { by: 'me', at: nowIso(), sent: 0 };
    if (c) { if (c.flower && renew) { c.flower = f; save(); } return c; } if (!renew) return null;
    c = { id: 'c' + Date.now(), type: 'human', userId: p.id, name: p.name, hue: p.hue, mode: 'takeover', partnerTwin: false, created_at: f.at, read_at: f.at, script: [], flower: f }; db.chats.unshift(c); save(); return c;
  }
  /* 對方本人回應，視同配對成功 */
  function flowerMatch(c) {
    delete c.flower; if (!isMatched(c.userId)) db.matches.push({ id: 'm' + Date.now(), userId: c.userId, at: nowIso() }); save();
    emit('matches', { type: 'matched', user_id: c.userId, name: c.name, room_id: c.id });
  }
  /* 示範：在線上的人收到兩則訊息後會回應，其他人維持等待 */
  function flowerAnswer(c) {
    const p = D.candidates.find(x => x.id === c.userId); if (!p || !p.online || !c.flower || c.flower.by !== 'me' || c.closing_at || !visible(p) || turnedDown(p.id)) return;
    const row = addRow(c, { sender_id: p.id, content: { text: D.flowerReply } }); emit('chat:' + c.id, { type: 'message', msg: viewOf(c, row) }); flowerMatch(c);
  }
  function syncAuto() { const l = db.chats.filter(c => c.type === 'human' && !c.closing_at && !c.flower && !(db.blocked || []).includes(c.userId)); if (l.length && l.every(twinOn)) db.twin.autoChat = true; else if (l.length && !l.some(twinOn)) db.twin.autoChat = false; }
  /* 對方目前是 Twin 還是本人：看對方最後一則是誰發的，還沒有訊息時看建立時的設定 */
  const rowsOf = c => { const min = R.cutoff(); return db.messages.filter(m => m.room_id === c.id && m.sent_at >= min); }, mateId = c => c.userId || 'name:' + c.name;
  const partnerTwin = c => { if (c.type !== 'human') return false; const m = rowsOf(c).filter(x => x.sender_id !== 'me').pop(); return m ? m.by_twin : !!c.partnerTwin; };
  const nameOf = id => isGone(id) ? GONE : id.startsWith('name:') ? id.slice(5) : (D.candidates.concat(D.players).find(p => p.id === id) || {}).name || '使用者';
  const viewOf = (c, m) => R.view(clone(m), 'me', c.type, nameOf(m.sender_id));
  const withLearned = () => Object.assign(clone(db.persona), { learned: clone(db.digest.learned), digest: { at: db.digest.at, day: db.digest.day } }); let organizing = false;
  const addRow = (c, o) => { const m = R.message(Object.assign({ room_id: c.id }, o)); db.messages.push(m); save(); return m; };
  const note = (c, o) => { db.activity.push(R.activity({ owner_id: 'me', room_id: c.id, partner_id: mateId(c), mode: c.mode, ...o })); save(); };
  /* 我的 Twin 送出訊息：先檢查承諾、話題與未公開的 Persona，通過才寫入，並留下對應的活動紀錄。check 是要檢查的原文 */
  function twinSay(c, text, check) {
    const g = R.guard(check || text, { persona: withLearned(), auth: db.twin, hidden: R.hiddenBasics(db.profile, db.profileDraft) });
    if (!g.ok) { note(c, { action: 'blocked', stop_reason: g.reason }); return g.reason === 'stopped' ? null : addRow(c, { sender_id: 'me', type: 'system', content: { text: `Twin 已停止代答：${R.STOP[g.reason]}。請由你本人決定怎麼回覆。` }, visible_to: 'me' }); }
    const m = addRow(c, { sender_id: 'me', content: { text }, by_twin: true }); note(c, { action: 'reply', message_id: m.id }); return m;
  }
  const line = (c, l) => l.who === 'mine' ? twinSay(c, l.t) : addRow(c, { sender_id: mateId(c), content: { text: l.t }, by_twin: true });
  const setMode = (c, mode) => { const act = R.modeAction(c.mode, mode); c.mode = mode; if (act) note(c, { action: act }); };
  function startChat(name, hue, hello) {
    let c = db.chats.find(x => x.type === 'human' && x.name === name); if (c) return c;
    const on = db.twin.autoChat !== false && !twinOff(), l = clone(D.twinOpening).map(m => Object.assign(m, { t: m.t.replace('{name}', name) })); if (hello && l[0]) l[0].t = hello; const at = new Date().toISOString();
    c = { id: 'c' + Date.now(), type: 'human', userId: personId(name), name, hue: hue || 200, mode: db.twin.autoChat !== false ? 'watch' : 'takeover', partnerTwin: true, created_at: at, read_at: at, script: on ? l : [] };
    db.chats.unshift(c); if (on) line(c, l.shift()); save(); return c;
  }
  const inviteOf = id => { const m = db.messages.find(m => m.type === 'invite' && m.content.invite_id === id), chat = m && db.chats.find(c => c.id === m.room_id); return chat ? { chat, msg: m.content, userId: m.sender_id === 'me' ? chat.userId : m.sender_id } : null; };
  const chatInvite = {
    target: id => { const c = db.chats.find(x => x.id === id); if (c && c.closing_at) throw new Error(R.CLOSING); const why = c && R.flowerWhy(c.flower, (c.flower || {}).by === 'me', 'invite'); if (why) throw new Error(why); const userId = c && (c.type === 'group' ? personId('小米') : c.userId || personId(c.name)); if (!c || c.type.startsWith('twin') || !userId) throw new Error('不能邀請這個對象'); return { userId }; },
    send: (id, msg) => api.chat.send(id, msg), find: inviteOf,
    mark: (id, status, room_id) => { const x = inviteOf(id); if (!x) return; if (x.chat.closing_at && status === 'accepted') throw new Error(R.CLOSING); x.msg.status = status; if (room_id) x.msg.room_id = room_id; save(); emit('chat:' + x.chat.id, { type: 'invite', invite_id: id, status, room_id: x.msg.room_id }); }
  };
  const friends = window.MOCK_FRIENDS({ D, db: () => db, save, clone, wait, emit, later, visible, isMatched, chatWith: (id, name) => chatWith(id, name), startChat, publicProfile: R.publicProfile, hideProfiles: id => !!((work(id) || {}).match_limits || {}).hide_profiles });
  const play = window.MOCK_PLAY({ friends, D, db: () => db, save, clone, wait, rnd, emit, later, every, stop, work, rights, present, need: (id, right) => { const w = need(id, right); if (w.engine === 'ai') throw new Error('AI 劇本還不支援房間大廳與找玩伴，請從劇本頁開始'); return w; }, taleOf, openSession, closeSession, chatInvite, closingWith: (id, name) => { const c = chatWith(id, name); return !!c && !!c.closing_at; }, listed: w => listed(w) && w.engine !== 'ai', publicProfile: R.publicProfile, visibleUser: id => !isGone(id) && !(db.blocked || []).includes(id) });

  /* ---------- 聊天室是故事的暫存空間：退出後 72 小時關閉 ---------- */
  const T = window.MeerorEngine.stories, chatWith = (id, name) => db.chats.find(c => c.type === 'human' && (c.userId ? c.userId === id : c.name === name)), mateOf = p => p.mate_id || personId(p.with) || (p.with ? 'name:' + p.with : '');
  const storyRow = (id, p, playing) => { const w = work(p.script), c = p.with ? chatWith(mateOf(p), p.with) : null; return { id, kind: 'tree', script_id: p.script, title: w ? w.title : '已移除的劇本', mode: p.with ? 'duo' : 'solo', status: playing ? 'playing' : 'completed', round: p.picks.length, end: p.end || '', mate: p.with || '', room_id: c ? c.id : null, closing_at: c ? c.closing_at || null : null, updated_at: p.at }; };
  function shelfRows() { return Object.entries(db.progress).map(([id, p]) => storyRow(id, p, true)).concat(Object.entries(db.ended).map(([id, p]) => storyRow(id, p, false))).sort((a, b) => a.updated_at < b.updated_at ? 1 : -1); }
  function closeChat(c) {
    ['chat', 'twin'].forEach(k => stop(k + c.id));
    shelfRows().filter(x => x.room_id === c.id).forEach(x => {
      const p = db.progress[x.id]; if (p && p.room) db.rooms = db.rooms.filter(r => r.id !== p.room); delete db.progress[x.id]; delete db.ended[x.id]; emit('stories', { type: 'gone', id: x.id });
      const s = db.sessions.find(o => o.id === x.id); if (s) { s.rounds = (s.picks || []).length; s.end = ''; s.picks = []; s.cleared = true; }   // 只留下「玩過」這件事，選擇與結局不留
    });
    const keys = db.messages.filter(m => m.room_id === c.id && m.type === 'image').map(m => m.content.image); keys.forEach(k => { if (pics[k]) { URL.revokeObjectURL(pics[k]); delete pics[k]; } }); if (keys.length) idb('readwrite', o => keys.forEach(k => o.delete(k))).catch(() => {});
    db.messages = db.messages.filter(m => m.room_id !== c.id); db.chats = db.chats.filter(o => o !== c); emit('chat:' + c.id, { type: 'closed' }); emit('chats', { type: 'closed', room_id: c.id, name: c.name });
  }
  function closeDue() { const l = db.chats.filter(c => T.isDue(c.closing_at, Date.now())); l.forEach(closeChat); if (l.length) save(); return l.length; }
  function leaveChat(id, by) {
    const c = db.chats.find(x => x.id === id); if (!c || c.type !== 'human') throw new Error('這個聊天室不能退出'); if (c.closing_at) return { closing_at: c.closing_at };
    c.left_by = by; c.closing_at = T.closingAt(Date.now()); ['chat', 'twin'].forEach(k => stop(k + id)); save(); emit('chat:' + id, { type: 'closing', closing_at: c.closing_at, left_by: by }); return { closing_at: c.closing_at };
  }
  /* 對方註銷帳號：名字換掉、不再出現在任何名單，聊天室等同對方退出，72 小時後關閉 */
  function mateGone(id) {
    const c = db.chats.find(x => x.id === id); if (!c || c.type !== 'human' || c.gone) return; const was = c.name, uid = c.userId || personId(was), swap = w => w === was ? GONE : String(w || '').startsWith(was + '・') ? GONE + w.slice(was.length) : w;
    if (uid) { db.gone = (db.gone || []).concat(uid); friends.drop(uid); ['matches', 'likesIn', 'passesIn', 'swipes'].forEach(k => { db[k] = db[k].filter(x => (x.userId || x.from || x.to) !== uid); }); db.works.forEach(w => { if (w.creator_user_id === uid && w.publication_status === 'public') w.publication_status = 'delisted'; }); emit('authors', { type: 'gone', user_id: uid }); }
    [db.progress, db.ended].forEach(o => Object.values(o).forEach(p => { if (p.with !== was) return; p.mate_id = p.mate_id || uid; p.with = GONE; (p.log || []).forEach(l => { l.who = swap(l.who); }); (p.picks || []).forEach(k => (k.others || []).forEach(m => { m.name = swap(m.name); })); }));
    db.sessions.forEach(s => { if (s.mate && s.mate.id === uid) s.mate.name = GONE; }); db.memories.forEach(m => { m.with = swap(m.with); });
    c.userId = uid; c.name = GONE; c.gone = true; c.mode = 'takeover'; c.partnerTwin = false; db.messages.forEach(m => { if (m.room_id === id && m.type === 'invite' && m.content.status === 'pending') m.content.status = 'expired'; }); delete c.flower; emit('chats', { type: 'gone', room_id: id, was, name: GONE }); const r = leaveChat(id, 'mate'); save(); return r;
  }
  /* 清空內容、帳號保留：和新註冊不同，不放任何示範的個人資料。封鎖與檢舉留著，避免那些人再出現 */
  function emptied(old) {
    const d = fresh(), self = clone(D.chats.find(x => x.type === 'twin-self')); d.persona = { gender: '', descPriv: 'twin', desc: '', traits: [], fields: d.persona.fields.map(f => Object.assign(f, { value: '' })) };
    return Object.assign(d, { user: Object.assign({}, old.user, { isNew: false }), profile: R.blankProfile(old.user.name), ideal: fillIdeal({ conditions: [] }), works: d.works.filter(w => w.creator_user_id !== 'me'), progress: {}, favs: [], demoFavs: [], likesIn: [], chats: [Object.assign(self, { msgs: [], unread: 0 })],
      onboarding: { persona: '', stories: '', tour: 'done', twin: 'done' }, hints: old.hints, blocked: old.blocked, reports: old.reports, gone: old.gone, cleared: true });
  }
  /* 示範動態與通知：清空內容後不再出現，提到已註銷的人的也拿掉 */
  const demo = l => db.cleared ? [] : clone(l).filter(x => !(db.gone || []).some(id => { const p = D.candidates.concat(D.players).find(o => o.id === id); return p && JSON.stringify(x).includes(p.name); }));
  const stopAll = () => Object.keys(timers).forEach(stop);
  setTimeout(closeDue, 0); { const t = setInterval(closeDue, 60000); if (t && t.unref) t.unref(); }

  function chatPreview(c) { const m = rowsOf(c).pop(); return !m && c.flower ? c.flower.by === 'me' ? '你送了花，可以先傳訊息' : '送了一朵花給你' : m ? (c.type === 'group' && m.sender_id !== 'me' ? nameOf(m.sender_id) + '：' : '') + R.preview(m, m.type === 'invite' && (work(m.content.script) || {}).title) : ''; }
  const sensitive = /見面|地址|住哪|電話|承諾|答應|交往|在一起|錢|借/;

  function hints() {
    db.hints = HINT.clean(db.hints || HINT.fresh(DAY.shift(DAY.today(), -HINT.RULES.start)), DAY.today()); const c = !db.hints.done.twin && db.chats.find(x => x.type === 'twin-self');
    if (c && db.messages.some(m => m.room_id === c.id && m.sender_id === 'me' && !m.by_twin)) db.hints = HINT.mark(db.hints, 'twin', 'done', '', DAY.today()); return db.hints;
  }

  const api = {
    auth: {
      async login({ email }) { await wait(); const back = db.user && db.user.email === email; if (!back) db.user = { name: R.fitName(email.split('@')[0]) || '旅人', email }; if (!back && !db.profile.own) db.profile.nickname = R.blankProfile(db.user.name).nickname; save(); return { user: db.user, token: 'mock' }; },
      async signup({ name, email }) { await wait(); if (R.nameErr(name)) throw R.bad(R.nameErr(name)); db = fresh(); await clearPics(); db.user = { name: name || '旅人', email, isNew: true }; db.profile = R.blankProfile(db.user.name); db.chats.forEach(split); seedFlowers(); db.onboarding = { persona: '', stories: '' }; db.hints = HINT.fresh(DAY.today()); save(); return { user: db.user, token: 'mock' }; },
      async oauth() { return { unavailable: true }; },        // 原型沒有串接第三方登入
      async forgot() { await wait(); return { ok: true }; },   // 不會寄信
      async logout() { db.user = null; save(); },
      /* 註銷：帳號和這台裝置上的所有資料都刪除。不寫回空的帳號，下次登入視為新的人 */
      async deleteAccount() { await wait(); stopAll(); db = fresh(); db.chats.forEach(split); seedFlowers(); try { localStorage.removeItem(KEY); } catch (e) {} await clearPics(); return { ok: true }; },
      async me() { return db.user; }
    },
    persona: {
      async get() { return withLearned(); },
      async save(p) { db.persona = Object.assign({ gender: db.persona.gender }, R.cleanPersona(clone(p))); save(); return withLearned(); },
      /* 每日整理。操作版沒有伺服器排程，由打開 Persona 頁時檢查：前幾天有聊天、還沒整理才執行，使用開啟者自己的 Claude */
      async organize() {
        if (organizing) return { status: 'wait' }; const g = db.digest, span = PA.pendingDays(g.day, Date.now()); if (!span) return { status: 'wait' };
        const skip = status => { g.day = span.to; g.tries = 0; save(); return { status }; }; if (!PA.allowed(db.twin)) return skip('off');
        const rooms = db.chats.filter(c => c.type !== 'group').map(c => c.id), words = PA.ownWords(db.messages.filter(m => rooms.includes(m.room_id) && m.sent_at >= R.cutoff()), 'me', span, undefined, g.since); if (!words.length) return skip('none');
        const tries = g.tried === span.to ? g.tries : 0; if (tries >= PA.TRIES) return { status: 'fail' }; organizing = true; const mine = db;
        try {
          const L = window.MeerorEngine.llm, model = L.artifact(window); if (!(await model.ready()).ready) return { status: 'noai' }; const p = withLearned();
          let r; try { r = await PA.organize({ model, ask: L.ask }, { persona: p, learned: p.learned, words, day: span.to, now: new Date().toISOString() }); } catch (e) { g.tried = span.to; g.tries = tries + 1; save(); return { status: 'fail' }; }
          if (db !== mine) return { status: 'wait' }; if (!PA.allowed(db.twin)) return skip('off');
          const had = new Set(p.learned.map(x => x.id)), now = new Set(g.learned.map(x => x.id)); g.learned = r.learned.filter(x => !had.has(x.id) || now.has(x.id)); g.day = span.to; g.tries = 0; if (r.added) g.at = new Date().toISOString();
          if (db.persona.desc === p.desc && db.persona.descPriv === p.descPriv) db.persona.desc = r.desc; save(); return { status: 'done', added: r.added };
        } finally { organizing = false; }
      },
      async forget(id) { db.digest.learned = db.digest.learned.filter(x => x.id !== id); save(); return withLearned(); },
      async generate() {
        await wait(300);
        const v = id => { const f = db.persona.fields.find(x => x.id === id); return f && f.priv !== 'private' ? f.value : ''; };   // 完全私人的欄位不參與生成
        const desc = `我住在${v('city') || '台灣'}，平常喜歡${v('interests') || '探索新事物'}。${v('mbti') ? '朋友說我很有 ' + v('mbti') + ' 的味道：' : ''}理性、好奇，也重視深度交流。比起熱鬧的場合，我更喜歡和少數人慢慢聊，一起把一段故事走完。`;
        return { desc, traits: db.persona.traits };
      },
      async importParse(text) { await wait(600); return IMP.parse(text); },   // 原始文字不保存
      /* Twin 可以對別人說的 Persona：只有公開的欄位 */
      async publicView() {
        await wait(150);
        const p = db.persona;
        return { fields: p.fields.filter(f => f.priv === 'public' && f.value).map(f => ({ label: f.label, value: f.value, unit: f.unit })), desc: p.descPriv === 'public' ? p.desc : '' };
      },
      async exportData() { return { profile: db.profile, profileDraft: db.profileDraft || null, persona: db.persona, fromChats: db.digest.learned, aiMemories: db.aiMemories, twin: R.pick(db.twin, R.TWIN_KEYS), twinAuthorization: R.pick(db.twin, R.AUTH_KEYS), twinActivity: db.activity, scriptViews: db.views, chatMessages: db.messages.filter(m => m.sender_id === 'me'), ideal: db.ideal, interests: db.interests, works: db.works.filter(w => w.creator_user_id === 'me'), memories: db.memories, playSessions: db.sessions, storyProgress: db.progress, reviews: db.reviews, exportedAt: new Date().toString() }; },
      async deleteMemory() { await wait(); db.aiMemories = []; db.digest.learned = []; save(); return { ok: true }; },
      async deleteAll() { await wait(); stopAll(); db = emptied(db); db.chats.forEach(split); save(); await clearPics(); return { ok: true }; }
    },
    /* 個人簡介：給別人看的資料。和 Persona 分開儲存，互不覆蓋 */
    profile: {
      async get() { return Object.assign(clone(db.profile), { draft: R.draftProfile(db.persona), pending: clone(db.profileDraft || null) }); },
      /* 草稿和公開的簡介分開存放，按公開才會覆蓋 */
      async saveDraft(d) { await wait(120); const was = db.profileDraft; db.profileDraft = R.cleanProfile(clone(d), true); if (!save()) { db.profileDraft = was; throw new Error('這個裝置的儲存空間不足'); } return { ok: true }; },
      async dropDraft() { await wait(120); db.profileDraft = null; save(); return api.profile.get(); },
      async publish() { await wait(120); if (!db.profileDraft) throw new Error('沒有還沒公開的修改'); db.profile = R.publishable(clone(db.profileDraft), db.profile); db.profileDraft = null; save(); return api.profile.get(); },
      /* 魔法棒：操作版用開啟者自己的 Claude，沒有接上時用固定句型補空白 */
      async compose(d) { const L = window.MeerorEngine.llm; return R.composeCard({ model: L.artifact(window), ask: L.ask }, clone(d), db.persona, db.twin, scriptActs()); },
      async preview() { return R.publicProfile('me', clone(db.profile), db.persona); },
      async of(id) {
        const p = D.candidates.concat(D.players).find(x => x.id === id); if (!p || !visible(p)) throw new Error('找不到這位使用者'); if (p.profile === false) throw new Error(p.name + '沒有開放個人簡介'); friends.must(id);   // 玩劇本認識的人，要一起玩完幾場才看得到
        return Object.assign(clone(R.publicProfile(id, p.card)), { hue: p.hue, online: !!p.online });
      }
    },
    /* AI 記憶：使用者同意 Twin 長期記住的內容，和 Persona、聊天訊息分開保存 */
    memory: {
      async list() { return clone(db.aiMemories).reverse(); },
      async add(content) { if (db.twin.memory === false) throw new Error('你沒有允許 Twin 保留長期記憶'); const t = R.cleanMemory(content), was = db.aiMemories.find(m => m.content === t); if (was) return clone(was); const m = { id: R.id('pm'), user_id: 'me', content: t, source: 'user_confirmed', created_at: new Date().toISOString() }; db.aiMemories.push(m); save(); return clone(m); },
      async remove(id) { db.aiMemories = db.aiMemories.filter(m => m.id !== id); save(); return { ok: true }; }
    },
    ideal: {
      async schema() { return Object.assign(clone(D.idealSchema), { compat: clone(D.compat) }); },
      async get() { return clone(db.ideal); },
      async save(d) { await wait(150); db.ideal = fillIdeal(clone(d)); save(); return clone(db.ideal); },
      /* 魔法棒：由 Twin 依 Persona 列出建議，不儲存 */
      async compose(d) { const L = window.MeerorEngine.llm; return PA.composeIdeal({ model: L.artifact(window), ask: L.ask }, { schema: D.idealSchema, ideal: fillIdeal(clone(d)), persona: withLearned(), auth: db.twin }); },
      async preview(d) { return { count: computeMatches(fillIdeal(clone(d))).results.length }; }   // 試算，不儲存
    },
    twin: { async get() { return clone(db.twin); }, async save(d) { db.twin = R.cleanTwin(clone(d), db.twin); if (db.twin.scriptPersonal === false) db.views = {}; save(); return true; },
      /* 回覆內容從聊天訊息讀，訊息到期後只剩時間與結果 */
      async log() { return db.activity.slice().sort((a, b) => a.at < b.at ? 1 : -1).filter(x => !(db.blocked || []).includes(x.partner_id)).map(x => { const m = x.message_id && db.messages.find(m => m.id === x.message_id), c = db.chats.find(c => c.id === x.room_id); return { ...x, partner: c ? c.name : nameOf(x.partner_id || ''), hue: c && c.hue, content: m ? m.content.text || '' : null, expired: !!x.message_id && !m }; }); } },
    interests: { async get() { return db.interests ? TS.clean(clone(db.interests)) : null; }, async save(d) { db.interests = { ...TS.clean(clone(d)), v: 2 }; if (db.user) db.user.isNew = false; save(); return TS.clean(clone(db.interests)); } },
    onboarding: {
      /* 舊版本機資料沒有這筆紀錄：曾跳過故事喜好的人補上提醒，其餘不提醒 */
      async get() { return clone(db.onboarding || (db.interests && db.interests.skipped ? { persona: 'done', stories: 'skipped' } : null)); },
      async save(d) { db.onboarding = clone(d); save(); return true; }
    },
    /* 小提示的紀錄。第一次讀取時建立：舊帳號從昨天起算，今天就可以出現；已經和 Twin 說過話的人不再提示 */
    hints: {
      async get() { return clone(hints()); },
      async mark(id, event, spot) { db.hints = HINT.mark(hints(), id, event, spot, DAY.today()); save(); return clone(db.hints); },
      async set(on) { db.hints = HINT.turn(hints(), !!on, DAY.today()); save(); return clone(db.hints); }
    },
    home: { async feed() { return demo(D.feed); }, async notifications() { closeDue(); return friends.received().concat(db.chats.filter(c => c.closing_at && !(db.blocked || []).includes(c.userId)).map(c => { const n = shelfRows().filter(x => x.room_id === c.id).length; return { t: `和${c.name}的聊天室還有 ${T.leftText(c.closing_at)}關閉${n ? `，裡面有 ${n} 個暫存的故事` : ''}`, time: '關閉前可以保存或下載', chat: c.id }; }), demo(D.notifications)); }, 
      /* 還沒玩完的私人故事，最近玩的在前面，round 是目前第幾輪。輪數沒有上限，不提供總數 */
      async continueStories() {
        closeDue(); return Object.entries(db.progress).sort((a, b) => a[1].at < b[1].at ? 1 : -1).map(([sid, p]) => {
          const id = p.script, w = work(id), st = w && rights(w).play && taleOf(id); if (!st) return null;
          const mate = p.with || st.partner || '', c = D.candidates.concat(D.players).find(x => x.name === mate); if (c && !visible(c)) return null; const chat = p.with && chatWith(mateOf(p), p.with); if (chat && chat.closing_at) return null;
          return { id: sid, script: id, with: mate, round: play.roundNow(p) };
        }).filter(Boolean);
      },
      async shortcuts() { return clone(db.shortcuts || null); }, async saveShortcuts(list) { db.shortcuts = clone(list); save(); return true; } },
    match: {
      async list() { await wait(200); return computeMatches(); },
      async likedMe() { await wait(120); return likedMe(); },
      /* action：like｜pass｜flower。送花也算喜歡，只多記一個 gift。回傳 { status: liked｜matched｜passed, flower, match? } */
      async deck() { await wait(60); return clone(deckNow(true)); },
      async daily(day) { await wait(60); return clone(topNow(String(day))); },
      /* 探索：所有符合雙方必要條件、目前可以出現的人，依相容度排序。和精選、推薦可以重複 */
      async explore() { await wait(60); return clone(openCards(computeMatches().results)); },
      /* 換一組。沒有其他人可以換時 changed 為 false，維持原本這一組 */
      async nextDeck() {
        await wait(120); const now = deckNow(); if (!now.more) return { ...clone(now), changed: false, left: 0 };
        now.cards.forEach(c => { db.skipped[c.id] = (db.skipped[c.id] || 0) + 1; }); deal(); return { ...clone(deckNow()), changed: true, left: now.cards.length };
      },
      /* 反悔這一組的上一張，連同喜歡或略過一起撤銷。已經配對成功的不能撤銷 */
      async undo() {
        await wait(80); deckNow(); const last = db.deck.done[db.deck.done.length - 1]; if (!last) throw new Error('沒有可以反悔的對象');
        if (db.matches.some(m => m.userId === last.id)) throw new Error('已經配對成功，不能反悔');
        const r = flowerRoom(last.id, 'me'); if (r && r.flower.sent) throw new Error('已經傳訊息給對方，不能反悔'); if (r) closeChat(r);
        db.deck.done.pop(); db.swipes = db.swipes.filter(x => x.to !== last.id); if (!db.deck.ids.includes(last.id)) db.deck.ids.unshift(last.id); save(); return { id: last.id };
      },
      /* 送花另外開啟和對方的聊天室，回傳 room_id */
      async act(id, what, from) {
        await wait(80);
        const at = nowIso(), flower = what === 'flower', action = flower ? 'like' : what, dealt = db.deck && db.deck.done.find(x => x.id === id), was = swipeOn(id), p = D.candidates.find(c => c.id === id); let room = null;
        db.swipes = db.swipes.filter(x => x.to !== id); db.swipes.push({ to: id, action, at, ...(flower ? { gift: 'flower' } : {}) });
        if (flower && dealt) dealt.flower = true;
        let match = null;
        if (action === 'like' && db.likesIn.some(l => l.from === id)) { match = db.matches.find(m => m.userId === id); if (!match) { match = { id: 'm' + Date.now(), userId: id, at }; db.matches.push(match); } if (p) { room = flower ? sendFlower(p, true) : startChat(p.name, p.hue); delete room.flower; } }   // 送花是本人要聊，新開的聊天室直接由本人發言
        else if (flower && p) room = sendFlower(p, !(was && was.gift === 'flower'));   // 已經送過、還在等回應時不重新計算則數
        if (from === 'deck' && db.deck) db.deck.done.push({ id, action, flower, status: match ? 'matched' : action === 'like' ? 'liked' : 'passed' });
        save();
        const room_id = flower && room ? room.id : null; return match ? { status: 'matched', flower, room_id, match: clone(match) } : { status: action === 'like' ? 'liked' : 'passed', flower, room_id };
      }
    },
    scripts: {
      async list() { return allWorks().filter(listed).map(present); },              // 公開劇本庫
      async mine() { return db.works.filter(w => w.creator_user_id === 'me').map(present); },
      async get(id) { return present(need(id)); },
      /* 譜系：往上的來源（直接父作品在前）與公開的後代作品 */
      async lineage(id) {
        const w = need(id), kids = descendants(id).filter(x => listed(x) || x.creator_user_id === 'me');
        return { script: present(w), ancestors: ancestors(w).map(present), derivatives: kids.map(x => Object.assign(present(x), { takedown: (db.takedowns.find(t => t.target_script_ids.includes(x.id)) || {}).status || null })) };
      },
      /* AI 劇本正式生成後放進我的創作。設定與故事由 studio 保存，這裡只留劇本庫需要的資料 */
      async adopt(d) {
        const p = d.parent_id ? need(d.parent_id, 'derive') : null, cap = p ? rights(p) : { effective_license: 'derive_public', share: true }, cover = coverIn(d.cover);
        const w = { id: d.id, engine: 'ai', title: d.title, theme: TH.themeOf(d.theme) ? d.theme : TH.OTHER, tags: TH.cleanTags(d.tags), music: musicIn(d.music), music_scope: scopeIn(d.music_scope), backdrop: backdropIn(d.backdrop), backdrop_scope: scopeIn(d.backdrop_scope), look: lookIn(d.look), mode: d.mode, stage: '共同創造', mins: 0, cover, match: 75, desc: d.desc, keywords: clone(d.keywords || []), think_seconds: d.think_seconds, creator_user_id: 'me', parent_script_id: p ? p.id : null, origin_script_id: p ? p.origin_script_id : d.id, derivation_depth: p ? p.derivation_depth + 1 : 0,
          license_policy: LIC[Math.min(LIC.indexOf(d.license_policy), LIC.indexOf(cap.effective_license))], publication_status: 'draft', share_permission: !!d.share && cap.share, created_at: new Date().toISOString() };
        db.works = db.works.filter(x => x.id !== w.id); db.works.unshift(w); save(); return present(w);
      },
      async markPlayed(id) { (db.played = db.played || {})[id] = new Date().toISOString(); save(); return true; },
      async recordPlay(d) { const w = need(d.script_id, 'play'); db.sessions.push({ id: 'ps' + Date.now().toString(36) + rnd(1000), script_id: w.id, script_version_id: w.id + '@1', status: 'completed', ended_by: d.ended_by, end: d.end || '', picks: clone(d.picks || []), started_at: d.started_at, completed_at: new Date().toISOString() }); save(); return { ok: true }; },
      /* 修改作品內容或授權；授權與分享會被限制在上游允許的範圍內 */
      async update(id, d) {
        const w = own(id), lim = limits(w); if (w.engine === 'ai') d = { license_policy: d.license_policy, share_permission: d.share_permission, match_limits: d.match_limits, cover: d.cover, music: d.music, music_scope: d.music_scope, backdrop: d.backdrop, backdrop_scope: d.backdrop_scope, look: d.look };   // 生成後內容不能直接修改，封面、背景、音樂與介面風格不影響劇情，可以換
        ['title', 'desc'].forEach(k => { if (d[k] != null) w[k] = String(d[k]).trim().slice(0, k === 'desc' ? 200 : 40) || w[k]; }); if (d.cover != null) w.cover = coverIn(d.cover); if (d.music != null) w.music = musicIn(d.music); if (d.backdrop != null) w.backdrop = backdropIn(d.backdrop); ['music_scope', 'backdrop_scope'].forEach(k => { if (d[k] != null) w[k] = scopeIn(d[k]); }); if (lookIn(d.look)) w.look = d.look;
        if (d.license_policy) w.license_policy = LIC[Math.min(LIC.indexOf(d.license_policy), LIC.indexOf(lim.license))] || w.license_policy;
        if (d.share_permission != null) w.share_permission = !!d.share_permission && lim.share;
        if (d.match_limits) w.match_limits = { hide_candidates: !!d.match_limits.hide_candidates, hide_profiles: !!d.match_limits.hide_profiles };   // 作者對劇本匹配的限制
        if (d.think_seconds != null && [30, 60, 90, 120, 180, 300].includes(+d.think_seconds)) w.think_seconds = +d.think_seconds;   // 每輪思考時間，由作者設定
        if (d.tale) { const t = Object.assign({}, w.tale), ok = { bg: 800, opening: 500, goal: 200 }; Object.keys(ok).forEach(k => { const v = String(d.tale[k] || '').trim().slice(0, ok[k]); if (v) t[k] = v; }); if (['both', 'one'].includes(d.tale.decision)) t.decision = d.tale.decision; if (['A', 'B'].includes(d.tale.decider)) t.decider = d.tale.decider; w.tale = t; w.version = (w.version || 1) + 1; }   // 作者改過的設定，下一個新的故事開始套用
        save(); return present(w);
      },
      async publish(id) { const w = own(id); if (w.publication_status === 'violation') throw new Error('違規下架的作品不能重新發布'); if (!limits(w).publish) throw new Error('上游作品的授權不允許公開發布'); w.publication_status = 'public'; w.published_at = w.published_at || demoOf(w).published_at || new Date().toISOString(); save(); return present(w); },   // 下架後重新公開不算新作品，公開時間維持第一次的
      async delist(id) { const w = own(id); if (w.publication_status === 'public') w.publication_status = 'delisted'; save(); return present(w); },   // 一般下架，不影響衍生作品
      async removeDraft(id) { const w = own(id); if (w.publication_status !== 'draft') throw new Error('只有草稿可以刪除'); db.works = db.works.filter(x => x !== w); save(); return { ok: true }; },
      /* 分享連結：read 只能閱讀，play 可以進入體驗。重複建立同類型會沿用原連結 */
      async shareLink(id, type) {
        need(id, 'share'); if (type === 'play') need(id, 'play');
        let l = db.links.find(x => x.script_id === id && x.type === type);
        if (!l) { l = { token: Math.random().toString(36).slice(2, 10), script_id: id, type }; db.links.push(l); save(); }
        return clone(l);
      },
      async revokeLink(token) { db.links = db.links.filter(x => x.token !== token); save(); return { ok: true }; },
      async openLink(token) { const l = db.links.find(x => x.token === token); if (!l) return null; const w = work(l.script_id); return w && rights(w).share && (l.type === 'read' || rights(w).play) ? { type: l.type, script: present(w) } : null; },
      /* 原始作者申請下架衍生作品，只建立待審核的申請，不會直接下架。scope：single｜branch｜all */
      async requestTakedown(originId, targetId, scope, reason) {
        const o = own(originId), all = descendants(o.id).filter(x => x.creator_user_id !== 'me'); if (o.parent_script_id) throw new Error('只有原始作者可以提出');
        const ids = scope === 'all' ? all.map(x => x.id) : [targetId].concat(scope === 'branch' ? descendants(targetId).map(x => x.id) : []).filter(x => all.some(y => y.id === x));
        if (!ids.length) throw new Error('找不到可以申請的作品');
        const t = { id: 'TD-' + Date.now().toString(36).toUpperCase(), origin_script_id: o.id, target_script_ids: ids, scope, reason: String(reason || '').slice(0, 500), status: 'pending', created_at: new Date().toISOString() };
        db.takedowns.push(t); save(); return clone(t);
      },
      /* 閱讀用的劇本介紹，格式和 studio 的 publicView 相同。沒有固定的分支內容 */
      async story(id) {
        const w0 = need(id); if (w0.publication_status === 'violation') throw new Error('這部作品已因違規下架');
        if (w0.engine === 'ai') throw new Error('AI 劇本沒有固定的分支內容'); return (t => ({ ...window.MeerorEngine.service.describe(t.script, t.blueprint), decision: t.script.interaction.decision, decider: t.script.interaction.decider }))(taleOf(id));
      },
      /* 瀏覽紀錄：打開劇本介紹時記一筆，只有本人的推算會用到。關閉個人化推薦時不記，看自己的作品也不記 */
      async viewed(id) { const w = work(id); if (db.twin.scriptPersonal === false || !w || w.creator_user_id === 'me') return { ok: false }; db.views[id] = new Date().toISOString(); save(); return { ok: true }; },
      async fav(id, on) { db.demoFavs = db.demoFavs.filter(x => x !== id); db.favs = db.favs.filter(x => x !== id); if (on) db.favs.push(id); save(); return on; }
    },
    rooms: {
      ...play.rooms,
      /* 開始玩過的劇本，包含還沒玩完的；最近玩的在前 */
      async played() {
        const m = {}; Object.entries(db.played || {}).forEach(([id, at]) => { m[id] = { script_id: id, done: false, at }; });
        /* 還在玩、存了進度的也算，和詳情頁的「接著玩」一致 */
        Object.values(db.progress).forEach(p => { const o = m[p.script] || (m[p.script] = { script_id: p.script, done: false, at: '' }); if ((p.at || '') > o.at) o.at = p.at; });
        db.sessions.forEach(x => { const o = m[x.script_id] || (m[x.script_id] = { script_id: x.script_id, done: false, at: '' }), at = x.completed_at || x.started_at || ''; if (x.status === 'completed') o.done = true; if (at > o.at) o.at = at; });
        return Object.values(m).filter(o => { const w = work(o.script_id); return w && w.publication_status !== 'draft'; }).sort((a, b) => b.at.localeCompare(a.at));
      },
      async history() { return db.sessions.filter(x => x.status === 'completed').map(x => ({ id: x.id, script_id: x.script_id, cleared: !!x.cleared, end: x.end || '', picks: clone(x.picks || []), completed_at: x.completed_at })).reverse(); },
      async saveMemory(roomId, summary) { db.memories.push(Object.assign({ id: 'mem' + Date.now(), at: new Date().toISOString() }, summary)); save(); return true; },
      async memories() { return db.memories.map((m, i) => { const w = work(m.script); return Object.assign({ id: 'old' + i, title: w ? w.title : '已移除的劇本', coverAsset: w ? coverOf(w) : null }, clone(m)); }).reverse(); },
      async removeMemory(id) { db.memories = db.memories.filter((m, i) => (m.id || 'old' + i) !== id); save(); return true; }
    },
    playmatch: play.playmatch,
    reviews: {
      /* sort：new｜helpful。can_review 由完成紀錄決定；作者不能評自己的作品 */
      async list(id, sort) {
        const w = need(id), mine = db.reviews.find(r => r.script_id === id), key = sort === 'helpful' ? r => r.helpful + (db.helpful.includes(r.review_id) ? 1 : 0) : r => r.updated_at;
        const items = reviewsOf(id).filter(r => r !== mine).sort((a, b) => key(a) < key(b) ? 1 : -1).map(r => Object.assign(clone(r), { user_name: creatorName(r.user_id), helpful: r.helpful + (db.helpful.includes(r.review_id) ? 1 : 0), marked: db.helpful.includes(r.review_id), reported: db.reviewReports.some(x => x.review_id === r.review_id) }));
        return { script: present(w), summary: summary(id), mine: mine ? clone(mine) : null, items, can_review: w.creator_user_id !== 'me' && db.sessions.some(x => x.script_id === id && x.status === 'completed') };
      },
      /* 每人每部作品只有一則有效評價，再次送出是更新，舊內容留在 history */
      async submit(id, d) {
        const w = need(id), done = db.sessions.filter(x => x.script_id === id && x.status === 'completed').pop();
        if (w.creator_user_id === 'me') throw new Error('不能評價自己的作品'); if (!done) throw new Error('結束一次體驗後才能評價');
        const star = n => Number.isInteger(n) && n >= 1 && n <= 5; if (!star(d.overall_rating)) throw new Error('請先選整體評分');
        const now = new Date().toISOString(), text = String(d.comment_text || '').trim().slice(0, 500), ratings = {}; ASPECTS.forEach(k => { if (star((d.ratings || {})[k])) ratings[k] = d.ratings[k]; });
        let r = db.reviews.find(x => x.script_id === id); if (!r) { r = { review_id: 'rv' + Date.now().toString(36), script_id: id, user_id: 'me', helpful: 0, created_at: now, history: [] }; db.reviews.push(r); }
        else r.history.push({ overall_rating: r.overall_rating, ratings: r.ratings, comment_text: r.comment_text, script_version_id: r.script_version_id, updated_at: r.updated_at });
        /* 異常訊號只留給人工複核，不會自動處罰 */
        const same = text.length > 5 && db.reviews.concat(sampleReviews).some(x => x !== r && x.comment_text === text), burst = db.reviews.filter(x => Date.parse(now) - Date.parse(x.updated_at || 0) < 6e5).length >= 5;
        Object.assign(r, { overall_rating: d.overall_rating, ratings, comment_text: text, script_version_id: done.script_version_id, completion_session_id: done.id, updated_at: now, flags: [same && 'duplicate_text', burst && 'burst'].filter(Boolean) });
        save(); return clone(r);
      },
      async remove(id) { db.reviews = db.reviews.filter(r => r.script_id !== id); save(); return { ok: true }; },
      async helpful(reviewId, on) { db.helpful = db.helpful.filter(x => x !== reviewId); if (on) db.helpful.push(reviewId); save(); return { ok: true }; },
      async report(reviewId, reason) { if (!db.reviewReports.some(x => x.review_id === reviewId)) db.reviewReports.push({ review_id: reviewId, reason, status: 'pending', at: new Date().toISOString() }); save(); return { status: 'pending' }; },
      /* 作者看的評論整理。原型用關鍵字分類，每一點都附上原評論；正式版改由 AI 產生，仍須附依據與樣本數 */
      async insight(id) {
        own(id); const l = reviewsOf(id).filter(r => r.comment_text), MIN = 5; if (l.length < MIN) return { sample: l.length, required: MIN, enough: false, positives: [], issues: [] };
        const group = rules => rules.map(([label, re]) => ({ label, evidence: l.map(r => { const t = r.comment_text.split(/[，。；！？,.!?\n]/).find(x => re.test(x)); return t && { review_id: r.review_id, text: t.trim() }; }).filter(Boolean) })).filter(x => x.evidence.length).sort((a, b) => b.evidence.length - a.evidence.length);
        return { sample: l.length, required: MIN, enough: true, positives: group([['氛圍有沉浸感', /氛圍|沉浸|畫面/], ['設定吸引人', /設定有趣|喜歡.*設定|點子/], ['角色互動自然', /對話很自然|角色.*(喜歡|立體)/]]), issues: group([['結局可以更完整', /結局.*(倉促|再長|太快|短)/], ['希望有更多選項', /選項.*(少|差別不大)|多一點互動/], ['節奏需要調整', /節奏.*(慢|拖)|太長/]]) };
      }
    },
    chat: {
      async list() {
        closeDue(); if (purge()) save();
        return db.chats.filter(c => !(db.blocked || []).includes(c.userId) && !flowerHidden(c)).map(c => { const l = rowsOf(c), last = l[l.length - 1], at = last ? last.sent_at : c.created_at;
          return { id: c.id, pinned: c.type === 'twin-self', gone: !!c.gone, userId: c.gone ? null : c.userId, lock: c.type === 'human' && c.userId && !c.gone ? friends.gate(c.userId).lock : null, type: c.type, name: c.name, hue: c.hue, members: c.members, unread: l.filter(m => (m.sender_id !== 'me' || c.type === 'twin-self' && m.by_twin) && m.sent_at > (c.read_at || '')).length || (c.flower && c.flower.by === 'mate' && c.flower.at > (c.read_at || '') ? 1 : 0), flower: c.flower ? { by: c.flower.by, sent: c.flower.sent } : null, last_at: at, time: R.ago(at), preview: chatPreview(c), count: l.length, mode: c.mode, partnerTwin: partnerTwin(c), closing_at: c.closing_at || null, left_by: c.left_by || '' }; }).sort((a, b) => b.pinned - a.pinned || (a.last_at < b.last_at ? 1 : -1));
      },
      async messages(id) { closeDue(); const c = db.chats.find(x => x.id === id); return c ? Promise.all(rowsOf(c).map(async m => m.type === 'image' ? Object.assign(viewOf(c, m), { url: await picUrl(m.content.image) }) : viewOf(c, m))) : []; },
      async uploadImage(id, blob) { const k = 'img' + Date.now().toString(36) + rnd(1000); pics[k] = URL.createObjectURL(blob); await idb('readwrite', o => o.put(blob, k)).catch(e => console.warn('圖片只保留到這次關閉為止', e)); return k; },
      async read(id) { const c = db.chats.find(x => x.id === id); if (c) { c.read_at = new Date().toISOString(); save(); } },
      /* 新手引導結束後，由自己的 Twin 先打招呼；重複呼叫不會再送一次 */
      async twinWelcome() {
        let c = db.chats.find(x => x.type === 'twin-self'); if (!c) { c = clone(D.chats.find(x => x.type === 'twin-self')); db.chats.unshift(c); split(c); }
        if (!c.welcomed) {
          const pick = TS.likesOf(db.interests)[0], done = (db.onboarding || {}).persona === 'done';
          db.messages = db.messages.filter(m => m.room_id !== c.id); [{ text: `嗨，${R.shortName(db.user.name)}！我是你的 AI Twin。${done ? '我讀過你剛建立的 Persona 了，' : '我還不太認識你，'}想聽你多說一點。你告訴我的事，沒有你的授權，我不會說給別人聽。` },
            { text: pick ? `你選了「${pick}」的故事。最近有哪一部讓你印象很深嗎？` : '你平常喜歡怎麼放鬆？', quick: pick ? ['有，我來說說', '幫我推薦一本', '我想先聊別的'] : ['看劇或看書', '出去走走', '和朋友聊天'] }].forEach(content => addRow(c, { sender_id: 'me', content, by_twin: true }));
          c.read_at = new Date().toISOString(); c.welcomed = true; save();
        }
        return c.id;
      },
      async openWith(name, hue) {
        return startChat(name, hue).id;
      },
      async send(id, msg) {
        const c = db.chats.find(x => x.id === id); if (!c) return; if (c.closing_at) throw new Error(R.CLOSING);
        const w = R.wire(msg), human = c.type === 'human', mode = human ? R.effectiveMode(c.mode, db.twin) : '';
        if (!R.canSend(c.type, mode, w.type)) throw new Error(R.whySend(c.type, mode));
        const gift = c.flower, own = !!gift && gift.by === 'me', why = R.flowerWhy(gift, own, w.type); if (why) throw R.bad(why);
        /* 邀請的房間編號與狀態由模擬的房間服務帶入，其他類型都重新整理過 */
        const content = w.type === 'invite' ? w.content : R.cleanContent(w.type, w.content), aside = mode === 'assist' && w.type === 'text', m = addRow(c, { sender_id: 'me', type: w.type, content, visible_to: aside ? 'me' : null });
        if (own) { gift.sent++; save(); if (!R.flowerLeft(gift)) later('chat' + id, 6000, () => flowerAnswer(c)); return viewOf(c, m); } if (gift) flowerMatch(c);
        const push = (make, ms) => later('chat' + id, ms, () => { const row = make(); if (row) emit('chat:' + id, { type: 'message', msg: viewOf(c, row) }); }), from = c.type === 'group' ? 'u1' : mateId(c), typing = ms => later('chat' + id, ms, () => emit('chat:' + id, { type: 'typing' }));
        if (c.type === 'group' || mode === 'takeover') {
          const byTwin = partnerTwin(c); typing(500);
          push(() => addRow(c, w.type === 'sticker' ? { sender_id: from, type: 'sticker', content: { sticker: D.stickerReplies[rnd(D.stickerReplies.length)] } } : { sender_id: from, content: { text: byTwin ? '收到，你本人來了！' : D.replies[rnd(D.replies.length)] } }), 1600);
        } else if (c.type === 'twin-self') {
          const t = content.text || ''; typing(300);
          push(() => addRow(c, { sender_id: 'me', by_twin: true, content: { text: w.type === 'image' ? '我收到圖片了，不過現在還看不懂內容。可以跟我說說這是什麼嗎？' : sensitive.test(t) ? '這涉及個人承諾或私人資訊，我不會替你對外回答；需要時我會請你本人處理。' : D.twinQuick[t] || D.twinSelfReplies[rnd(D.twinSelfReplies.length)] } }), 1500);
        } else if (aside) push(() => R.effectiveMode(c.mode, db.twin) === 'assist' ? twinSay(c, '主人想讓你知道：' + content.text, content.text) : null, 1300);
        else if (mode === 'assist') push(() => twinSay(c, '主人想和你分享這部劇本，要不要一起看看？'), 1300);
        const v = viewOf(c, m); return m.type === 'image' ? Object.assign(v, { url: await picUrl(content.image) }) : v;
      },
      /* 退出聊天室：從這一刻起 72 小時後關閉，期間仍可讀取、保存與下載 */
      async leave(id) { await wait(120); return leaveChat(id, 'me'); },
      async simulateLeave(id) { return leaveChat(id, 'mate'); },   // 原型測試用：讓對方退出
      async simulateGone(id) { return mateGone(id); },             // 原型測試用：讓對方註銷帳號
      async twinMode(id, mode) {
        const c = db.chats.find(x => x.id === id); if (!c || c.type !== 'human' || !R.MODES.includes(mode) || c.closing_at || c.flower) return;
        setMode(c, mode); syncAuto(); save(); stop('twin' + id); if (twinOff()) return mode;
        if (mode === 'watch' && c.script && c.script.length) {
          c.script.slice().forEach((l, i) => later('twin' + id, 2200 * (i + 1), () => {
            if (c.mode !== 'watch' || twinOff()) return;
            c.script.shift(); const row = line(c, l); save(); if (row) emit('chat:' + id, { type: 'message', msg: viewOf(c, row) });
          }));
        }
        return mode;
      },
      /* 全開或全關：所有個人聊天室一起套用，之後的新配對也照這個設定 */
      async twinAll(on) { db.twin.autoChat = !!on; db.chats.forEach(c => { if (c.type === 'human' && !c.closing_at && !c.flower) { setMode(c, on ? 'watch' : 'takeover'); if (!on) stop('twin' + c.id); } }); save(); return { on: !!on }; }
    },
    /* 給 js/engine/stories.js 用：房間裡玩的故事由這裡保存，內容只從自己的紀錄讀 */
    shelf: {
      async rows() { closeDue(); return shelfRows(); },
      covers: () => db.works.map(w => w.cover).filter(Boolean),
      async snapshot(id) {
        closeDue(); const playing = !!db.progress[id], p = db.progress[id] || db.ended[id]; if (!p) throw new Error('這個故事已經不在了'); const w = work(p.script) || {};
        const r = T.fromTree({ id, script_id: p.script, title: w.title || '已移除的劇本', summary: w.desc, cover: w.cover, log: p.log, picks: p.picks, end: p.end, status: playing ? 'playing' : 'completed', ended_by: p.ended_by, mate: p.with ? { name: p.with } : null, at: p.at }); if (p.tale || p.ai) r.source = 'ai'; return r;   // 劇情會帶出同伴的選擇，分享時照 AI 故事處理
      },
      async discard(id) { if (!db.ended[id]) throw new Error('進行中的故事不能從這裡刪除'); delete db.ended[id]; save(); emit('stories', { type: 'gone', id }); return { ok: true }; },
      party: async id => play.party(id),
      async canShare(script) { const w = work(script); return !!w && rights(w).share; },
      async member(id) { closeDue(); return db.chats.some(c => c.id === id); }
    },
    /* 給 js/engine/series.js 用：劇本目前的狀態與可以公開的資料，u 是看的人（示範作者回覆邀請時是他們自己） */
    seriesHost: {
      async script(u, id) { const w = work(id); if (!w) return null; const r = rights(w); return { id: w.id, owner_id: w.creator_user_id, title: w.title, status: w.publication_status, listed: listed(w), share: r.share, play: r.play, card: present(w) }; },
      name: creatorName, blocked: (a, b) => (db.blocked || []).includes(a === 'me' ? b : a),
      seeded(on) { if (on) { db.seriesSeed = true; save(); } return !!db.seriesSeed; }, emit
    },
    friends: friends.api,
    safety: {
      async listBlocked() {
        await wait(100);
        return (db.blocked || []).map(userId => {
          const c = db.chats.find(x => x.userId === userId);
          const candidate = D.candidates.concat(D.players).find(x => x.id === userId);
          return { userId, name: c ? c.name : candidate ? candidate.name : '已封鎖的使用者' };
        });
      },
      async block(userId) {
        await wait(120);
        db.blocked = db.blocked || [];
        if (!db.blocked.includes(userId)) db.blocked.push(userId);
        friends.drop(userId);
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
        friends.drop(userId);
        return { ok: true, receipt: 'MR-' + Date.now().toString(36).toUpperCase() };
      }
    },
    realtime: {
      subscribe(ch, fn) { (subs[ch] = subs[ch] || []).push(fn); return () => { subs[ch] = (subs[ch] || []).filter(f => f !== fn); }; }
    }
  };
  return api;
})();
