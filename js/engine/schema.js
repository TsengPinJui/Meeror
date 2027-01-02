/* =====================================================================
 * 鏡伴 Meeror｜劇本設定的分層結構
 * ---------------------------------------------------------------------
 * 劇本拆成 8 個獨立模組，各自一張資料表，修改其中一個不會動到其他模組。
 * 瀏覽器（js/engine/store-browser.js）與伺服器（server/store.js）共用這份定義，
 * 資料表、輸入檢查、創建器的欄位、AI 提示詞都由這裡產生，新增欄位只改這一份。
 *
 * 欄位 type：text｜long｜list（字串陣列）｜pick（單選）｜picks（多選）
 * need：正式生成前必填　ask：訪談時的提問依據
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./themes.js'), require('./looks.js')); else { const E = root.MeerorEngine = root.MeerorEngine || {}; E.schema = make(E.themes, E.looks); }
})(typeof self !== 'undefined' ? self : this, function (T, LK) {
  const YESNO = [['yes', '允許'], ['no', '不允許']], LEVEL = [['low', '低'], ['mid', '中'], ['high', '高']];
  const SCOPE = [['all', '全局相同'], ['open', '只當開場']];
  const f = (label, type, more) => Object.assign({ label, type }, more);

  const MODULES = {
    basic: { table: 'scripts', entity: 'Script', label: '基本資料', hint: '玩家在劇本庫第一眼看到的內容。', fields: {
      title: f('劇本名稱', 'text', { max: 40, need: true, ask: '這部劇本想叫什麼名字？' }),
      cover: f('封面', 'text', { max: 60 }),   // 作者上傳的是 file:檔名（covers.js），以前從素材庫選的是場景圖編號，沒有就是空的
      summary: f('劇本簡介', 'long', { max: 200, ask: '如果只用兩三句話介紹這個故事，你會怎麼說？' }),
      theme: f('主題', 'pick', { options: T.NAMES.map(x => [x, x]), need: true, hint: '只能選 1 種。AI 會照主題決定劇情怎麼推進，挑背景和音樂時也會參考。', ask: '這個故事比較接近哪一種主題？' }),
      tags: f('分類標籤', 'picks', { options: T.TAGS.map(x => [x, x]), limit: T.MAX_TAGS, need: true, hint: `選 1 到 ${T.MAX_TAGS} 種，AI 會把這些元素寫進故事。`, ask: '故事裡還有哪些元素？' }),
      look: f('介面風格', 'pick', { options: LK.OPTIONS, need: true, hint: '遊玩時整個畫面的樣子：字體、選項、手冊和進場。按鍵的位置和玩法都一樣，兩位玩家看到的也一樣。' }),   // looks.js。由作者自己選，AI 不提議
      keywords: f('關鍵字', 'list', { max: 12, limit: 8, ph: '例如：信任、告別', hint: '想讓故事碰觸的事，只給 AI 參考，不用來分類。' }),
      style: f('故事風格', 'text', { max: 60, ph: '例如：壓抑中帶一點溫柔', ask: '希望故事讀起來是什麼感覺？' }),
      players: f('適合遊玩人數', 'pick', { options: [['solo', '單人'], ['duo', '雙人'], ['any', '單人或雙人']] }),
      duration: f('預估體驗長度', 'pick', { options: [['short', '短篇'], ['medium', '中篇'], ['long', '長篇']], hint: '只用來讓 AI 掌握鋪陳的長度，不會限制輪數。' }),
      backdrop: f('遊玩背景', 'text', { max: 20, hint: '可以不選。' }),          // 素材庫的場景圖編號。空的就由 AI 依劇情挑
      backdrop_scope: f('背景用在哪裡', 'pick', { options: SCOPE }),
      music: f('背景音樂', 'text', { max: 20, hint: '可以不選。' }),   // 素材庫的音樂編號。空的就由 AI 依劇情挑
      music_scope: f('音樂用在哪裡', 'pick', { options: SCOPE })   // 空的等於全局相同：以前選了音樂的劇本，原本就是整場播那一首
    } },
    world: { table: 'script_worlds', entity: 'ScriptWorld', label: '世界觀設定', hint: 'AI 每一輪都會讀取，不能寫出違反規則的內容。', fields: {
      era: f('時代背景', 'text', { max: 80, ph: '例如：近未來，大停電後第三年', ask: '故事發生在什麼時代？' }),
      geography: f('地理環境', 'long', { max: 400, ask: '故事主要發生在什麼樣的地方？' }),
      background: f('世界背景', 'long', { max: 800, need: true, ask: '這個世界現在是什麼樣子，又是怎麼變成這樣的？' }),
      rules: f('世界規則', 'list', { max: 120, limit: 12, ph: '一行一條，例如：入夜後不能發出聲音', ask: '這個世界有沒有絕對不能打破的規則？' }),
      conflict: f('核心衝突', 'long', { max: 300, ask: '這個世界裡，最大的矛盾是什麼？' }),
      limits: f('特殊限制', 'list', { max: 120, limit: 12, ph: '一行一條，例如：沒有魔法' }),
      notes: f('自由補充', 'long', { max: 800 })
    } },
    characters: { table: 'script_characters', entity: 'ScriptCharacter', label: '角色設定', hint: '玩家以外的角色。AI 會依性格、目標和關係決定他們的行動。', many: true, limit: 12, fields: {
      name: f('角色名稱', 'text', { max: 30, need: true }),
      identity: f('角色身分', 'text', { max: 60 }),
      gender: f('性別', 'text', { max: 20 }),
      age: f('年齡', 'text', { max: 20 }),
      appearance: f('外觀', 'long', { max: 200 }),
      personality: f('性格', 'long', { max: 200 }),
      background: f('背景', 'long', { max: 400 }),
      abilities: f('能力', 'long', { max: 200 }),
      goal: f('目標', 'long', { max: 200 }),
      secret: f('秘密', 'long', { max: 300, hidden: true, hint: '不會直接顯示給玩家。' }),
      relations: f('人際關係', 'long', { max: 300 })
    } },
    story: { table: 'script_story_configs', entity: 'ScriptStoryConfig', label: '故事設定', hint: '故事從哪裡開始，又可能走向哪裡。', fields: {
      opening: f('故事起點', 'long', { max: 500, need: true, ask: '故事一開始，玩家在哪裡、正在做什麼？' }),
      incident: f('初始事件', 'long', { max: 300, ask: '發生了什麼事，讓故事真正開始？' }),
      player_a: f('玩家身分', 'long', { max: 200, need: true, ask: '玩家在故事裡扮演誰？' }),
      player_b: f('第二位玩家身分', 'long', { max: 200, duo: true, ask: '第二位玩家扮演誰？' }),
      bond: f('玩家之間的關係', 'long', { max: 200, duo: true, ask: '兩位玩家一開始是什麼關係？' }),
      goal: f('核心目標', 'long', { max: 200, need: true, ask: '玩家最想完成的事情是什麼？' }),
      stages: f('階段目標', 'list', { max: 120, limit: 8, ph: '一行一個' }),
      conflict: f('主要衝突', 'long', { max: 300, ask: '阻止玩家達成目標的是什麼？' }),
      events: f('重要事件', 'list', { max: 160, limit: 10, ph: '一行一個，依大致順序排列' }),
      death: f('角色死亡', 'pick', { options: YESNO, ask: '故事裡可以有角色死亡嗎？', hint: '包含玩家扮演的角色。沒有選的話，由劇情決定。' }),
      revival: f('復活環節', 'long', { max: 300, ph: '例如：同伴在天亮前敲響鐘樓的鐘，就能把人喚回來', hint: '玩家的角色死亡後可以怎麼回來。留空就是沒有復活，那位玩家可以退出遊戲，或留在房間觀戰，位置不會被別人取代。' }),
      betrayal: f('背叛', 'pick', { options: YESNO, ask: '角色可以背叛玩家嗎？' }),
      leave: f('角色離場', 'pick', { options: YESNO, ask: '重要角色可以中途離開故事嗎？' }),
      endings: f('結局條件', 'endings', { limit: 8, hidden: true, ask: '你希望故事可以怎麼結束，又要達成什麼條件？', hint: '不需要每一種都有。沒有設定時，AI 會依劇情自然收尾。' }),
      hidden: f('隱藏內容', 'long', { max: 500, hidden: true, ask: '有沒有只能靠玩家自己發現的祕密？', hint: '不會直接顯示給玩家，AI 會在合適的時候揭露。' })
    } },
    interaction: { table: 'script_interaction_configs', entity: 'ScriptInteractionConfig', label: '互動與輪次', hint: '每輪固定有三個 AI 選項和一個自訂行動，沒有總輪數上限。', fields: {
      mode: f('遊玩方式', 'pick', { options: [['solo', '單人'], ['duo', '雙人']], fallback: 'duo', ask: '這個故事要一個人玩，還是兩個人一起玩？' }),
      decision: f('決策方式', 'pick', { options: [['both', '雙方都要選擇'], ['one', '由其中一方選擇']], duo: true, fallback: 'both', hint: '選「雙方」時，兩人各自面對自己的處境與選項，都選完才會往下寫。' }),
      decider: f('由誰選擇', 'pick', { one: true, options: [['A', '第一位玩家'], ['B', '第二位玩家']], duo: true, fallback: 'A' }),
      think_seconds: f('每輪思考時間', 'pick', { hint: '兩人各用各的裝置時，時間到還沒選的人，由 AI 替他選最保守的行動。同一台裝置輪流玩時只會提醒。', options: [30, 60, 90, 120, 180, 300].map(n => [String(n), n < 60 ? n + ' 秒' : n % 60 ? '1 分 30 秒' : n / 60 + ' 分鐘']), duo: true, fallback: '60' })
    } },
    ai: { table: 'script_ai_configs', entity: 'ScriptAIConfig', label: 'AI 敘事設定', hint: '決定 AI 每一輪怎麼寫、寫多少，以及能自由發揮到什麼程度。', fields: {
      pov: f('敘事視角', 'pick', { options: [['first', '第一人稱'], ['third', '第三人稱']], fallback: 'third' }),
      style: f('敘事風格', 'pick', { options: [['novel', '小說式'], ['dialogue', '對話式'], ['film', '電影式']], fallback: 'novel' }),
      length: f('文字篇幅', 'pick', { options: [['short', '簡短'], ['standard', '標準'], ['long', '詳細']], fallback: 'standard' }),
      pace: f('劇情節奏', 'pick', { options: [['fast', '快速'], ['balanced', '平衡'], ['slow', '慢速']], fallback: 'balanced' }),
      detail: f('描寫程度', 'pick', { options: [['plain', '簡潔'], ['normal', '一般'], ['rich', '細膩']], fallback: 'normal' }),
      freedom: f('故事自由度', 'pick', { options: [['strict', '嚴格依照劇本'], ['moderate', '適度自由'], ['high', '高度自由']], fallback: 'moderate' }),
      autonomy: f('角色自主性', 'pick', { options: LEVEL, fallback: 'mid', hint: '角色主動採取行動的程度。' }),
      randomness: f('隨機性', 'pick', { options: LEVEL, fallback: 'mid', hint: '意外事件和行動結果的變化程度。' })
    } },
    license: { table: 'script_licenses', entity: 'ScriptLicense', label: '發布與授權', hint: '生成後仍可以在「授權與發布」修改。', fields: {
      publication: f('發布', 'pick', { options: [['private', '先自己保存'], ['public', '公開到劇本庫']], fallback: 'private' }),
      license_policy: f('衍生授權', 'pick', { options: [['no_derive', '不得衍生'], ['derive_private', '可衍生，不得公開'], ['derive_public', '可衍生與公開']], fallback: 'derive_public' }),
      share: f('分享連結', 'pick', { options: [['yes', '允許'], ['no', '不允許']], fallback: 'yes' })
    } },
    /* 收費規則還沒定案：只保留模組的位置，不接受任何寫入，也沒有數值欄位 */
    pricing: { table: 'script_pricings', entity: 'ScriptPricing', label: '收費設定', hint: '', locked: true, fields: { status: f('狀態', 'text', { max: 20, fallback: 'undecided' }) } }
  };
  /* 基本資料裡只影響外觀的欄位：AI 不填、訪談不問，生成後還能換。畫面在 js/dress.js */
  const DRESS = ['cover', 'backdrop', 'backdrop_scope', 'music', 'music_scope', 'look'], isDress = (m, k) => m === 'basic' && DRESS.includes(k);
  const ENDINGS = [['success', '成功'], ['fail', '失敗'], ['normal', '普通'], ['hidden', '隱藏'], ['special', '特殊條件']];

  /* 其他資料表。json：以 JSON 儲存的欄位 */
  const TABLES = {
    script_suggestions: { cols: ['script_id', 'module', 'field', 'value', 'reason', 'status', 'created_at'], json: ['value'] },          // AI 的提議，採用前不會進入上面的模組
    script_confirmations: { cols: ['script_id', 'module', 'field', 'source', 'quote', 'at'], json: [] },                                // 每個欄位由誰、用什麼方式確認
    script_blueprints: { cols: ['script_id', 'intro', 'tone', 'agendas', 'seeds', 'issues', 'provider', 'created_at'], json: ['agendas', 'seeds', 'issues'] },
    interview_sessions: { cols: ['script_id', 'owner_id', 'status', 'facts', 'guesses', 'skipped', 'asked', 'question', 'grim', 'created_at', 'updated_at'], json: ['facts', 'guesses', 'skipped', 'asked', 'question'] },
    interview_messages: { cols: ['session_id', 'seq', 'role', 'text', 'edited'], json: [] },
    stories: { cols: ['script_id', 'title', 'owner_id', 'mode', 'decision', 'decider', 'link', 'join_code', 'status', 'phase', 'round', 'ended_by', 'created_at', 'updated_at', 'room_id', 'turn'], json: ['turn'] },   // room_id：暫存在哪一間聊天室，沒有就是空的。turn：逾時、離開與回來（turns.js）
    story_players: { cols: ['story_id', 'seat', 'user_id', 'name', 'wants_end'], json: [] },
    story_states: { cols: ['story_id', 'story_state', 'character_state', 'quest_state', 'ending_state', 'summary', 'updated_at'], json: ['story_state', 'character_state', 'quest_state', 'ending_state'] },
    story_rounds: { cols: ['story_id', 'round', 'result', 'beats', 'choices', 'scene', 'params', 'dice', 'created_at', 'sides'], json: ['beats', 'choices', 'scene', 'params', 'dice', 'sides'] },
    event_log: { cols: ['story_id', 'round', 'seq', 'summary', 'importance', 'people', 'random'], json: ['people'] },
    decision_log: { cols: ['story_id', 'round', 'seat', 'kind', 'choice', 'text', 'at'], json: [] }
  };
  /* 模組表的欄位由上面的定義展開。LEGACY：舊的劇本類型與自由填寫的主題標籤，轉成新分類後留在原處，程式不再使用 */
  const LEGACY = ['genres', 'themes'];
  Object.values(MODULES).forEach(m => {
    const head = m.table === 'scripts' ? ['owner_id', 'status', 'parent_id', 'parent_title', 'canon', 'source_id', 'created_at', 'updated_at'] : m.many ? ['script_id', 'pos'] : ['script_id'];
    const old = m.table === 'scripts' ? LEGACY : []; TABLES[m.table] = { cols: head.concat(Object.keys(m.fields), old), json: Object.entries(m.fields).filter(([, d]) => ['list', 'picks', 'endings'].includes(d.type)).map(([k]) => k).concat(old) };
  });

  const isEmpty = v => v == null || v === '' || (Array.isArray(v) && !v.length);
  const text = (v, max) => String(v == null ? '' : v).replace(/\r/g, '').trim().slice(0, max);
  /* 個人顯示名稱的長度。中文等全形字和表情符號算 2，英文、數字和空格算 1，總和最多 10，也就是 5 個中文字或 10 個英文字母（換算是暫定值）。
     nameErr 給輸入時檢查；shortName 只在顯示時截斷，不改已經存著的名字；fitName 用在系統代填的名字 */
  const NAME_MAX = 10, NAME_RAW = 60, NAME_HINT = '最多 5 個中文字或 10 個英文字母，可以混用';
  const WIDE = /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff01-\uff60\uffe0-\uffe6\u{1f000}-\u{3ffff}]|\ufe0f/u;
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('zh-Hant', { granularity: 'grapheme' }) : null;
  const glyphs = v => { const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); return seg ? Array.from(seg.segment(s), x => x.segment) : Array.from(s); };
  const sizeOf = g => WIDE.test(g) ? 2 : 1, nameWidth = v => glyphs(v).reduce((n, g) => n + sizeOf(g), 0);
  const nameErr = v => nameWidth(v) > NAME_MAX ? '名字太長了，' + NAME_HINT : '';
  const take = (v, max) => { let n = 0, out = ''; for (const g of glyphs(v)) { n += sizeOf(g); if (n > max) break; out += g; } return out.trim(); };
  const fitName = v => take(v, NAME_MAX), shortName = v => nameWidth(v) > NAME_MAX ? take(v, NAME_MAX - 1) + '…' : String(v == null ? '' : v);
  /* 把任何輸入整理成合法的值；不合法就回傳空值，不猜 */
  function clean(d, v) {
    if (d.type === 'pick') { const s = String(v == null ? '' : v), o = d.options.find(o => o[0] === s || o[1] === s); return o ? o[0] : ''; }
    if (d.type === 'picks') return [...new Set((Array.isArray(v) ? v : [v]).map(x => (d.options.find(o => o[0] === x || o[1] === x) || [])[0]).filter(Boolean))].slice(0, d.limit);
    if (d.type === 'list') return [...new Set((Array.isArray(v) ? v : String(v == null ? '' : v).split('\n')).map(x => text(x, d.max)).filter(Boolean))].slice(0, d.limit);
    if (d.type === 'endings') return (Array.isArray(v) ? v : []).map((e, i) => e && typeof e === 'object' ? { id: text(e.id, 20) || 'e' + (i + 1), type: (ENDINGS.find(o => o[0] === e.type || o[1] === e.type) || ['normal'])[0], name: text(e.name, 40), condition: text(e.condition, 200) } : null)
      .filter(e => e && (e.name || e.condition)).slice(0, d.limit).map((e, i, l) => l.findIndex(x => x.id === e.id) === i ? e : { ...e, id: 'e' + (i + 1) + 'x' });
    if (v && typeof v === 'object') return '';
    return text(v, d.max);
  }
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), module = m => typeof m === 'string' && has(MODULES, m) ? MODULES[m] : undefined, field = (m, k) => module(m) && has(MODULES[m].fields, k) ? MODULES[m].fields[k] : undefined;
  /* 只留下認得的欄位 */
  function cleanModule(m, data) {
    const out = {}; Object.keys(data || {}).forEach(k => { const d = field(m, k); if (d) out[k] = clean(d, data[k]); }); return out;
  }
  const blank = m => Object.fromEntries(Object.entries(MODULES[m].fields).map(([k, d]) => [k, d.fallback || (['list', 'picks', 'endings'].includes(d.type) ? [] : '')]));
  /* 顯示用：把值變成人看得懂的文字 */
  function show(d, v) {
    if (isEmpty(v)) return '';
    if (d.type === 'pick') return (d.options.find(o => o[0] === v) || [0, ''])[1];
    if (d.type === 'picks') return v.join('、');
    if (d.type === 'list') return v.join('；');
    if (d.type === 'endings') return v.map(e => `${(ENDINGS.find(o => o[0] === e.type) || [0, ''])[1]}結局「${e.name || '未命名'}」${e.condition ? '：' + e.condition : ''}`).join('；');
    return String(v);
  }
  const isDuo = s => (s.interaction || {}).mode !== 'solo';
  /* 這個欄位在目前的劇本裡用不用得到 */
  const applies = (d, s) => !(d.one && (!s.interaction || s.interaction.decision !== 'one')) && (!d.duo || isDuo(s));
  /* 正式生成前還缺哪些必填 */
  function missing(s) {
    const out = [];
    Object.entries(MODULES).forEach(([m, M]) => { if (M.many) (s[m] || []).forEach(c => { if (isEmpty(c.name)) out.push({ module: m, field: 'name', id: c.id, label: '角色名稱' }); });
      else Object.entries(M.fields).forEach(([k, d]) => { if (d.need && applies(d, s) && isEmpty(s[m][k]) && !(m === 'world' && k === 'background' && s.canon)) out.push({ module: m, field: k, label: d.label }); }); });
    return out;
  }
  return { DRESS, isDress, SCOPE, NAME_MAX, NAME_RAW, NAME_HINT, nameWidth, nameErr, fitName, shortName, MODULES, TABLES, ENDINGS, module, STEPS: ['basic', 'world', 'characters', 'story', 'interaction', 'ai', 'license'], field, clean, cleanModule, blank, show, isEmpty, isDuo, applies, missing, text };
});
