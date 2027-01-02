/* =====================================================================
 * 鏡伴 Meeror｜劇本封面：作者自己上傳，一部劇本一張
 * ---------------------------------------------------------------------
 * 瀏覽器與伺服器共用。劇本的 cover 欄位有三種：
 *   file:cv….jpg  作者上傳的圖，檔案由 files 存取（伺服器是資料夾或物件儲存，瀏覽器是 IndexedDB）
 *   SC001         以前從素材庫選的場景圖，照樣顯示
 *   空的          還沒上傳，先用這個主題的預設圖
 * 遊玩時的背景和封面無關：由 AI 依當下的劇情從素材庫挑（scenes.js），一場可以換很多張。
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./scenes.js'), require('./themes.js')); else { const E = root.MeerorEngine; E.covers = make(E.scenes, E.themes); }
})(typeof self !== 'undefined' ? self : this, function (SC, TH) {
  const FILE = { maxBytes: 3 * 1048576, minSide: 480, maxSide: 4096, sendSide: 1440 }, DAY = 864e5;
  const TABLES = { cover_files: { cols: ['owner_id', 'mime', 'width', 'height', 'bytes', 'created_at'], json: [] } }, INDEX = { cover_files: ['owner_id'] };
  /* 還沒有封面時，每個主題先用哪一張場景圖 */
  const PLAIN = { romance: 'SC004', suspense: 'SC002', ancient: 'SC005', scifi: 'SC001', heartwarming: 'SC006', thriller: 'SC005', adventure: 'SC003', period: 'BG016', disaster: 'SC002', other: 'SC006' };
  const keyOf = v => { const k = String(v || '').startsWith('file:') ? String(v).slice(5) : ''; return /^cv[a-z0-9]{12,40}\.(webp|jpg|png)$/.test(k) ? k : ''; };
  /* 這部劇本對應的場景圖編號。s：{ cover, theme } */
  const sceneOf = s => /^SC\d+$/.test(s.cover || '') ? s.cover : PLAIN[(TH.themeOf(s.theme) || {}).key] || PLAIN.other;
  /* 畫面用的封面。上傳的圖沒有時間、天氣這些標籤，色調與氣氛沿用主題預設圖的；圖讀不到時（例如換了裝置）也改用它，所以帶著 plain_uri。library 是素材庫的場景圖 */
  function asset(s, library) {
    const base = library.find(a => a.scene_asset_id === sceneOf(s)) || library.find(a => a.scene_asset_id === PLAIN[(TH.themeOf(s.theme) || {}).key]) || library[0]; if (!keyOf(s.cover)) return base || null;
    return { ...base, scene_asset_id: '', base_id: base ? base.scene_asset_id : '', name: '作者上傳的封面', asset_uri: s.cover, thumbnail_uri: s.cover, plain_uri: base ? base.asset_uri : '', upload: true };
  }
  /* 不能用的原因，可以用就是空字串。m 是 scenes.js 的 inspect 讀到的內容 */
  function why(m, bytes) {
    if (!m || !m.width || !m.height) return '封面只能用 JPEG、PNG 或 WebP 圖片'; if (bytes > FILE.maxBytes) return `封面不能超過 ${FILE.maxBytes / 1048576} MB`;
    return Math.min(m.width, m.height) < FILE.minSide ? `圖片太小（${m.width}×${m.height}），短邊至少要 ${FILE.minSide}` : Math.max(m.width, m.height) > FILE.maxSide ? `圖片太大（${m.width}×${m.height}），長邊最多 ${FILE.maxSide}` : '';
  }
  /* files：{ put, remove }。used 回傳其他地方還在用的封面（操作版的作品存在模擬資料裡） */
  function create({ store, files, used = async () => [], clock = () => Date.now() }) {
    const rid = () => 'cv' + [...crypto.getRandomValues(new Uint8Array(18))].map(b => (b % 36).toString(36)).join('');
    /* 存一張封面，回傳可以寫進 cover 欄位的值。bytes 是 Uint8Array */
    async function upload(u, bytes) {
      const m = SC.inspect(bytes), e = why(m, bytes.length); if (e) SC.no(e); const id = rid() + '.' + m.ext; await files.put(id, bytes, m.mime);
      await store.batch([{ put: 'cover_files', row: { id, owner_id: u, mime: m.mime, width: m.width, height: m.height, bytes: bytes.length, created_at: new Date(clock()).toISOString() } }]); return { cover: 'file:' + id, width: m.width, height: m.height };
    }
    const system = {
      /* 只能用自己上傳的圖 */
      async owns(u, cover) { const r = keyOf(cover) && await store.get('cover_files', keyOf(cover)); return !!r && r.owner_id === u; },
      async canServe(key) { return !!await store.get('cover_files', key); },
      /* 上傳後超過一天，沒有任何劇本、劇集或保存的故事在用的圖 */
      async sweep() {
        const old = (await store.find('cover_files', {})).filter(f => clock() - Date.parse(f.created_at) > DAY); if (!old.length) return 0; const more = new Set(await used()); let n = 0;
        for (const f of old) { const uri = 'file:' + f.id; if (more.has(uri) || (await store.find('scripts', { cover: uri })).length || (await store.find('story_records', { cover: uri })).length || (await store.find('series', { cover: uri })).length) continue; await files.remove(f.id); await store.batch([{ del: 'cover_files', id: f.id }]); n++; } return n;
      }
    };
    return { upload, system };
  }
  return { TABLES, INDEX, FILE, PLAIN, keyOf, sceneOf, asset, why, create };
});
