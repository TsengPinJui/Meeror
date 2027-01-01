/* =====================================================================
 * 鏡伴 Meeror｜劇本庫的排序，以及個人卡片上的推薦劇本
 * ---------------------------------------------------------------------
 * 瀏覽器與伺服器共用，規則只寫在這裡。
 *   優先顯示（使用者 2027-01-01 確認）：熱門、最新、評分。只改變順序，不會把劇本藏起來。
 *   推薦的劇本（使用者 2027-01-01 確認）：最多 5 部，卡片上先寫出最多 2 個名稱，其餘點書本按鍵展開。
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

  /* 卡片上推薦的劇本：只存劇本編號，名稱與封面在顯示時才讀目前的作品，所以改名、換封面或下架都會跟著變 */
  const RECS = { max: 5, names: 2 };
  const cleanRecs = l => [...new Set((Array.isArray(l) ? l : []).filter(x => typeof x === 'string' && /^[\w-]{1,40}$/.test(x)))].slice(0, RECS.max);
  /* 點一部：已經選的拿掉，沒選的加在最後。滿了就不加，full 為 true */
  const toggleRec = (l, id) => { const now = cleanRecs(l); if (now.includes(id)) return { list: now.filter(x => x !== id), full: false }; return now.length >= RECS.max ? { list: now, full: true } : { list: cleanRecs(now.concat(id)), full: false }; };
  return { SORTS, HEAT, RECS, isSort, heat, recent, order, cleanRecs, toggleRec };
});
