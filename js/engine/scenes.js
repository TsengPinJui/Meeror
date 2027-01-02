/* =====================================================================
 * 鏡伴 Meeror｜劇本背景庫：所有劇本共用的場景素材、場景判斷與檢索
 * ---------------------------------------------------------------------
 * 瀏覽器與伺服器共用，和劇本引擎分開：沒有這個模組時，故事照樣能玩，只是沒有背景圖。
 *   clean    把 AI 輸出的場景需求整理成固定格式，不認識的值丟掉，不採用任何素材編號
 *   decide   要沿用、只調氣氛，還是重新找圖
 *   search   依標籤評分與逐層回退，選出一張圖
 *   create   故事中的場景狀態與使用紀錄
 * 標籤的用字在 labels.js，主題與分類標籤在 themes.js。素材變多時 AI 讀的內容不變：AI 只回報這一幕的條件，挑圖由 search 依標籤算分。
 * 素材後台（新增、編輯、授權、分類）在 admin/engine.js，只有後台頁面與伺服器會載入，App 不載入。
 * 圖檔不進資料庫：資料表只記檔名，檔案由 files 存取（伺服器是資料夾或物件儲存，瀏覽器是 IndexedDB）。
 * 之後接 AI 即時生圖時，在 create 的 sources 加一個來源，畫面不用改。
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./themes.js'), require('./backdrops.js'), require('./labels.js')); else { const E = root.MeerorEngine = root.MeerorEngine || {}; E.scenes = make(E.themes, E.backdrops, E.labels); }
})(typeof self !== 'undefined' ? self : this, function (TH, BD, LB) {
  const pairs = s => s.trim().split(/\s+/).map(x => x.split(':'));

  /* ---------- 初始的分類與標籤。只在資料庫是空的時候寫入，之後一律以後台的內容為準 ---------- */
  const SEED_CATEGORIES = [
    ['nature', '自然場景', 'forest:森林 grassland:草原 beach:海邊 snow_mountain:雪山 desert:沙漠 lake:湖泊 river:河流 cave:洞穴 canyon:峽谷 volcano:火山 garden:花園 cliff:懸崖'],
    ['city', '城市與戶外', 'street:城市街道 square:廣場 market:市集 park:公園 station:車站 harbor:港口 village:村莊 castle:城堡外觀 ruined_city:廢棄都市 country_road:鄉間道路 shopping_street:商店街 rooftop:屋頂 footbridge:天橋'],
    ['indoor', '室內場景', 'room:一般房間 living_room:客廳 bedroom:臥室 restaurant:餐廳 cafe:咖啡廳 library:圖書館 classroom:學校教室 office:辦公室 laboratory:實驗室 hospital:醫院 temple:神殿 tavern:酒館 hotel:旅館 basement:地下室 museum:博物館 cinema:電影院'],
    ['fantasy', '奇幻與特殊', 'starry_sky:星空 magic_forest:魔法森林 otherworld:異世界 dreamscape:夢境空間 magic_circle:魔法陣 floating_island:浮空島 future_city:未來都市 space_station:太空站 virtual_world:虛擬世界 mystic_ruins:神秘遺跡 labyrinth:地下迷宮 altar:神秘祭壇']
  ].map(([key, name, subs]) => ({ key, name, subs: pairs(subs + ' ' + BD.SUBS[key]).map(([key, name]) => ({ key, name })) }));
  const KINDS = { time_of_day: '時間', weather: '天氣', mood: '氛圍', genre: '主題', style: '美術風格', role: '角色', animal: '動物' };
  /* 後台可以改名、增加的標籤。一開始的內容來自 labels.js（主題來自 themes.js），已經在用的資料庫會補上後來新增的詞 */
  const SEED_TAGS = { ...Object.fromEntries(['time_of_day', 'weather', 'mood', 'style', 'role', 'animal'].map(k => [k, LB.WORDS[k]])), genre: TH.THEMES.map(t => t.key + ':' + t.name).join(' ') };
  /* 畫面裡有多少人。玩家的角色在場也要算進去 */
  const PEOPLE = LB.LISTS.people;
  /* 第一批圖：App 原本就有的 7 張。之後擴充的在 backdrops.js。專案負責人 2027-01-01 確認可以正式使用 */
  const OWN = { source: '專案自製：由 Claude 撰寫的 Python 程式算圖產生，沒有使用外部圖片、圖庫或生圖工具', source_url: '', license: '專案自製，無第三方素材', scope: 'App 內背景與劇本封面', holder: '鏡伴 Meeror 專案', note: '' }, SEEDED = { rights_status: 'confirmed', rights_confirmed_by: '專案負責人', rights_confirmed_at: '2027-01-01T07:38:15.000Z', status: 'active' };
  const seedAsset = (id, name, category, subcategory, time_of_day, weather, mood, genre_tags, tags, people, tone, shot, file) => ({ scene_asset_id: id, name, category, subcategory, time_of_day, weather, mood, genre_tags, tags: tags.split(' '), people, roles: [], animals: [], also: [], tone: tone.split(' '), shot, visual_style: 'realistic_illustration', aspect_ratio: '2:3', resolution: '960x1440', asset_uri: `assets/scenes/${file}.webp`, usage_rights: OWN });
  const SEED_ASSETS = [
    seedAsset('SC001', '星港夜空', 'fantasy', 'starry_sky', 'night', 'clear', ['romantic', 'calm', 'epic'], ['scifi', 'romance'], '戀愛 療癒 宇宙 兩人', 'two', 'purple dark', 'wide', 'space'),
    seedAsset('SC002', '霧中老街', 'city', 'street', 'night', 'foggy', ['mysterious', 'lonely'], ['suspense', 'thriller', 'period'], '推理 日常 時代 主角', 'one', 'warm dark', 'wide', 'fogcity'),
    seedAsset('SC003', '黃昏森林', 'nature', 'forest', 'dusk', 'clear', ['warm', 'calm'], ['adventure', 'ancient', 'heartwarming', 'other'], '療癒 自然 兩人', 'two', 'warm dark', 'wide', 'forest'),
    seedAsset('SC004', '黎明海邊', 'nature', 'beach', 'dawn', 'clear', ['romantic', 'calm'], ['romance', 'other'], '戀愛 療癒 自然 兩人', 'two', 'soft', 'wide', 'sea'),
    seedAsset('SC005', '古老神殿', 'indoor', 'temple', 'night', 'any', ['dangerous', 'mysterious'], ['adventure', 'ancient', 'thriller'], '穿越 武俠 玄幻 宗教 主角', 'one', 'purple', 'wide', 'temple'),
    seedAsset('SC006', '暖燈室內', 'indoor', 'room', 'night', 'any', ['warm', 'calm'], ['heartwarming', 'other', 'suspense', 'romance'], '療癒 溫馨 日常', 'none', 'warm', 'medium', 'room'),
    seedAsset('SC007', '星雲深處', 'fantasy', 'starry_sky', 'night', 'clear', ['tense', 'mysterious'], ['scifi'], '宇宙 科技 架空', 'none', 'cool dark', 'wide', 'nebula'),
    ...BD.ASSETS
  ], FRESH = new Map(BD.ASSETS.map(a => [a.scene_asset_id, a]));
  const SEED_DEFAULT = { nature: 'SC003', city: 'SC002', indoor: 'SC006', fantasy: 'SC001' };

  const TABLES = {
    scene_assets: { cols: ['name', 'category', 'subcategory', 'also', 'people', 'time_of_day', 'weather', 'tags', 'visual_style', 'tone', 'shot', 'aspect_ratio', 'resolution', 'bytes', 'mime', 'asset_uri', 'thumbnail_uri', 'video_uri', 'motion', 'focus_x', 'focus_y', 'usage_rights', 'rights_status', 'rights_confirmed_by', 'rights_confirmed_at', 'safety_checked', 'status', 'source', 'created_by', 'created_at', 'updated_at'], json: ['also', 'tags', 'tone', 'usage_rights', 'motion'] },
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
    ['GET', '/scenes', 'list'], ['GET', '/scenes/vocab', 'vocab'], ['POST', '/scenes/resolve', 'resolve']
  ];   // 素材後台的介面在 admin/engine.js，不放進 App

  /* ---------- 圖檔：格式、尺寸與比例 ---------- */
  const RATIOS = { '9:16': 9 / 16, '1:1': 1, '16:9': 16 / 9 }, RATIO_ORDER = ['9:16', '1:1', '16:9'];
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
  /* ---------- 場景需求的格式 ---------- */
  const seedVocab = () => ({ categories: SEED_CATEGORIES, tags: Object.fromEntries(Object.entries(SEED_TAGS).map(([k, s]) => [k, pairs(s).map(([key, name]) => ({ key, name }))])) });
  /* 舊的劇本用中文的大分類，對應到新的子分類 */
  const OLD = { '太空': 'starry_sky', '城市': 'street', '雪原': 'snow_mountain', '室內': 'room' };
  const txt = (v, n) => typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, n) : '', list = v => Array.isArray(v) ? v : v == null || v === '' ? [] : [v], uniq = a => [...new Set(a)];
  const findKey = (l, v) => { const s = txt(v, 60); return s ? (l.find(x => x.key === s.toLowerCase()) || l.find(x => x.name === s) || {}).key || '' : ''; };
  const LEVEL = ['low', 'normal', 'high'], TONES = ['none', 'warm', 'cool', 'dim'];
  function cleanEffects(v) { const e = v && typeof v === 'object' ? v : {}; return { brightness: LEVEL.includes(e.brightness) ? e.brightness : 'normal', tone: TONES.includes(e.tone) ? e.tone : 'none', fog: e.fog === true, particles: e.particles !== false, blur: e.blur === true }; }
  /* 人數可以寫代號、中文或數字 */
  const crew = v => { const t = txt(v, 20), n = t === '' ? NaN : Number(t); return findKey(PEOPLE, t) || (n >= 0 ? ['none', 'one', 'two'][n] || (n > 10 ? 'crowd' : 'group') : ''); };
  /* o：{ vocab, theme, tags } theme、tags 是劇本的主題與分類標籤，由劇本決定，不用 AI 再寫一次（AI 沒寫主題時才用 theme）。沒寫的欄位是空值，檢索時不計分 */
  function clean(v, o = {}) {
    const n = v && typeof v === 'object' && !Array.isArray(v) ? v : {}, V = o.vocab || seedVocab(), T = V.tags, subs = V.categories.flatMap(c => c.subs.map(s => ({ ...s, parent: c.key }))), pick = (k, x) => uniq(list(x).map(y => findKey(T[k], y)).filter(Boolean));
    const cat = findKey(V.categories, n.category), old = OLD[txt(n.category, 20)], hit = l => findKey(l, n.subcategory) || findKey(l, n.category) || (old && findKey(l, old)) || '', own = cat ? subs.filter(s => s.parent === cat) : subs, sub = hit(own) || hit(subs), at = subs.find(s => s.key === sub);
    const genre = pick('genre', n.genre_tags), ratio = uniq(list(n.aspect_ratio_preference).filter(r => r in RATIOS));
    return {
      scene_change: n.scene_change !== false, turning_point: n.turning_point === true, moment: (TH.momentOf(txt(n.moment, 20)) || {}).key || '', scene_description: txt(n.scene_description, 200),
      category: at ? at.parent : cat, subcategory: sub, time_of_day: findKey(T.time_of_day, n.time_of_day), weather: findKey(T.weather, n.weather), mood: pick('mood', n.mood).slice(0, 4), genre_tags: (genre.length ? genre : pick('genre', o.theme)).slice(0, 4), tags: TH.cleanTags(o.tags || []),
      people: crew(n.people), roles: T.role ? pick('role', n.roles).slice(0, 6) : [], animals: T.animal ? pick('animal', n.animals).slice(0, 4) : [],
      visual_style: findKey(T.style, n.visual_style), aspect_ratio_preference: ratio.length ? ratio.concat(RATIO_ORDER.filter(r => !ratio.includes(r))) : RATIO_ORDER.slice(), visual_effects: cleanEffects(n.visual_effects)
    };
  }
  /* 給劇本 AI 的說明。只有分類與標籤，不提素材編號；清單來自後台，新增分類後 AI 就會用 */
  const FORMAT = '{"scene_change":true,"turning_point":false,"scene_description":"一句話描述畫面","category":"","subcategory":"","time_of_day":"","weather":"","mood":[""],"moment":"","genre_tags":[""],"people":"","roles":[""],"animals":[""],"visual_style":"","visual_effects":{"brightness":"low|normal|high","fog":false,"particles":true,"blur":false}}';
  const nowText = now => `目前的背景：${[now.category, now.subcategory, now.time_of_day, now.weather].filter(Boolean).join('/') || '未指定'}，氛圍 ${now.mood.join('、') || '未指定'}${now.people ? `，畫面裡${[(PEOPLE.find(p => p.key === now.people) || {}).name].concat(now.roles || [], now.animals || []).join('、')}` : ''}。`;
  function guide(vocab, now) {
    const V = vocab || seedVocab(), l = a => a.map(x => x.key + x.name).join('、'), T = V.tags;
    return `scene 是這一輪結束時玩家眼前的畫面，用來挑背景圖。${now ? nowText(now) : '還沒有背景，scene_change 填 true。'}
- 地點、時段或天氣真的改變時 scene_change 才是 true，走到新的地方就換，一個故事可以換很多次背景。還在同一個地方就填 false，不要因為換了一輪就改成 true；只是氣氛不同時也填 false，改 mood 和 visual_effects。
- 劇情重大轉折、同一個地方看起來完全不同時，scene_change 和 turning_point 都填 true。在場的人或動物明顯變了（一個人變成一群人、狼出現）時，scene_change 也填 true。
- people、roles、animals 寫畫面裡看得到的人和動物，用來避免圖和劇情對不上，每一輪都要填。people 包含玩家的角色：${l(PEOPLE)}。roles 寫出在場的人看得出來的性別、年紀、身分和裝扮，可以多個（古裝女劍客是 woman、swordsman、historical；穿西裝的男人是 man、business、modern），不確定的不要寫。animals 只寫真的在場的動物，龍和怪物也寫在這裡，沒有就留空。
- 下面的欄位只填代號（英文部分），沒有適合的填空字串。不要寫圖片或素材編號。
category 與 subcategory：${V.categories.map(c => `${c.key}${c.name}（${l(c.subs)}）`).join('；')}
time_of_day：${l(T.time_of_day)}｜weather：${l(T.weather)}｜mood（最多三個）：${l(T.mood)}｜genre_tags：${l(T.genre)}｜visual_style：${l(T.style)}
people：${PEOPLE.map(p => p.key).join('、')}${T.role && T.role.length ? `｜roles：${l(T.role)}` : ''}${T.animal && T.animal.length ? `｜animals：${l(T.animal)}` : ''}
moment 是故事現在的情境，用來配音樂，只填一個；沒有特別的事填 daily：${l(TH.MOMENTS)}`;
  }

  /* ---------- 判斷：要不要換背景 ---------- */
  /* prev 是 { need }，need 是上一次找圖時的需求。回傳 { search, reason } */
  function decide(prev, need) {
    if (!prev || !prev.need) return { search: true, reason: 'first' }; const p = prev.need, mood = need.mood.length && need.mood.join() !== p.mood.join(), keep = { search: false, reason: mood ? 'mood' : 'same' };
    if (!need.scene_change) return keep; const differ = k => need[k] && need[k] !== p[k];
    if (['category', 'subcategory', 'time_of_day', 'weather'].some(differ)) return { search: true, reason: 'moved' };
    if (need.turning_point) return { search: true, reason: 'turn' };
    return (need.people || (need.animals || []).length) && castKey(need) !== castKey(p) ? { search: true, reason: 'cast' } : keep;   // 人或動物變了也重新找；AI 說要換，但什麼都沒變：沿用
  }

  /* ---------- 人數、角色、動物 ---------- */
  /* SOFT：從背影或剪影看不出來的身分，圖上沒有也不算對不上。AMBIENT：只是點綴，劇情沒提到也可以出現。其他的一定要對得上 */
  const SOFT = new Set('man woman couple family friends modern historical retro student business traveler detective hacker survivor'.split(' ')), AMBIENT = new Set(['bird', 'butterfly', 'firefly']), IMPLIED = { rider: 'horse' };
  const castKey = n => [n.people || '', ...[n.roles, n.animals].map(l => (l || []).slice().sort().join())].join('|'), peopled = a => !!a.people && a.people !== 'none', wantsCast = n => peopled(n) || (n.animals || []).length > 0;
  /* 圖裡的人和動物要和劇情對得上才能用：人數相同、圖上看得出來的角色劇情裡都有、劇情裡的特殊裝扮圖上也有、主題相符。
     對不上比沒有人更糟，所以寧可用沒有人的圖。沒有人也沒有動物的圖一定可以用 */
  function castFits(a, n) {
    const mine = a.roles || [], want = n.roles || [], seen = (n.animals || []).concat(want.map(r => IMPLIED[r]).filter(Boolean));
    if (!(a.animals || []).every(x => AMBIENT.has(x) || seen.includes(x))) return false; if (!peopled(a)) return true; if (!n.people) return !mine.length;   // 沒說有沒有人：只有遠遠的小人影可以用
    return a.people === n.people && mine.every(r => want.includes(r)) && want.every(r => SOFT.has(r) || mine.includes(r)) && (!(n.genre_tags || []).length || n.genre_tags.some(g => a.genre_tags.includes(g)));
  }
  function castScore(a, n) {
    const l = []; if (peopled(n)) { const same = a.people === n.people; l.push(+same); if ((n.roles || []).length) l.push(same ? share(n.roles, a.roles || []) : 0); } if ((n.animals || []).length) l.push(share(n.animals, a.animals || [])); return l.reduce((s, x) => s + x, 0) / l.length;
  }

  /* ---------- 檢索：評分與回退 ---------- */
  const WEIGHT = { category: 15, subcategory: 35, time_of_day: 15, weather: 8, mood: 12, genre_tags: 7, visual_style: 3, ratio: 5 }, CAST = .12, TAGGED = .04, ALSO = .85, NEAR = { dusk: ['night', 'dawn'], night: ['dusk'], dawn: ['day', 'dusk'], day: ['dawn'] }, PASS = .75;
  const share = (want, have) => want.filter(x => have.includes(x)).length / want.length;
  const timeFit = (a, n) => !n || a === 'any' || a === n ? 1 : (NEAR[n] || []).includes(a) ? .5 : 0;
  /* 一張圖有一個主要地點，也可以標幾個也適合的地點（also） */
  const placeFit = (a, n) => n.subcategory && a.subcategory !== n.subcategory && (a.also || []).includes(n.subcategory) ? ALSO : +((!n.category || a.category === n.category) && (!n.subcategory || a.subcategory === n.subcategory));
  /* 0 到 1。需求沒寫的欄位不列入分母；劇情裡有人或動物時，圖上也有同樣的人或動物再加分；其他都差不多時，和劇本的分類標籤越合的排越前面 */
  function score(a, n) {
    const fit = placeFit(a, n), part = {}; if (n.category) part.category = +(a.category === n.category || fit === ALSO); if (n.subcategory) part.subcategory = fit === ALSO ? ALSO : +(a.subcategory === n.subcategory); if (n.time_of_day) part.time_of_day = timeFit(a.time_of_day, n.time_of_day); if (n.weather) part.weather = +(a.weather === 'any' || a.weather === n.weather);
    if (n.mood.length) part.mood = share(n.mood, a.mood); if (n.genre_tags.length) part.genre_tags = share(n.genre_tags, a.genre_tags); if (n.visual_style) part.visual_style = +(a.visual_style === n.visual_style); const r = n.aspect_ratio_preference.indexOf(a.aspect_ratio); part.ratio = r < 0 ? 0 : 1 - r * .4;
    const ks = Object.keys(part), all = ks.reduce((s, k) => s + WEIGHT[k], 0); const base = ks.reduce((s, k) => s + WEIGHT[k] * part[k], 0) / all; const stray = (a.animals || []).some(x => !(n.animals || []).includes(x)) ? .94 : !n.people && peopled(a) ? .98 : 1, cast = wantsCast(n) ? base * (1 - CAST) + castScore(a, n) * CAST : base, tags = (n.tags || []).length ? cast * (1 - TAGGED) + Math.min(1, share(n.tags, a.tags || []) * 2) * TAGGED : cast; return Math.round(tags * stray * 100) / 100;   // 劇情沒提到的蝴蝶、飛鳥、小人影：可以用，但排在後面
  }
  /* level：exact 符合、loose 同地點但標籤較寬鬆、near 同分類的相近氛圍或主題、category 分類預設、neutral 中性背景 */
  function search(every, need, o = {}) {
    const assets = every.filter(a => castFits(a, need)), same = assets.filter(a => placeFit(a, need) > 0), pass = PASS * (wantsCast(need) ? 1 - CAST : 1) * ((need.tags || []).length ? 1 - TAGGED : 1), rank = l => l.map(a => ({ asset: a, score: score(a, need) })).sort((x, y) => y.score - x.score || (x.asset.created_by === 'seed') - (y.asset.created_by === 'seed') || (x.asset.scene_asset_id < y.asset.scene_asset_id ? -1 : 1));   // 一樣適合時，先用後台自己加的
    const hit = (l, level) => { const r = rank(l); if (!r.length) return null; const cur = o.current && r.find(x => x.asset.scene_asset_id === o.current && r[0].score - x.score <= .02); return { ...(cur || r[0]), level }; };   // 分數差不多時沿用目前這張，不為了一點差距換圖
    const akin = a => need.mood.some(m => a.mood.includes(m)) || need.genre_tags.some(g => a.genre_tags.includes(g)), placed = need.category || need.subcategory, none = { asset: null, score: 0, level: 'neutral' };
    if (placed) {
      const best = hit(same.filter(a => timeFit(a.time_of_day, need.time_of_day) > 0), 'exact'); if (best && best.score >= pass) return best;
      const loose = hit(same, 'loose'); if (loose) return loose;
      const near = hit(assets.filter(a => a.category === need.category && akin(a)), 'near'); if (near) return near;
      const d = every.find(a => a.scene_asset_id === (o.defaults || {})[need.category]); if (!d) return none; if (assets.includes(d)) return { asset: d, score: score(d, need), level: 'category' };
      return hit(assets.filter(a => a.category === need.category && !peopled(a)), 'category') || none;   // 預設圖和在場的人對不上：改用同分類裡沒有人的圖
    }
    return hit(assets.filter(akin), 'near') || none;   // AI 沒說在哪裡，只剩氛圍與主題可以比對
  }
  /* 畫面效果：AI 指定的加上圖和需求的落差。圖是白天、劇情在晚上時壓暗 */
  const MOOD_TONE = { warm: 'warm', romantic: 'warm', joyful: 'warm', mysterious: 'cool', lonely: 'cool', sad: 'cool', eerie: 'cool', tense: 'dim', dangerous: 'dim' };
  function effectsFor(need, asset) {
    const e = { ...need.visual_effects }; if (e.tone === 'none' && need.mood[0]) e.tone = MOOD_TONE[need.mood[0]] || 'none'; if (need.weather === 'foggy' && (!asset || asset.weather !== 'foggy')) e.fog = true;
    if (asset && need.time_of_day === 'night' && asset.time_of_day === 'day') { e.brightness = 'low'; e.tone = 'cool'; } return e;
  }

  /* 這部劇本的作者有沒有選背景。b 是劇本的基本資料，round 是要寫或要顯示的那一輪，0 是還沒開始 */
  const ownOf = (b, round) => b && b.backdrop ? { id: b.backdrop, all: b.backdrop_scope !== 'open', open: !(round > 1) } : null;

  class UserError extends Error { constructor(m, s) { super(m); this.status = s || 400; this.user = true; } }
  const no = (m, s) => { throw new UserError(m, s); };

  /* store：和劇本引擎同一個。files：{ put(key, bytes, mime), remove(key), url(key), builtin(uri)（選填） }。
     trial：試用中的素材能不能用在故事裡，正式環境要關掉 */
  function create({ store, files, trial = false, sources, backdrops = BD.ASSETS, clock = () => Date.now() }) {   // backdrops：要補進素材庫的擴充背景
    const now = () => new Date(clock()).toISOString(), put = (t, row) => ({ put: t, row }), del = (t, id) => ({ del: t, id }), rid = p => p + [...crypto.getRandomValues(new Uint8Array(12))].map(b => (b % 36).toString(36)).join('');
    let ready = null, tail = Promise.resolve(); const serial = fn => { const r = tail.then(fn); tail = r.catch(() => {}); return r; };   // 寫入排隊，素材編號才不會重複
    async function seed() {
      if ((await store.find('scene_categories', {})).length) { await retheme(); const l = (await store.find('scene_assets', { created_by: 'seed', status: 'trial' })).filter(a => a.updated_at === a.created_at && !FRESH.has(a.id)); if (l.length) await store.batch(l.map(a => put('scene_assets', { ...a, ...SEEDED, usage_rights: OWN }))); await grow(); await join(); return relabel(); }   // 確認授權之前建立的資料
      const at = now(), ops = [];
      SEED_CATEGORIES.forEach((c, i) => { ops.push(put('scene_categories', { id: c.key, parent_id: '', name: c.name, pos: i, default_asset_id: SEED_DEFAULT[c.key], created_at: at, updated_at: at })); c.subs.forEach((s, j) => ops.push(put('scene_categories', { id: s.key, parent_id: c.key, name: s.name, pos: j, default_asset_id: '', created_at: at, updated_at: at }))); });
      Object.entries(SEED_TAGS).forEach(([kind, s]) => pairs(s).forEach(([key, name], i) => ops.push(put('scene_tags', { id: kind + ':' + key, kind, key, name, pos: i, created_at: at }))));
      LATER.forEach(t => ops.push(seenRow(t, at)));
      SEED_ASSETS.filter(a => !FRESH.has(a.scene_asset_id)).concat(backdrops).forEach(a => ops.push(...rowOps(a, at)));
      await store.batch(ops);
    }
    const rowOps = ({ scene_asset_id: id, mood, genre_tags, roles = [], animals = [], ...a }, at) => [put('scene_assets', { id, focus_x: 50, focus_y: 60, ...a, thumbnail_uri: '', bytes: 0, mime: 'image/webp', ...(FRESH.has(id) ? BD.RIGHTS : SEEDED), safety_checked: 1, source: 'library', created_by: 'seed', created_at: at, updated_at: at }), ...tagOps(id, { mood, genre: genre_tags, role: roles, animal: animals })];
    /* 已經在用的資料庫補上後來擴充的背景與子分類。刪掉的素材在資料表裡還留著一列，所以不會再加回來；管理者刪掉的子分類也只在補圖的那一次加回 */
    async function grow() {
      const have = new Set((await store.find('scene_assets', {})).map(r => r.id)), add = backdrops.filter(a => !have.has(a.scene_asset_id)); if (!add.length) return;
      const cats = await store.find('scene_categories', {}), at = now(), ops = [];
      for (const c of SEED_CATEGORIES) { let pos = cats.filter(x => x.parent_id === c.key).reduce((m, x) => Math.max(m, x.pos + 1), 0); for (const s of c.subs) if (!cats.some(x => x.id === s.key) && add.some(a => a.category === c.key && a.subcategory === s.key)) { if (!cats.some(x => x.id === c.key)) { cats.push({ id: c.key }); ops.push(put('scene_categories', { id: c.key, parent_id: '', name: c.name, pos: 99, default_asset_id: '', created_at: at, updated_at: at })); } ops.push(put('scene_categories', { id: s.key, parent_id: c.key, name: s.name, pos: pos++, default_asset_id: '', created_at: at, updated_at: at })); } }
      const tags = await store.find('scene_tags', {});   // 氛圍、角色、動物的標籤：第一次補圖時整組加上，之後只加新圖用到的
      for (const [kind, col] of [['mood', 'mood'], ['role', 'roles'], ['animal', 'animals']]) { const old = tags.filter(t => t.kind === kind); let pos = old.reduce((m, t) => Math.max(m, t.pos + 1), 0); pairs(SEED_TAGS[kind]).forEach(([key, name]) => { if (!old.some(t => t.key === key) && (!old.length || add.some(a => (a[col] || []).includes(key)))) ops.push(put('scene_tags', { id: kind + ':' + key, kind, key, name, pos: pos++, created_at: at })); }); }
      add.forEach(a => ops.push(...rowOps(a, at))); await store.batch(ops);
    }
    /* 素材庫已經在用之後才加的主題（themes.js 標 later 的）：補上主題並照順序排好，沒改過的內建圖也標上。
       只補一次，記在 kind 是 seen 的那一列；管理者之後刪掉的不會再加回來 */
    const LATER = TH.THEMES.filter(t => t.later), seenRow = (t, at) => put('scene_tags', { id: 'seen:' + t.key, kind: 'seen', key: t.key, name: t.name, pos: 0, created_at: at });
    async function join() {
      const seen = await store.find('scene_tags', { kind: 'seen' }), add = LATER.filter(t => !seen.some(s => s.key === t.key)); if (!add.length) return;
      const at = now(), tags = (await store.find('scene_tags', { kind: 'genre' })).sort(byPos), rows = await store.find('scene_assets', { created_by: 'seed' }), ops = add.map(t => seenRow(t, at));
      const own = TH.THEMES.filter(t => add.includes(t) || tags.some(x => x.key === t.key)).map(t => tags.find(x => x.key === t.key) || { id: 'genre:' + t.key, kind: 'genre', key: t.key, name: t.name, created_at: at });
      own.concat(tags.filter(t => !TH.themeOf(t.key))).forEach((t, pos) => ops.push(put('scene_tags', { ...t, pos })));
      SEED_ASSETS.filter(a => { const r = rows.find(x => x.id === a.scene_asset_id); return r && r.status !== 'deleted' && r.updated_at === r.created_at; }).forEach(a => ops.push(...tagOps(a.scene_asset_id, { genre: a.genre_tags.filter(g => add.some(t => t.key === g)) })));
      await store.batch(ops);
    }
    /* 內建圖補上後來才有的欄位（分類標籤、色調、鏡頭）。管理者改過的圖只補空的欄位；沒改過的，人數、氛圍等標籤一起換成現在的版本 */
    async function relabel() {
      const rows = (await store.find('scene_assets', { created_by: 'seed' })).filter(r => !r.shot && r.status !== 'deleted'); if (!rows.length) return;
      const tags = await store.find('scene_tags', {}), now = new Map(SEED_ASSETS.concat(backdrops).map(a => [a.scene_asset_id, a])), ops = [];
      for (const r of rows) {
        const a = now.get(r.id); if (!a) continue; const same = r.updated_at === r.created_at, n = { ...r }; for (const k of ['tags', 'tone', 'shot', 'people', 'also']) if (same || !r[k] || !r[k].length) n[k] = a[k]; ops.push(put('scene_assets', n)); if (!same) continue;
        const want = tagOps(r.id, { mood: a.mood, role: a.roles, animal: a.animals }).filter(o => tags.some(t => t.id === o.row.tag_id)), ids = want.map(o => o.row.id), old = (await store.find('scene_asset_tags', { asset_id: r.id })).filter(l => !l.tag_id.startsWith('genre:')); ops.push(...old.filter(l => !ids.includes(l.id)).map(l => del('scene_asset_tags', l.id)), ...want);
      }
      await store.batch(ops);
    }
    /* 2027-01 題材改成主題（當時 8 個）。已經在用的資料庫：舊題材換成主題，圖上的標籤跟著對應；後台自己加的題材留著 */
    async function retheme() {
      const tags = await store.find('scene_tags', { kind: 'genre' }), old = tags.filter(t => TH.OLD_KEYS[t.key]); if (!old.length || tags.some(t => t.key === 'other')) return;
      const at = now(), to = k => TH.OLD[TH.OLD_KEYS[k]].theme, mine = tags.filter(t => !TH.OLD_KEYS[t.key] && !TH.themeOf(t.key)).sort((a, b) => a.pos - b.pos), rows = await store.find('scene_assets', { created_by: 'seed' }), ours = a => { const r = rows.find(x => x.id === a.scene_asset_id); return r && r.updated_at === r.created_at; }, kept = SEED_ASSETS.filter(ours), ops = [];
      TH.THEMES.forEach((t, i) => ops.push(put('scene_tags', { id: 'genre:' + t.key, kind: 'genre', key: t.key, name: t.name, pos: i, created_at: (tags.find(x => x.key === t.key) || {}).created_at || at }))); mine.forEach((t, i) => ops.push(put('scene_tags', { ...t, pos: TH.THEMES.length + i }))); old.forEach(t => ops.push(del('scene_tags', t.id)));
      for (const k of old.map(t => t.key)) (await store.find('scene_asset_tags', { tag_id: 'genre:' + k })).forEach(l => ops.push(del('scene_asset_tags', l.id), ...(kept.some(a => a.scene_asset_id === l.asset_id) ? [] : tagOps(l.asset_id, { genre: [to(k)] }))));
      for (const a of kept) { (await store.find('scene_asset_tags', { asset_id: a.scene_asset_id })).filter(l => l.tag_id.startsWith('genre:')).forEach(l => ops.push(del('scene_asset_tags', l.id))); ops.push(...tagOps(a.scene_asset_id, { genre: a.genre_tags })); }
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
    const shape = (r, tags) => { const { id, ...x } = { video_uri: '', motion: {}, ...r, also: r.also || [], people: r.people || '', tags: r.tags || [], tone: r.tone || [], shot: r.shot || '' }, of = k => tags.filter(t => t.asset_id === id && t.tag_id.startsWith(k + ':')).map(t => t.tag_id.slice(k.length + 1)); return { scene_asset_id: id, ...x, mood: of('mood'), genre_tags: of('genre'), roles: of('role'), animals: of('animal'), safety_checked: !!r.safety_checked }; };
    async function all() { await init(); const [rows, tags] = await Promise.all([store.find('scene_assets', {}), store.find('scene_asset_tags', {})]), m = new Map(); tags.forEach(t => m.has(t.asset_id) ? m.get(t.asset_id).push(t) : m.set(t.asset_id, [t])); return rows.filter(r => r.status !== 'deleted').map(r => shape(r, m.get(r.id) || [])); }
    async function one(id) { await init(); const r = id && await store.get('scene_assets', String(id)); return r ? shape(r, await store.find('scene_asset_tags', { asset_id: r.id })) : null; }
    const usable = a => a.rights_status !== 'rejected' && ((a.status === 'active' && a.rights_status === 'confirmed') || (trial && a.status === 'trial'));
    /* 已經用在故事裡的圖：停用或刪除後故事照樣看得到；授權被判定不可使用時才收回 */
    const shown = a => !!a && a.rights_status !== 'rejected';
    const link = async uri => String(uri || '').startsWith('file:') ? files.url(uri.slice(5)) : uri && files.builtin ? files.builtin(uri) : uri || '';   // builtin：跟著 App 的素材搬上雲端後改從素材庫讀，只有伺服器會給
    const out = async a => a && { ...a, asset_uri: await link(a.asset_uri), thumbnail_uri: await link(a.thumbnail_uri || a.asset_uri), resolution: a.resolution };

    /* 加上動態：短片的網址，以及燈火與微粒 */
    const moving = async a => { const o = await out(a); return o && { ...o, video_uri: await link(a.video_uri), motion: a.motion || {} }; };

    /* ---------- 找圖：圖片來源抽象化。library 是共用圖庫；之後的 generated 放在它後面或前面 ---------- */
    const library = { name: 'library', async find(need, cur) { const [l, v] = await Promise.all([all(), vocab()]), ok = l.filter(usable); return search(ok, need, { current: cur, defaults: Object.fromEntries(v.categories.map(c => [c.key, c.default_asset_id])) }); } };
    async function find(need, cur) { for (const s of sources || [library]) { try { const r = await s.find(need, cur); if (r && r.asset) return { ...r, source: s.name }; } catch (e) { console.warn('[背景庫]', s.name, e.message); } } return { asset: null, score: 0, level: 'neutral', source: 'library' }; }
    /* 作者選的背景。own 是 ownOf 的結果：all 整場都用這張，原樣呈現；open 是開場，之後照劇情換。圖不能用時當成沒有選 */
    async function chosen(prev, need, own) {
      if (!own || !own.id || !(own.all || own.open)) return null; const a = await one(own.id), again = !!prev && prev.asset_id === own.id; if (!a || a.status === 'deleted' || !(again ? shown(a) : usable(a))) return null;
      const any = v => v === 'any' ? '' : v, mine = { ...clean({}), scene_change: false, category: a.category, subcategory: a.subcategory, time_of_day: any(a.time_of_day), weather: any(a.weather), mood: a.mood, genre_tags: a.genre_tags }, n = own.all ? mine : { ...mine, ...Object.fromEntries(Object.entries(need || {}).filter(([, v]) => v && v.length !== 0)) };
      return { search: !again, reason: 'author', asset: a, session: { asset_id: a.scene_asset_id, source: 'library', need: n, effects: own.all ? cleanEffects() : effectsFor(n, a), level: 'author', match_score: 1 } };
    }
    /* 上一次的狀態加上這一輪的需求，得到新的狀態。同一份輸入永遠得到同一張圖 */
    async function step(prev, need, own) {
      const set = await chosen(prev, need, own); if (set) return set;
      const was = prev && prev.asset_id ? await one(prev.asset_id) : null, gone = prev && prev.asset_id && !shown(was); let d = decide(prev, need); if (gone) d = { search: true, reason: 'gone' };
      if (!d.search && was && need.people && !castFits(was, { ...need, genre_tags: [] })) d = { search: true, reason: 'cast' };   // 人走了、多了一個人：目前這張圖和劇情對不上，馬上換掉
      if (!d.search) { const n = { ...prev.need, mood: need.mood.length ? need.mood : prev.need.mood, visual_effects: need.visual_effects }; return { ...d, asset: was, session: { ...prev, need: n, effects: effectsFor(n, was) } }; }
      const n = prev && prev.need ? { ...need, ...Object.fromEntries((need.category && need.subcategory !== prev.need.subcategory ? [] : ['category', 'subcategory', 'weather']).filter(k => !need[k]).map(k => [k, prev.need[k]])), time_of_day: need.time_of_day || prev.need.time_of_day } : need;
      const r = await find(n, prev && prev.asset_id); return { ...d, asset: r.asset, session: { asset_id: r.asset ? r.asset.scene_asset_id : '', source: r.source, need: n, effects: effectsFor(n, r.asset), level: r.level, match_score: r.score } };
    }
    /* 畫面需要的全部內容。backup_uri 是圖載入失敗時改用的分類預設圖；video_uri 與 motion 是動態，shows 是圖本身的天氣（圖裡已經在下雨時不用再加雨） */
    async function background(s, asset) {
      const a = shown(asset) ? await moving(asset) : null, cat = s.need.category && await store.get('scene_categories', s.need.category), b = cat && cat.default_asset_id && (!a || cat.default_asset_id !== a.scene_asset_id) ? await one(cat.default_asset_id) : null;
      return { source: s.source, scene_asset_id: a ? a.scene_asset_id : '', asset_uri: a ? a.asset_uri : '', thumbnail_uri: a ? a.thumbnail_uri : '', video_uri: a ? a.video_uri : '', motion: a ? a.motion : {}, shows: a ? a.weather : '', aspect_ratio: a ? a.aspect_ratio : '', match_score: s.match_score, level: a ? s.level : 'neutral', focus: a ? [a.focus_x, a.focus_y] : [50, 50], effects: s.effects, mood: s.need.mood, category: s.need.category, subcategory: s.need.subcategory, weather: s.need.weather, backup_uri: b && usable(b) ? (await out(b)).asset_uri : '' };
    }

    /* ---------- 給劇本引擎用，沒有網址。任何一步失敗都不會讓故事停下來 ---------- */
    const system = {
      vocab, sweep, own: ownOf,
      async brief(story_id, own) { try { const s = await store.get('scene_sessions', story_id) || ((await chosen(null, null, own)) || {}).session; return { vocab: await vocab(), now: s ? s.need : null }; } catch (e) { console.warn('[背景庫]', e.message); return null; } },
      /* 一輪結算後呼叫：決定背景，回傳要和這一輪一起寫入的資料。need 是 clean 過的需求。
         雙人分開時第二位玩家的狀態另外存一份：from 是還沒有自己的狀態時接續哪一份，log_id 是使用紀錄要寫的故事編號 */
      async plan({ story_id, script_id, round, need, from, log_id, own }) {
        try {
          const prev = await store.get('scene_sessions', story_id) || (from ? await store.get('scene_sessions', from) : null), r = await step(prev, need, own), at = now(), s = r.session, ops = [put('scene_sessions', { ...s, id: story_id, script_id, round: r.search || !prev ? round : prev.round, updated_at: at })];
          if (r.search) ops.push(put('scene_usage_logs', { id: rid('su'), asset_id: s.asset_id, story_id: log_id || story_id, script_id, round, reason: r.reason, level: s.level, match_score: s.match_score, category: s.need.category, subcategory: s.need.subcategory, created_at: at }));
          return { ops, scene: { ...need, scene_asset_id: s.asset_id, reason: r.reason, level: s.level, match_score: s.match_score } };
        } catch (e) { console.warn('[背景庫]', e.message); return { ops: [], scene: need }; }
      },
      /* 讀同一份狀態的玩家看到同一張圖。第一輪寫好之前，先用作者選的 */
      async view(story_id, own) { try { await init(); const s = await store.get('scene_sessions', story_id) || ((await chosen(null, null, own)) || {}).session; return s ? await background(s, s.asset_id ? await one(s.asset_id) : null) : null; } catch (e) { console.warn('[背景庫]', e.message); return null; } },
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

    const open = async a => { const { rights_confirmed_by, created_by, ...o } = await moving(a); return o; };   // 不把管理者的帳號編號交給一般使用者
    const api = {
      async list() { return Promise.all((await all()).filter(usable).map(async a => { const { usage_rights, ...o } = await open(a); return o; })); },
      vocab: async () => vocab(),
      /* 沒有故事狀態的呼叫端自己帶 prev（上一次回傳的 session）與 own（作者選的背景），規則和故事裡相同 */
      async resolve(u, d) {
        const V = await vocab(), need = clean(d, { vocab: V, theme: d && d.genre_tags, tags: d && d.tags }), p = d && d.prev, prev = p && typeof p === 'object' && p.need ? { asset_id: txt(p.asset_id, 20), source: 'library', level: txt(p.level, 20), match_score: Number(p.match_score) || 0, need: clean(p.need, { vocab: V, tags: p.need.tags }) } : null, o = (d && d.own) || {}, r = await step(prev, need, { id: txt(o.id, 20), all: o.all === true, open: o.open === true }), bg = await background(r.session, r.asset), lost = !bg.scene_asset_id;
        return { scene_asset_id: bg.scene_asset_id, asset_uri: bg.asset_uri, aspect_ratio: bg.aspect_ratio, match_score: lost ? 0 : bg.match_score, asset: lost ? null : await open(r.asset), fallback: { exact: 'none', author: 'none', loose: 'loose', near: 'near', category: 'category' }[bg.level] || 'neutral', source: bg.source, changed: r.search, reason: r.reason, background: bg, session: { asset_id: r.session.asset_id, level: r.session.level, match_score: r.session.match_score, need: r.session.need } };
      }
    };
    const core = { store, files, trial, now, put, del, rid, serial, init, tagOps, vocab, all, one, usable, out: moving, seedName: (kind, key) => ((seedVocab().tags[kind] || []).find(t => t.key === key) || {}).name || '' };   // 給素材後台（admin/engine.js）與音樂（music.js）用
    return { api, system, core, forUser: u => Object.fromEntries(Object.keys(api).map(k => [k, (...a) => api[k](u, ...a)])) };
  }
  /* ---------- 瀏覽器端的儲存空間有限：內建圖只存編號和管理者改過的欄位，標籤合併成一行。store-browser.js 寫入前 pack、讀出後 unpack ---------- */
  const SEED_ROW = new Map(SEED_ASSETS.map(({ scene_asset_id: id, mood, genre_tags, roles, animals, ...a }) => [id, { id, focus_x: 50, focus_y: 60, ...a, thumbnail_uri: '', bytes: 0, mime: 'image/webp', ...(FRESH.has(id) ? BD.RIGHTS : SEEDED), safety_checked: 1, source: 'library', created_by: 'seed' }]));
  function pack(d) {
    const rows = {}, tags = {}; if (!d.scene_assets || !d.scene_asset_tags) return d;
    Object.values(d.scene_assets).forEach(r => { const s = SEED_ROW.get(r.id); if (!s || r.created_by !== 'seed') { rows[r.id] = r; return; } const x = { seed: 1 }; for (const k of new Set([...Object.keys(r), ...Object.keys(s)])) if (JSON.stringify(r[k]) !== JSON.stringify(s[k])) x[k] = r[k] === undefined ? null : r[k]; rows[r.id] = x; });
    Object.values(d.scene_asset_tags).forEach(t => { (tags[t.asset_id] = tags[t.asset_id] || []).push(t.tag_id); });
    return { ...d, scene_assets: rows, scene_asset_tags: { lines: Object.fromEntries(Object.entries(tags).map(([k, l]) => [k, l.join(' ')])) } };
  }
  function unpack(d) {
    const t = d.scene_asset_tags, tags = {}; if (!t || !t.lines || t.lines.id) return d; const rows = {};
    Object.entries(d.scene_assets || {}).forEach(([id, r]) => { const { seed, ...x } = r; rows[id] = seed ? { ...SEED_ROW.get(id), ...x } : r; });
    Object.entries(t.lines).forEach(([asset_id, l]) => l.split(' ').forEach(tag_id => { const id = `${asset_id}|${tag_id}`; tags[id] = { id, asset_id, tag_id }; })); return { ...d, scene_assets: rows, scene_asset_tags: tags };
  }
  return { pack, unpack, TABLES, INDEX, LIBRARY, ROUTES, KINDS, PEOPLE, RATIOS, RATIO_ORDER, FORMAT, SEED_ASSETS, seedVocab, inspect, ratioOf, findKey, txt, list, uniq, clean, cleanEffects, guide, nowText, decide, castFits, score, search, effectsFor, ownOf, create, UserError, no };
});
