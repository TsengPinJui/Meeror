/* =====================================================================
 * 鏡伴 Meeror｜小提示什麼時候出現、什麼時候不再出現
 * ---------------------------------------------------------------------
 * 瀏覽器與伺服器共用，這裡只有規則，不讀寫資料。畫面在 js/hint-view.js。
 * 只有兩種：twin（和自己的 Twin 聊聊）、import（從其他 AI 匯入）。
 * 只放在首頁與 Persona 總覽，佔版面裡的一格，不蓋住內容。聊天、故事、等待與付款的畫面一律沒有。
 * 提示只說做了有什麼好處，不說資料不夠、也不說對配對有影響。
 *
 * 要調整次數與間隔，只改 RULES：
 *   start  註冊後第幾天起才會出現（0 是當天）
 *   gap    出現過一次之後，至少隔幾天才會再出現；本人收起首頁「還有設定可以補完」時也照這個天數休息
 *   max    同一種提示最多出現幾天，之後不再出現
 *   rest   關掉任何一則之後，其他提示也休息幾天
 *   style  相處風格填不到幾項才提示匯入（一共 7 項）
 *   order  每個位置依序看哪一種；同一天只會有一種、在一個位置
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./day.js')); else (root.MeerorEngine = root.MeerorEngine || {}).hints = make(root.MeerorEngine.day);
})(typeof self !== 'undefined' ? self : this, function (DAY) {
  const RULES = { start: 1, gap: 3, max: 3, rest: 14, style: 3, order: { home: ['twin', 'import'], persona: ['import'] } };
  const IDS = ['twin', 'import'], EVENTS = ['shown', 'opened', 'closed', 'done', 'quiet'], isDay = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
  const days = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
  /* 紀錄只有日期與種類，不含任何聊天或 Persona 內容。since：從哪一天開始算，新帳號是註冊當天 */
  const fresh = since => ({ on: true, since, quiet: '', shown: [], opened: {}, closed: {}, done: {} });
  function clean(s, today) {
    s = s && typeof s === 'object' ? s : {}; const dated = o => Object.fromEntries(IDS.filter(k => o && isDay(o[k])).map(k => [k, o[k]]));
    return { on: s.on !== false, since: isDay(s.since) ? s.since : today, quiet: isDay(s.quiet) ? s.quiet : '', shown: (Array.isArray(s.shown) ? s.shown : []).filter(x => x && IDS.includes(x.id) && RULES.order[x.spot] && isDay(x.day)).map(({ id, spot, day }) => ({ id, spot, day })).slice(-12), opened: dated(s.opened), closed: dated(s.closed), done: dated(s.done) };
  }
  /* 一次只記一件事，所以兩台裝置同時使用也不會互相蓋掉 */
  function mark(state, id, event, spot, today) {
    const s = clean(state, today); if (event === 'quiet') return { ...s, quiet: today }; if (!IDS.includes(id) || !EVENTS.includes(event)) return s;
    if (event === 'shown') { if (RULES.order[spot] && !s.shown.some(x => x.id === id && x.day === today)) s.shown.push({ id, spot, day: today }); } else if (!(event === 'done' && s.done[id])) s[event][id] = today;
    return s;
  }
  /* 從設定打開或關閉。重新打開代表想再看到，關掉的紀錄與次數重新算；已經做過的還是不提示 */
  function turn(state, on, today) { const s = clean(state, today); return !on ? { ...s, on: false } : s.on ? s : { ...s, on: true, quiet: '', shown: [], opened: {}, closed: {} }; }

  /* 目前的狀況。twin：Twin 沒有暫停、撤銷，而且允許記憶；busy：新手引導、補完設定的卡片或其他面板正在畫面上 */
  const ctxOf = ({ twin, style, onboarding, busy }) => ({ twin: !!twin && !twin.paused && !twin.revoked && twin.memory !== false, style: +style || 0, hidden: !!(onboarding && onboarding.hidden), busy: !!busy });
  /* 本人已經把首頁「還有設定可以補完」收起來，首頁就不再用另一張卡片請他補資料 */
  const fits = (id, spot, c) => id === 'twin' ? c.twin : c.twin && c.style < RULES.style && !(spot === 'home' && c.hidden);
  /* 這個位置現在要放哪一種提示，沒有就是 null */
  function pick(state, ctx, spot, today) {
    const s = clean(state, today), order = RULES.order[spot]; if (!order || !s.on || ctx.busy || days(s.since, today) < RULES.start) return null;
    const open = id => !s.closed[id] && !s.done[id] && s.opened[id] !== today && fits(id, spot, ctx);
    if (Object.values(s.closed).some(d => days(d, today) < RULES.rest) || s.quiet && days(s.quiet, today) < RULES.gap) return null;
    const now = s.shown.filter(x => x.day === today); if (now.length) return (x => x ? x.id : null)(now.find(x => x.spot === spot && open(x.id)));   // 今天已經出現過，就只留在原本的位置
    if (s.shown.some(x => days(x.day, today) < RULES.gap)) return null;
    return order.find(id => open(id) && new Set(s.shown.filter(x => x.id === id).map(x => x.day)).size < RULES.max) || null;
  }
  return { RULES, IDS, EVENTS, SPOTS: Object.keys(RULES.order), fresh, clean, mark, turn, ctxOf, pick, days };
});
