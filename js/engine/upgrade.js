/* =====================================================================
 * 鏡伴 Meeror｜舊的劇本類型轉成主題與分類標籤（2027-01）
 * ---------------------------------------------------------------------
 * 已經存在的劇本、草稿與訪談只轉一次，之後開啟不再動。對應的規則在 themes.js。
 *   genres（1 到 3 種類型）→ theme、tags
 *   themes（自由填寫的主題標籤）→ keywords
 * 原本的兩個欄位留在資料表裡不刪，要查舊資料時還在。素材庫的標籤由 scenes.js 與 music.js 各自轉換。
 * 另外 looks() 幫沒有選過介面風格的劇本補上預設的那一種。
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./themes.js'), require('./looks.js')); else { const E = root.MeerorEngine; E.upgrade = make(E.themes, E.looks); }
})(typeof self !== 'undefined' ? self : this, function (T, LK) {
  const put = (t, row) => ({ put: t, row }), del = (t, id) => ({ del: t, id }), MOVED = { 'basic.genres': ['basic.theme', 'basic.tags'], 'basic.themes': ['basic.keywords'] };
  const paths = l => Array.isArray(l) ? [...new Set(l.flatMap(p => p === 'basic.genres' ? ['basic.theme'] : MOVED[p] || [p]))] : l;
  /* 訪談的設定：{ 'basic.genres': { value, … } } → 主題與標籤各一筆，原話與來源照舊 */
  function facts(o) {
    const out = {}; Object.entries(o || {}).forEach(([p, f]) => {
      if (p === 'basic.themes') { out['basic.keywords'] = f; return; } if (p !== 'basic.genres') { out[p] = f; return; }
      const n = T.fromGenres(f.value); if (n.theme) out['basic.theme'] = { ...f, value: n.theme }; if (n.tags.length) out['basic.tags'] = { ...f, value: n.tags };
    }); return out;
  }
  const row = r => ({ ...r, ...T.fromGenres(r.genres), keywords: r.themes || [], music: r.music || '' });
  /* 劇本引擎的資料。回傳轉了幾部 */
  async function scripts(store) {
    const old = (await store.find('scripts', {})).filter(r => r.theme == null); if (!old.length) return 0;
    for (const r of old) {
      const ops = [put('scripts', row(r))], iv = await store.get('interview_sessions', r.id), ids = { genres: ['theme', 'tags'], themes: ['keywords'] };
      if (iv) ops.push(put('interview_sessions', { ...iv, facts: facts(iv.facts), guesses: facts(iv.guesses), skipped: paths(iv.skipped), asked: paths(iv.asked), question: iv.question && MOVED[iv.question.path] ? { ...iv.question, path: MOVED[iv.question.path][0] } : iv.question }));
      for (const c of await store.find('script_confirmations', { script_id: r.id, module: 'basic' })) if (ids[c.field]) ops.push(del('script_confirmations', c.id), ...ids[c.field].filter(k => k !== 'tags' || T.fromGenres(r.genres).tags.length).map(k => put('script_confirmations', { ...c, id: `${r.id}:basic:${k}`, field: k })));
      for (const g of await store.find('script_suggestions', { script_id: r.id, module: 'basic' })) { if (g.field === 'themes') ops.push(put('script_suggestions', { ...g, field: 'keywords' })); if (g.field === 'genres') { const n = T.fromGenres(g.value); ops.push(del('script_suggestions', g.id), ...[['theme', n.theme], ['tags', n.tags]].filter(([, v]) => v && v.length).map(([k, v]) => put('script_suggestions', { ...g, id: g.id + '-' + k, field: k, value: v }))); } }
      await store.batch(ops);
    }
    return old.length;
  }
  /* 介面風格（2027-01）：以前的劇本與草稿沒有選過，補上主題對應的那一種，不會被「還沒選」擋住。回傳補了幾部 */
  async function looks(store) { const old = (await store.find('scripts', {})).filter(r => r.look == null); if (old.length) await store.batch(old.map(r => put('scripts', { ...r, look: r.theme ? LK.forTheme(r.theme) : '' }))); return old.length; }
  return { scripts, looks, facts };
});
