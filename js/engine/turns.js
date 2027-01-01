/* =====================================================================
 * 鏡伴 Meeror｜雙人故事的輪次：逾時、離開、回來、角色死亡
 * ---------------------------------------------------------------------
 * 瀏覽器的劇本房間與伺服器的 AI 故事共用，規則只寫在這裡。這裡只算狀態，不計時、不呼叫 AI、不存檔。
 * 逾時（使用者 2027-01-01 確認）：
 *   第一輪  倒數完沒有送出行動，也沒有延長，就算逾時，由 AI 替他選最保守的行動
 *   第二輪  前 40 秒照常等。還沒回來，最後 20 秒問同伴「AI 代替選擇」或「繼續等待」；繼續等待到倒數完，一樣由 AI 選最保守的
 *   第三輪起 一樣在最後 20 秒問同伴「我自己繼續」或「結束並保存」。自己繼續之後只等這位玩家選，不再倒數，離開的人的角色由 AI 決定
 *   回來    按「回到故事」，下一輪接上，並看到 AI 替自己選了什麼
 * 暫定：沒有回答問題就照「繼續等待」；兩人都連續逾時兩輪，故事停下來等人回來，不再繼續寫；
 *       有按延長的人當作在場，那一輪沒選只算第一次逾時；作者把思考時間設得比較長時，一樣在最後 20 秒問。
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else (root.MeerorEngine = root.MeerorEngine || {}).turns = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const RULE = { extend: 60, times: 1, ask: 20 }, SEATS = ['A', 'B'], other = s => s === 'A' ? 'B' : 'A';
  const SAFE = '先觀察情況，不做冒險的舉動';                       // 以前的故事沒有標出哪一個選項最保守時用
  /* away：連續逾時幾輪。solo：自己繼續的那位玩家。back：已經按了回來、等下一輪接上的玩家。clock：這一輪的期限。answer：同伴在這一輪的回答。idle：連續幾輪完全沒有人回應。stay：角色死亡後，那位玩家留下來觀戰（true）或退出（false） */
  const fresh = () => ({ away: { A: 0, B: 0 }, solo: '', back: '', clock: null, answer: '', idle: 0, stay: {} });
  const clean = t => { const o = Object.assign(fresh(), t || {}); return { ...o, away: { A: 0, B: 0, ...o.away }, stay: { ...o.stay }, clock: o.clock ? { ...o.clock, used: { A: 0, B: 0, ...o.clock.used } } : null }; };
  const ms = v => +new Date(v);

  /* 角色死亡：劇本有復活環節（story.revival）就繼續替自己選，直到復活；沒有就不能再行動 */
  const stateOf = (state, seat) => (((state || {}).story_state || {}).players || {})[seat] || {};
  const revival = script => String((((script || {}).story) || {}).revival || '').trim();
  const dead = (state, seat) => stateOf(state, seat).status === 'dead', out = (script, state, seat) => dead(state, seat) && !revival(script);
  const seatsOf = script => (((script || {}).interaction) || {}).mode === 'duo' ? SEATS : ['A'], alive = (script, state) => seatsOf(script).filter(s => !out(script, state, s));
  /* 這一輪等誰選。作者可以設定只由一人選；自己繼續時只等留下的人；做決定的人死亡且不能復活，就換另一位 */
  function needOf(script, state, turn) {
    const i = script.interaction || {}; if (i.mode !== 'duo') return ['A']; const ok = alive(script, state), base = turn && turn.solo ? [turn.solo] : i.decision === 'one' ? [i.decider || 'A'] : SEATS, l = base.filter(s => ok.includes(s)); return l.length ? l : ok;
  }

  /* 自己繼續的人死亡後，沒有人能自己繼續 */
  const settle = (turn, script, state) => { const t = clean(turn); if (t.solo && out(script, state, t.solo)) { t.solo = ''; t.back = ''; } return t; };
  /* 寫下一輪之前：已經按了回來的人從這一輪接上 */
  function next(turn, script, state) { const t = settle(turn, script, state); if (t.back) { t.away[t.back] = 0; t.solo = ''; t.back = ''; } t.clock = null; t.answer = ''; return t; }
  /* 沒有人在：停下來等，不再繼續寫。只由一人選的劇本多等一輪，第三輪先問過同伴 */
  const paused = (t, need) => !t.solo && t.idle >= (need.length > 1 ? 2 : 3);
  /* 一輪開始：有同伴在等才倒數 */
  function open(turn, o) {   // o：{ need, script, state, sec, now }
    const t = { ...settle(turn, o.script, o.state), clock: null, answer: '' }; if (!o.sec || t.solo || paused(t, o.need) || alive(o.script, o.state).length < 2) return t;
    return { ...t, clock: { ends_at: new Date(ms(o.now) + o.sec * 1000).toISOString(), total: +o.sec, used: { A: 0, B: 0 } } };
  }
  const canExtend = (t, seat) => !!t.clock && t.clock.used[seat] < RULE.times;
  const extend = (turn, seat) => { const t = clean(turn), c = t.clock; c.used[seat]++; c.ends_at = new Date(ms(c.ends_at) + RULE.extend * 1000).toISOString(); c.total += RULE.extend; return t; };
  const due = (t, now) => !!t.clock && ms(now) >= ms(t.clock.ends_at);

  /* 要不要問同伴：{ seat 沒回來的人, to 回答的人, kind, at 從什麼時候開始問 }。問過就不再問 */
  function ask(turn, need, chosen) {
    const t = clean(turn); if (!t.clock || t.answer) return null; const miss = need.filter(s => !chosen.includes(s) && t.away[s] >= 1 && !t.clock.used[s]); if (miss.length !== 1) return null;
    const seat = miss[0], to = other(seat); if (t.away[to] >= 1 && !t.clock.used[to] && !chosen.includes(to)) return null;   // 兩個人都沒回來，沒有人可以問
    return { seat, to, kind: t.away[seat] >= 2 ? 'go' : 'ai', at: new Date(ms(t.clock.ends_at) - RULE.ask * 1000).toISOString() };
  }
  const ANSWERS = { ai: ['ai', 'wait'], go: ['solo', 'end'] }, LABEL = { ai: 'AI 代替選擇', wait: '繼續等待', solo: '我自己繼續', end: '結束並保存' };

  const chose = (turn, seat) => { const t = clean(turn); t.away[seat] = 0; t.idle = 0; return t; };
  /* 由 AI 代選：倒數完的每一位，或同伴選了「AI 代替選擇」的那一位。silent：這一輪沒有人選、也沒有人回答 */
  const missed = (turn, seats, silent) => { const t = clean(turn); t.idle = silent ? t.idle + 1 : 0; seats.forEach(s => { t.away[s] = t.clock && t.clock.used[s] ? 1 : t.away[s] + 1; }); return t; };
  const goSolo = (turn, seat) => ({ ...clean(turn), solo: seat, back: '', clock: null, answer: 'solo' });
  const comeBack = (turn, seat) => { const t = clean(turn); return t.solo && t.solo !== seat ? { ...t, back: seat } : t; };
  /* AI 寫選項時標出的最保守選項。side 是 { choices, safe }，safe 從 0 開始 */
  const safePick = side => { const i = side && Number.isInteger(side.safe) ? side.safe : -1, t = side && (side.choices || [])[i]; return t ? { idx: i, text: t } : { idx: -1, text: SAFE }; };
  /* 回來時的前情提要：自己最後一次親自選擇之後，AI 替自己選了哪些 */
  const recap = (decisions, seat) => { const l = decisions.filter(d => d.seat === seat).sort((a, b) => a.round - b.round), i = l.reduce((a, d, n) => d.kind === 'auto' ? a : n, -1); return l.slice(i + 1).map(d => ({ round: d.round, text: d.text })); };
  return { RULE, SEATS, SAFE, ANSWERS, LABEL, other, fresh, clean, needOf, alive, dead, out, revival, settle, next, open, paused, canExtend, extend, due, ask, chose, missed, goSolo, comeBack, safePick, recap };
});
