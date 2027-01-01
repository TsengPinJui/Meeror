/* =====================================================================
 * 鏡伴 Meeror｜等待時先看的內容：劇本背景與前情提要
 * ---------------------------------------------------------------------
 * 等同伴、等 AI 寫第一輪、接續故事等下一輪時，畫面先放這裡整理好的文字。只整理已經有的資料，不呼叫 AI、不存檔。
 *   使用者 2027-01-02 提出：載入第一輪和等待夥伴期間，先載入前情提要或劇本背景，讓用戶能先看。
 * 劇本背景 background：來源是公開的劇本介紹（js/engine/service.js 的 describe），而且只取下面列出的欄位。
 *   不放：開場與接下來的劇情、角色的個性與秘密、作者的自由補充、隱藏內容、結局、另一位玩家的身分
 * 前情提要 recap：只用這位玩家已經看過的東西，也就是前幾輪的選擇，和手冊裡目前的情況
 *   暫定：最多放最近 3 輪
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./schema.js')); else (root.MeerorEngine = root.MeerorEngine || {}).prologue = make(root.MeerorEngine.schema);
})(typeof self !== 'undefined' ? self : this, function (S) {
  const ROUNDS = 3, F = S.MODULES.world.fields, str = t => String(t == null ? '' : t).trim(), flat = t => str(t).replace(/[\s，。、；：！？,.;:!?「」『』]/g, '');
  const paras = t => str(t).split(/\n+/).map(str).filter(Boolean), list = t => str(t).split('；').map(str).filter(Boolean);

  /* v：公開的劇本介紹。o：{ seat 看的人的位置（A、B，沒有就是觀戰或還不知道）, both 兩位玩家用同一台裝置, role: false 畫面上已經寫了你扮演誰, skip 畫面上已經有的簡介，不重複放 }
   * 回傳 [{ k, h 標題, era, p 段落, li 條列, who [[名稱, 身分]] }]，沒有內容的部分不列 */
  function background(v, o = {}) {
    if (!v) return []; const w = Object.fromEntries((v.world || []).map(x => [x.label, x.text])), of = k => str(w[F[k].label]), seen = new Set(), skip = flat(o.skip);
    const fresh = l => l.filter(t => { const f = flat(t); if (!f || seen.has(f) || (skip && skip.includes(f))) return false; seen.add(f); return true; });
    const intro = o.skip == null ? fresh(paras(v.intro)) : [], duo = (v.players || []).length > 1, me = o.seat ? str((v.players || [])[o.seat === 'B' ? 1 : 0]) : '', past = fresh(paras(of('background')));
    const out = [
      { k: 'intro', h: '', p: intro },
      { k: 'world', h: '這個世界', era: fresh([of('era')])[0] || '', p: [...fresh(paras(of('geography'))), ...(past.length ? past : fresh(paras(v.canon))), ...fresh(paras(of('conflict')))] },
      { k: 'who', h: '會遇到的人', who: (v.characters || []).filter(c => str(c.name)).map(c => [str(c.name), str(c.identity)]) },
      { k: 'rules', h: '要記住的規則', li: fresh([...list(of('rules')), ...list(of('limits'))]) },
      { k: 'me', h: '你扮演', p: o.role === false || !me ? [] : [me] },
      { k: 'goal', h: !o.seat && !o.both ? '玩家要做的事' : duo ? '你們要做的事' : '你要做的事', p: fresh(paras(v.goal)) }
    ];
    return out.filter(s => s.era || (s.p || []).length || (s.li || []).length || (s.who || []).length);
  }

  /* rows：{ round, list: [{ n 名字, t 選了什麼, auto }] }，由下面兩個函式整理。state：手冊用的目前狀態。opening：劇本的開場，還停在開場時不重複放 */
  function recap({ rows, state, opening } = {}) {
    const l = (rows || []).map(r => ({ ...r, list: r.list.filter(x => str(x.t)) })).filter(r => r.list.length).slice(-ROUNDS); if (!l.length) return null;
    const s = state || {}, now = str(s.situation); return { rows: l, now: now && flat(now) !== flat(opening) ? now : '', at: [s.place, s.time].map(str).filter(Boolean).join('・') };
  }
  /* 劇本房間的選擇紀錄（js/play.js 的 R.picks）。觀戰時沒有自己的選擇 */
  const fromRoom = picks => (picks || []).map((p, i) => ({ round: i + 1, list: p.before ? [] : [{ n: '你', t: p.mine || (p.texts || [])[p.me], ...(p.auto ? { auto: true } : {}) }, ...(p.others || []).map(o => ({ n: o.name, t: o.t, ...(o.auto ? { auto: true } : {}) }))] }));
  /* AI 劇本的故事（studio 的 story）。還在選的那一輪不算，對方的選擇才不會提早露出來 */
  const own = (st, seat) => (st.mine || []).length < 2 && (st.mine || []).includes(seat);
  const fromStory = (st, nameOf) => (st.rounds || []).filter(r => r.round < st.round || st.phase !== 'choosing').map(r => ({ round: r.round, list: (r.decisions || []).map(d => ({ n: own(st, d.seat) ? '你' : nameOf(d.seat), t: d.text, ...(d.kind === 'auto' ? { auto: true } : {}) })).sort((a, b) => (b.n === '你') - (a.n === '你')) }));
  return { ROUNDS, background, recap, fromRoom, fromStory };
});
