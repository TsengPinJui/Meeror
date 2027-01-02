/* =====================================================================
 * 鏡伴 Meeror｜故事喜好：調查的答案、滑劇本卡片，以及怎麼影響推薦
 * ---------------------------------------------------------------------
 * 瀏覽器與伺服器共用，規則只寫在這裡。畫面在 js/survey.js。
 * 使用者 2027-01-03 確認：
 *   導覽最後一頁是剛開始的用戶調查，幫助推薦合口味的內容。先在一頁內選，接著滑劇本庫裡真的熱門劇本（依前面選的主題和標籤挑）。
 *   滑喜歡的那一部優先推薦，它的主題和標籤在推薦裡加重；滑不喜歡的相反。
 *   滑卡 5 到 15 張，選的主題和標籤越多，張數越多。滑的時候顯示進度。
 *
 * 一筆答案：{ picks, avoid, cards }
 *   picks  選了喜歡的：主題、標籤、遊玩方式。以前的調查問過、現在不再問的選項也留在這裡，不會刪
 *   avoid  不想看到的主題或標籤。有的話就不推薦，搜尋和劇本庫還是找得到
 *   cards  滑過的劇本 [{ id, v: 1 喜歡｜-1 不喜歡, at }]，同一部只留最後一次。滑喜歡不等於收藏
 *
 * 分量（暫定，都在 W）：自己明確選的 > 滑卡。滑一張卡不會把整個主題藏起來；兩者衝突時以明確選的為準。
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./themes.js'), require('./library.js')); else { const E = root.MeerorEngine; E.taste = make(E.themes, E.library); }
})(typeof self !== 'undefined' ? self : this, function (TH, LIB) {
  /* 滑幾張：min 是什麼都沒選時，每多選一個主題或標籤多 per 張，最多 max。公開的劇本不夠時有幾部就幾張 */
  const DECK = { min: 5, max: 15, per: 1 };
  const deckSize = n => Math.max(DECK.min, Math.min(DECK.max, DECK.min + Math.floor((+n || 0) * DECK.per)));

  /* 明確選的：theme 主題符合、tag 每個標籤（最多算 tags 個）、miss 選了喜好但這部一個都沒有、mode 人數符合、off 人數不符合、avoid 有不想看到的。
     滑卡：no 不喜歡的那一部、nearTheme 與 nearTag 是相關的主題和標籤每多一張喜歡或不喜歡的分量（最多算 deep 張，合計不超過 near）。
     top：滑喜歡、還沒玩過的那幾部固定排在最前面，從這個契合度開始 */
  const W = { theme: 20, tag: 8, tags: 3, miss: -15, mode: 6, off: -10, avoid: -60, no: -30, nearTheme: 4, nearTag: 2.5, deep: 2, near: 14, top: 95, soft: 30, low: 30 };

  const STYLES = ['單人沉浸', '雙人共遊', '競爭對抗', '解謎推理', '角色扮演'], MODE = { '單人沉浸': '單人', '雙人共遊': '雙人' };   // 遊玩方式。前兩個也決定推薦單人還是雙人劇本，劇本匹配的「遊玩風格」用全部
  const LIMIT = { picks: 80, word: 40, avoid: 30, cards: 300 };
  const uniq = a => [...new Set(a)], words = v => uniq((Array.isArray(v) ? v : []).filter(x => typeof x === 'string').map(x => x.trim().slice(0, LIMIT.word)).filter(Boolean)), isId = x => typeof x === 'string' && /^[\w-]{1,40}$/.test(x);
  /* 整理成可以存的樣子。同一項又喜歡又不想看到時，以不想看到為準 */
  function clean(d) {
    d = d || {}; const avoid = words(d.avoid).filter(x => TH.LIKES.includes(x)).slice(0, LIMIT.avoid), picks = words(d.picks).filter(x => !avoid.includes(x)).slice(0, LIMIT.picks), by = new Map();
    (Array.isArray(d.cards) ? d.cards : []).forEach(c => { if (c && isId(c.id) && (c.v === 1 || c.v === -1)) { by.delete(c.id); by.set(c.id, { id: c.id, v: c.v, at: typeof c.at === 'string' && !isNaN(Date.parse(c.at)) ? c.at : '' }); } });
    const out = { picks, avoid, cards: [...by.values()].slice(-LIMIT.cards) }; if (isEmpty(out)) out.skipped = true; return out;
  }
  const isEmpty = d => !d || !['picks', 'avoid', 'cards'].some(k => (d[k] || []).length);
  /* 滑一張：v 是 1、-1，0 是拿掉（復原） */
  const swipe = (d, id, v, at) => clean({ ...d, cards: ((d && d.cards) || []).filter(c => c.id !== id).concat(v ? { id, v, at } : []) });
  const likesOf = d => words(d && d.picks).filter(x => TH.LIKES.includes(x));
  /* '單人'｜'雙人'｜'any' 都可以｜'' 沒選 */
  const modeOf = d => { const l = uniq(words(d && d.picks).map(x => MODE[x]).filter(Boolean)); return l.length > 1 ? 'any' : l[0] || ''; };

  /* 把答案整理成計分用的樣子。find(id) 找到那部劇本 { theme, tags }，找不到（例如作者刪了）就不算；
     heard(id) 為 true 的卡片不算：自己玩過的，改用真的玩過的紀錄和評價，不會算兩次 */
  function lean(d, { find = () => null, heard = () => false } = {}) {
    const cards = new Map(), net = {}, t = d || {};
    (t.cards || []).forEach(c => { if (heard(c.id)) return; const s = find(c.id); if (!s) return; cards.set(c.id, c.v); TH.tasteOf(s).forEach(x => { net[x] = (net[x] || 0) + c.v; }); });
    return { like: new Set(likesOf(t)), avoid: new Set(t.avoid || []), mode: modeOf(t), cards, net };
  }
  const clamp = (n, m) => Math.max(-m, Math.min(m, n));
  /* 一部劇本加減多少。hits 符合的喜好、avoid 有沒有不想看到的、card 滑過的結果、near 和滑過的劇本相近的程度 */
  function weigh(s, L) {
    const items = TH.tasteOf(s), card = L.cards.get(s.id) || 0, hits = items.filter(x => L.like.has(x)), avoid = items.some(x => L.avoid.has(x)), tags = hits.filter(x => x !== s.theme).length; let add = 0;
    if (L.like.size) add += hits.length ? (hits.includes(s.theme) ? W.theme : 0) + Math.min(W.tags, tags) * W.tag : W.miss;
    if (L.mode && L.mode !== 'any') add += s.mode === L.mode ? W.mode : W.off;
    /* 相關的主題和標籤，不含這一張自己。明確選了喜歡的不會因為滑卡變成扣分，明確不想看到的不會因為滑卡變成加分 */
    const near = clamp(items.reduce((sum, x) => { let n = (L.net[x] || 0) - card; if (L.like.has(x)) n = Math.max(0, n); if (L.avoid.has(x)) n = Math.min(0, n); return sum + clamp(n, W.deep) * (x === s.theme ? W.nearTheme : W.nearTag); }, 0), W.near);
    add += near + (card < 0 ? W.no : 0) + (avoid ? W.avoid : 0); return { add, hits, avoid, card, near };
  }
  /* 原本的契合度（作品品質、評價、遊玩、收藏算出來的）加上喜好。加分越接近滿分加得越少，所以不會全部擠在 99；滑喜歡的那幾部排在其他劇本前面 */
  function fit(base, w, any) {
    const f = w.add > 0 ? base + Math.max(0, 99 - base) * (1 - Math.exp(-w.add / W.soft)) : base + w.add;
    return any && w.card > 0 && !w.avoid ? W.top + Math.max(0, f) * .04 : any ? Math.min(f, W.top - .1) : f;
  }
  /* 完整的結果。沒有任何答案時和原本的契合度一樣 */
  function apply(s, base, L) {
    const w = weigh(s, L), f = fit(base, w, [...L.cards.values()].some(v => v > 0)), reasons = [];
    if (w.card > 0) reasons.push('你滑過喜歡'); if (w.hits.length) reasons.push(`有你喜歡的${w.hits.slice(0, 3).join('、')}`); else if (w.near > 0) reasons.push('和你滑喜歡的劇本相近');
    return { fit: f, match: Math.round(Math.max(W.low, Math.min(99, f))), hits: w.hits, avoid: w.avoid, card: w.card, reasons };
  }
  /* 依契合度排。fit 有小數，比畫面上的整數準；後端還沒給的話看 match */
  const fitOf = s => s.fit == null ? s.match || 0 : s.fit, byFit = (a, b) => fitOf(b) - fitOf(a);
  /* 可以主動推薦的：沒有不想看到的內容，也沒有滑過不喜歡 */
  const fair = s => !s.avoid && !(s.card < 0);
  /* 還沒存的答案會推薦哪幾部，給調查頁下方的預覽用。list 每部帶 base_match（沒有就看 match） */
  function preview(list, d) { const by = new Map(list.map(s => [s.id, s])), L = lean(d, { find: id => by.get(id) }); return list.map(s => ({ ...s, ...apply(s, s.base_match == null ? s.match || 0 : s.base_match, L) })).filter(fair).sort(byFit); }

  /* ---------- 標籤的排列 ---------- */
  /* 每個主題相近的標籤。調查頁把選到的主題相近的排前面；劇本不夠滑時也用來找相近的。沒列到的主題就不特別往前排 */
  const NEAR = { romance: ['戀愛', '青春', '清新', '療癒'], suspense: ['推理', '靈異', '生存'], ancient: ['武俠', '穿越', '宮鬥', '玄幻', '帝王'], heartwarming: ['療癒', '家族', '日常', '鄉村'], scifi: ['宇宙', '科技', '賽博', '遊戲'], thriller: ['靈異', '怪物', '生化'], adventure: ['魔幻', '異國', '自然', '成長'], period: ['時代', '家族', '白手起家', '鄉村'], disaster: ['生存', '戰爭', '生化'] };
  const nearOf = themes => { const l = themes.map(n => (TH.themeOf(n) && NEAR[TH.themeOf(n).key]) || []), out = []; for (let i = 0; l.some(a => a[i]); i++) l.forEach(a => a[i] && out.push(a[i])); return uniq(out).filter(x => TH.LIKES.includes(x) && !TH.LIKE_THEMES.includes(x)); };
  /* 先列出來的標籤：相近的、已經選的、其餘熱門的 */
  const firstTags = (themes, picked = [], n = 12) => { const near = nearOf(themes), all = uniq(near.concat(TH.HOT)).filter(x => !TH.LIKE_THEMES.includes(x)).slice(0, Math.max(n, near.length)); return all.concat(picked.filter(x => TH.LIKES.includes(x) && !TH.LIKE_THEMES.includes(x) && !all.includes(x))); };
  /* 常有人不想看到的排前面，其餘是主題。選了喜歡的不列 */
  const NO = ['驚悚', '災難', '靈異', '怪物', '生化', '戰爭', '生存', '宮鬥'].filter(x => TH.LIKES.includes(x));
  const noList = (likes, avoid = []) => uniq(NO.concat(avoid, TH.LIKE_THEMES)).filter(x => !likes.includes(x));

  /* ---------- 滑哪幾部 ---------- */
  /* list 是公開的劇本庫。先放符合所選主題或標籤的，各主題輪流、熱門的在前；不夠就用相近的補，再不夠用整體熱門的。
     不放自己寫的、玩過的（skip）、有不想看到的。以前滑過的排到最後，重做時才看得到。不會重複 */
  function deck(list, d, { skip = () => false, size } = {}) {
    const t = clean(d), like = new Set(likesOf(t)), seen = new Set(t.cards.map(c => c.id)), near = new Set(nearOf([...like].filter(x => TH.LIKE_THEMES.includes(x)))), group = g => g.tags.some(x => like.has(x) && !TH.LIKE_THEMES.includes(x)) ? g.tags : [], kin = new Set(TH.LIKE_GROUPS.filter(g => g.name !== '主題').flatMap(group)), mode = modeOf(t);
    const heat = s => LIB.heat(s) * (mode && mode !== 'any' && s.mode !== mode ? .5 : 1), hot = (a, b) => heat(b) - heat(a), ids = new Set(), pool = list.filter(s => s && s.id && !ids.has(s.id) && ids.add(s.id) && !s.mine && !skip(s.id) && !TH.tasteOf(s).some(x => t.avoid.includes(x)));
    const rank = s => { const l = TH.tasteOf(s); return l.some(x => like.has(x)) ? 0 : l.some(x => near.has(x) || kin.has(x)) ? 1 : 2; };
    /* 同一組裡各主題輪流拿最熱門的一部，不會整疊都是同一種 */
    const turns = l => { const by = {}, out = []; l.slice().sort(hot).forEach(s => { (by[s.theme] = by[s.theme] || []).push(s); }); const q = Object.values(by); while (q.some(a => a.length)) q.slice().sort((a, b) => (b[0] ? heat(b[0]) : -1) - (a[0] ? heat(a[0]) : -1)).forEach(a => a.length && out.push(a.shift())); return out; };
    const pile = l => [0, 1, 2].flatMap(k => turns(l.filter(s => rank(s) === k)));
    return pile(pool.filter(s => !seen.has(s.id))).concat(pile(pool.filter(s => seen.has(s.id)))).slice(0, size || deckSize(like.size));
  }

  /* ---------- 儲存（伺服器） ---------- */
  const TABLES = { user_tastes: { cols: ['picks', 'avoid', 'cards', 'updated_at'], json: ['picks', 'avoid', 'cards'] } };   // id 是使用者。只有本人讀得到
  const ROUTES = [['GET', '/interests', 'get'], ['PUT', '/interests', 'save']];
  function create({ store, clock = () => Date.now() }) {
    const view = r => r ? clean(r) : null;
    return {
      api: {
        async get(u) { return view(await store.get('user_tastes', u)); },   // 還沒做過調查是 null
        async save(u, d) { const { picks, avoid, cards } = clean(d); await store.batch([{ put: 'user_tastes', row: { id: u, picks, avoid, cards, updated_at: new Date(clock()).toISOString() } }]); return view(await store.get('user_tastes', u)); }
      },
      system: { async wipeUser(u) { await store.batch([{ del: 'user_tastes', id: u }]); } }
    };
  }
  return { DECK, W, STYLES, MODE, NEAR, NO, deckSize, clean, isEmpty, swipe, likesOf, modeOf, lean, weigh, apply, fitOf, byFit, fair, preview, nearOf, firstTags, noList, deck, TABLES, ROUTES, create };
});
