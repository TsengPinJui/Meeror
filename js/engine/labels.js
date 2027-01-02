/* =====================================================================
 * 鏡伴 Meeror｜素材的固定用字
 * ---------------------------------------------------------------------
 * 每張背景（之後音樂也一樣）的標籤都從這裡選，不能自由填寫。瀏覽器、伺服器、素材後台與測試共用同一份。
 * 主題和分類標籤在 themes.js，地點分類在 scenes.js 與 backdrops.js 的 SUBS，其餘都在這裡。
 *
 *   mood    氛圍。背景和音樂共用，兩邊才對得起來
 *   style、tone、shot  風格描述：畫面風格、色調、鏡頭。describe 會把三項寫成一句
 *   people、role、animal  畫面裡看得到的人和動物。沒有就寫 none，畫面上顯示「無」
 *
 * 加一個詞：在那一組的最後面加「代號:名稱」。代號已經用在素材上，不要改，也不要拿給別的意思用。
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./themes.js')); else { const E = root.MeerorEngine = root.MeerorEngine || {}; E.labels = make(E.themes); }
})(typeof self !== 'undefined' ? self : this, function (TH) {
  const WORDS = {
    time_of_day: 'dawn:黎明 day:白天 dusk:黃昏 night:夜晚',
    weather: 'clear:晴朗 cloudy:多雲 foggy:起霧 rain:下雨 storm:暴風雨 snow:下雪',
    mood: 'romantic:浪漫 tense:緊張 mysterious:神秘 warm:溫馨 dangerous:危險 calm:平靜 lonely:孤獨 sad:哀傷 joyful:歡樂 epic:壯闊 eerie:詭譎 nostalgic:懷舊 hopeful:希望 fierce:激昂 playful:俏皮',
    style: 'realistic_illustration:寫實插畫 anime:動畫風 watercolor:水彩 photo:攝影 three_d:3D',
    tone: 'natural:自然色 warm:暖色 cool:冷色 red:紅色調 green:綠色調 purple:紫色調 neon:霓虹 mono:黑白 bright:明亮 dark:昏暗 soft:柔和',
    shot: 'wide:遠景 medium:中景 close:近景 detail:特寫 above:俯視 below:仰視',
    people: 'none:沒有人 one:一個人 two:兩個人 group:三人以上 crowd:一大群人',
    role: 'man:男性 woman:女性 child:小孩 elder:長者 couple:情侶 family:家人 friends:朋友 modern:現代裝扮 historical:古代裝扮 retro:年代裝扮 student:學生 business:商務人士 traveler:旅人 detective:偵探 hacker:駭客 survivor:倖存者 medic:醫護 chef:廚師 farmer:農夫 boatman:船夫 diver:潛水員 firefighter:消防員 soldier:軍人 hazmat:穿防護衣的人 astronaut:太空人 swordsman:劍客 knight:騎士 rider:騎馬的人 mage:法師 monk:僧人 singer:歌手 dancer:舞者 bride:新娘 ghost:鬼影 cultist:神秘教團 robot:機器人 zombie:喪屍 royal:帝王 official:官員 immortal:仙人',
    animal: 'cat:貓 dog:狗 horse:馬 sheep:羊 rabbit:兔子 deer:鹿 fox:狐狸 wolf:狼 bear:熊 tiger:老虎 elephant:大象 camel:駱駝 snake:蛇 bird:飛鳥 dove:白鴿 crow:烏鴉 owl:貓頭鷹 eagle:老鷹 swan:天鵝 bat:蝙蝠 butterfly:蝴蝶 firefly:螢火蟲 koi:錦鯉 turtle:海龜 whale:鯨魚 shark:鯊魚 dragon:龍 monster:怪物'
  };
  const pairs = s => s.trim().split(/\s+/).map(x => x.split(':')), LISTS = Object.fromEntries(Object.entries(WORDS).map(([k, s]) => [k, pairs(s).map(([key, name]) => ({ key, name }))]));
  const has = (kind, key) => (LISTS[kind] || []).some(x => x.key === key), nameOf = (kind, key) => (LISTS[kind].find(x => x.key === key) || { name: key }).name, ANY = '不限', NONE = '無';
  /* 一張素材必填的欄位：[欄位, 名稱, 值在不在清單裡]。roles、animals 沒有就是空的，顯示成「無」 */
  const all = (v, ok) => Array.isArray(v) && v.length > 0 && v.every(ok), inList = kind => v => has(kind, v), orAny = kind => v => v === 'any' || has(kind, v);
  const MUST = [
    ['genre_tags', '主題', v => all(v, k => !!TH.themeOf(k))], ['tags', '分類標籤', v => all(v, k => TH.TAGS.includes(k))], ['subcategory', '地點', v => !!v], ['time_of_day', '時段', orAny('time_of_day')], ['weather', '天氣', orAny('weather')],
    ['mood', '氛圍', v => all(v, inList('mood'))], ['people', '人數', inList('people')], ['visual_style', '畫面風格', inList('style')], ['tone', '色調', v => all(v, inList('tone'))], ['shot', '鏡頭', inList('shot')]
  ];
  /* 還沒填的必填欄位名稱。own 是後台自己加的主題、氛圍、風格代號，也算數 */
  const lacks = (a, own = {}) => MUST.filter(([k, , ok]) => { const v = a[k]; if (ok(v)) return false; const mine = own[k] || []; return !(mine.length && (Array.isArray(v) ? v.length && v.every(x => mine.includes(x)) : mine.includes(v))); }).map(([, name]) => name);
  /* 風格描述：寫實插畫，冷色、昏暗，遠景 */
  const describe = a => [a.visual_style && nameOf('style', a.visual_style), (a.tone || []).map(k => nameOf('tone', k)).join('、'), a.shot && nameOf('shot', a.shot)].filter(Boolean).join('，');
  return { WORDS, LISTS, ANY, NONE, MUST, has, nameOf, lacks, describe };
});
