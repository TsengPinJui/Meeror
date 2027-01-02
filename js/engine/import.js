/* =====================================================================
 * 鏡伴 Meeror｜從其他 AI 匯入 Persona
 * ---------------------------------------------------------------------
 * 瀏覽器與伺服器共用，這裡只有規則，不讀寫資料。
 * AIS：畫面上提到其他 AI 時一律用這一句，不列成只限某幾家。要改字只改這裡。
 * PROMPT：交給其他 AI 的提示詞。選項直接取自 PERSONA_FIELDS，欄位改了提示詞跟著改。
 * parse：把對方 AI 的回答讀成一項一項的資料，不呼叫模型，也不保存原文。
 *   每一項是 { id, label, value, soft? }。id 是 Persona 欄位，'extra' 存進「性格補充」，'story' 是喜歡的故事類型。
 *   facts 說過的、confirmed 確認過的推論、unconfirmed AI 推測的、unknown 不清楚的、dropped 因為太敏感而拿掉的數量。
 *   用舊提示詞拿到的回答也讀得懂。
 * review：對照目前的 Persona，決定哪些預設勾選；會取代原本內容的、比較私人的、AI 推測的都不預設勾選。
 * apply：只寫入本人勾選的項目，並回報寫到哪裡、哪些放不下。
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./social.js'), require('./themes.js')); else (root.MeerorEngine = root.MeerorEngine || {}).importer = make(root.MeerorEngine.social, root.MeerorEngine.themes);
})(typeof self !== 'undefined' ? self : this, function (R, TH) {
  const AIS = 'GPT、Gemini、Claude、Muse 等 AI';
  /* 和「選故事喜好」那一頁的主題與標籤相同，測試會核對。OTHERWISE 是 AI 常用的別種說法 */
  const STORY = TH.LIKE_THEMES.concat(TH.HOT), OTHERWISE = { 浪漫: /愛情/, 古風: /歷史|古裝/, 驚悚: /恐怖/, 魔幻: /奇幻|魔法/, 青春: /校園/, 溫馨: /親情|家庭/, 年代: /懷舊|復古|民國/, 災難: /末日/, 推理: /偵探/ };
  const STYLE = R.PERSONA_FIELDS.filter(f => f.group === '相處風格').map(f => f.id);
  const LIMIT = { text: 20000, items: 40, line: 120, interests: 20, extra: 500 };
  const fieldOf = id => R.PERSONA_FIELDS.find(f => f.id === id), optsOf = id => (fieldOf(id).options || []).filter(o => o && o !== '不透露');

  /* ---------- 提示詞 ---------- */
  const HEADS = ['【我說過或確認過的】', '【你推測的】', '【不清楚的】'];
  const ASK = [
    `性別（${optsOf('gender').join('／')}）`, '年齡（只寫數字）', '居住地（只到縣市）', '學經歷（學歷和職業領域，不寫學校和公司名稱）', '星座', 'MBTI', '興趣（最多 8 個，用「、」分開）',
    ...STYLE.map(id => `${fieldOf(id).label}（${optsOf(id).join('／')}）`),
    '說話習慣（語氣、常用的詞、會不會開玩笑）', '價值觀', '生活習慣（作息、運動、寵物等）', '相處期待（希望別人怎麼和我相處）', `喜歡的故事類型（可以選幾個：${STORY.join('、')}）`
  ];
  const PROMPT = `請根據你對我的記憶和我們聊過的內容，用繁體中文整理一份關於我的資料。我要帶到另一個 App，讓那裡的 AI 更了解我。

請分成三段，標題照抄：
${HEADS[0]}我明確告訴過你的，或你問過、我也同意的
${HEADS[1]}我沒有說過，你從對話看出來的
${HEADS[2]}你沒有依據的項目，只列項目名稱

前兩段每行寫一項，格式是「- 項目：內容」，每項 40 字以內。括號裡有用「／」分開的選項時，選最接近的一個照抄。沒有依據就放到最後一段，不要猜著補滿。

要整理的項目：
${ASK.map(x => '- ' + x).join('\n')}

只寫我本人的事。不要寫密碼、證件號碼、地址、電話、信箱、帳號、學校或公司名稱、收入、健康狀況、政治與宗教、感情經歷，也不要寫家人或其他人的資料。
直接列出結果，不用開場白和結尾。`;

  /* ---------- 文字整理 ---------- */
  /* 只用來比對標題和選項，不改本人的內容。列出會用到的簡體字就好 */
  const S2T = Object.fromEntries(Array.from('龄齡业業职職学學历歷经經兴興爱愛绪緒达達态態观觀习習惯慣欢歡说說话話认認确確实實测測论論对對应應标標类類岁歲区區县縣专專发發关關于於体體质質积積极極随隨处處独獨内內倾傾稳穩泼潑动動听聽讲講气氣语語词詞个個风風运運养養宠寵张張热熱诚誠贴貼湾灣边邊园園纪紀录錄节節选選项項资資组組脑腦设設计計师師电電脚腳读讀书書写寫画畫乐樂剧劇戏戲侦偵恋戀绿綠减減压壓过過没沒几幾种種怀懷惊驚别別敛斂严嚴肃肅顾顧总總结結').reduce((l, c, i, a) => i % 2 ? l : l.concat([[c, a[i + 1]]]), []));
  const norm = t => Array.from(String(t || '').normalize('NFKC')).map(c => S2T[c] || c).join('').replace(/[\s_]+/g, '').toLowerCase(), len = t => Array.from(t).length;
  const QUOTED = /「[^」]*」|『[^』]*』|“[^”]*”/g;
  /* 對方 AI 用「你」稱呼本人，存進來前改成本人的角度；引號裡的話不動 */
  function mine(t) {
    const keep = []; let v = t.replace(QUOTED, q => (keep.push(q), `\u0001${keep.length - 1}\u0001`)).replace(/^(?:你|您|使用者|用戶|用户|我)(?![們们])(?:本人|自己)?(?=\S)(?:是一位|是一個|是一个|是個|是个|是(?!否|非))?/, '');
    if (!/我/.test(v)) v = v.replace(/[你您](?![們们])/g, '我'); return v.replace(/\u0001(\d+)\u0001/g, (m, i) => keep[+i]);
  }
  const trim = t => t.replace(/^[\s、，,；;：:。.·・\-–—*_"'“”]+|[\s、，,；;：:*_"'“”]+$/g, '').replace(/。$/, '').trim();
  const plain = t => t.replace(/<[^>]{1,40}>/g, ' ').replace(/!?\[([^\]]*)\]\((?:[^)]*)\)/g, '$1').replace(/【\d+[^】]*†[^】]*】|\[\d+\]|:contentReference\[[^\]]*\](?:\{[^}]*\})?/g, '').replace(/[*_]{2,}|`|~~/g, '').replace(/[\u200b-\u200f\ufeff\ufe0f]/g, '').replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B50]/gu, '').trim();

  /* ---------- 項目名稱 ---------- */
  const NAMES = {
    gender: '性別 生理性別 gender sex', age: '年齡 歲數 年紀 age', height: '身高 height', weight: '體重 weight', build: '外型與身材 外型 身材 外貌',
    city: '居住地 居住地區 居住城市 現居地 現居 所在地 所在城市 城市 地區 住在 location city residence', edu: '學經歷 學歷 學歷與職業領域 學歷與職業 學歷和職業領域 教育 教育背景 教育程度 職業 職業領域 職業背景 工作 工作領域 專業 專業領域 education occupation job career',
    zodiac: '星座 zodiac', mbti: 'mbti mbti類型 人格類型', interests: '興趣 興趣愛好 興趣與愛好 興趣與喜好 興趣喜好 興趣和喜好 興趣領域 愛好 嗜好 喜好 休閒興趣 interests hobbies',
    extraversion: '外向程度 外向性 內外向 外向或內向 extraversion', emotion: '情緒表達 情緒表達方式 情感表達', maturity: '成熟程度 成熟度', humor: '幽默感 幽默 幽默程度 humor', attitude: '生活態度 人生態度', social: '社交需求 社交 社交傾向 社交偏好', communication: '溝通方式 溝通風格 溝通 communication',
    story: '喜歡的故事類型 喜歡的故事 故事類型 故事偏好 故事喜好 偏好的故事類型'
  };
  const MORE = { '說話習慣': '說話習慣 說話方式 說話風格 語氣 表達習慣 表達方式 用語習慣', '價值觀': '價值觀 在意的事 重視的事 價值觀與在意的事 價值觀和在意的事 核心價值 values', '生活習慣': '生活習慣 作息 日常習慣 生活作息 habits', '相處期待': '相處期待 期待的相處方式 相處方式 相處偏好', '性格': '性格 個性 性格特質 人格特質 個性特質 特質 性格補充 溝通方式與性格特質 溝通方式和性格特質 personality traits', '背景': '背景 基本背景 我的基本背景 你的基本背景 基本資料 個人背景 背景資料 background' };
  const LABEL = {}; Object.entries(NAMES).forEach(([id, l]) => l.split(' ').forEach(x => { LABEL[norm(x)] = { id }; })); Object.entries(MORE).forEach(([label, l]) => l.split(' ').forEach(x => { LABEL[norm(x)] = { id: 'extra', label }; }));
  const bare = t => norm(t.replace(/[（(［\[][^）)］\]]*[）)］\]]/g, '')), known = t => LABEL[bare(t)] || null;
  const nameOf = k => k.id === 'story' ? '喜歡的故事類型' : k.id === 'extra' ? k.label || '' : fieldOf(k.id).label;

  /* 段落標題：先看是不是「不清楚」「推測」，剩下才是說過的。舊提示詞的第 5 段是「推測但沒有明確說過」 */
  const KIND = [['unknown', /不清楚|不知道|未知|不確定|無法判斷|無法確定|沒有依據|資訊不足|資料不足|unknown|notsure/], ['unconfirmed', /推測|推論(?!.*確認過)|猜測|推斷|尚未確認|未確認|沒有明確|未明確|觀察到|infer|guess|assum|speculat/], ['confirmed', /確認(?:過)?的推論|推論.*確認過/], ['facts', /說過|確認|明確|已知|事實|告訴(?:過)?|confirmed|stated|facts|explicit|toldme/]];
  const kindOf = t => { const s = norm(t), hit = ['confirmed', 'unknown', 'unconfirmed', 'facts'].map(k => KIND.find(x => x[0] === k)).find(([k, re]) => re.test(s) && !(k === 'confirmed' && /尚未|還沒|未確認/.test(s))); return hit ? hit[0] : ''; };
  const HEDGE = /可能|似乎|好像|看起來|看似|推測|也許|或許|大概|應該(?:是|會|滿|蠻|很|偏|屬)|probably|maybe|likely|seems/i, GUESS = /[（(［\[【]\s*(?:我的|AI\s*)?(?:推測|推论|推論|猜測|猜测|推断|推斷|guess|inferred|assumed)[^）)］\]】]*[）)］\]】]/i;
  const SAID = /[（(［\[]\s*(?:你|我|使用者)?(?:已|曾|有)?(?:明確|親口)?(?:說過|说过|提過|提过|提到過|告訴過我|告诉过我|確認過|确认过|確認|確定|stated|confirmed)[^）)］\]]*[）)］\]]/i;
  const NONE = /^(?:未知|不清楚|不確定|不知道|未提及|未提供|未說明|未明確|無法(?:判斷|確定|得知)|沒有(?:提|說|資料|依據|相關|明確|足夠|資訊)|無(?:資料|相關|依據|資訊|$)|尚未|n\/?a|none|unknown|notsure|[-—–]+$)/;
  const CHAT = /^(?:抱歉|很抱歉|不好意思|好的|好[，,！!]|當然|沒問題|以下(?:是|為|依)|下面是|這(?:是|份)|根據(?:我們|你|您|目前|過去|對話)|希望(?:這|對)|如果(?:你|您|需要|有|還)|若(?:你|您|需要|有)|需要(?:我|的話)|請(?:注意|告訴|讓我)|以上(?:是|為|內容)?|備註|說明|注意|提醒|資料來源|sure|certainly|ofcourse|here(?:is|'s|’s|are)|letmeknow|feelfree|hope|note|basedon)/;

  /* ---------- 敏感內容 ---------- */
  const SECRET = /密碼|password|passwd|驗證碼|信用卡|卡號|身分證|身份證|護照|證件|駕照|社會安全碼|api\s*key|金鑰|助記詞/i, REACH = '帳號|電話|手機|e-?mail|電子郵件|信箱|地址|住址|聯絡方式|line\\s*id|telegram|微信|wechat|ig|instagram', REACH_NAME = new RegExp(`^(?:${REACH})`, 'i'), REACH_VALUE = new RegExp(`(?:${REACH})\\s*(?:是|為|[:：])`, 'i');
  const NUMBERS = /[^\s@]+@[^\s@]+|https?:|www\.|(?:\+?886|0)[-\s]?9(?:[-\s]?\d){8}|0\d{1,2}[-\s)]\s?\d{3,4}[-\s]?\d{3,4}|[A-Za-z][12]\d{8}|(?:\d[-\s]?){8,}/, STREET = /[\u4e00-\u9fff](?:路|街|大道|巷|弄)[^，。、]{0,12}\d+\s*(?:號|号|樓|楼|巷|弄)/;
  const softOf = t => (Object.entries(R.TOPICS).find(([, re]) => re.test(t)) || [''])[0];

  /* ---------- 每個欄位怎麼讀 ---------- */
  const COUNTY = ['新北', '台北', '桃園', '台中', '台南', '高雄', '基隆', '新竹', '嘉義', '苗栗', '彰化', '南投', '雲林', '屏東', '宜蘭', '花蓮', '台東', '澎湖', '金門', '連江'], EN = { newtaipei: '新北市', taipei: '台北市', taoyuan: '桃園市', taichung: '台中市', tainan: '台南市', kaohsiung: '高雄市', hsinchu: '新竹', keelung: '基隆市' };
  const ZODIAC = ['牡羊座', '金牛座', '雙子座', '巨蟹座', '獅子座', '處女座', '天秤座', '天蠍座', '射手座', '摩羯座', '水瓶座', '雙魚座'], ZALIAS = { 白羊座: '牡羊座', 魔羯座: '摩羯座', 山羊座: '摩羯座', 天平座: '天秤座', 人馬座: '射手座' };
  const ALIAS = {
    gender: { 男: '男 男性 男生 male man', 女: '女 女性 女生 female woman', 非二元: '非二元 nonbinary non-binary' }, extraversion: { 外向: '外向 extrovert extroverted', 內外向平衡: '平衡 中間 ambivert 兩者 看場合', 內向: '內向 introvert introverted' }, emotion: { 內斂: '內斂 含蓄 克制', 適中: '適中 中等 平衡', 外顯: '外顯 外放 直接表達' },
    maturity: { 成熟穩重: '成熟 穩重', 活潑有趣: '活潑 有趣' }, humor: { 喜歡幽默: '幽默 開玩笑', 偏好認真: '認真 嚴肅' }, attitude: { 積極上進: '積極 上進', 隨性自在: '隨性 隨興 自在', 兩者兼具: '兩者 兼具 平衡' }, social: { 喜歡社交: '社交', 偏好獨處: '獨處', 平衡型: '平衡 兩者' }, communication: { 直接坦率: '直接 坦率 直率', 委婉體貼: '委婉 體貼 婉轉' }
  };
  /* 選項：完整的選項優先，再看相近的說法。同時對到兩個以上、或前面有「不」，就當作對不到，不替本人決定 */
  function option(id, v) {
    const s = norm(v), all = optsOf(id), not = w => new RegExp(`(?:不|沒|非)(?:太|算|是|很|怎麼)*${w.replace(/[-]/g, '\\-')}`).test(s);
    const scan = list => { let left = s; const got = []; list.slice().sort((a, b) => b[1].length - a[1].length).forEach(([o, w]) => { if (w && left.includes(w) && !not(w)) { left = left.split(w).join('\u0002'); if (!got.includes(o)) got.push(o); } }); return got; };
    if (id === 'gender' && all.some(o => norm(o) === s)) return all.find(o => norm(o) === s);
    if (id === 'gender' && /非二元|non-?binary/.test(s)) return '非二元';
    const full = scan(all.map(o => [o, norm(o)])); if (full.length === 1) return full[0]; if (full.length) return full.length === all.length ? '' : null;
    const near = scan(Object.entries(ALIAS[id] || {}).flatMap(([o, l]) => l.split(' ').map(w => [o, norm(w)]))); return near.length === 1 ? near[0] : null;
  }
  const words = v => v.replace(/^[你您我]?(?:也|最|很|特別|平常|平時)?(?:喜歡|喜欢|熱愛|热爱|愛|享受|包括|包含|有)(?=\S{2})/, '').split(/[、，,；;／/|\n]+|\s+(?:and|&)\s+|以及|還有|还有/).flatMap(x => { const m = /^(.{2,}?)(?:和(?![菓服牛室])|與|与)(.{2,})$/.exec(x); return m ? m.slice(1) : [x]; }).map(x => trim(x.replace(/[（(][^）)]*[）)]/g, '').replace(/等等?$/, ''))).filter(x => x && len(x) <= LIMIT.interests && !/^(?:尤其|特別是|例如|像是|比如|偶爾也)/.test(x));
  /* 回傳 { id, label, value }，'' 表示沒有內容，null 表示對不到欄位、改放性格補充 */
  const READ = {
    age: v => { const m = /(?:^|[^\d])([1-9]\d?)(?!\d)/.exec(v); return m && !/[~～\-–—至到]\s*\d|\d\s*[多幾几]|出頭|左右|\d0\s*(?:代|世代)|\d{4}/.test(v) ? m[1] : ''; },
    height: v => (/(1\d{2}|2[0-2]\d)(?!\d)/.exec(v) || ['', ''])[1], weight: v => (/(?:^|[^\d])([3-9]\d|1\d{2})(?!\d)/.exec(v) || ['', ''])[1],
    city: v => { const s = v.replace(/臺/g, '台'), n = norm(v), c = COUNTY.find(x => s.includes(x) || n.includes(norm(x))), e = Object.keys(EN).find(x => n.includes(x)); if (c) return ['新竹', '嘉義'].includes(c) ? c + ((new RegExp(c + '([縣县市])').exec(s) || ['', ''])[1] || '').replace('县', '縣') : c + (['新北', '台北', '桃園', '台中', '台南', '高雄', '基隆'].includes(c) ? '市' : '縣'); if (e) return EN[e]; const w = trim(v.replace(/[（(].*$/, '').replace(/^(?:我)?(?:目前|現在|现在)?(?:住在|居住在|住)/, '')); return len(w) <= 12 && !/\d/.test(w) ? w : ''; },
    zodiac: v => { const s = norm(v), z = ZODIAC.find(x => s.includes(x)) || ZALIAS[Object.keys(ZALIAS).find(x => s.includes(x))]; return z || ''; },
    mbti: v => (/(?:^|[^A-Za-z])([EI][NS][TF][JP])(?![A-Za-z])/i.exec(v) || ['', ''])[1].toUpperCase(),
    interests: v => { const l = [...new Set(words(v))]; return l.length > 1 || l[0] && len(l[0]) <= 12 ? l.join('、') : null; },
    story: v => { const s = norm(v), l = STORY.filter(g => s.includes(norm(g)) || (OTHERWISE[g] || /$^/).test(s)); return l.length === STORY.length ? '' : l.join('、') || null; },
    edu: v => v, build: v => v
  };
  /* 沒有寫項目名稱的句子，看得出明確欄位的拆出來，例如「住在台北，26 歲」 */
  const SPOT = [['mbti', /(?:^|[^A-Za-z])[EI][NS][TF][JP](?![A-Za-z])/i], ['age', /[1-9]\d\s*[歲岁]/], ['zodiac', /[\u4e00-\u9fff]{2}座/], ['city', /(?:住在|居住|現居|住)[^，。]{0,4}[\u4e00-\u9fff]{2}/]];

  /* ---------- 解析 ---------- */
  /* 有人會把提示詞和回答一起貼上，或只貼了提示詞 */
  const PROMPT_END = norm(PROMPT.split('\n').pop()), PROMPT_LINES = new Set(PROMPT.split('\n').filter(x => !HEADS.some(h => x.startsWith(h))).map(x => norm(x)).filter(x => x.length > 6));
  /* 有些 AI 會回 JSON。轉成一行一項再用同一套規則讀 */
  function fromJson(t) {
    const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b < a || !/"\s*:/.test(t)) return null; let o; try { o = JSON.parse(t.slice(a, b + 1)); } catch (e) { return null; }
    const out = [], flat = v => Array.isArray(v) ? v.every(x => typeof x !== 'object') ? v.join('、') : null : v == null ? '未知' : typeof v === 'object' ? null : String(v);
    (function walk(x) { Object.entries(x).forEach(([k, v]) => { const s = flat(v); if (s != null && !(Array.isArray(v) && kindOf(k))) return out.push(`- ${k}：${s}`); out.push(`## ${k}`); if (Array.isArray(v)) v.forEach(i => { if (i && typeof i === 'object') { const n = i.項目 || i.項目名稱 || i.label || i.item || i.name || i.key, c = i.內容 || i.value || i.content; if (n && c != null) out.push(`- ${n}：${flat(c) || ''}`); else walk(i); } else out.push(`- ${i}`); }); else walk(v); }); })(o);
    return out.join('\n');
  }
  function parse(input) {
    let text = String(input || '').replace(/\r\n?/g, '\n'); if (!text.trim()) throw R.bad('先把 AI 的回答貼上來'); if (text.length > LIMIT.text) throw R.bad('內容太長了，只貼 AI 整理的那一段就好');
    text = text.replace(/^\s*```[\w-]*\s*$/gm, ''); text = fromJson(text) || text;
    const out = { facts: [], confirmed: [], unconfirmed: [], unknown: [], dropped: 0 }; let kind = '', topic = null, echo = 0, left = 0, form = 0;
    const has = (b, x) => out[b].some(y => y.id === x.id && norm(y.value) === norm(x.value) && (y.label === x.label || !x.label)), full = () => out.facts.length + out.confirmed.length + out.unconfirmed.length >= LIMIT.items;
    const miss = n => { if (n && !out.unknown.includes(n)) out.unknown.push(n); };
    function put(b, x) {
      if (SECRET.test(x.label) || REACH_NAME.test(x.label) || SECRET.test(x.value) || REACH_VALUE.test(x.value) || NUMBERS.test(x.value) || STREET.test(x.value)) { out.dropped++; return; }
      const soft = ['gender', 'age', 'city', 'zodiac', 'mbti', 'story', ...STYLE].includes(x.id) ? '' : softOf(x.label + '：' + x.value); if (soft) x.soft = soft;
      if (x.id === 'interests') { const had = out[b].find(y => y.id === 'interests'); if (had) { had.value = [...new Set(had.value.split('、').concat(x.value.split('、')))].join('、'); if (soft) had.soft = soft; return; } }
      else if (x.id !== 'extra' && out[b].some(y => y.id === x.id)) { const had = out[b].find(y => y.id === x.id); if (['edu', 'build'].includes(x.id) && !norm(had.value).includes(norm(x.value))) had.value += '、' + x.value; else if (x.id === 'story') had.value = STORY.filter(g => (had.value + '、' + x.value).split('、').includes(g)).join('、'); return; }
      if (has('facts', x) || has('confirmed', x) || has(b, x)) return; if (full()) { left++; return; } out[b].push({ ...x, value: x.value.replace(/；/g, '，') });
    }
    function read(k, raw, sec) {
      let b = sec || 'unconfirmed', v = trim(raw.replace(SAID, () => { b = b === 'confirmed' ? b : 'facts'; return ''; }).replace(GUESS, () => { b = 'unconfirmed'; return ''; })); const name = nameOf(k);
      if (!v || NONE.test(norm(v))) return miss(name || k.label); if (b !== 'unconfirmed' && HEDGE.test(v)) b = 'unconfirmed';
      if (k.id === 'city' && STREET.test(v)) v = COUNTY.find(c => v.replace(/臺/g, '台').includes(c)) || v;
      if (k.id !== 'extra') {
        const got = fieldOf(k.id) && fieldOf(k.id).options ? option(k.id, v) : READ[k.id](v); if (got) return put(b, { id: k.id, label: name, value: ['edu', 'build'].includes(k.id) ? mine(got) : got });
        if (got === '') return miss(name); k = { id: 'extra', label: name };
      }
      v = trim(mine(v)); if (!v) return; if (len(v) > LIMIT.line) { const cut = (v.match(/[^。；;！!]+/g) || []).map(trim).filter(Boolean); if (cut.length > 1) return cut.forEach(x => read(k, x, b)); v = Array.from(v).slice(0, LIMIT.line).join(''); }
      put(b, { id: 'extra', label: k.label || '', value: v });
    }
    /* 沒有項目名稱的一行 */
    function loose(t, sec) {
      if (NONE.test(norm(t).replace(/[()（）]/g, ''))) return;
      if (topic && topic.id === 'interests' && len(t) <= 40 && !/[。]/.test(t)) return read(topic, t, sec); if (topic && !['extra', 'interests'].includes(topic.id)) return read(topic, t, sec);
      const l = (t.match(/[^。；;！!]+/g) || []).map(trim).filter(Boolean); l.forEach(s => {
        const hit = SPOT.filter(([, re]) => re.test(s)); hit.forEach(([id, re]) => { const v = id === 'city' ? (COUNTY.find(c => s.replace(/臺/g, '台').includes(c)) || '') : (re.exec(s) || [''])[0]; if (v) read({ id }, v, HEDGE.test(s) ? 'unconfirmed' : sec); });
        const rest = trim(hit.reduce((x, [id, re]) => x.replace(id === 'city' ? /(?:目前|現在|现在)?(?:住在|居住在|居住於|現居|住)\s*(?:台灣|臺灣|台湾)?的?\s*[台臺新桃高基嘉苗彰南雲屏宜花澎金連]?[\u4e00-\u9fff]{1}[縣县市]?的?/ : id === 'age' ? /(?:今年)?\s*[1-9]\d\s*[歲岁]的?/ : re, ''), s)).replace(/^([你您我]?是一[位個个])\s*[、，,]\s*/, '$1');
        if (len(rest.replace(/^[你您我]?(?:今年|可能|似乎|也許|應該|大概)?(?:是|屬於)?(?:一[位個个])?(?:人)?/, '')) > 1) read(topic || { id: 'extra', label: '' }, rest, sec);
      });
    }
    let rows = text.split('\n'); const end = rows.map(norm).lastIndexOf(PROMPT_END); if (end >= 0 && rows.slice(0, end).some(x => PROMPT_LINES.has(norm(x)))) { rows = rows.slice(end + 1); echo = 99; }
    for (const row of rows) {
      if (PROMPT_LINES.has(norm(row))) { echo++; continue; }
      let t = plain(row); if (!t || /^[|\s:\-–—=*_]+$/.test(t)) continue;
      const mark = /^#{1,6}\s/.test(t) || /^\s*\*\*[^*]+\*\*\s*[:：]?\s*$/.test(row) || /^【[^】]+】/.test(t), deep = /^\s{2,}\S|^\t/.test(row);
      if (/^\|.*\|$/.test(t) || /^[^|]+\|[^|]+(\|[^|]*)*$/.test(t)) {   // 表格：第一格項目、第二格內容，第三格若寫推測就照推測處理
        const c = t.replace(/^\||\|$/g, '').split('|').map(x => x.trim()); if (/^(?:項目|类别|類別|欄位|item|field)$/.test(norm(c[0]))) continue; const g = c.slice(2).find(x => kindOf(x)); if (c.length > 1) { const k = known(c[0]) || { id: 'extra', label: trim(c[0]).slice(0, 12) }; form++; read(k, c[1], g ? kindOf(g) : kind || ''); continue; }
      }
      if (!/^(?:[-*+•]|\d{1,2}[.、)])\s*/.test(t) && CHAT.test(norm(t))) { t = t.replace(/^(?:好的|好|當然|沒問題|可以)[，,！!。]\s*/, '').replace(/^根[據据][^，,：:。]*[，,：:]\s*/, ''); if (!t || CHAT.test(norm(t)) || /[:：]$/.test(t)) continue; }
      const num = /^(?:#{1,6}\s*)?(?:\(?\d{1,2}[.)、．）]|[一二三四五六七八九十]{1,2}[、.．])\s*/, bullet = /^(?:#{1,6}\s*)?(?:[-*+•●○▪◦‣–—·・>]\s*)+(?:\[[ xX✓]?\]\s*)?/, listed = bullet.test(t);
      t = t.replace(bullet, '').replace(num, '').replace(/^#{1,6}\s*/, '').trim(); if (!t) continue;
      const box = /^【([^】]+)】\s*[:：]?\s*(.*)$/.exec(t); if (box && (kindOf(box[1]) || known(box[1]))) { if (kindOf(box[1])) { kind = kindOf(box[1]); topic = null; if (!box[2]) continue; t = box[2]; if (kindOf(t)) continue; } else t = box[1] + '：' + box[2]; }
      const m = /^((?:[^:：（(]|[（(][^）)]*[）)]){1,24}?)\s*[:：]\s*(.*)$/.exec(t), dash = !m && /^(.{1,16}?)\s*(?:[-–—－]{1,2}|→|=)\s*(.+)$/.exec(t), cut = m && !/^\d{1,2}$/.test(m[1]) && !/https?$/i.test(m[1]) ? m : dash && known(dash[1]) ? dash : null, head = trim(cut ? cut[1] : t), val = cut ? cut[2].trim() : '';
      /* 標題：整行就是標題，或冒號後面沒有內容 */
      const k = !val && (mark || !listed || cut) && len(head) <= 40 ? kindOf(head) : '';
      if (k && !known(head) && (mark || cut || !listed || len(head) <= 14)) { kind = k; topic = null; continue; }
      if (kind === 'unknown' && !(mark && !cut && known(t))) { (cut && known(head) ? [head] : t.split(/[、，,；;／/]/)).map(x => trim(x.replace(/[（(][^）)]*[）)]/g, ''))).filter(x => x && len(x) <= 12 && !NONE.test(norm(x))).forEach(x => miss(known(x) ? nameOf(known(x)) : x)); continue; }
      if (cut && !val || !cut && known(t) && !(listed && topic)) { const n = known(head); if (n) { topic = { ...n }; if (!kind && /背景|喜好|特質|在意/.test(norm(head))) kind = 'facts'; } else if (cut && len(head) <= 12) topic = { id: 'extra', label: head }; continue; }
      if (mark && !cut && len(t) <= 24) { topic = known(t) || (/與|和|、/.test(t) ? known(t.split(/與|和|、/)[0]) : null); if (topic) topic = { ...topic }; continue; }
      if (cut || kind) form++; if (cut) {
        const n = known(head), g = GUESS.test(cut[1]); if (n) { if (!deep || !topic) topic = null; read(n, val, g ? 'unconfirmed' : kind); continue; }
        if (len(head) <= 12 && !/[，。,]/.test(head)) { topic = null; read({ id: 'extra', label: trim(head.replace(GUESS, '').replace(/^(?:你|您|我)的?/, '')) }, val, g ? 'unconfirmed' : kind); continue; }
      }
      loose(t, kind);
    }
    const some = out.facts.length + out.confirmed.length + out.unconfirmed.length;
    if (!some && echo > 5) throw R.bad('貼上的是提示詞，不是回答。先把提示詞交給 AI，再把它的回答貼回來');
    if (!some && !out.dropped && /沒有.{0,16}(?:記憶|資料|資訊|紀錄|對話)|(?:don.?t|do not) have .{0,30}(?:memory|information)/i.test(text)) throw R.bad('這個 AI 說它沒有關於你的記憶。換一個你常聊的 AI 試試，或直接和 Twin 說');
    if (!form && len(norm(text)) < 12) out.unconfirmed = [];
    if (!(out.facts.length + out.confirmed.length + out.unconfirmed.length) && !out.dropped) throw R.bad(out.unknown.length ? '這份回答裡沒有可以加入的資料。可以先和那個 AI 多聊聊，或直接和 Twin 說' : '讀不出可以加入的內容。確認貼上的是 AI 整理的回答，再試一次');
    const got = new Set(out.facts.concat(out.confirmed, out.unconfirmed).map(x => x.label)); out.unknown = out.unknown.filter(n => !got.has(n)); if (left) out.left = left; return out;
  }

  /* ---------- 對照目前的 Persona ---------- */
  const SEP = '；', valueOf = (p, id) => { const f = p.fields.find(x => x.id === id); return f && f.value ? String(f.value) : ''; };
  const BUCKETS = ['facts', 'confirmed', 'unconfirmed'];
  /* 一項資料在目前 Persona 的狀態：same 已經有了；now 會被取代的內容 */
  function against(x, persona, picks) {
    if (x.id === 'story') return { same: x.value.split('、').every(g => (picks || []).includes(g)) }; const was = valueOf(persona, x.id);
    if (x.id === 'extra') return { same: norm(was).includes(norm(x.value)) }; if (!was) return {};
    if (x.id === 'interests') { const had = words(was).map(norm); return { same: x.value.split('、').every(w => had.includes(norm(w))) }; }
    if (['edu', 'build'].includes(x.id)) return { same: norm(was).includes(norm(x.value)) };
    const a = norm(was).replace(/臺/g, '台'), b = norm(x.value); return a === b || x.id === 'city' && (b.startsWith(a) || a.startsWith(b)) ? { same: true } : { now: was };
  }
  /* 已經有的不再問。推測的、比較私人的、會取代原本內容的，都要本人自己勾 */
  function review(parsed, persona, picks) {
    const out = { ...parsed, had: 0 }, seen = {}; BUCKETS.forEach(b => { out[b] = parsed[b].map(x => ({ ...x, ...against(x, persona, picks) })).filter(x => !x.same || !++out.had).map(({ same, ...x }) => x); });
    BUCKETS.forEach(b => { out[b] = out[b].filter(x => { if (['extra', 'interests', 'story', 'edu', 'build'].includes(x.id)) return true; if (b === 'unconfirmed' && seen[x.id]) return false; return seen[x.id] = true; }); });
    out.sel = Object.fromEntries(BUCKETS.map(b => [b, out[b].map(x => b !== 'unconfirmed' && !x.soft && x.now == null)])); return out;
  }
  const chosen = r => BUCKETS.flatMap(b => r[b].filter((x, i) => r.sel[b][i]));
  /* 寫入勾選的項目。回傳新的 Persona、故事類型、加入的項目，以及放不下的項目 */
  function apply(persona, items, picks) {
    const p = { ...persona, fields: persona.fields.map(f => ({ ...f })) }, done = [], left = []; let story = (picks || []).slice();
    const join = (f, v, sep, max) => { const t = f.value ? f.value + sep + v : v; if (t.length > max) return false; f.value = t; return true; };
    items.forEach(x => {
      if (x.id === 'story') { story = [...new Set(story.concat(x.value.split('、').filter(g => STORY.includes(g))))]; done.push(x); return; }
      const f = p.fields.find(y => y.id === x.id); if (!f || typeof x.value !== 'string') return;
      if (x.id === 'interests') { const had = words(String(f.value || '')).map(norm), add = x.value.split('、').filter(w => w && !had.includes(norm(w))), fit = add.filter(w => join(f, w, '、', LIMIT.extra)); if (fit.length) done.push({ ...x, value: fit.join('、') }); if (fit.length < add.length) left.push({ ...x, value: add.filter(w => !fit.includes(w)).join('、') }); return; }
      if (['edu', 'build'].includes(x.id)) return void (join(f, x.value, '、', LIMIT.extra) ? done : left).push(x);
      if (x.id !== 'extra') { f.value = x.value; done.push(x); return; }
      /* 性格補充：同一類接在一起，例如「價值觀：誠實、守時」 */
      const segs = String(f.value || '').split(SEP).filter(Boolean), at = x.label ? segs.findIndex(s => s.startsWith(x.label + '：')) : -1, next = segs.slice(); if (at >= 0) next[at] += '、' + x.value; else { if (next.length) next[next.length - 1] = next[next.length - 1].replace(/。$/, ''); next.push(x.label ? x.label + '：' + x.value : x.value); }
      const t = next.join(SEP); if (t.length > LIMIT.extra) left.push(x); else { f.value = t; done.push(x); }
    });
    return { persona: p, picks: story, done, left };
  }
  /* 相處風格填了幾項。Twin 靠這幾項學你說話，填得少時才提示匯入 */
  const styleCount = p => STYLE.filter(id => valueOf(p || { fields: [] }, id)).length;
  return { AIS, PROMPT, HEADS, STORY, STYLE, LIMIT, BUCKETS, parse, review, chosen, apply, styleCount, nameOf };
});
