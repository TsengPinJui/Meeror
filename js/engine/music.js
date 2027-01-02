/* =====================================================================
 * 鏡伴 Meeror｜素材庫的音樂：選曲規則與內建的曲目
 * ---------------------------------------------------------------------
 * 瀏覽器與伺服器共用，和場景圖（scenes.js）同一個素材庫、同一份主題、標籤與情境（themes.js）。
 *   create   資料庫裡的音樂。list 是作者可以選的全部音樂，以及每個主題的通用音樂
 *   step     遊玩時每一輪呼叫一次，決定這一輪播哪一首：
 *              作者選了「全局相同」→ 整場都是那一首
 *              作者選了「只當開場」→ 開場到第一輪是那一首，之後依劇情換
 *              沒有選               → 從開場起依劇情挑。主題的通用音樂只在挑不到時備用
 *            依據是 AI 每一輪寫的場景（scenes.js 的 clean）：情境、氛圍與地點。氣氛沒有明顯改變就不換
 *   pick     畫面要播的那一首：step 的結果 → 作者選的 → 主題的通用音樂
 *   suit     作者選音樂時的排列：同主題的在前，接著是標籤符合的
 * 後台（新增、換通用音樂、授權）在 admin/music.js，App 不載入。播放在 js/music.js。
 *
 * 每首有固定編號（MU 開頭，不改號，刪除後也不重用）。內建的用 MU001 到 MU999，後台上傳的從 MU1001 開始。
 * 內建的曲目在 SEED，主題的通用音樂在 SEED_THEMES（加新主題時要指定一首）。每首都要寫齊下面的標示，用字從清單選，沒有的寫「無」：
 *   themes   放在哪些主題的故事裡不突兀。不在裡面的主題不會自動播，除非標籤符合
 *   tags     適合的分類標籤　moments 適合的情境（themes.js 的 MOMENT_GROUPS）　moods 氛圍　places 特別適合的地點（場景分類的代號）
 *   tempo 節奏快慢　energy 強度　instruments 主要樂器　style 一句風格描述，給人看的，也能用來搜尋
 * AI 每一輪只回報場景、氛圍和情境，不會看到曲目；挑哪一首由 step 依標示算分。
 * 加一首：音檔放進 assets/music/、SEED 加一筆、assets/music/CREDITS.md 補一行，test/music.test.js 會檢查有沒有漏。
 * 已經在使用中的資料庫會自動補上新音樂和新主題；管理者在後台改過的不會被蓋掉。
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./themes.js')); else { const E = root.MeerorEngine = root.MeerorEngine || {}; E.music = make(E.themes); }
})(typeof self !== 'undefined' ? self : this, function (TH) {
  const FALLBACK = 'other', CHECKED = 'Claude（依來源紀錄核對）';
  /* 內建的音檔頭尾各多留半秒，循環點放在裡面，所以不受 MP3 編碼補白影響 */
  const PD = { source: 'FreePD.com（網站已關閉，檔案取自 CC0 音樂備份）', source_url: 'https://github.com/SoundSafari/CC0-1.0-Music', license: 'CC0 1.0（公眾領域）', scope: '可商用、可修改，不需要標示作者', note: '' }, NAMED = { note: '作者自己網站上的版本可能要標示作者，所以保留作者名稱' };
  const FMA = (album, url) => ({ source: 'Free Music Archive，專輯 ' + album, source_url: url }), DRONE = FMA('100 Ambient Atmospheric Soundtracks', 'https://freemusicarchive.org/music/John_Bartmann/100-ambient-atmospheric-soundtracks-straylight-drones-collection');
  /* 每首都要寫的標示，用字只能從清單選。氛圍和地點沿用場景圖的清單（scenes.js），所以同一個氣氛同時挑得到圖和音樂 */
  const TEMPO = [['slow', '慢'], ['mid', '中等'], ['fast', '快']], ENERGY = [['soft', '輕柔'], ['mid', '中等'], ['strong', '強烈']];
  const INSTRUMENTS = [['piano', '鋼琴'], ['guitar', '吉他'], ['plucked', '撥弦與豎琴'], ['mallet', '拇指琴與木琴'], ['strings', '弦樂'], ['flute', '笛與木管'], ['brass', '銅管'], ['organ', '風琴'], ['choir', '人聲合唱'], ['bass', '低音'], ['drums', '鼓與打擊'], ['synth', '合成器'], ['pad', '氛圍長音'], ['chip', '8 位元音色']];
  const NONE = '無', words = v => v === NONE ? [] : v ? v.split(' ') : undefined;   // 沒有的項目要明寫「無」，漏寫的 check 會抓出來
  const track = (id, name, artist, file, len, o, rights) => ({ id, name, artist, themes: words(o.themes), tags: words(o.tags), moments: words(o.moments), moods: words(o.moods), places: words(o.places), tempo: o.tempo, energy: o.energy, instruments: words(o.instruments), style: o.style, asset_uri: `assets/music/${file}.mp3`, mime: 'audio/mpeg', bytes: 0, duration: Math.round((len + 1) * 10) / 10, loop_start: .5, loop_end: Math.round((.5 + len) * 1e4) / 1e4, usage_rights: { ...PD, holder: artist, ...rights }, rights_status: 'confirmed', rights_confirmed_by: CHECKED, rights_confirmed_at: '2027-01-02T14:30:00.000Z', heard: 0, status: 'active' });
  const SEED = [
    track('MU001', 'Infinite Wonder', 'Kevin MacLeod', 'scifi', 121.212, { themes: 'scifi', tags: '宇宙 科技', moments: 'daily explore wonder solitude', moods: 'mysterious calm lonely', places: 'outer_space spaceship space_station starry_sky', tempo: 'slow', energy: 'soft', instruments: 'pad synth', style: '緩慢漂浮的長音，像在很大的空間裡' }),
    track('MU002', 'Mysterious Lights', 'Bryan Teoh', 'suspense', 123.4286, { themes: 'suspense thriller', tags: '推理 虛幻', moments: 'daily investigate stalk', moods: 'mysterious tense eerie', places: '無', tempo: 'slow', energy: 'soft', instruments: 'synth pad', style: '低沉的合成器長音，安靜但放不下心' }),
    track('MU003', 'Satin Danger', 'Kevin MacLeod', 'detective', 134.4384, { themes: 'suspense period', tags: '推理 職業 富二代', moments: 'daily investigate scheme', moods: 'mysterious lonely', places: 'office tavern hotel', tempo: 'slow', energy: 'soft', instruments: 'flute pad', style: '慢而冷的夜晚感，適合問話和跟線索' }),
    track('MU004', 'Kalimba Relaxation Music', 'Kevin MacLeod', 'healing', 97.5725, { themes: 'other heartwarming', tags: '療癒 清新 自然', moments: 'daily comfort solitude aftermath', moods: 'calm warm', places: 'garden lake window_side', tempo: 'slow', energy: 'soft', instruments: 'mallet pad', style: '拇指琴一點一點敲，讓人放鬆' }, NAMED),
    track('MU005', 'Painting Room', 'Kevin MacLeod', 'fantasy', 90.7236, { themes: 'other heartwarming romance adventure', tags: '魔幻 玄幻 虛幻 架空', moments: 'daily memory solitude', moods: 'calm warm mysterious nostalgic', places: 'magic_forest dreamscape library', tempo: 'slow', energy: 'soft', instruments: 'guitar plucked', style: '慢板撥弦，像翻開一本舊故事書' }),
    track('MU006', 'La montagne', 'Komiku', 'montagne', 88.6154, { themes: 'adventure', tags: '異國 自然 生存', moments: 'daily journey explore prepare', moods: 'joyful epic', places: 'grassland cliff country_road', tempo: 'fast', energy: 'mid', instruments: 'synth drums', style: '節拍輕快往前走，適合出發和趕路' }, FMA('It’s time for adventure !', 'https://freemusicarchive.org/music/Komiku/Its_time_for_adventure_/Komiku_-_Its_time_for_adventure_-_07_La_montagne/')),
    track('MU007', 'Lovely Piano Song', 'Rafael Krux', 'youth', 57.5999, { themes: 'romance heartwarming period', tags: '青春 戀愛 清新 家族', moments: 'daily memory confess comfort', moods: 'warm romantic calm', places: 'classroom window_side park', tempo: 'mid', energy: 'soft', instruments: 'piano', style: '乾淨的鋼琴獨奏，單純而溫柔' }),
    track('MU008', 'Study and Relax', 'Kevin MacLeod', 'daily', 106.6667, { themes: 'heartwarming other romance', tags: '日常 溫馨 職業 鄉村', moments: 'daily comfort', moods: 'calm warm', places: 'room cafe office', tempo: 'slow', energy: 'soft', instruments: 'guitar piano', style: '吉他和鋼琴的慢板，平常日子的聲音' }, NAMED),
    track('MU009', 'Romantic Inspiration', 'Rafael Krux', 'romance', 91.1759, { themes: 'romance', tags: '戀愛 溫馨 兩人', moments: 'daily confess comfort', moods: 'romantic warm', places: '無', tempo: 'mid', energy: 'soft', instruments: 'pad piano', style: '柔和鋪底加上規律的脈動，慢慢靠近的感覺' }),
    track('MU010', 'Modern Asia', 'John Bartmann', 'ancient', 96.9759, { themes: 'ancient', tags: '穿越 宮鬥 帝王 武俠 修仙', moments: 'daily solitude journey', moods: 'calm mysterious lonely', places: 'ancient_street palace bamboo_forest courtyard', tempo: 'slow', energy: 'soft', instruments: 'pad', style: '東方色彩的氛圍長音，沒有明顯節拍' }, DRONE),
    track('MU011', 'Breathing Down My Neck', 'John Bartmann', 'thriller', 99.5656, { themes: 'thriller', tags: '靈異 怪物 生化', moments: 'daily stalk', moods: 'eerie tense dangerous', places: 'corridor abandoned_building hospital', tempo: 'slow', energy: 'mid', instruments: 'pad', style: '尖細又不安的長音，像有人跟在後面' }, DRONE),
    track('MU012', 'After the End', 'Rafael Krux', 'disaster', 70.8083, { themes: 'disaster', tags: '災難 生存 生化', moments: 'daily journey prepare', moods: 'tense dangerous sad', places: 'ruined_city wasteland shelter', tempo: 'mid', energy: 'mid', instruments: 'drums synth', style: '沉穩的鼓點一路推進，末日後還得往前走' }),
    track('MU013', 'Honor Bound', 'Bryan Teoh', 'honor', 76.8039, { themes: 'ancient adventure', tags: '戰爭 武俠 帝王 政治', moments: 'prepare standoff battle', moods: 'epic tense fierce', places: 'castle throne_room canyon', tempo: 'mid', energy: 'mid', instruments: 'drums pad', style: '鼓聲壓著陣腳，出征前的氣勢' }),
    track('MU014', 'Inspiration', 'Rafael Krux', 'inspiration', 87.9993, { themes: 'other heartwarming adventure romance', tags: '逆襲 成長 白手起家 重生', moments: 'triumph prepare aftermath', moods: 'joyful warm epic hopeful', places: '無', tempo: 'mid', energy: 'mid', instruments: 'synth piano', style: '一層一層疊上去，越來越有希望' }),
    track('MU015', 'My Giant Bunny Friend', 'Bryan Teoh', 'bunny', 112.9412, { themes: 'other heartwarming adventure', tags: '可愛 動物 養成', moments: 'daily playful', moods: 'joyful warm playful', places: 'grassland garden amusement_park', tempo: 'mid', energy: 'mid', instruments: 'guitar drums', style: '蹦蹦跳跳的節奏，逗趣又可愛' }),
    track('MU016', 'Level 2', 'HoliznaCC0', 'arcade', 74.1738, { themes: 'scifi other', tags: '遊戲 賽博 科技', moments: 'daily playful investigate', moods: 'joyful mysterious playful', places: 'virtual_world future_city', tempo: 'mid', energy: 'mid', instruments: 'chip synth', style: '復古電玩的音色，像在闖關' }, FMA('Chiptunes', 'https://freemusicarchive.org/music/holiznacc0/chiptunes')),
    track('MU101', 'Action Chasing', 'Komiku', 'chase', 54.0, { themes: 'suspense scifi thriller adventure disaster other', tags: '生存 生化 遊戲', moments: 'chase crisis', moods: 'tense dangerous', places: 'street corridor station', tempo: 'fast', energy: 'strong', instruments: 'synth drums', style: '急促的電子鼓點，一刻都不能停' }, FMA('The Binge Watchers : Score 1', 'https://freemusicarchive.org/music/Komiku/The_Binge_Watchers__Score_1/Komiku_-_The_Binge_Watchers_-_Score_1_-_04_Action_Chasing')),
    track('MU102', 'Shenzhen Nightlife', 'Kevin MacLeod', 'cyber', 44.9998, { themes: 'scifi', tags: '賽博 科技 富二代', moments: 'celebrate chase', moods: 'joyful tense', places: 'future_city skyline virtual_world', tempo: 'fast', energy: 'strong', instruments: 'synth drums', style: '霓虹夜店般的電子舞曲' }),
    track('MU103', 'Run against the universe', 'Komiku', 'dash', 31.9939, { themes: 'adventure scifi other', tags: '宇宙 遊戲 可愛', moments: 'chase playful', moods: 'joyful tense playful', places: 'outer_space amusement_park', tempo: 'fast', energy: 'mid', instruments: 'synth drums', style: '明亮的電子節拍，邊跑邊笑的追逐' }, FMA('Poupi’s incredible adventures !', 'https://freemusicarchive.org/music/Komiku/Poupis_incredible_adventures_/Komiku_-_Poupis_incredible_adventures__-_07_Run_against_the_universe')),
    track('MU104', 'Final Fight', 'Komiku', 'battle', 44.3057, { themes: 'scifi adventure thriller disaster suspense', tags: '逆襲 怪物 遊戲', moments: 'battle chase', moods: 'tense dangerous epic fierce', places: '無', tempo: 'fast', energy: 'strong', instruments: 'synth drums', style: '快而用力的合成器，最後一戰' }, FMA('THE GIRL WITH THE BASEBALL BAT', 'https://freemusicarchive.org/music/Komiku/THE_GIRL_WITH_THE_BASEBALL_BAT/Komiku_-_THE_GIRL_WITH_THE_BASEBALL_BAT_-_08_Final_Fight')),
    track('MU105', 'Epic Boss Battle', 'Rafael Krux', 'boss', 48.0346, { themes: 'adventure scifi disaster', tags: '魔幻 玄幻 怪物 遊戲', moments: 'battle crisis', moods: 'epic dangerous tense fierce', places: 'volcano labyrinth castle', tempo: 'mid', energy: 'strong', instruments: 'guitar drums', style: '厚重的電吉他和鼓，面對強敵' }),
    track('MU106', 'Desert Conflict', 'Rafael Krux', 'warfare', 43.9921, { themes: 'ancient adventure disaster period', tags: '戰爭 武俠 異國 政治', moments: 'battle standoff', moods: 'tense epic dangerous', places: 'desert canyon wasteland', tempo: 'fast', energy: 'strong', instruments: 'drums plucked', style: '異國撥弦配上密集的鼓，戰場的緊張' }),
    track('MU107', 'Face to face tension', 'Komiku', 'standoff', 24.0011, { themes: 'suspense thriller romance scifi period other', tags: '推理 職業 家族 政治', moments: 'standoff scheme', moods: 'tense mysterious', places: 'office restaurant rooftop', tempo: 'slow', energy: 'mid', instruments: 'strings', style: '弦樂一下一下地點，兩邊都不肯先開口' }, FMA('THE GIRL WITH THE BASEBALL BAT', 'https://freemusicarchive.org/music/Komiku/THE_GIRL_WITH_THE_BASEBALL_BAT/Komiku_-_THE_GIRL_WITH_THE_BASEBALL_BAT_-_05_Face_to_face_tension')),
    track('MU108', 'Lurking Deep', 'John Bartmann', 'lurking', 48.2522, { themes: 'thriller suspense disaster scifi', tags: '靈異 怪物 生化', moments: 'stalk investigate', moods: 'eerie tense dangerous', places: 'basement cave undersea prison abandoned_building', tempo: 'slow', energy: 'soft', instruments: 'pad', style: '很低很暗的長音，有東西躲在下面' }, DRONE),
    track('MU109', 'Big Crumble', 'Komiku', 'crumble', 56.0097, { themes: 'disaster adventure scifi thriller', tags: '災難 生存', moments: 'crisis', moods: 'dangerous tense sad', places: 'burning_city flooded_city volcano wildfire', tempo: 'mid', energy: 'strong', instruments: 'pad drums', style: '低沉的轟鳴和鼓，腳下正在崩塌' }, FMA('Poupi’s incredible adventures !', 'https://freemusicarchive.org/music/Komiku/Poupis_incredible_adventures_/Komiku_-_Poupis_incredible_adventures__-_65_Big_Crumble')),
    track('MU110', 'Massive Army', 'John Bartmann', 'army', 48.0816, { themes: 'ancient disaster adventure', tags: '戰爭 帝王 政治 怪物', moments: 'crisis standoff prepare', moods: 'epic dangerous tense', places: 'canyon wasteland throne_room', tempo: 'slow', energy: 'mid', instruments: 'pad synth', style: '壓迫感很重的長音，大軍就在遠處' }, DRONE),
    track('MU111', 'Action Investigation', 'Komiku', 'investigate', 48.0, { themes: 'suspense scifi thriller other', tags: '推理 職業 科技', moments: 'investigate scheme', moods: 'mysterious tense', places: 'office laboratory street museum', tempo: 'mid', energy: 'mid', instruments: 'drums bass synth', style: '低音和鼓點帶著走，一條一條查線索' }, FMA('The Binge Watchers : Score 1', 'https://freemusicarchive.org/music/Komiku/The_Binge_Watchers__Score_1/Komiku_-_The_Binge_Watchers_-_Score_1_-_06_Action_Investigation')),
    track('MU112', 'Intensive puzzle resolution', 'Komiku', 'puzzle', 41.7401, { themes: 'scifi adventure other', tags: '推理 科技 遊戲', moments: 'investigate prepare playful', moods: 'mysterious joyful', places: 'laboratory virtual_world labyrinth', tempo: 'fast', energy: 'mid', instruments: 'synth piano', style: '輕快的電子音，腦袋轉得很快' }, FMA('Poupi’s incredible adventures !', 'https://freemusicarchive.org/music/Komiku/Poupis_incredible_adventures_/Komiku_-_Poupis_incredible_adventures__-_36_Intensive_puzzle_resolution')),
    track('MU113', 'The Evil Plan', 'Komiku', 'evilplan', 73.9873, { themes: 'suspense ancient period thriller romance other', tags: '宮鬥 財富 富二代 逆襲', moments: 'scheme standoff', moods: 'tense mysterious', places: 'mansion palace office', tempo: 'slow', energy: 'mid', instruments: 'guitar strings pad', style: '慢而陰沉，桌面下正在布局' }, FMA('ULTRA PERSON VOL4', 'https://freemusicarchive.org/music/Komiku/ULTRA_PERSON_VOL4/Komiku_-_ULTRA_PERSON_VOL4_-_06_The_Evil_Plan')),
    track('MU114', 'Think About It', 'Bryan Teoh', 'reveal', 57.6307, { themes: 'romance suspense ancient scifi heartwarming thriller adventure period disaster other', tags: '推理 穿越 虛幻 重生', moments: 'reveal solitude memory', moods: 'mysterious calm sad', places: '無', tempo: 'slow', energy: 'soft', instruments: 'pad strings', style: '安靜的弦樂長音，真相慢慢浮上來' }),
    track('MU115', 'Dreaming of you', 'Komiku', 'dreaming', 69.9348, { themes: 'romance heartwarming adventure scifi ancient other', tags: '戀愛 兩人 青春 清新', moments: 'confess comfort', moods: 'romantic warm calm', places: 'starry_sky cherry_blossom rooftop', tempo: 'slow', energy: 'soft', instruments: 'piano pad', style: '鋼琴和柔軟的鋪底，說出喜歡的時候' }, FMA('It’s time for adventure ! vol 2', 'https://freemusicarchive.org/music/Komiku/Its_time_for_adventure__vol_2/Komiku_-_Its_time_for_adventure_vol_2_-_08_Dreaming_of_you')),
    track('MU116', 'Go On Without Me', 'Bryan Teoh', 'farewell', 59.8848, { themes: 'romance suspense ancient scifi heartwarming thriller adventure period disaster other', tags: '家族 戰爭 兩人', moments: 'farewell grief aftermath', moods: 'sad warm epic', places: 'station harbor cemetery', tempo: 'slow', energy: 'soft', instruments: 'strings pad', style: '綿長的弦樂，把人送到看不見為止' }),
    track('MU117', 'Isolation Waltz', 'Bryan Teoh', 'solitude', 69.1199, { themes: 'romance period heartwarming suspense disaster other', tags: '時代 重生 兩人', moments: 'solitude farewell grief', moods: 'lonely sad', places: 'window_side bedroom train', tempo: 'slow', energy: 'soft', instruments: 'piano', style: '小調的鋼琴圓舞曲，一個人的房間' }),
    track('MU118', 'Pond', 'Rafael Krux', 'pond', 48.0, { themes: 'heartwarming romance ancient period adventure other', tags: '療癒 自然 清新 鄉村', moments: 'solitude comfort memory', moods: 'calm warm lonely', places: 'lake river garden courtyard', tempo: 'slow', energy: 'soft', instruments: 'piano guitar', style: '水面一樣平靜的鋼琴' }),
    track('MU119', 'Nostalgic Piano', 'Rafael Krux', 'nostalgic', 47.9943, { themes: 'period heartwarming romance', tags: '時代 家族 成長', moments: 'daily memory farewell', moods: 'sad warm calm nostalgic', places: 'living_room train mansion', tempo: 'slow', energy: 'soft', instruments: 'piano', style: '緩慢懷舊的鋼琴，像在看老照片' }),
    track('MU120', 'Slice of Life', 'Bryan Teoh', 'slice', 69.5135, { themes: 'heartwarming romance period other', tags: '溫馨 日常 家族 青春', moments: 'daily comfort playful', moods: 'warm joyful calm', places: 'living_room cafe village', tempo: 'mid', energy: 'soft', instruments: 'piano', style: '輕快一點的鋼琴，一起吃飯聊天的日子' }),
    track('MU121', 'The road we use to travel when we were kids', 'Komiku', 'kids', 44.3077, { themes: 'heartwarming period adventure romance other', tags: '成長 青春 家族 鄉村 日常', moments: 'memory journey comfort', moods: 'warm calm joyful nostalgic', places: 'country_road village grassland', tempo: 'mid', energy: 'soft', instruments: 'guitar piano', style: '吉他帶著走，回到小時候走過的路' }, FMA('Tale on the Late', 'https://freemusicarchive.org/music/Komiku/Tale_on_the_Late/Komiku_-_Tale_on_the_Late_-_03_The_road_we_use_to_travel_when_we_were_kids')),
    track('MU122', 'Managing Mischief', 'Bryan Teoh', 'mischief', 71.995, { themes: 'other heartwarming adventure suspense romance period', tags: '可愛 動物 日常 職業', moments: 'playful scheme', moods: 'joyful mysterious playful', places: '無', tempo: 'mid', energy: 'mid', instruments: 'guitar', style: '躡手躡腳的吉他，準備搗蛋' }),
    track('MU123', 'Maple Leaf Rag', 'Kevin MacLeod', 'ragtime', 57.6088, { themes: 'period heartwarming', tags: '時代 財富 富二代', moments: 'playful celebrate', moods: 'joyful nostalgic playful', places: 'tavern hotel restaurant cinema', tempo: 'fast', energy: 'mid', instruments: 'piano', style: '老電影裡的散拍鋼琴，熱鬧又俏皮' }),
    track('MU124', 'The weekly fair', 'Komiku', 'fair', 31.9985, { themes: 'adventure heartwarming romance other', tags: '動物 可愛 異國 遊戲', moments: 'celebrate playful', moods: 'joyful warm playful', places: 'market square amusement_park shopping_street', tempo: 'mid', energy: 'mid', instruments: 'synth', style: '輕巧的電子音，逛市集的開心' }, FMA('Poupi’s incredible adventures !', 'https://freemusicarchive.org/music/Komiku/Poupis_incredible_adventures_/Komiku_-_Poupis_incredible_adventures__-_04_The_weekly_fair')),
    track('MU125', 'Bass Meant Jazz', 'Kevin MacLeod', 'jazz', 58.0645, { themes: 'period suspense', tags: '財富 職業 推理', moments: 'daily scheme investigate', moods: 'mysterious calm', places: 'tavern cafe skyline hotel', tempo: 'mid', energy: 'mid', instruments: 'bass drums', style: '低音和鼓為主的慢爵士，煙霧裡談生意' }),
    track('MU126', 'Travelers Notebook', 'Rafael Krux', 'journey', 47.9999, { themes: 'romance suspense ancient scifi heartwarming adventure period disaster other', tags: '異國 成長 穿越 自然', moments: 'journey wonder prepare', moods: 'warm epic calm', places: 'train country_road open_sea', tempo: 'slow', energy: 'soft', instruments: 'pad strings piano', style: '慢慢展開的旋律，窗外的風景一直變' }),
    track('MU127', 'Meditating Beat', 'Kevin MacLeod', 'meditating', 62.6096, { themes: 'ancient adventure', tags: '修仙 武俠 宗教 成長', moments: 'prepare rite', moods: 'calm mysterious', places: 'temple waterfall bamboo_forest', tempo: 'slow', energy: 'soft', instruments: 'drums pad', style: '穩定的慢鼓，靜下心來練功' }),
    track('MU128', 'The Ruins', 'Komiku', 'ruins', 48.0, { themes: 'adventure scifi suspense other', tags: '魔幻 玄幻 虛幻 宇宙', moments: 'explore wonder', moods: 'mysterious calm', places: 'mystic_ruins labyrinth cave', tempo: 'mid', energy: 'soft', instruments: 'piano synth', style: '反覆的鋼琴音型，走進沒人來過的遺跡' }, FMA('Helice Awesome Dance Adventure !!', 'https://freemusicarchive.org/music/Komiku/Helice_Awesome_Dance_Adventure_/the-ruins')),
    track('MU129', 'Aquatic City Vanished', 'Bryan Teoh', 'aquatic', 65.4546, { themes: 'adventure ancient other', tags: '自然 魔幻 異國 架空', moments: 'explore wonder', moods: 'mysterious epic', places: 'undersea aquarium lake open_sea', tempo: 'mid', energy: 'mid', instruments: 'guitar drums', style: '流動的吉他和鼓，沉在水底的城市' }),
    track('MU130', 'Landra’s Dream', 'Jason Shaw', 'landra', 42.0007, { themes: 'romance heartwarming period adventure other', tags: '鄉村 戀愛 兩人 自然', moments: 'memory confess comfort', moods: 'warm romantic calm', places: 'campsite village garden', tempo: 'mid', energy: 'soft', instruments: 'guitar', style: '民謠吉他，傍晚的微風' }),
    track('MU131', 'Auspicious Flutes', 'John Bartmann', 'flutes', 51.637, { themes: 'ancient', tags: '修仙 玄幻 帝王 宮鬥 自然', moments: 'wonder memory farewell rite', moods: 'mysterious calm lonely', places: 'cloud_sea palace bamboo_forest snow_mountain', tempo: 'slow', energy: 'soft', instruments: 'flute pad', style: '悠遠的笛聲飄在雲上' }, DRONE),
    track('MU132', 'Innocent Jade', 'John Bartmann', 'jade', 47.9492, { themes: 'ancient suspense thriller scifi other', tags: '宗教 靈異 玄幻 魔幻', moments: 'rite wonder grief', moods: 'mysterious calm sad', places: 'temple altar cemetery', tempo: 'slow', energy: 'soft', instruments: 'choir pad', style: '遙遠的合唱，莊嚴又有點冷' }, DRONE),
    track('MU133', 'Jungle Mission', 'Rafael Krux', 'junglemission', 54.005, { themes: 'adventure', tags: '生存 異國 自然', moments: 'explore journey prepare', moods: 'tense epic mysterious', places: 'forest cave mystic_ruins', tempo: 'mid', energy: 'mid', instruments: 'guitar drums', style: '密林裡的鼓和吉他，任務開始了' }),
    track('MU134', 'Heroic Adventure', 'Rafael Krux', 'hero', 48.0, { themes: 'adventure ancient scifi disaster other', tags: '主角 魔幻 戰爭 逆襲 帝王', moments: 'triumph battle', moods: 'epic joyful fierce', places: 'castle throne_room skyline', tempo: 'mid', energy: 'strong', instruments: 'strings', style: '弦樂為主的大場面配樂，英雄站上高處' }),
    track('MU135', 'Victory', 'Komiku', 'victory', 48.0854, { themes: 'adventure heartwarming ancient period other', tags: '成長 主角 家族 白手起家', moments: 'aftermath triumph', moods: 'warm calm joyful', places: '無', tempo: 'slow', energy: 'soft', instruments: 'guitar strings', style: '贏了以後的安靜，坐下來喘口氣' }, FMA('It’s time for adventure ! vol 2', 'https://freemusicarchive.org/music/Komiku/Its_time_for_adventure__vol_2/Komiku_-_Its_time_for_adventure_vol_2_-_15_Victory')),
    track('MU136', 'Ambiant Hope', 'Komiku', 'hope', 57.6, { themes: 'disaster heartwarming suspense scifi thriller romance other', tags: '療癒 重生 白手起家 生存', moments: 'aftermath comfort triumph', moods: 'warm joyful calm hopeful', places: 'hospital shelter window_side', tempo: 'mid', energy: 'soft', instruments: 'piano pad', style: '明亮的鋼琴一直往上，天快亮了' }, FMA('The Binge Watchers : Score 1', 'https://freemusicarchive.org/music/Komiku/The_Binge_Watchers__Score_1/Komiku_-_The_Binge_Watchers_-_Score_1_-_10_Ambiant_Hope')),
    track('MU137', 'Together we are stronger', 'Komiku', 'together', 42.7976, { themes: 'heartwarming adventure disaster period other', tags: '群像 家族 青春 養成', moments: 'prepare comfort triumph', moods: 'warm joyful epic hopeful', places: 'classroom campsite shelter', tempo: 'mid', energy: 'mid', instruments: 'piano guitar drums', style: '大家一個一個加入，越走越堅定' }, FMA('Poupi’s incredible adventures !', 'https://freemusicarchive.org/music/Komiku/Poupis_incredible_adventures_/Komiku_-_Poupis_incredible_adventures__-_59_Together_we_are_stronger')),
    track('MU138', 'A group of people resisting', 'Komiku', 'resisting', 72.0205, { themes: 'scifi disaster suspense', tags: '群像 政治 賽博 戰爭', moments: 'prepare standoff scheme', moods: 'tense epic', places: 'ruined_city future_city shelter', tempo: 'mid', energy: 'mid', instruments: 'synth drums', style: '冷冷的電子音，一群人準備反抗' }, FMA('ULTRA PERSON VOL1', 'https://freemusicarchive.org/music/Komiku/ULTRA_PERSON_VOL1/Komiku_-_ULTRA_PERSON_VOL1_-_06_A_group_of_people_resisting')),
    track('MU139', 'I need a heroïc figure', 'Komiku', 'heroic', 41.309, { themes: 'romance suspense ancient scifi heartwarming thriller adventure period disaster other', tags: '主角 成長 逆襲 重生', moments: 'solitude prepare memory', moods: 'lonely sad calm', places: '無', tempo: 'slow', energy: 'soft', instruments: 'piano', style: '空曠的鋼琴獨奏，主角一個人做決定' }, FMA('It’s time for adventure ! vol 5', 'https://freemusicarchive.org/music/Komiku/Its_time_for_adventure__vol_5/Komiku_-_Its_time_for_adventure_vol_5_-_04_I_need_a_heroc_figure_main_character_theme')),
    track('MU140', 'Lonely Mountain', 'Rafael Krux', 'lonely', 54.2866, { themes: 'ancient adventure disaster period scifi', tags: '自然 修仙 武俠 生存', moments: 'journey grief farewell', moods: 'lonely epic sad', places: 'snow_mountain cliff open_sea', tempo: 'slow', energy: 'soft', instruments: 'strings pad', style: '孤獨又遼闊的弦樂，翻過一座又一座山' }),
    track('MU141', 'Night in the Castle', 'Kevin MacLeod', 'castle', 52.2857, { themes: 'period suspense other', tags: '宮鬥 帝王 架空 魔幻', moments: 'scheme celebrate investigate', moods: 'mysterious joyful', places: 'castle mansion throne_room', tempo: 'mid', energy: 'mid', instruments: 'strings piano', style: '西式宮廷感的弦樂和鋼琴，舞會裡暗藏心機' })
  ];
  const SEED_THEMES = { scifi: 'MU001', suspense: 'MU002', other: 'MU004', adventure: 'MU006', romance: 'MU009', ancient: 'MU010', thriller: 'MU011', disaster: 'MU012', heartwarming: 'MU120', period: 'MU119' };

  /* 一首音樂的標示有沒有漏、用字在不在清單裡，回傳問題清單。V 是素材庫的分類與標籤（scenes.js 的 vocab）。內建的由測試檢查，後台存檔時也用它 */
  const LABELS = { themes: '主題', tags: '分類標籤', moments: '情境', moods: '氛圍', places: '地點', tempo: '節奏', energy: '強度', instruments: '主要樂器', style: '風格描述' };
  function check(a, V) {
    const keys = l => l.map(x => x.key || x[0]), from = { themes: keys(V.tags.genre), tags: TH.TAGS, moments: keys(TH.MOMENTS), moods: keys(V.tags.mood), places: V.categories.flatMap(c => [c.key, ...keys(c.subs)]), tempo: keys(TEMPO), energy: keys(ENERGY), instruments: keys(INSTRUMENTS) }, out = [];
    if (!/^MU\d{3,}$/.test(a.id || '')) out.push('編號不正確'); if (!String(a.name || '').trim()) out.push('沒有曲名');
    Object.entries(LABELS).forEach(([k, name]) => { const v = a[k]; if (v === undefined || v === null || v === '') return out.push(`沒有填${name}`); if (from[k]) [].concat(v).filter(x => !from[k].includes(x)).forEach(x => out.push(`${name}沒有這一項：${x}`)); });
    ['themes', 'moods', 'instruments'].forEach(k => { if (Array.isArray(a[k]) && !a[k].length) out.push(`${LABELS[k]}至少要選一個`); }); if (String(a.style || '').length > 60) out.push('風格描述太長'); return out;
  }

  const TABLES = {
    music_assets: { cols: ['name', 'artist', 'themes', 'tags', 'moments', 'moods', 'places', 'tempo', 'energy', 'instruments', 'style', 'asset_uri', 'mime', 'bytes', 'duration', 'loop_start', 'loop_end', 'usage_rights', 'rights_status', 'rights_confirmed_by', 'rights_confirmed_at', 'heard', 'status', 'created_by', 'updated_by', 'created_at', 'updated_at'], json: ['themes', 'tags', 'moments', 'moods', 'places', 'instruments', 'usage_rights'] },
    music_themes: { cols: ['default_asset_id', 'updated_by', 'updated_at'], json: [] },   // id 是主題代號，和 scene_tags 的主題相同
    music_files: { cols: ['mime', 'duration', 'bytes', 'hash', 'created_by', 'created_at'], json: [] },
    music_sessions: { cols: ['asset_id', 'by', 'feel', 'moment', 'category', 'subcategory', 'round', 'recent', 'updated_at'], json: ['recent'] }   // 每個故事現在播哪一首，id 是故事編號
  };
  const INDEX = { music_assets: ['asset_uri'], music_files: ['hash'] }, LIBRARY = ['music_assets', 'music_themes', 'music_files'];   // 共用素材，清空個人資料時保留
  const ROUTES = [['GET', '/music', 'list']];   // 後台的介面在 admin/music.js，不放進 App

  /* ---------- 選曲 ----------
   * lib 是 list 的結果。s 是劇本的基本資料 { theme, tags, music, music_scope }，theme 用名稱或代號都可以 */
  const byId = (lib, id) => id && lib.tracks.find(t => t.music_asset_id === id) || null;
  const general = (lib, theme) => { const on = k => k && lib.themes.find(t => (t.key === k || t.name === k) && t.music), t = on(theme) || on(lib.fallback); return t ? t.music : null; };
  /* s.now 是 step 選的編號。沒有可以播的就回傳 null，遊戲安靜地繼續 */
  const pick = (lib, s) => byId(lib, s && s.now) || byId(lib, s && s.music) || general(lib, s && s.theme);
  /* 作者選音樂時的排列。fit：theme 是這個主題的，tags 是標籤有符合的 */
  function suit(lib, s) {
    const t = TH.themeOf(s && s.theme), mine = TH.cleanTags(s && s.tags), rank = { theme: 0, tags: 1, '': 2 }, gen = general(lib, s && s.theme), hit = x => x.tags.filter(k => mine.includes(k)).length;
    return lib.tracks.map((x, i) => ({ x, i, hits: hit(x), fit: t && (x.themes.includes(t.key) || (gen && gen.music_asset_id === x.music_asset_id)) ? 'theme' : hit(x) ? 'tags' : '' })).sort((a, b) => rank[a.fit] - rank[b.fit] || b.hits - a.hits || a.i - b.i).map(({ x, fit }) => ({ ...x, fit }));
  }

  /* 分數越高越適合這一輪。need 沒寫的欄位不算 */
  const WEIGHT = { moment: 40, mood: 22, theme: 14, tags: 10, place: 8, force: 6 }, HOLD = 2, LONG = 4, AGAIN = .12, LUCK = .05;
  const luck = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h ^ h >>> 15) >>> 0) / 4294967296; };   // 分數差不多時，不同故事播不同的，同一個故事永遠一樣
  const FORCE = { plain: 0, warm: 0, bright: 1, heart: 0, sad: 0, quiet: 0, road: 1, solemn: 0, mystery: 1, tense: 1, action: 2, win: 2 }, forceOf = x => { const i = ENERGY.findIndex(([k]) => k === x.energy), j = TEMPO.findIndex(([k]) => k === x.tempo); return i < 0 || j < 0 ? 1 : (i * 2 + j) / 3; };   // 氣氛該有多強，0 輕柔到 2 強烈；強度比快慢重要
  const feels = x => TH.MOMENTS.filter(m => x.moments.includes(m.key)).map(m => m.feel);
  function score(x, n, s) {
    const m = TH.momentOf(n.moment), t = TH.themeOf(s.theme), mine = TH.cleanTags(s.tags), p = {};
    if (m) p.moment = x.moments.includes(m.key) ? 1 : feels(x).includes(m.feel) ? .5 : 0; if (n.mood.length) p.mood = n.mood.filter(k => x.moods.includes(k)).length / n.mood.length;
    if (t) p.theme = x.themes.includes(t.key) ? 1 : x.themes.length ? 0 : .5; if (mine.length) p.tags = Math.min(1, x.tags.filter(k => mine.includes(k)).length / 2);
    if (n.category || n.subcategory) p.place = !x.places.length ? .4 : x.places.includes(n.subcategory) ? 1 : x.places.includes(n.category) ? .6 : 0;
    p.force = 1 - Math.abs(forceOf(x) - FORCE[m ? m.feel : TH.feelOf(n)]) / 2;
    const ks = Object.keys(p), all = ks.reduce((a, k) => a + WEIGHT[k], 0); return all ? ks.reduce((a, k) => a + WEIGHT[k] * p[k], 0) / all : 0;
  }
  /* 放進這部劇本突不突兀：主題符合，或標籤有符合的 */
  const belongs = (x, s) => { const t = TH.themeOf(s.theme); return !t || !x.themes.length || x.themes.includes(t.key) || TH.cleanTags(s.tags).some(k => x.tags.includes(k)); };
  /* 撐不撐得起這個情境。AI 沒寫情境時看氛圍 */
  const carries = (x, n, feel) => n.moment ? x.moments.includes(n.moment) : feels(x).includes(feel);
  /* 最近播過的先讓別首；回到平常時不讓，接回原本那一首比較自然 */
  function choose(lib, s, n, feel, recent, seed) {
    const l = lib.tracks.filter(x => belongs(x, s)), near = l.filter(x => carries(x, n, feel)), same = near.length ? near : l.filter(x => feels(x).includes(feel)), pool = same.length || !TH.HOT_FEEL.includes(feel) ? same : lib.tracks.filter(x => carries(x, n, feel)); if (!pool.length) return null;   // 緊張的場面不能沒有合適的音樂：這個主題沒有時，借別的主題的
    return pool.map(x => ({ x, v: score(x, n, s) - (feel !== 'plain' && recent.includes(x.music_asset_id) ? AGAIN : 0) + luck(seed + x.music_asset_id) * LUCK })).sort((a, b) => b.v - a.v || (a.x.music_asset_id < b.x.music_asset_id ? -1 : 1))[0].x;
  }
  /* 這一輪播哪一首。prev 是上一輪的結果，need 是 AI 這一輪寫的場景，round 0 是還沒寫第一輪；seed 是故事編號。
     同一份輸入永遠得到同一首，所以同一局的兩個人聽到的一樣。回傳 { asset_id, by, feel, moment, … }，by 是 author、ai 或 theme */
  function step(lib, s, prev, need, round = 0, seed = '') {
    const was = prev && byId(lib, prev.asset_id) ? prev : null, own = byId(lib, s.music), n = { moment: '', mood: [], ...need }, feel = TH.feelOf(n); if (n.moment === 'daily' && feel !== 'plain') n.moment = '';
    const at = { feel, moment: n.moment, category: n.category || (was ? was.category : '') || '', subcategory: n.subcategory || (n.category ? '' : was ? was.subcategory : '') || '' };
    if (own && s.music_scope !== 'open') return { ...at, asset_id: own.music_asset_id, by: 'author', round: was ? was.round : round, recent: [] };
    if (own && round <= 1) return { ...at, asset_id: own.music_asset_id, by: 'author', round, recent: [own.music_asset_id] };
    const hot = f => TH.HOT_FEEL.includes(f), held = was ? round - was.round : 0, opening = !!was && was.round < 1 && round === 1, guest = !!was && was.by === 'author' && held >= HOLD;   // opening：第一輪寫好，開場的氣氛才確定。guest：作者選的開場曲播過開場了
    if (was && was.by !== 'theme' && !guest) {
      const cur = byId(lib, was.asset_id), stay = { ...was, category: at.category, subcategory: at.subcategory };
      if (feel === was.feel && (n.moment === was.moment || !n.moment || held < LONG) && !opening) return stay;   // 同一種氣氛
      if (carries(cur, n, feel)) return { ...stay, feel, moment: n.moment };                          // 氣氛變了，但這首也適合
      if (held < HOLD && !opening && !hot(feel) && !hot(was.feel) && !n.turning_point) return stay;               // 剛換過，而且不是緊張的場面：先不急著再換
    }
    const recent = was ? was.recent || [] : [], x = choose(lib, s, { ...n, ...at }, feel, recent, seed), g = x ? null : was && hot(feel) === hot(was.feel) ? byId(lib, was.asset_id) : general(lib, s.theme);
    if (!x) return g ? { ...at, asset_id: g.music_asset_id, by: 'theme', round, recent } : null; const same = was && was.asset_id === x.music_asset_id;
    return { ...at, asset_id: x.music_asset_id, by: 'ai', round: same ? was.round : round, recent: [x.music_asset_id].concat(recent.filter(k => k !== x.music_asset_id)).slice(0, 4) };
  }
  const play = (a, url) => ({ music_asset_id: a.id, name: a.name, artist: a.artist, asset_uri: url, loop_start: a.loop_start, loop_end: a.loop_end }), choice = (a, url) => ({ ...play(a, url), themes: a.themes, tags: a.tags || [], moments: a.moments || [], moods: a.moods || [], places: a.places || [], tempo: a.tempo || '', energy: a.energy || '', instruments: a.instruments || [], style: a.style || '' });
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
    /* 有這些標示之前的資料：內建的用現在的標示補，上傳的留空，等管理者補 */
    const filled = a => { const s = SEED.find(x => x.id === a.id) || {}; return Object.fromEntries(['moments', 'moods', 'places', 'instruments', 'tempo', 'energy', 'style'].map(k => [k, a[k] || s[k] || (['tempo', 'energy', 'style'].includes(k) ? '' : [])])); };
    const init = () => ready || (ready = seed().catch(e => { ready = null; throw e; }));
    const link = async uri => String(uri || '').startsWith('file:') ? files.url(uri.slice(5)) : uri && files.builtin ? files.builtin(uri) : uri || '';   // builtin：跟著 App 的素材搬上雲端後改從素材庫讀，只有伺服器會給
    async function all() { await init(); return (await store.find('music_assets', {})).filter(a => a.status !== 'deleted').map(a => ({ ...a, ...filled(a), heard: !!a.heard })).sort((a, b) => a.id < b.id ? -1 : 1); }
    /* 每個主題現在播哪一首。通用音樂不能用時（授權收回、停用），改用同主題的其他音樂 */
    async function themes() {
      await init(); const [l, tags, set] = await Promise.all([all(), scenes.core.vocab().then(v => v.tags.genre), store.find('music_themes', {})]);   // 先補完新主題再讀主題清單
      return tags.map(({ key, name }) => { const id = (set.find(t => t.id === key) || {}).default_asset_id || '', d = l.find(a => a.id === id); return { key, name, default_asset_id: d ? id : '', music: d && usable(d) ? d : l.find(a => a.themes.includes(key) && usable(a)) || null }; });
    }
    const api = { async list() { const l = await Promise.all((await all()).filter(usable).map(async a => { const url = await link(a.asset_uri); return url && choice(a, url); })); return { fallback: FALLBACK, tracks: l.filter(Boolean), themes: await Promise.all((await themes()).map(async ({ key, name, music }) => { const url = music && await link(music.asset_uri); return { key, name, music: url ? play(music, url) : null }; })) }; } };
    const blank = s => ({ theme: '', tags: [], ...s });
    const system = {
      /* 一輪結算後呼叫：決定這個故事現在播哪一首，回傳要和這一輪一起寫入的資料。兩位玩家分開時，氛圍合起來看，仍然是同一首。任何一步失敗都不會讓故事停下來 */
      async plan({ story_id, script, round, need, apart }) {
        try {
          const lib = await api.list(), s = blank(script), prev = await store.get('music_sessions', story_id) || step(lib, s, null, null, 0, story_id), both = apart ? { ...need, mood: [...new Set((need.mood || []).concat(apart.mood || []))] } : need, r = step(lib, s, prev, both, round, story_id);
          return { ops: r ? [put('music_sessions', { ...Object.fromEntries(TABLES.music_sessions.cols.map(k => [k, r[k]])), id: story_id, updated_at: now() })] : [] };
        } catch (e) { console.warn('[音樂]', e.message); return { ops: [] }; }
      },
      /* 這個故事現在播哪一首的編號。第一輪寫好之前先用開場的 */
      async view(story_id, script) {
        try { const r = await store.get('music_sessions', story_id), a = r && r.asset_id && await store.get('music_assets', r.asset_id); if (a && a.status !== 'deleted' && usable(a)) return a.id; const x = step(await api.list(), blank(script), null, null, 0, story_id); return x ? x.asset_id : ''; } catch (e) { console.warn('[音樂]', e.message); return ''; }
      },
      wipe: story_id => [del('music_sessions', story_id)],
      /* 音檔能不能對外提供：授權被判定不可使用後就不再送出 */
      async canServe(key) { return (await store.find('music_assets', { asset_uri: 'file:' + key })).every(a => a.rights_status !== 'rejected'); },
      /* 上傳後超過一天沒有存成素材的音檔 */
      async sweep() { const used = new Set((await store.find('music_assets', {})).map(a => a.asset_uri)), old = (await store.find('music_files', {})).filter(f => !used.has('file:' + f.id) && clock() - Date.parse(f.created_at) > 864e5); for (const f of old) { await files.remove(f.id); await store.batch([del('music_files', f.id)]); } return old.length; }
    };
    return { api, system, core: { ...scenes.core, now, init, all, themes, link }, forUser: u => ({ list: () => api.list(u) }) };
  }
  return { TABLES, INDEX, LIBRARY, ROUTES, SEED, SEED_THEMES, FALLBACK, CHECKED, TEMPO, ENERGY, INSTRUMENTS, LABELS, NONE, check, pick, suit, score, step, builtIn, create };
});
