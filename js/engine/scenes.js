/* =====================================================================
 * 鏡伴 Meeror｜劇本背景庫：所有劇本共用的場景素材、場景判斷與檢索
 * ---------------------------------------------------------------------
 * 瀏覽器與伺服器共用，和劇本引擎分開：沒有這個模組時，故事照樣能玩，只是沒有背景圖。
 *   clean    把 AI 輸出的場景需求整理成固定格式，不認識的值丟掉，不採用任何素材編號
 *   decide   要沿用、只調氣氛，還是重新找圖
 *   search   依標籤評分與逐層回退，選出一張圖
 *   create   管理後台、故事中的場景狀態與使用紀錄
 * 圖檔不進資料庫：資料表只記檔名，檔案由 files 存取（伺服器是資料夾或物件儲存，瀏覽器是 IndexedDB）。
 * 之後接 AI 即時生圖時，在 create 的 sources 加一個來源，畫面不用改。
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else { const E = root.MeerorEngine = root.MeerorEngine || {}; E.scenes = make(); }
})(typeof self !== 'undefined' ? self : this, function () {
  const pairs = s => s.trim().split(/\s+/).map(x => x.split(':'));

  /* ---------- 初始的分類與標籤。只在資料庫是空的時候寫入，之後一律以後台的內容為準 ---------- */
  const SEED_CATEGORIES = [
    ['nature', '自然場景', 'forest:森林 grassland:草原 beach:海邊 snow_mountain:雪山 desert:沙漠 lake:湖泊 river:河流 cave:洞穴 canyon:峽谷 volcano:火山 garden:花園 cliff:懸崖'],
    ['city', '城市與戶外', 'street:城市街道 square:廣場 market:市集 park:公園 station:車站 harbor:港口 village:村莊 castle:城堡外觀 ruined_city:廢棄都市 country_road:鄉間道路 shopping_street:商店街 rooftop:屋頂 footbridge:天橋'],
    ['indoor', '室內場景', 'room:一般房間 living_room:客廳 bedroom:臥室 restaurant:餐廳 cafe:咖啡廳 library:圖書館 classroom:學校教室 office:辦公室 laboratory:實驗室 hospital:醫院 temple:神殿 tavern:酒館 hotel:旅館 basement:地下室 museum:博物館 cinema:電影院'],
    ['fantasy', '奇幻與特殊', 'starry_sky:星空 magic_forest:魔法森林 otherworld:異世界 dreamscape:夢境空間 magic_circle:魔法陣 floating_island:浮空島 future_city:未來都市 space_station:太空站 virtual_world:虛擬世界 mystic_ruins:神秘遺跡 labyrinth:地下迷宮 altar:神秘祭壇']
  ].map(([key, name, subs]) => ({ key, name, subs: pairs(subs).map(([key, name]) => ({ key, name })) }));
  const KINDS = { time_of_day: '時間', weather: '天氣', mood: '氛圍', genre: '題材', style: '美術風格' };
  const SEED_TAGS = {
    time_of_day: 'dawn:黎明 day:白天 dusk:黃昏 night:夜晚', weather: 'clear:晴朗 cloudy:多雲 foggy:起霧 rain:下雨 storm:暴風雨 snow:下雪',
    mood: 'romantic:浪漫 tense:緊張 mysterious:神秘 warm:溫馨 dangerous:危險 calm:平靜 lonely:孤獨 sad:哀傷 joyful:歡樂 epic:壯闊 eerie:詭譎',
    genre: 'fantasy:奇幻 scifi:科幻 suspense:懸疑 mystery:推理 healing:療癒 youth:青春 daily:日常 adventure:冒險', style: 'realistic_illustration:寫實插畫 anime:動畫風 watercolor:水彩 photo:攝影 three_d:3D'
  };
  /* 第一批圖：App 原本就有的 7 張。來源查得到，但授權還沒由專案負責人確認，所以是「試用」，不是正式可用 */
  const OWN = { source: '專案自製：由 Claude 撰寫的 Python 程式算圖產生，沒有使用外部圖片、圖庫或生圖工具', source_url: '', license: '專案自製，無第三方素材', scope: 'App 內背景與劇本封面', holder: '鏡伴 Meeror 專案', note: '來源已查證，等專案負責人確認後才能改為正式啟用' };
  const seedAsset = (id, name, category, subcategory, time_of_day, weather, mood, genre_tags, file) => ({ scene_asset_id: id, name, category, subcategory, time_of_day, weather, mood, genre_tags, visual_style: 'realistic_illustration', aspect_ratio: '2:3', resolution: '960x1440', asset_uri: `assets/scenes/${file}.webp`, usage_rights: OWN });
  const SEED_ASSETS = [
    seedAsset('SC001', '星港夜空', 'fantasy', 'starry_sky', 'night', 'clear', ['romantic', 'calm', 'epic'], ['scifi', 'healing'], 'space'),
    seedAsset('SC002', '霧中老街', 'city', 'street', 'night', 'foggy', ['mysterious', 'lonely'], ['suspense', 'mystery'], 'fogcity'),
    seedAsset('SC003', '黃昏森林', 'nature', 'forest', 'dusk', 'clear', ['warm', 'calm'], ['fantasy', 'adventure', 'healing'], 'forest'),
    seedAsset('SC004', '黎明海邊', 'nature', 'beach', 'dawn', 'clear', ['romantic', 'calm'], ['daily', 'youth', 'healing'], 'sea'),
    seedAsset('SC005', '古老神殿', 'indoor', 'temple', 'night', 'any', ['dangerous', 'mysterious'], ['fantasy', 'adventure'], 'temple'),
    seedAsset('SC006', '暖燈室內', 'indoor', 'room', 'night', 'any', ['warm', 'calm'], ['daily', 'suspense', 'healing'], 'room'),
    seedAsset('SC007', '星雲深處', 'fantasy', 'starry_sky', 'night', 'clear', ['tense', 'mysterious'], ['scifi'], 'nebula')
  ];
  const SEED_DEFAULT = { nature: 'SC003', city: 'SC002', indoor: 'SC006', fantasy: 'SC001' };

  const TABLES = {
    scene_assets: { cols: ['name', 'category', 'subcategory', 'time_of_day', 'weather', 'visual_style', 'aspect_ratio', 'resolution', 'bytes', 'mime', 'asset_uri', 'thumbnail_uri', 'focus_x', 'focus_y', 'usage_rights', 'rights_status', 'rights_confirmed_by', 'rights_confirmed_at', 'safety_checked', 'status', 'source', 'created_by', 'created_at', 'updated_at'], json: ['usage_rights'] },
    scene_categories: { cols: ['parent_id', 'name', 'pos', 'default_asset_id', 'created_at', 'updated_at'], json: [] },
    scene_tags: { cols: ['kind', 'key', 'name', 'pos', 'created_at'], json: [] },
    scene_asset_tags: { cols: ['asset_id', 'tag_id'], json: [] },
    scene_usage_logs: { cols: ['asset_id', 'story_id', 'script_id', 'round', 'reason', 'level', 'match_score', 'category', 'subcategory', 'created_at'], json: [] },
    scene_sessions: { cols: ['script_id', 'asset_id', 'source', 'need', 'effects', 'level', 'match_score', 'round', 'updated_at'], json: ['need', 'effects'] },
    scene_files: { cols: ['kind', 'mime', 'width', 'height', 'bytes', 'hash', 'created_by', 'created_at'], json: [] }
  };
  const INDEX = { scene_categories: ['parent_id'], scene_tags: ['kind'], scene_asset_tags: ['asset_id', 'tag_id'], scene_usage_logs: ['asset_id', 'story_id', 'level'], scene_files: ['hash'], scene_assets: ['status', 'asset_uri'] };
  const LIBRARY = ['scene_assets', 'scene_categories', 'scene_tags', 'scene_asset_tags', 'scene_files'];   // 共用圖庫，不是個人資料。清空個人資料時保留
  const ROUTES = [
    ['GET', '/scenes', 'list'], ['GET', '/scenes/vocab', 'vocab'], ['POST', '/scenes/resolve', 'resolve'],
    ['GET', '/admin/scenes/me', 'me'], ['POST', '/admin/scenes/login', 'login'], ['GET', '/admin/scenes/summary', 'summary'], ['POST', '/admin/scenes/try', 'tryNeed'],
    ['GET', '/admin/scenes/assets', 'assets'], ['POST', '/admin/scenes/assets', 'addAssets'], ['PATCH', '/admin/scenes/assets', 'patchAssets'],
    ['GET', '/admin/scenes/assets/:id', 'asset'], ['PATCH', '/admin/scenes/assets/:id', 'patchAsset'], ['DELETE', '/admin/scenes/assets/:id', 'removeAsset'],
    ['POST', '/admin/scenes/categories', 'addCategory'], ['PATCH', '/admin/scenes/categories/:id', 'patchCategory'], ['DELETE', '/admin/scenes/categories/:id', 'removeCategory'],
    ['POST', '/admin/scenes/tags', 'addTag'], ['PATCH', '/admin/scenes/tags/:id', 'patchTag'], ['DELETE', '/admin/scenes/tags/:id', 'removeTag']
  ];   // 上傳圖檔是另一條 POST /admin/scenes/files?kind=image｜thumb，直接送檔案內容

  /* ---------- 圖檔：格式、尺寸與比例 ---------- */
  const RATIOS = { '9:16': 9 / 16, '1:1': 1, '16:9': 16 / 9 }, RATIO_ORDER = ['9:16', '1:1', '16:9'];
  const FILE = { maxBytes: 8 * 1024 * 1024, minSide: 720, maxSide: 4096, thumbMax: 400 * 1024 };
  const ratioOf = (w, h) => Object.keys(RATIOS).find(k => Math.abs(w / h / RATIOS[k] - 1) <= .02) || '';
  /* 從檔頭讀出真正的格式與尺寸，不相信副檔名。只收 JPEG、PNG、WebP */
  function inspect(b) {
    const u16 = i => b[i] << 8 | b[i + 1], le = (i, n) => { let v = 0; for (let k = n - 1; k >= 0; k--) v = v * 256 + b[i + k]; return v; }, str = (i, n) => String.fromCharCode(...b.slice(i, i + n));
    if (!b || b.length < 32) return null;
    if (b[0] === 0x89 && str(1, 3) === 'PNG' && str(12, 4) === 'IHDR') return { mime: 'image/png', ext: 'png', width: u16(16) * 65536 + u16(18), height: u16(20) * 65536 + u16(22) };
    if (str(0, 4) === 'RIFF' && str(8, 4) === 'WEBP') {
      const k = str(12, 4), m = { mime: 'image/webp', ext: 'webp' };
      if (k === 'VP8X') return { ...m, width: 1 + le(24, 3), height: 1 + le(27, 3) };
      if (k === 'VP8 ' && b[23] === 0x9d && b[24] === 1 && b[25] === 0x2a) return { ...m, width: le(26, 2) & 0x3fff, height: le(28, 2) & 0x3fff };
      if (k === 'VP8L' && b[20] === 0x2f) { const v = le(21, 4); return { ...m, width: 1 + v % 16384, height: 1 + Math.floor(v / 16384) % 16384 }; } return null;
    }
    if (b[0] === 0xff && b[1] === 0xd8) for (let i = 2; i + 9 < b.length;) { if (b[i] !== 0xff) return null; const k = b[i + 1]; if (k === 0xff) { i++; continue; } if (k >= 0xc0 && k <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(k)) return { mime: 'image/jpeg', ext: 'jpg', width: u16(i + 7), height: u16(i + 5) }; i += 2 + u16(i + 2); }
    return null;
  }
  /* 回傳不能用的原因，可以用就是空字串 */
  function fileWhy(m, bytes, kind) {
    if (!m || !m.width || !m.height) return '只能上傳 JPEG、PNG 或 WebP 圖片'; if (kind === 'thumb') return bytes > FILE.thumbMax ? '縮圖太大' : '';
    if (bytes > FILE.maxBytes) return `圖片不能超過 ${FILE.maxBytes / 1048576} MB`; if (Math.min(m.width, m.height) < FILE.minSide) return `圖片太小（${m.width}×${m.height}），短邊至少要 ${FILE.minSide}`; if (Math.max(m.width, m.height) > FILE.maxSide) return `圖片太大（${m.width}×${m.height}），長邊最多 ${FILE.maxSide}`;
    return ratioOf(m.width, m.height) ? '' : `比例不符（${m.width}×${m.height}），要是 9:16、1:1 或 16:9`;
  }

  /* ---------- 場景需求的格式 ---------- */
  const seedVocab = () => ({ categories: SEED_CATEGORIES, tags: Object.fromEntries(Object.entries(SEED_TAGS).map(([k, s]) => [k, pairs(s).map(([key, name]) => ({ key, name }))])) });
  /* 舊的劇本用中文的大分類，對應到新的子分類 */
  const OLD = { '太空': 'starry_sky', '城市': 'street', '雪原': 'snow_mountain', '室內': 'room' };
  const txt = (v, n) => typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, n) : '', list = v => Array.isArray(v) ? v : v == null || v === '' ? [] : [v], uniq = a => [...new Set(a)];
  const findKey = (l, v) => { const s = txt(v, 60); return s ? (l.find(x => x.key === s.toLowerCase()) || l.find(x => x.name === s) || {}).key || '' : ''; };
  const LEVEL = ['low', 'normal', 'high'], TONES = ['none', 'warm', 'cool', 'dim'];
  function cleanEffects(v) { const e = v && typeof v === 'object' ? v : {}; return { brightness: LEVEL.includes(e.brightness) ? e.brightness : 'normal', tone: TONES.includes(e.tone) ? e.tone : 'none', fog: e.fog === true, particles: e.particles !== false, blur: e.blur === true }; }
  /* o：{ vocab, genres } genres 是劇本的類型，AI 沒寫題材時使用。沒寫的欄位是空值，檢索時不計分 */
  function clean(v, o = {}) {
    const n = v && typeof v === 'object' && !Array.isArray(v) ? v : {}, V = o.vocab || seedVocab(), T = V.tags, subs = V.categories.flatMap(c => c.subs.map(s => ({ ...s, parent: c.key }))), pick = (k, x) => uniq(list(x).map(y => findKey(T[k], y)).filter(Boolean));
    const cat = findKey(V.categories, n.category), old = OLD[txt(n.category, 20)], hit = l => findKey(l, n.subcategory) || findKey(l, n.category) || (old && findKey(l, old)) || '', own = cat ? subs.filter(s => s.parent === cat) : subs, sub = hit(own) || hit(subs), at = subs.find(s => s.key === sub);
    const genre = pick('genre', n.genre_tags), ratio = uniq(list(n.aspect_ratio_preference).filter(r => r in RATIOS));
    return {
      scene_change: n.scene_change !== false, turning_point: n.turning_point === true, scene_description: txt(n.scene_description, 200),
      category: at ? at.parent : cat, subcategory: sub, time_of_day: findKey(T.time_of_day, n.time_of_day), weather: findKey(T.weather, n.weather), mood: pick('mood', n.mood).slice(0, 4), genre_tags: (genre.length ? genre : pick('genre', o.genres)).slice(0, 4),
      visual_style: findKey(T.style, n.visual_style), aspect_ratio_preference: ratio.length ? ratio.concat(RATIO_ORDER.filter(r => !ratio.includes(r))) : RATIO_ORDER.slice(), visual_effects: cleanEffects(n.visual_effects)
    };
  }
  /* 給劇本 AI 的說明。只有分類與標籤，不提素材編號；清單來自後台，新增分類後 AI 就會用 */
  const FORMAT = '{"scene_change":true,"turning_point":false,"scene_description":"一句話描述畫面","category":"","subcategory":"","time_of_day":"","weather":"","mood":[""],"genre_tags":[""],"visual_style":"","visual_effects":{"brightness":"low|normal|high","fog":false,"particles":true,"blur":false}}';
  function guide(vocab, now) {
    const V = vocab || seedVocab(), l = a => a.map(x => x.key + x.name).join('、'), T = V.tags;
    return `scene 是這一輪結束時玩家眼前的畫面，用來挑背景圖。${now ? `目前的背景：${[now.category, now.subcategory, now.time_of_day, now.weather].filter(Boolean).join('/') || '未指定'}，氛圍 ${now.mood.join('、') || '未指定'}。` : '還沒有背景，scene_change 填 true。'}
- 地點、時段或天氣真的改變時 scene_change 才是 true。還在同一個地方就填 false，不要因為換了一輪就改成 true；只是氣氛不同時也填 false，改 mood 和 visual_effects。
- 劇情重大轉折、同一個地方看起來完全不同時，scene_change 和 turning_point 都填 true。
- 下面的欄位只填代號（英文部分），沒有適合的填空字串。不要寫圖片或素材編號。
category 與 subcategory：${V.categories.map(c => `${c.key}${c.name}（${l(c.subs)}）`).join('；')}
time_of_day：${l(T.time_of_day)}｜weather：${l(T.weather)}｜mood（最多三個）：${l(T.mood)}｜genre_tags：${l(T.genre)}｜visual_style：${l(T.style)}`;
  }

  /* ---------- 判斷：要不要換背景 ---------- */
  /* prev 是 { need }，need 是上一次找圖時的需求。回傳 { search, reason } */
  function decide(prev, need) {
    if (!prev || !prev.need) return { search: true, reason: 'first' }; const p = prev.need, mood = need.mood.length && need.mood.join() !== p.mood.join(), keep = { search: false, reason: mood ? 'mood' : 'same' };
    if (!need.scene_change) return keep; const differ = k => need[k] && need[k] !== p[k];
    if (['category', 'subcategory', 'time_of_day', 'weather'].some(differ)) return { search: true, reason: 'moved' };
    return need.turning_point ? { search: true, reason: 'turn' } : keep;   // AI 說要換，但地點、時段、天氣都沒變：沿用
  }

  /* ---------- 檢索：評分與回退 ---------- */
  const WEIGHT = { category: 15, subcategory: 35, time_of_day: 15, weather: 8, mood: 12, genre_tags: 7, visual_style: 3, ratio: 5 }, NEAR = { dusk: ['night', 'dawn'], night: ['dusk'], dawn: ['day', 'dusk'], day: ['dawn'] }, PASS = .75;
  const share = (want, have) => want.filter(x => have.includes(x)).length / want.length;
  const timeFit = (a, n) => !n || a === 'any' || a === n ? 1 : (NEAR[n] || []).includes(a) ? .5 : 0;
  /* 0 到 1。需求沒寫的欄位不列入分母 */
  function score(a, n) {
    const part = {}; if (n.category) part.category = +(a.category === n.category); if (n.subcategory) part.subcategory = +(a.subcategory === n.subcategory); if (n.time_of_day) part.time_of_day = timeFit(a.time_of_day, n.time_of_day); if (n.weather) part.weather = +(a.weather === 'any' || a.weather === n.weather);
    if (n.mood.length) part.mood = share(n.mood, a.mood); if (n.genre_tags.length) part.genre_tags = share(n.genre_tags, a.genre_tags); if (n.visual_style) part.visual_style = +(a.visual_style === n.visual_style); const r = n.aspect_ratio_preference.indexOf(a.aspect_ratio); part.ratio = r < 0 ? 0 : 1 - r * .4;
    const ks = Object.keys(part), all = ks.reduce((s, k) => s + WEIGHT[k], 0); return Math.round(ks.reduce((s, k) => s + WEIGHT[k] * part[k], 0) / all * 100) / 100;
  }
  /* level：exact 符合、loose 同地點但標籤較寬鬆、near 同分類的相近氛圍或題材、category 分類預設、neutral 中性背景 */
  function search(assets, need, o = {}) {
    const same = assets.filter(a => (!need.category || a.category === need.category) && (!need.subcategory || a.subcategory === need.subcategory)), rank = l => l.map(a => ({ asset: a, score: score(a, need) })).sort((x, y) => y.score - x.score || (x.asset.scene_asset_id < y.asset.scene_asset_id ? -1 : 1));
    const hit = (l, level) => { const r = rank(l); if (!r.length) return null; const cur = o.current && r.find(x => x.asset.scene_asset_id === o.current && r[0].score - x.score <= .02); return { ...(cur || r[0]), level }; };   // 分數差不多時沿用目前這張，不為了一點差距換圖
    const akin = a => need.mood.some(m => a.mood.includes(m)) || need.genre_tags.some(g => a.genre_tags.includes(g)), placed = need.category || need.subcategory, none = { asset: null, score: 0, level: 'neutral' };
    if (placed) {
      const best = hit(same.filter(a => timeFit(a.time_of_day, need.time_of_day) > 0), 'exact'); if (best && best.score >= PASS) return best;
      const loose = hit(same, 'loose'); if (loose) return loose;
      const near = hit(assets.filter(a => a.category === need.category && akin(a)), 'near'); if (near) return near;
      const d = assets.find(a => a.scene_asset_id === (o.defaults || {})[need.category]); return d ? { asset: d, score: score(d, need), level: 'category' } : none;
    }
    return hit(assets.filter(akin), 'near') || none;   // AI 沒說在哪裡，只剩氛圍與題材可以比對
  }
  /* 畫面效果：AI 指定的加上圖和需求的落差。圖是白天、劇情在晚上時壓暗 */
  const MOOD_TONE = { warm: 'warm', romantic: 'warm', joyful: 'warm', mysterious: 'cool', lonely: 'cool', sad: 'cool', eerie: 'cool', tense: 'dim', dangerous: 'dim' };
  function effectsFor(need, asset) {
    const e = { ...need.visual_effects }; if (e.tone === 'none' && need.mood[0]) e.tone = MOOD_TONE[need.mood[0]] || 'none'; if (need.weather === 'foggy' && (!asset || asset.weather !== 'foggy')) e.fog = true;
    if (asset && need.time_of_day === 'night' && asset.time_of_day === 'day') { e.brightness = 'low'; e.tone = 'cool'; } return e;
  }

  const STATUS = { draft: '草稿', trial: '試用', active: '啟用', disabled: '停用' }, RIGHTS = { unconfirmed: '未確認', confirmed: '已確認', rejected: '不可使用' };
  class UserError extends Error { constructor(m, s) { super(m); this.status = s || 400; this.user = true; } }
  const no = (m, s) => { throw new UserError(m, s); };

  /* store：和劇本引擎同一個。files：{ put(key, bytes, mime), remove(key), url(key) }。
     admin：{ is(u), login(u, code) }。trial：試用中的素材能不能用在故事裡，正式環境要關掉 */
  function create({ store, files, admin, trial = false, sources, clock = () => Date.now() }) {
    const now = () => new Date(clock()).toISOString(), put = (t, row) => ({ put: t, row }), del = (t, id) => ({ del: t, id }), rid = p => p + [...crypto.getRandomValues(new Uint8Array(12))].map(b => (b % 36).toString(36)).join('');
    let ready = null, tail = Promise.resolve(); const serial = fn => { const r = tail.then(fn); tail = r.catch(() => {}); return r; };   // 寫入排隊，素材編號才不會重複
    async function seed() {
      if ((await store.find('scene_categories', {})).length) return; const at = now(), ops = [];
      SEED_CATEGORIES.forEach((c, i) => { ops.push(put('scene_categories', { id: c.key, parent_id: '', name: c.name, pos: i, default_asset_id: SEED_DEFAULT[c.key], created_at: at, updated_at: at })); c.subs.forEach((s, j) => ops.push(put('scene_categories', { id: s.key, parent_id: c.key, name: s.name, pos: j, default_asset_id: '', created_at: at, updated_at: at }))); });
      Object.entries(SEED_TAGS).forEach(([kind, s]) => pairs(s).forEach(([key, name], i) => ops.push(put('scene_tags', { id: kind + ':' + key, kind, key, name, pos: i, created_at: at }))));
      SEED_ASSETS.forEach(({ scene_asset_id: id, mood, genre_tags, ...a }) => { ops.push(put('scene_assets', { id, ...a, thumbnail_uri: '', bytes: 0, mime: 'image/webp', focus_x: 50, focus_y: 60, rights_status: 'unconfirmed', rights_confirmed_by: '', rights_confirmed_at: '', safety_checked: 1, status: 'trial', source: 'library', created_by: 'seed', created_at: at, updated_at: at }), ...tagOps(id, { mood, genre: genre_tags })); });
      await store.batch(ops);
    }
    const init = () => ready || (ready = seed().catch(e => { ready = null; throw e; }));
    const tagOps = (id, t) => Object.entries(t).flatMap(([kind, l]) => l.map(k => put('scene_asset_tags', { id: `${id}|${kind}:${k}`, asset_id: id, tag_id: kind + ':' + k })));

    /* ---------- 讀取 ---------- */
    const byPos = (a, b) => a.pos - b.pos || (a.id < b.id ? -1 : 1);
    async function vocab() {
      await init(); const [cs, ts] = await Promise.all([store.find('scene_categories', {}), store.find('scene_tags', {})]); cs.sort(byPos); ts.sort(byPos);
      return { categories: cs.filter(c => !c.parent_id).map(c => ({ key: c.id, name: c.name, default_asset_id: c.default_asset_id || '', subs: cs.filter(s => s.parent_id === c.id).map(s => ({ key: s.id, name: s.name })) })), tags: Object.fromEntries(Object.keys(KINDS).map(k => [k, ts.filter(t => t.kind === k).map(t => ({ key: t.key, name: t.name }))])) };
    }
    const shape = (r, tags) => { const { id, ...x } = r, of = k => tags.filter(t => t.asset_id === id && t.tag_id.startsWith(k + ':')).map(t => t.tag_id.slice(k.length + 1)); return { scene_asset_id: id, ...x, mood: of('mood'), genre_tags: of('genre'), safety_checked: !!r.safety_checked }; };
    async function all() { await init(); const [rows, tags] = await Promise.all([store.find('scene_assets', {}), store.find('scene_asset_tags', {})]), m = new Map(); tags.forEach(t => m.has(t.asset_id) ? m.get(t.asset_id).push(t) : m.set(t.asset_id, [t])); return rows.filter(r => r.status !== 'deleted').map(r => shape(r, m.get(r.id) || [])); }
    async function one(id) { await init(); const r = id && await store.get('scene_assets', String(id)); return r ? shape(r, await store.find('scene_asset_tags', { asset_id: r.id })) : null; }
    const usable = a => a.rights_status !== 'rejected' && ((a.status === 'active' && a.rights_status === 'confirmed') || (trial && a.status === 'trial'));
    /* 已經用在故事裡的圖：停用或刪除後故事照樣看得到；授權被判定不可使用時才收回 */
    const shown = a => !!a && a.rights_status !== 'rejected';
    const link = async uri => String(uri || '').startsWith('file:') ? files.url(uri.slice(5)) : uri || '';
    const out = async a => a && { ...a, asset_uri: await link(a.asset_uri), thumbnail_uri: await link(a.thumbnail_uri || a.asset_uri), resolution: a.resolution };

    /* ---------- 找圖：圖片來源抽象化。library 是共用圖庫；之後的 generated 放在它後面或前面 ---------- */
    const library = { name: 'library', async find(need, cur) { const [l, v] = await Promise.all([all(), vocab()]), ok = l.filter(usable); return search(ok, need, { current: cur, defaults: Object.fromEntries(v.categories.map(c => [c.key, c.default_asset_id])) }); } };
    async function find(need, cur) { for (const s of sources || [library]) { try { const r = await s.find(need, cur); if (r && r.asset) return { ...r, source: s.name }; } catch (e) { console.warn('[背景庫]', s.name, e.message); } } return { asset: null, score: 0, level: 'neutral', source: 'library' }; }
    /* 上一次的狀態加上這一輪的需求，得到新的狀態。同一份輸入永遠得到同一張圖 */
    async function step(prev, need) {
      const was = prev && prev.asset_id ? await one(prev.asset_id) : null, gone = prev && prev.asset_id && !shown(was); let d = decide(prev, need); if (gone) d = { search: true, reason: 'gone' };
      if (!d.search) { const n = { ...prev.need, mood: need.mood.length ? need.mood : prev.need.mood, visual_effects: need.visual_effects }; return { ...d, asset: was, session: { ...prev, need: n, effects: effectsFor(n, was) } }; }
      const n = prev && prev.need ? { ...need, ...Object.fromEntries((need.category && need.subcategory !== prev.need.subcategory ? [] : ['category', 'subcategory', 'weather']).filter(k => !need[k]).map(k => [k, prev.need[k]])), time_of_day: need.time_of_day || prev.need.time_of_day } : need;
      const r = await find(n, prev && prev.asset_id); return { ...d, asset: r.asset, session: { asset_id: r.asset ? r.asset.scene_asset_id : '', source: r.source, need: n, effects: effectsFor(n, r.asset), level: r.level, match_score: r.score } };
    }
    /* 畫面需要的全部內容。backup_uri 是圖載入失敗時改用的分類預設圖 */
    async function background(s, asset) {
      const a = shown(asset) ? await out(asset) : null, cat = s.need.category && await store.get('scene_categories', s.need.category), b = cat && cat.default_asset_id && (!a || cat.default_asset_id !== a.scene_asset_id) ? await one(cat.default_asset_id) : null;
      return { source: s.source, scene_asset_id: a ? a.scene_asset_id : '', asset_uri: a ? a.asset_uri : '', thumbnail_uri: a ? a.thumbnail_uri : '', aspect_ratio: a ? a.aspect_ratio : '', match_score: s.match_score, level: a ? s.level : 'neutral', focus: a ? [a.focus_x, a.focus_y] : [50, 50], effects: s.effects, mood: s.need.mood, category: s.need.category, subcategory: s.need.subcategory, weather: s.need.weather, backup_uri: b && usable(b) ? (await out(b)).asset_uri : '' };
    }

    /* ---------- 給劇本引擎用，沒有網址。任何一步失敗都不會讓故事停下來 ---------- */
    const system = {
      vocab, sweep,
      async brief(story_id) { try { const s = await store.get('scene_sessions', story_id); return { vocab: await vocab(), now: s ? s.need : null }; } catch (e) { console.warn('[背景庫]', e.message); return null; } },
      /* 一輪結算後呼叫：決定背景，回傳要和這一輪一起寫入的資料。need 是 clean 過的需求 */
      async plan({ story_id, script_id, round, need }) {
        try {
          const prev = await store.get('scene_sessions', story_id), r = await step(prev, need), at = now(), s = r.session, ops = [put('scene_sessions', { ...s, id: story_id, script_id, round: r.search || !prev ? round : prev.round, updated_at: at })];
          if (r.search) ops.push(put('scene_usage_logs', { id: rid('su'), asset_id: s.asset_id, story_id, script_id, round, reason: r.reason, level: s.level, match_score: s.match_score, category: s.need.category, subcategory: s.need.subcategory, created_at: at }));
          return { ops, scene: { ...need, scene_asset_id: s.asset_id, reason: r.reason, level: s.level, match_score: s.match_score } };
        } catch (e) { console.warn('[背景庫]', e.message); return { ops: [], scene: need }; }
      },
      /* 同一個故事的每位玩家讀到同一份狀態，所以看到同一張圖 */
      async view(story_id) { try { await init(); const s = await store.get('scene_sessions', story_id); return s ? await background(s, s.asset_id ? await one(s.asset_id) : null) : null; } catch (e) { console.warn('[背景庫]', e.message); return null; } },
      /* 故事不在這個資料庫時（操作版的內建劇本），只記下用了哪張圖。r 是 resolve 的結果 */
      async note({ story_id, script_id, round, result: r }) { if (r && r.changed) await store.batch([put('scene_usage_logs', { id: rid('su'), asset_id: r.scene_asset_id, story_id, script_id, round, reason: r.reason, level: r.background.level, match_score: r.match_score, category: r.session.need.category, subcategory: r.session.need.subcategory, created_at: now() })]); },
      /* 故事刪除時：場景狀態一起刪，使用紀錄只留統計，不再連到那個故事 */
      async wipe(story_id) { return [del('scene_sessions', story_id)].concat((await store.find('scene_usage_logs', { story_id })).map(l => put('scene_usage_logs', { ...l, story_id: '' }))); },
      /* 圖檔能不能對外提供：授權被判定不可使用後就不再送出 */
      async canServe(key) { const l = await store.find('scene_assets', { asset_uri: 'file:' + key }), t = l.length ? l : await store.find('scene_assets', { thumbnail_uri: 'file:' + key }); return !t.length || t.some(a => a.rights_status !== 'rejected'); }
    };
    /* 上傳後超過一天沒有存成素材的圖檔 */
    async function sweep() {
      const used = new Set((await store.find('scene_assets', {})).flatMap(a => [a.asset_uri, a.thumbnail_uri])), old = (await store.find('scene_files', {})).filter(f => !used.has('file:' + f.id) && clock() - Date.parse(f.created_at) > 864e5);
      for (const f of old) { await files.remove(f.id); await store.batch([del('scene_files', f.id)]); } return old.length;
    }

    /* ---------- 管理後台 ---------- */
    const must = async u => { if (!(await admin.is(u))) no('只有素材管理者可以使用', 403); await init(); };
    const key = v => txt(v, 40).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    const num = (v, d) => { const n = Number(v); return v === '' || v == null || !Number.isFinite(n) ? d : Math.max(0, Math.min(100, Math.round(n))); };
    /* d 裡有送來的欄位才會更新。回傳新的一列與標籤 */
    function merge(a, d, V, u) {
      const r = { ...a }, T = V.tags, subs = V.categories.flatMap(c => c.subs.map(s => ({ ...s, parent: c.key }))), has = k => d[k] !== undefined, one = (k, kind, any) => { if (!has(k)) return; const v = any && (d[k] === 'any' || d[k] === '') ? 'any' : findKey(T[kind], d[k]); if (!v) no(`沒有這個${KINDS[kind]}：${txt(d[k], 20)}`); r[k] = v; };
      if (has('name')) r.name = txt(d.name, 40); if (!r.name) no('請填寫素材名稱');
      if (has('category')) { r.category = findKey(V.categories, d.category); if (!has('subcategory')) r.subcategory = subs.some(s => s.key === r.subcategory && s.parent === r.category) ? r.subcategory : ''; } if (!r.category) no('請選擇場景分類');
      if (has('subcategory')) { r.subcategory = findKey(subs, d.subcategory); if (d.subcategory && (!r.subcategory || subs.find(s => s.key === r.subcategory).parent !== r.category)) no('子分類和場景分類不一致'); }
      one('time_of_day', 'time_of_day', true); one('weather', 'weather', true); one('visual_style', 'style');
      [['mood', 'mood'], ['genre_tags', 'genre']].forEach(([k, kind]) => { if (has(k)) r[k] = uniq(list(d[k]).map(x => findKey(T[kind], x) || no(`沒有這個${KINDS[kind]}：${txt(x, 20)}`))); const w = (w, f) => { const l = d[w] && d[w][k]; if (l) r[k] = f(list(l).map(x => findKey(T[kind], x)).filter(Boolean)); }; w('add', l => uniq(r[k].concat(l))); w('drop', l => r[k].filter(x => !l.includes(x))); });
      if (has('focus_x')) r.focus_x = num(d.focus_x, 50); if (has('focus_y')) r.focus_y = num(d.focus_y, 50); if (has('safety_checked')) r.safety_checked = !!d.safety_checked;
      if (has('usage_rights')) { const o = r.usage_rights || {}, n = Object.fromEntries(Object.entries({ source: 200, source_url: 500, license: 100, scope: 200, holder: 100, note: 300 }).map(([k, m]) => [k, (d.usage_rights || {})[k] === undefined ? o[k] || '' : txt(d.usage_rights[k], m)])); if (n.source_url && !/^https?:\/\//.test(n.source_url)) no('來源網址要以 http:// 或 https:// 開頭'); if (['source', 'source_url', 'license', 'scope', 'holder'].some(k => n[k] !== (o[k] || '')) && r.rights_status === 'confirmed' && !d.rights_status) r.rights_status = 'unconfirmed'; r.usage_rights = n; }   // 改了授權內容就要重新確認
      if (has('rights_status')) { if (!(d.rights_status in RIGHTS)) no('授權狀態不正確'); if (d.rights_status === 'confirmed') { const g = r.usage_rights || {}; if (!g.source || !g.license || !g.scope) no('確認授權前，要先填來源、授權類型和可使用範圍'); if (a.rights_status !== 'confirmed') { r.rights_confirmed_by = u; r.rights_confirmed_at = now(); } } r.rights_status = d.rights_status; }
      if (r.rights_status !== 'confirmed') { r.rights_confirmed_by = ''; r.rights_confirmed_at = ''; }
      if (has('status')) { if (!(d.status in STATUS)) no('素材狀態不正確'); r.status = d.status; if (d.status === 'active' && r.rights_status !== 'confirmed') no('授權還沒確認，不能標為啟用'); if ((d.status === 'active' || d.status === 'trial') && !r.safety_checked) no('請先確認圖片內容沒有問題'); if (d.status === 'trial' && r.rights_status === 'rejected') no('這張圖不可使用'); }
      if (r.rights_status === 'rejected' || (r.status === 'active' && (r.rights_status !== 'confirmed' || !r.safety_checked)) || (r.status === 'trial' && !r.safety_checked)) r.status = 'disabled';
      r.updated_at = now(); return r;
    }
    async function save(a) { const { scene_asset_id: id, mood, genre_tags, ...row } = a, old = await store.find('scene_asset_tags', { asset_id: id }), ops = tagOps(id, { mood, genre: genre_tags }), keep = new Set(ops.map(o => o.row.id)); return [put('scene_assets', { ...row, id, safety_checked: a.safety_checked ? 1 : 0 }), ...old.filter(t => !keep.has(t.id)).map(t => del('scene_asset_tags', t.id)), ...ops]; }
    const have = async id => { const a = await one(id); if (!a || a.status === 'deleted') no('找不到這張素材', 404); return a; };
    async function fileOf(k, kind) { const f = k && await store.get('scene_files', String(k)); if (!f || f.kind !== kind) no(kind === 'thumb' ? '找不到縮圖，請重新上傳' : '找不到圖檔，請重新上傳'); return f; }
    const full = async a => { const logs = await store.find('scene_usage_logs', { asset_id: a.scene_asset_id }); return { ...(await out(a)), used: logs.length, stories: new Set(logs.map(l => l.story_id).filter(Boolean)).size, scripts: new Set(logs.map(l => l.script_id)).size, last_used_at: logs.reduce((m, l) => l.created_at > m ? l.created_at : m, '') }; };
    const count = (l, f) => l.reduce((o, a) => { const k = f(a); o[k] = (o[k] || 0) + 1; return o; }, {});

    const api = {
      async list() { return Promise.all((await all()).filter(usable).map(async a => { const { usage_rights, rights_confirmed_by, created_by, ...o } = await out(a); return o; })); },
      vocab: async () => vocab(),
      /* 沒有故事狀態的呼叫端自己帶 prev（上一次回傳的 session），規則和故事裡相同 */
      async resolve(u, d) {
        const V = await vocab(), need = clean(d, { vocab: V, genres: d && d.genre_tags }), p = d && d.prev, prev = p && typeof p === 'object' && p.need ? { asset_id: txt(p.asset_id, 20), source: 'library', level: txt(p.level, 20), match_score: Number(p.match_score) || 0, need: clean(p.need, { vocab: V }) } : null, r = await step(prev, need), bg = await background(r.session, r.asset), lost = !bg.scene_asset_id;
        return { scene_asset_id: bg.scene_asset_id, asset_uri: bg.asset_uri, aspect_ratio: bg.aspect_ratio, match_score: lost ? 0 : bg.match_score, asset: lost ? null : await out(r.asset), fallback: { exact: 'none', loose: 'loose', near: 'near', category: 'category' }[bg.level] || 'neutral', source: bg.source, changed: r.search, reason: r.reason, background: bg, session: { asset_id: r.session.asset_id, level: r.session.level, match_score: r.session.match_score, need: r.session.need } };
      },
      async me(u) { return { admin: !!(await admin.is(u)), local: !!admin.local, trial }; },
      async login(u, d) { if (!admin.login) no('這裡不需要登入'); await admin.login(u, txt(d && d.code, 200)); return { admin: true }; },
      async summary(u) {
        await must(u); const l = await all(), gaps = {}, V = await vocab(), name = Object.fromEntries(V.categories.flatMap(c => [[c.key, c.name]].concat(c.subs.map(s => [s.key, s.name]))));
        for (const level of ['near', 'category', 'neutral']) (await store.find('scene_usage_logs', { level })).forEach(g => { const k = g.subcategory || g.category; if (k) gaps[k] = (gaps[k] || 0) + 1; });
        return { total: l.length, status: { draft: 0, trial: 0, active: 0, disabled: 0, ...count(l, a => a.status) }, rights: { unconfirmed: 0, confirmed: 0, rejected: 0, ...count(l, a => a.rights_status) }, ratio: count(l, a => a.aspect_ratio), category: V.categories.map(c => ({ key: c.key, name: c.name, count: l.filter(a => a.category === c.key).length, empty: c.subs.filter(s => !l.some(a => a.subcategory === s.key && usable(a))).length, subs: c.subs.length })),
          recent: await Promise.all(l.sort((a, b) => a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : a.scene_asset_id < b.scene_asset_id ? 1 : -1).slice(0, 6).map(out)), gaps: Object.entries(gaps).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => ({ key: k, name: name[k] || k, count: n })) };
      },
      /* q：{ q, category, subcategory, time_of_day, weather, mood, genre_tags, visual_style, aspect_ratio, status, rights_status, sort, page, size }。mood 與 genre_tags 可以多個（逗號分隔），要全部符合 */
      async assets(u, q = {}) {
        await must(u); const V = await vocab(), nm = {}; V.categories.forEach(c => { nm[c.key] = c.name; c.subs.forEach(s => { nm[s.key] = s.name; }); }); Object.values(V.tags).flat().forEach(t => { nm[t.key] = nm[t.key] || t.name; }); const many = v => list(typeof v === 'string' ? v.split(',') : v).filter(Boolean), words = txt(q.q, 60).toLowerCase().split(/\s+/).filter(Boolean);
        let l = (await all()).filter(a => ['category', 'subcategory', 'time_of_day', 'weather', 'visual_style', 'aspect_ratio', 'status', 'rights_status'].every(k => !q[k] || a[k] === q[k]) && ['mood', 'genre_tags'].every(k => many(q[k]).every(x => a[k].includes(x))) && words.every(w => [a.scene_asset_id, a.name, a.usage_rights && a.usage_rights.source, a.category, a.subcategory, a.time_of_day, a.weather, ...a.mood, ...a.genre_tags].concat([a.category, a.subcategory, a.time_of_day, a.weather, ...a.mood, ...a.genre_tags].map(k => nm[k])).join(' ').toLowerCase().includes(w)));
        const by = { old: ['created_at', 1], new: ['created_at', -1], name: ['name', 1], updated: ['updated_at', -1] }[q.sort] || ['created_at', -1]; l.sort((a, b) => ((by[0] === 'name' ? a.name.localeCompare(b.name, 'zh-Hant') : a[by[0]] < b[by[0]] ? -1 : a[by[0]] > b[by[0]] ? 1 : 0) || (a.scene_asset_id < b.scene_asset_id ? -1 : 1)) * by[1]);
        const size = Math.max(1, Math.min(60, Math.round(+q.size) || 24)), pages = Math.max(1, Math.ceil(l.length / size)), page = Math.max(1, Math.min(pages, Math.round(+q.page) || 1)); return { total: l.length, page, pages, size, items: await Promise.all(l.slice((page - 1) * size, page * size).map(out)) };
      },
      async asset(u, id) { await must(u); return full(await have(id)); },
      /* 檔案內容先由 upload 存好，這裡只送檔名。d.items 可以一次多張，d.common 是共同的標籤 */
      async addAssets(u, d) {
        await must(u); const items = list(d && d.items); if (!items.length) no('沒有要新增的素材'); if (items.length > 50) no('一次最多 50 張');
        return serial(async () => {
          const V = await vocab(), rows = await store.find('scene_assets', {}), used = new Set(rows.map(r => r.asset_uri)); let n = rows.reduce((m, r) => Math.max(m, +(/^SC(\d+)$/.exec(r.id) || [0, 0])[1]), 0); const ops = [], ids = [];
          for (const it of items) { const f = await fileOf(it.file, 'image'), t = it.thumb ? await fileOf(it.thumb, 'thumb') : null; if (used.has('file:' + f.id)) no('這個圖檔已經存成素材了', 409); used.add('file:' + f.id); const id = 'SC' + String(++n).padStart(3, '0'), at = now(), m = { time_of_day: 'any', weather: 'any', visual_style: 'realistic_illustration', status: 'draft', ...(d.common || {}), ...it };
            const a = merge({ scene_asset_id: id, mood: [], genre_tags: [], usage_rights: {}, rights_status: 'unconfirmed', safety_checked: false, status: 'draft', subcategory: '', focus_x: 50, focus_y: 50, source: 'library', created_by: u, created_at: at, aspect_ratio: ratioOf(f.width, f.height), resolution: f.width + 'x' + f.height, bytes: f.bytes, mime: f.mime, asset_uri: 'file:' + f.id, thumbnail_uri: t ? 'file:' + t.id : '' }, m, V, u); ops.push(...await save(a)); ids.push(id); }
          await store.batch(ops); return { items: await Promise.all(ids.map(async id => out(await one(id)))) };
        });
      },
      async patchAsset(u, id, d) { await must(u); return serial(async () => { const a = await have(id); await store.batch(await save(merge(a, d || {}, await vocab(), u))); return full(await one(id)); }); },
      /* 批次修改：d = { ids, set: {…}, add: { mood, genre_tags }, drop: {…} }。有一張不合格就全部不改 */
      async patchAssets(u, d) { await must(u); const ids = uniq(list(d && d.ids)).slice(0, 200); if (!ids.length) no('請先選擇素材'); return serial(async () => { const V = await vocab(), ops = []; for (const id of ids) { const a = await have(id); try { ops.push(...await save(merge(a, { ...(d.set || {}), name: undefined, add: d.add, drop: d.drop }, V, u))); } catch (e) { if (e.user) no(`${a.scene_asset_id} ${a.name}：${e.message}`); throw e; } } await store.batch(ops); return { updated: ids.length }; }); },
      /* 刪除：不再出現在後台與檢索。用過的圖留著檔案，已完成的故事才看得到；沒用過的連檔案一起刪 */
      async removeAsset(u, id) {
        await must(u); return serial(async () => { const a = await have(id), used = (await store.find('scene_usage_logs', { asset_id: a.scene_asset_id })).length > 0, row = await store.get('scene_assets', a.scene_asset_id), cs = (await store.find('scene_categories', { default_asset_id: a.scene_asset_id })).map(c => put('scene_categories', { ...c, default_asset_id: '', updated_at: now() })), ks = used ? [] : [a.asset_uri, a.thumbnail_uri].filter(x => String(x).startsWith('file:')).map(x => x.slice(5));
          await store.batch([put('scene_assets', { ...row, status: 'deleted', updated_at: now() }), ...cs, ...ks.map(k => del('scene_files', k))]); for (const k of ks) await files.remove(k); return { ok: true, kept: used }; });
      },
      async addCategory(u, d) { await must(u); return serial(async () => { const id = key(d && d.key), name = txt(d && d.name, 20), parent = txt(d && d.parent_id, 40); if (!id || !name) no('請填寫名稱和英文代號'); if (await store.get('scene_categories', id)) no('這個代號已經有人用了', 409); if (parent) { const p = await store.get('scene_categories', parent); if (!p || p.parent_id) no('找不到上層分類', 404); } const at = now(), pos = (await store.find('scene_categories', { parent_id: parent })).reduce((m, c) => Math.max(m, c.pos + 1), 0); await store.batch([put('scene_categories', { id, parent_id: parent, name, pos, default_asset_id: '', created_at: at, updated_at: at })]); return vocab(); }); },
      /* 代號是 AI 與舊故事用的，建立後不能改 */
      async patchCategory(u, id, d) { await must(u); return serial(async () => { const c = await store.get('scene_categories', id); if (!c) no('找不到這個分類', 404); const n = { ...c, updated_at: now() }; if (d.name !== undefined) { n.name = txt(d.name, 20); if (!n.name) no('請填寫名稱'); } if (d.pos !== undefined) n.pos = Number(d.pos) || 0; if (d.default_asset_id !== undefined) { if (c.parent_id) no('預設背景設在大分類'); if (d.default_asset_id) { const a = await have(d.default_asset_id); if (a.rights_status === 'rejected') no('這張圖不可使用'); } n.default_asset_id = txt(d.default_asset_id, 20); } await store.batch([put('scene_categories', n)]); return vocab(); }); },
      async removeCategory(u, id) { await must(u); return serial(async () => { const c = await store.get('scene_categories', id); if (!c) no('找不到這個分類', 404); const n = (await all()).filter(a => a.category === id || a.subcategory === id).length; if (n) no(`還有 ${n} 張素材在這個分類，請先改到其他分類`, 409); const subs = c.parent_id ? [] : await store.find('scene_categories', { parent_id: id }); if (!c.parent_id && (await store.find('scene_categories', { parent_id: '' })).length < 2) no('至少要留一個分類'); await store.batch([c, ...subs].map(x => del('scene_categories', x.id))); return vocab(); }); },
      async addTag(u, d) { await must(u); return serial(async () => { const kind = txt(d && d.kind, 20), k = key(d && d.key), name = txt(d && d.name, 20); if (!Object.hasOwn(KINDS, kind)) no('沒有這種標籤'); if (!k || !name || k === 'any') no('請填寫名稱和英文代號'); const id = kind + ':' + k; if (await store.get('scene_tags', id)) no('這個代號已經有人用了', 409); const pos = (await store.find('scene_tags', { kind })).reduce((m, t) => Math.max(m, t.pos + 1), 0); await store.batch([put('scene_tags', { id, kind, key: k, name, pos, created_at: now() })]); return vocab(); }); },
      async patchTag(u, id, d) { await must(u); return serial(async () => { const t = await store.get('scene_tags', id), name = txt(d && d.name, 20); if (!t) no('找不到這個標籤', 404); if (!name) no('請填寫名稱'); await store.batch([put('scene_tags', { ...t, name })]); return vocab(); }); },
      async removeTag(u, id) { await must(u); return serial(async () => { const t = await store.get('scene_tags', id); if (!t) no('找不到這個標籤', 404); const col = { time_of_day: 'time_of_day', weather: 'weather', style: 'visual_style' }[t.kind], n = col ? (await all()).filter(a => a[col] === t.key).length : 0; if (n) no(`還有 ${n} 張素材使用這個標籤，請先改掉`, 409); await store.batch([del('scene_tags', id), ...(await store.find('scene_asset_tags', { tag_id: id })).map(x => del('scene_asset_tags', x.id))]); return vocab(); }); },
      /* 測試檢索：給一份場景需求，看會選到哪張和前五名。不寫紀錄 */
      async tryNeed(u, d) { await must(u); const r = await api.resolve(u, { ...d, prev: null }), need = r.background && r.session.need; return { need, result: { scene_asset_id: r.scene_asset_id, asset_uri: r.asset_uri, aspect_ratio: r.aspect_ratio, match_score: r.match_score }, level: r.background.level, asset: r.asset, top: await Promise.all((await all()).filter(usable).map(a => ({ a, s: score(a, need) })).sort((x, y) => y.s - x.s).slice(0, 5).map(async x => ({ scene_asset_id: x.a.scene_asset_id, name: x.a.name, match_score: x.s, thumbnail_uri: (await out(x.a)).thumbnail_uri }))) }; }
    };
    /* 存一個圖檔。bytes 是 Uint8Array */
    async function upload(u, bytes, kind = 'image') {
      await must(u); if (!['image', 'thumb'].includes(kind)) no('格式不正確'); const m = inspect(bytes), why = fileWhy(m, bytes.length, kind); if (why) no(why);
      const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join(''); if (kind === 'image') for (const f of await store.find('scene_files', { hash })) { const a = (await store.find('scene_assets', { asset_uri: 'file:' + f.id })).find(a => a.status !== 'deleted'); if (a) no(`這張圖已經在圖庫裡了：${a.id} ${a.name}`, 409); }
      const id = rid('sf') + '.' + m.ext; await files.put(id, bytes, m.mime); await store.batch([put('scene_files', { id, kind, mime: m.mime, width: m.width, height: m.height, bytes: bytes.length, hash, created_by: u, created_at: now() })]); return { file: id, mime: m.mime, width: m.width, height: m.height, bytes: bytes.length, aspect_ratio: ratioOf(m.width, m.height) };
    }
    return { api, system, upload, forUser: u => ({ ...Object.fromEntries(Object.keys(api).map(k => [k, (...a) => api[k](u, ...a)])), upload: (b, kind) => upload(u, b, kind) }) };
  }
  return { TABLES, INDEX, LIBRARY, ROUTES, KINDS, STATUS, RIGHTS, RATIOS, RATIO_ORDER, FILE, FORMAT, SEED_ASSETS, seedVocab, ratioOf, inspect, fileWhy, clean, cleanEffects, guide, decide, score, search, effectsFor, create, UserError };
});
