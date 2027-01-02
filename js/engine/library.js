/* =====================================================================
 * 鏡伴 Meeror｜劇本庫的類型、篩選與排序，以及個人卡片上的推薦劇本
 * ---------------------------------------------------------------------
 * 瀏覽器與伺服器共用，規則只寫在這裡。
 *   優先顯示（使用者 2027-01-01 確認）：熱門、最新、評分。只改變順序，不會把劇本藏起來。
 *   類型（使用者 2027-01-03：「在篩選裡加入全部/劇本/劇集/故事」）：選了其中一種就只看那一種。
 *   推薦的劇本（使用者 2027-01-01 確認，2027-01-03 上限從 5 部改成 10 部）：最多 10 部，卡片上先寫出最多 2 個名稱，其餘點書本按鍵展開。
 * 每部劇本帶三種資料：popular { plays, favs } 近期開始玩與收藏的人數、published_at 第一次公開的時間、rating { average, count }。
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else (root.MeerorEngine = root.MeerorEngine || {}).library = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const SORTS = [['hot', '熱門'], ['new', '最新'], ['rate', '評分']], isSort = k => SORTS.some(s => s[0] === k);
  /* 熱門度（暫定）：近 30 天開始玩的人數 ×3，加上收藏人數 ×2。比重和推算喜歡類型的 ACT 相同 */
  const HEAT = { play: 3, fav: 2, days: 30 }, num = v => Number.isFinite(+v) ? Math.max(0, +v) : 0;
  const heat = s => { const p = (s && s.popular) || {}; return num(p.plays) * HEAT.play + num(p.favs) * HEAT.fav; };
  const recent = (at, now) => { const t = Date.parse(at); return !isNaN(t) && (now == null ? Date.now() : +new Date(now)) - t < HEAT.days * 864e5; };
  const born = s => Date.parse((s && s.published_at) || '') || 0, star = s => { const r = (s && s.rating) || {}; return num(r.count) ? num(r.average) : -1; }, votes = s => num(((s && s.rating) || {}).count);
  const BY = {
    hot: (a, b) => heat(b) - heat(a),
    new: (a, b) => born(b) - born(a),                                       // 沒有公開時間的排在最後
    rate: (a, b) => star(b) - star(a) || votes(b) - votes(a)                // 照畫面上看得到的平均星數；同分時評價多的在前，還沒有評價的排在最後
  };
  /* 回傳新的陣列。條件相同時維持原本的順序；不認得的排序不動 */
  const order = (list, key) => isSort(key) ? list.slice().sort(BY[key]) : list.slice();

  /* 類型。空字串是全部，等於沒有篩選。收藏、人數、玩過沒、主題、標籤都是在看劇本，所以三種類型共用同一套條件：
   *   劇集：裡面至少有一部劇本同時符合所有條件。優先顯示時，用符合的劇本裡排最前面的那一部來比。
   *   故事：看是從哪一部劇本玩出來的，人數看那一次是一個人還是兩個人玩。故事一定玩過，所以「沒玩過」時一個都沒有；順序固定是最近的在前，不看「優先顯示」。
   * f：{ fav, mode: ''｜單人｜雙人, played: ''｜yes｜no, theme, tags[] }　done：開始玩過的劇本編號（Set）　find(id)：取得劇本，找不到時是空物件 */
  const KINDS = [['', '全部'], ['script', '劇本'], ['series', '劇集'], ['story', '故事']];
  const isOpen = f => !(f.fav || f.mode || f.played || f.theme || f.tags.length);
  const fits = (s, f, done) => (!f.fav || !!s.fav) && (!f.mode || s.mode === f.mode) && (!f.played || (done || new Set()).has(s.id) === (f.played === 'yes')) && (!f.theme || s.theme === f.theme) && f.tags.every(t => (s.tags || []).includes(t));
  function series(list, find, f, done, key) {
    const l = list.map(h => ({ h, top: order(h.scripts.map(find).filter(s => s && s.id && fits(s, f, done)), key)[0] })).filter(x => x.top || isOpen(f));
    if (isSort(key)) l.sort((a, b) => !a.top - !b.top || (a.top && b.top ? BY[key](a.top, b.top) : 0)); return l.map(x => x.h);
  }
  const stories = (list, find, f) => f.played === 'no' ? [] : list.filter(x => fits({ ...find(x.script_id), mode: x.mode === 'duo' ? '雙人' : '單人' }, { ...f, played: '' }));

  /* 卡片上推薦的劇本：只存劇本編號，名稱與封面在顯示時才讀目前的作品，所以改名、換封面或下架都會跟著變 */
  const RECS = { max: 10, names: 2 };
  const cleanRecs = l => [...new Set((Array.isArray(l) ? l : []).filter(x => typeof x === 'string' && /^[\w-]{1,40}$/.test(x)))].slice(0, RECS.max);
  /* 點一部：已經選的拿掉，沒選的加在最後。滿了就不加，full 為 true */
  const toggleRec = (l, id) => { const now = cleanRecs(l); if (now.includes(id)) return { list: now.filter(x => x !== id), full: false }; return now.length >= RECS.max ? { list: now, full: true } : { list: cleanRecs(now.concat(id)), full: false }; };
  return { SORTS, HEAT, RECS, KINDS, isOpen, isSort, heat, recent, order, fits, series, stories, cleanRecs, toggleRec };
});
