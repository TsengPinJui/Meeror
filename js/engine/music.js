/* =====================================================================
 * 鏡伴 Meeror｜素材庫的音樂：每個主題一首通用音樂，其餘依分類標籤增加
 * ---------------------------------------------------------------------
 * 瀏覽器與伺服器共用，和場景圖（scenes.js）同一個素材庫、同一份主題清單（themes.js）。
 *   create   資料庫裡的音樂。list 回傳每個主題現在播哪一首，以及作者可以選的全部音樂
 *   pick     選出這一局要播的那一首：作者選的 → 這個主題的通用音樂 → 備用主題的
 *   suit     作者選音樂時的排列：同主題的在前，接著是標籤符合的
 * 後台（新增、換通用音樂、授權）在 admin/music.js，App 不載入。播放在 js/music.js。
 *
 * 加一個新主題時，在 themes.js 加好之後，這裡的 SEED 補一首、assets/music/CREDITS.md 寫上來源，test/music.test.js 會檢查有沒有漏。
 * 加一首給分類標籤用的音樂，同樣加在 SEED：themes 留空，tags 寫適合的標籤。
 * 已經在使用中的資料庫會自動補上新音樂和新主題；管理者在後台改過的不會被蓋掉。
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./themes.js')); else { const E = root.MeerorEngine = root.MeerorEngine || {}; E.music = make(E.themes); }
})(typeof self !== 'undefined' ? self : this, function (TH) {
  const FALLBACK = 'other', CHECKED = 'Claude（依來源紀錄核對）';
  /* 內建的音檔頭尾各多留半秒，循環點放在裡面，所以不受 MP3 編碼補白影響 */
  const PD = { source: 'FreePD.com（網站已關閉，檔案取自 CC0 音樂備份）', source_url: 'https://github.com/SoundSafari/CC0-1.0-Music', license: 'CC0 1.0（公眾領域）', scope: '可商用、可修改，不需要標示作者', note: '' }, NAMED = { note: '作者自己網站上的版本可能要標示作者，所以保留作者名稱' };
  const FMA = (album, url) => ({ source: 'Free Music Archive，專輯 ' + album, source_url: url }), DRONE = FMA('100 Ambient Atmospheric Soundtracks', 'https://freemusicarchive.org/music/John_Bartmann/100-ambient-atmospheric-soundtracks-straylight-drones-collection');
  /* theme：這首是哪個主題的通用音樂，空的表示只給標籤用。tags：適合的分類標籤，作者選音樂時會排在前面 */
  const track = (id, theme, tags, file, name, artist, len, rights) => ({ id, name, artist, themes: theme ? [theme] : [], tags: tags.split(' '), asset_uri: `assets/music/${file}.mp3`, mime: 'audio/mpeg', bytes: 0, duration: Math.round((len + 1) * 10) / 10, loop_start: .5, loop_end: Math.round((.5 + len) * 1e4) / 1e4, usage_rights: { ...PD, holder: artist, ...rights }, rights_status: 'confirmed', rights_confirmed_by: CHECKED, rights_confirmed_at: '2027-01-02T14:30:00.000Z', heard: 0, status: 'active' });
  const SEED = [
    track('MU001', 'scifi', '宇宙 科技', 'scifi', 'Infinite Wonder', 'Kevin MacLeod', 121.212),
    track('MU002', 'suspense', '推理 虛幻', 'suspense', 'Mysterious Lights', 'Bryan Teoh', 123.4286),
    track('MU003', '', '推理 職業 富二代', 'detective', 'Satin Danger', 'Kevin MacLeod', 134.4384),
    track('MU004', 'other', '療癒 清新 自然', 'healing', 'Kalimba Relaxation Music', 'Kevin MacLeod', 97.5725, NAMED),
    track('MU005', '', '魔幻 玄幻 虛幻 架空', 'fantasy', 'Painting Room', 'Kevin MacLeod', 90.7236),
    track('MU006', 'adventure', '異國 自然 生存', 'montagne', 'La montagne', 'Komiku', 88.6154, FMA('It’s time for adventure !', 'https://freemusicarchive.org/music/Komiku/Its_time_for_adventure_/Komiku_-_Its_time_for_adventure_-_07_La_montagne/')),
    track('MU007', 'period', '青春 戀愛 清新 家族 時代', 'youth', 'Lovely Piano Song', 'Rafael Krux', 57.5999),
    track('MU008', 'heartwarming', '日常 溫馨 職業 鄉村', 'daily', 'Study and Relax', 'Kevin MacLeod', 106.6667, NAMED),
    track('MU009', 'romance', '戀愛 溫馨 兩人', 'romance', 'Romantic Inspiration', 'Rafael Krux', 91.1759),
    track('MU010', 'ancient', '穿越 宮鬥 帝王 武俠 修仙', 'ancient', 'Modern Asia', 'John Bartmann', 96.9759, DRONE),
    track('MU011', 'thriller', '靈異 怪物 生化', 'thriller', 'Breathing Down My Neck', 'John Bartmann', 99.5656, DRONE),
    track('MU012', 'disaster', '災難 生存 生化', 'disaster', 'After the End', 'Rafael Krux', 70.8083),
    track('MU013', '', '戰爭 武俠 帝王 政治', 'honor', 'Honor Bound', 'Bryan Teoh', 76.8039),
    track('MU014', '', '逆襲 成長 白手起家 重生', 'inspiration', 'Inspiration', 'Rafael Krux', 87.9993),
    track('MU015', '', '可愛 動物 養成', 'bunny', 'My Giant Bunny Friend', 'Bryan Teoh', 112.9412),
    track('MU016', '', '遊戲 賽博 科技', 'arcade', 'Level 2', 'HoliznaCC0', 74.1738, FMA('Chiptunes', 'https://freemusicarchive.org/music/holiznacc0/chiptunes'))
  ];
  const SEED_THEMES = Object.fromEntries(SEED.filter(t => t.themes.length).map(t => [t.themes[0], t.id]));

  const TABLES = {
    music_assets: { cols: ['name', 'artist', 'themes', 'tags', 'asset_uri', 'mime', 'bytes', 'duration', 'loop_start', 'loop_end', 'usage_rights', 'rights_status', 'rights_confirmed_by', 'rights_confirmed_at', 'heard', 'status', 'created_by', 'updated_by', 'created_at', 'updated_at'], json: ['themes', 'tags', 'usage_rights'] },
    music_themes: { cols: ['default_asset_id', 'updated_by', 'updated_at'], json: [] },   // id 是主題代號，和 scene_tags 的主題相同
    music_files: { cols: ['mime', 'duration', 'bytes', 'hash', 'created_by', 'created_at'], json: [] }
  };
  const INDEX = { music_assets: ['asset_uri'], music_files: ['hash'] }, LIBRARY = Object.keys(TABLES);   // 全部是共用素材，清空個人資料時保留
  const ROUTES = [['GET', '/music', 'list']];   // 後台的介面在 admin/music.js，不放進 App

  /* lib 是 list 的結果，s 是這一局的 { theme, music }，theme 用名稱或代號都可以。沒有可以播的就回傳 null，遊戲安靜地繼續 */
  function pick(lib, s) {
    const own = s && s.music && lib.tracks.find(t => t.music_asset_id === s.music); if (own) return own;
    const on = k => k && lib.themes.find(t => (t.key === k || t.name === k) && t.music), t = on(s && s.theme) || on(lib.fallback); return t ? t.music : null;
  }
  /* 作者選音樂時的排列。fit：theme 是這個主題的，tags 是標籤有符合的 */
  function suit(lib, s) {
    const t = TH.themeOf(s && s.theme), mine = TH.cleanTags(s && s.tags), rank = { theme: 0, tags: 1, '': 2 }, gen = pick(lib, { theme: s && s.theme });
    return lib.tracks.map((x, i) => ({ ...x, i, hits: x.tags.filter(k => mine.includes(k)).length, fit: t && (x.themes.includes(t.key) || (gen && gen.music_asset_id === x.music_asset_id)) ? 'theme' : x.tags.some(k => mine.includes(k)) ? 'tags' : '' })).sort((a, b) => rank[a.fit] - rank[b.fit] || b.hits - a.hits || a.i - b.i).map(({ i, hits, ...x }) => x);
  }
  const play = (a, url) => ({ music_asset_id: a.id, name: a.name, artist: a.artist, asset_uri: url, loop_start: a.loop_start, loop_end: a.loop_end }), choice = (a, url) => ({ ...play(a, url), themes: a.themes, tags: a.tags || [] });
  /* 後端還沒有 GET /music 時用：只有跟著 App 的音樂。names 是主題代號對應的名稱 */
  const builtIn = names => ({ fallback: FALLBACK, themes: names.map(({ key, name }) => { const a = SEED.find(t => t.id === SEED_THEMES[key]); return { key, name, music: a ? play(a, a.asset_uri) : null }; }), tracks: SEED.map(a => choice(a, a.asset_uri)) });

  /* scenes：同一個資料庫的 scenes.create() 結果，主題清單、檔案存取與寫入排隊都和它共用 */
  function create({ scenes, clock = () => Date.now() }) {
    const { store, files, usable, put, del } = scenes.core, now = () => new Date(clock()).toISOString(), same = (a, b) => Object.keys(b).every(k => JSON.stringify(a[k]) === JSON.stringify(b[k]));
    let ready = null;
    /* 補上還沒有的內建音樂與主題。內建的換曲時跟著換；管理者改過的資料不動，除非音檔已經換掉，舊檔不在了 */
    async function seed() {
      await scenes.core.init(); const at = now(), own = { created_by: 'seed', updated_by: 'seed', created_at: at, updated_at: at }, [rows, themes, tags] = await Promise.all([store.find('music_assets', {}), store.find('music_themes', {}), store.find('scene_tags', { kind: 'genre' })]), ops = [], fresh = r => r.updated_by === 'seed';
      /* 換成主題之前的資料：舊題材改成主題，原本的題材名稱留在標籤裡 */
      const gone = k => TH.OLD_KEYS[k] && !tags.some(t => t.key === k), old = rows.filter(r => r.status !== 'deleted' && (r.themes.some(gone) || !r.tags)).map(r => { const was = r.themes.filter(gone).map(k => TH.OLD[TH.OLD_KEYS[k]]); return Object.assign(r, { themes: [...new Set(r.themes.filter(k => !gone(k)).concat(was.map(o => TH.themeOf(o.theme).key)))], tags: [...new Set((r.tags || []).concat(was.map(o => o.tag).filter(Boolean)))] }); });
      old.forEach(r => ops.push(put('music_assets', r))); themes.filter(t => gone(t.id)).forEach(t => ops.push(del('music_themes', t.id)));
      SEED.forEach(s => { const r = rows.find(x => x.id === s.id); if (!r || (r.status !== 'deleted' && r.created_by === 'seed' && (fresh(r) ? !same(r, s) : r.asset_uri !== s.asset_uri))) ops.push(put('music_assets', { ...s, ...own })); });
      let pos = tags.reduce((m, t) => Math.max(m, t.pos + 1), 0);
      Object.entries(SEED_THEMES).forEach(([key, id]) => {
        const r = themes.find(x => x.id === key); if (r && !(fresh(r) && r.default_asset_id !== id)) return; ops.push(put('music_themes', { id: key, default_asset_id: id, updated_by: 'seed', updated_at: at }));
        const name = !r && !tags.some(t => t.key === key) && scenes.core.seedName('genre', key); if (name) ops.push(put('scene_tags', { id: 'genre:' + key, kind: 'genre', key, name, pos: pos++, created_at: at }));   // 第一次出現的主題。後台刪掉的標籤不會再補回來
      });
      if (ops.length) await store.batch(ops);
    }
    const init = () => ready || (ready = seed().catch(e => { ready = null; throw e; }));
    const link = async uri => String(uri || '').startsWith('file:') ? files.url(uri.slice(5)) : uri && files.builtin ? files.builtin(uri) : uri || '';   // builtin：跟著 App 的素材搬上雲端後改從素材庫讀，只有伺服器會給
    async function all() { await init(); return (await store.find('music_assets', {})).filter(a => a.status !== 'deleted').map(a => ({ ...a, heard: !!a.heard })).sort((a, b) => a.id < b.id ? -1 : 1); }
    /* 每個主題現在播哪一首。通用音樂不能用時（授權收回、停用），改用同主題的其他音樂 */
    async function themes() {
      await init(); const [l, tags, set] = await Promise.all([all(), scenes.core.vocab().then(v => v.tags.genre), store.find('music_themes', {})]);   // 先補完新主題再讀主題清單
      return tags.map(({ key, name }) => { const id = (set.find(t => t.id === key) || {}).default_asset_id || '', d = l.find(a => a.id === id); return { key, name, default_asset_id: d ? id : '', music: d && usable(d) ? d : l.find(a => a.themes.includes(key) && usable(a)) || null }; });
    }
    const api = { async list() { const l = await Promise.all((await all()).filter(usable).map(async a => { const url = await link(a.asset_uri); return url && choice(a, url); })); return { fallback: FALLBACK, tracks: l.filter(Boolean), themes: await Promise.all((await themes()).map(async ({ key, name, music }) => { const url = music && await link(music.asset_uri); return { key, name, music: url ? play(music, url) : null }; })) }; } };
    const system = {
      /* 音檔能不能對外提供：授權被判定不可使用後就不再送出 */
      async canServe(key) { return (await store.find('music_assets', { asset_uri: 'file:' + key })).every(a => a.rights_status !== 'rejected'); },
      /* 上傳後超過一天沒有存成素材的音檔 */
      async sweep() { const used = new Set((await store.find('music_assets', {})).map(a => a.asset_uri)), old = (await store.find('music_files', {})).filter(f => !used.has('file:' + f.id) && clock() - Date.parse(f.created_at) > 864e5); for (const f of old) { await files.remove(f.id); await store.batch([del('music_files', f.id)]); } return old.length; }
    };
    return { api, system, core: { ...scenes.core, now, init, all, themes, link }, forUser: u => ({ list: () => api.list(u) }) };
  }
  return { TABLES, INDEX, LIBRARY, ROUTES, SEED, SEED_THEMES, FALLBACK, CHECKED, pick, suit, builtIn, create };
});
