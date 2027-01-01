/* =====================================================================
 * 鏡伴 Meeror｜內建示範劇本的設定
 * ---------------------------------------------------------------------
 * 內建劇本和創作出來的 AI 劇本是同一種玩法：每輪三個 AI 選項加一個自訂行動，沒有固定的分支和總輪數。
 * 這裡只有設定（世界、角色、目標、結局條件），劇情由 js/engine/story.js 依玩家的選擇逐輪寫出。
 * 名稱、類型、簡介、封面在 js/mock/data.js；欄位的意思和 js/engine/schema.js 相同。
 *   roles / players  兩位玩家的稱呼與身分　mate 示範同伴　rounds 示範用的平均體驗輪數
 *   chars  [名稱, 身分, 性格, 目標, 秘密]　endings  [類型, 名稱, 條件]
 * ===================================================================== */
window.MOCK_TALES = (function () {
  const TALES = {
    s1: { roles: ['領航員', '觀測員'], mate: '思妤', rounds: 6, players: ['領航員，負責判讀星圖與操控列車的航向', '觀測員，負責觀察窗外的星體與解讀訊號'], bond: '初識的旅伴，被選進同一節車廂',
      era: '公元 2189 年', geo: '星際列車「彼端號」，以及它沿途經過的星雲、隕石帶與無名行星', bg: '人類用星際列車往返遙遠的星系。彼端號是單程列車，每位乘客登車時只能留下一段回憶，其他的會在途中慢慢變淡。',
      rules: ['每個人最後只能帶走一段回憶', '列車不能回頭', '太空中離開車廂必須穿太空衣'], conflict: '想留住過去，就很難真正抵達新的地方', chars: [['列車長', '彼端號的引導系統，只有聲音', '溫和、話少，從不替乘客決定', '把乘客安全送到彼端', '它保存著所有乘客忘掉的回憶']],
      opening: '彼端號即將啟航，車廂裡只有兩名乘客。車票背面寫著一行小字：「只能帶走一段回憶。」', incident: '列車駛入星雲，前方航道被隕石帶阻斷。', goal: '一起抵達彼端，並決定各自要帶走哪一段回憶', stages: ['認識彼此', '通過隕石帶', '抵達無名的藍色行星'], obstacle: '能源有限，回憶也正在變淡', events: ['隕石帶擋住航道', '窗外出現從未被命名的藍色行星'], hidden: '被忘掉的回憶沒有消失，而是成為窗外的星星。',
      endings: [['success', '屬於我們的星', '兩人抵達彼端，並共同為一顆星命名'], ['normal', '留給後來的人', '兩人選擇把回憶或座標留給下一位旅人'], ['special', '在黑暗中說真話', '列車停下，兩人在等待中說出從未說過的話']], ai: { pov: 'first', detail: 'rich' }, tone: '安靜、遼闊，帶一點溫柔的不安', seeds: ['車廂的燈忽然全暗', '收到一段很久以前的訊號'],
      questions: ['如果真的只能帶走一段回憶，你會選哪一段？為什麼？', '面對風險時，你通常是先衝還是先等？', '這次有哪個選擇讓你意外對方的想法？'] },
    s2: { roles: ['偵探', '助手'], mate: '阿哲', rounds: 7, players: ['受邀前來的偵探，擅長觀察現場', '偵探的助手，擅長拆解機關與問話'], bond: '合作多年的搭檔',
      era: '近代，電話還不普及的年代', geo: '濃霧籠罩的港口小鎮，中央是一座老鐘樓', bg: '小鎮每逢大霧就與外界隔絕。收藏家林先生在午夜倒在自己的書房，鐘樓在同一刻響了十三下。',
      rules: ['霧散之前沒有人能離開小鎮', '沒有超自然力量，每件事都有合理的解釋'], conflict: '每個人都隱瞞了一件事，但兇手只有一個', chars: [['記者', '第一個趕到現場的外地記者', '急躁、敏銳', '搶到獨家報導', '她小時候住過這座小鎮'], ['管家', '在林家工作三十年的管家', '沉穩、說話保留', '保住林家的名聲', '他知道通往鐘樓的舊路，案發當晚走過一次']],
      opening: '午夜剛過，兩位調查者走進林家書房。林先生倒在桌邊，桌上只留下一張寫著「霧」字的紙條。', incident: '鐘樓在午夜響了十三下，而書房的時鐘停在 11:47。', goal: '在天亮前找出兇手與真相', stages: ['檢查書房', '問出每個人隱瞞的事', '找到鐘樓裡的懷錶'], obstacle: '時間有限，證詞互相矛盾', events: ['發現時鐘被動過手腳', '線索指向鐘樓'], hidden: '第十三聲是兇手為了偽造時間敲響的，懷錶就藏在鐘樓頂。',
      endings: [['success', '鐘樓上的第十三聲', '在鐘樓找到懷錶並指出兇手'], ['normal', '每個人都有秘密', '召集眾人對質，秘密全部揭開'], ['fail', '霧散之後', '天亮前沒有找出兇手']], ai: { style: 'dialogue', detail: 'normal' }, tone: '冷靜、懸疑，線索清楚可以推理', seeds: ['又響起一聲鐘', '有人熄掉走廊的燈'], questions: ['你在推理時比較相信直覺還是證據？', '這次合作中，誰的判斷最讓你信服？'] },
    s3: { roles: ['開路者', '解讀者'], mate: '元凱', rounds: 7, players: ['身手俐落的探險者，負責探路與操作機關', '讀得懂古文字的探險者，負責解讀壁畫與銘文'], bond: '為了同一張地圖而合作的探險夥伴',
      era: '架空的古老年代', geo: '沙海底下的神殿，由迴廊、水道與中央祭壇組成', bg: '沉睡千年的神殿在一次地震後甦醒。傳說裡面保存著一座城市消失的原因。', rules: ['神殿的機關必須兩人分工才能解開', '取走祭壇上的東西，神殿就會開始崩塌'], conflict: '帶走寶物，或讓真相留在原地',
      chars: [['守門人', '會說話的石像', '古板、講究禮節', '確認來訪者是否值得信任', '他就是那座城市的最後一任國王']], opening: '石門在身後闔上，火把一支接一支自己亮起，照出兩條方向相反的迴廊。', incident: '守門人的石像睜開眼睛，要求說出來意。', goal: '抵達中央祭壇，弄清楚城市消失的原因', stages: ['通過守門人的考驗', '解開水道機關', '抵達祭壇'], obstacle: '機關一觸動就無法重來', events: ['水道開始漲水', '壁畫缺了最後一塊'], hidden: '城市不是被毀滅，而是居民自己決定離開。',
      endings: [['success', '城市的最後一頁', '拼完壁畫並讓真相被記住'], ['normal', '空手而回', '平安離開，但沒有帶走答案'], ['fail', '崩塌之前', '取走寶物，神殿崩塌']], ai: { pace: 'fast' }, tone: '緊湊、帶有驚奇感', seeds: ['地面輕輕震動'], questions: ['遇到機關時，你比較想先試還是先想？', '如果寶物和真相只能選一個，你會選哪個？'] },
    s4: { roles: ['收信人', '同行的人'], mate: '若寧', rounds: 6, players: ['信封上寫著名字的收信人', '剛好在場、決定一起找寄信人的朋友'], bond: '很久沒見的老同學', era: '現代', geo: '靠海的小鎮，有一間快要關門的郵局', bg: '鎮上的郵局有一項老服務：寫信給十年後的人。郵局即將關閉，還沒到期的信都被提早寄出。',
      rules: ['信裡寫的事不能被改寫，只能被理解', '沒有時間旅行'], conflict: '提早知道一份還沒準備好的心意，該不該回應', chars: [['郵局老先生', '守著郵局四十年的局長', '慢條斯理、記性很好', '把最後一批信都送到', '他自己也有一封沒有寄出的信']], opening: '清晨的郵局門口，一封寫著「十年後再打開」的信被交到兩人手上。', incident: '信封已經破了一角，露出一句話：「那天我其實有去。」', goal: '找到寄信的人，決定要不要回信', stages: ['讀懂信的內容', '找到信裡提到的地方', '決定怎麼回應'], obstacle: '信只寫了一半，記憶也各自不同', events: ['找到當年的合照', '郵局關門前的最後一小時'], hidden: '寄信的人就是郵局老先生口中那位常來的學生。',
      endings: [['success', '遲到的回信', '找到寄信人並把回信交到對方手上'], ['normal', '再等十年', '決定把信封好，留給未來'], ['special', '那天的海邊', '回到當年約定的地方，和過去和解']], ai: { pov: 'first', pace: 'slow', detail: 'rich' }, tone: '清淡、懷念，不煽情', seeds: ['海邊忽然下起太陽雨'], questions: ['如果能寫信給十年後的自己，你會寫什麼？', '有沒有一句話，你到現在還沒說出口？'] },
    s5: { roles: ['靠窗的客人', '對面的客人'], mate: '凱', rounds: 5, players: ['坐在靠窗座位的客人', '被安排併桌、坐在對面的客人'], bond: '第一次見面的陌生人', era: '現代', geo: '街角一間只有六張桌子的咖啡館', bg: '店裡有個傳統：併桌的客人會拿到一盒題目卡，答完就能得到一份招待的甜點。', rules: ['可以選擇不回答，但要說一件別的事來交換', '題目不會涉及讓人難堪的隱私'], conflict: '想認識對方，又怕說得太多',
      chars: [['店長', '咖啡館的店長，出題的人', '愛開玩笑、很會看氣氛', '讓客人離開時心情比進門時好', '題目是她依客人的樣子當場寫的']], opening: '下雨的午後，咖啡館客滿，兩位客人被安排坐在同一桌。', incident: '店長放下一盒題目卡：「十個問題，答完有甜點。」', goal: '一起回答店長的題目，猜猜彼此有多少默契', stages: ['第一個輕鬆的問題', '一次默契猜測', '最後一張卡片'], obstacle: '有些問題比看起來更難回答', events: ['店長加碼一題默契猜測'], hidden: '最後一張卡片是空白的，要由兩人自己出題。',
      endings: [['success', '第十一個問題', '兩人一起寫下最後一張空白卡片'], ['normal', '雨停了', '雨停後各自離開，記得彼此的一個答案']], ai: { style: 'dialogue', length: 'short', randomness: 'low' }, tone: '輕鬆、日常，帶一點幽默', seeds: ['隔壁桌的客人忍不住插話'], questions: ['哪一題的答案最讓你意外？', '你覺得自己比較會問，還是比較會答？'] },
    s6: { roles: ['漫遊者', ''], rounds: 6, players: ['獨自漫遊星雲的太空人'], era: '遙遠的未來', geo: '環繞星雲的無人觀測站，由一圈很長的迴廊組成', bg: '觀測站已經沒有人了，只剩系統還在運作。迴廊的每一扇窗，都會映出走過的人心裡的畫面。', rules: ['觀測站裡沒有其他活著的人', '窗上的畫面只來自走過的人自己'], conflict: '想找到出口，又捨不得離開那些畫面',
      chars: [['回聲', '觀測站的系統，用漫遊者自己的語氣說話', '好奇、坦白', '弄懂什麼是寂寞', '它已經很久沒有和人說話']], opening: '艙門在身後關上，迴廊的燈依序亮起，一直延伸到看不見的地方。', incident: '第一扇窗上出現的不是星雲，而是一間熟悉的房間。', goal: '走完迴廊，決定要把哪一扇窗記在心裡', stages: ['走過第一扇窗', '和回聲說話', '走到最後一扇窗'], obstacle: '每扇窗都讓人想停下來', events: ['有一扇窗是全黑的'], hidden: '最後一扇窗映出的是漫遊者現在的樣子。',
      endings: [['success', '聽見自己', '在最後一扇窗前認出自己'], ['normal', '繼續漫遊', '選擇留在迴廊，再走一圈']], ai: { pov: 'first', pace: 'slow', detail: 'rich' }, tone: '安靜、內省', seeds: ['遠處傳來自己的腳步聲'], questions: ['哪一扇窗最像你？', '一個人的時候，你最常想起什麼？'] },
    s7: { roles: ['記錄者', '守護者'], mate: '雨桐', rounds: 8, players: ['替森林寫下故事的人', '照顧森林的人'], bond: '約好每次見面都回到森林的兩個人', era: '沒有年份的童話年代', geo: '一片會記得故事的森林，中央有一棵空心的老樹', bg: '這座森林靠故事活著。每多一個故事，就會多長出一條小路；太久沒有人來，路就會消失。', rules: ['說出口的約定會在森林裡變成真的', '森林裡的動物聽得懂人話，但不會說謊'], conflict: '森林正在變小，而故事不能用編造的感情換來',
      chars: [['白鹿', '老樹的信使', '安靜、有耐心', '找到願意留下故事的人', '牠曾經是上一位記錄者']], opening: '黃昏時分，兩人回到約定的森林入口，發現有一條小路不見了。', incident: '白鹿從霧裡走出來，嘴裡銜著一片寫著字的葉子。', goal: '為森林增加一個新的故事，讓消失的小路重新出現', stages: ['跟著白鹿找到原因', '找回一段被忘記的約定', '在老樹前說出新的故事'], obstacle: '被忘記的約定只剩片段', events: ['老樹的門打開'], hidden: '消失的小路通往兩人第一次見面的地方。',
      endings: [['success', '新的小路', '兩人一起說出新的故事，小路重新出現'], ['normal', '下次再說', '約好下次見面再補完故事']], ai: { pace: 'slow', freedom: 'high' }, tone: '溫暖、像睡前故事', seeds: ['螢火蟲排成一行字'], questions: ['如果要在森林留下一個約定，你會說什麼？', '你們下次想從哪裡接著說？'] },
    w1: { roles: ['店員', '最後一位客人'], mate: '思妤', rounds: 5, players: ['書店的夜班店員', '打烊後還留在店裡的客人'], bond: '見過幾次面，但沒有說過話', era: '現代', geo: '巷子裡的老書店，地下室有一間不開放的書庫', bg: '這間書店只在雨夜營業到很晚。有人說，書架上偶爾會出現一本還沒寫完的書。', rules: ['書裡寫下的事會在店裡發生', '雨停之前，門打不開'], conflict: '該照著書走，還是自己寫下一頁',
      chars: [['店主', '很少露面的書店主人，只留下字條', '幽默、神秘', '等到書被寫完', '書是他替兩人準備的']], opening: '打烊後的書店只剩兩個人，雨聲蓋過了一切，書架上出現一本寫著他們名字的書。', incident: '書自己翻開，第一頁寫的正是此刻發生的事。', goal: '找出這本書的來歷，決定故事怎麼結束', stages: ['讀完第一頁', '找到書庫', '寫下最後一頁'], obstacle: '書只願意透露下一步', events: ['店裡的燈只剩一盞'], hidden: '書的最後幾頁是空白的，等兩人自己寫。',
      endings: [['success', '最後一頁', '兩人一起寫下結局'], ['normal', '雨停之後', '把書放回架上，帶著疑問離開']], ai: { detail: 'rich' }, tone: '潮濕、溫暖、微微不安', seeds: ['電話響了，但線路早就剪斷'], questions: ['如果有一本寫著你名字的書，你敢翻到最後一頁嗎？', '你會替這個故事寫什麼結局？'] },
    w2: { roles: ['店員', '來領東西的人'], mate: '思妤', rounds: 5, players: ['替書店整理失物箱的店員', '來找一件失物的人'], bond: '因為一件失物而認識', era: '現代', geo: '雨夜營業的老書店，櫃檯旁多了一個失物箱', bg: '失物箱裡的每件東西，都屬於某個還沒說完的故事。', rules: ['把失物還給主人，它的故事才會結束', '雨停之前，門打不開'], conflict: '有些失物，主人並不想要回去', chars: [['店主', '只留下字條的書店主人', '幽默、神秘', '讓失物都有去處', '箱子裡有一件是他自己的']], opening: '雨夜裡，櫃檯旁的失物箱自己打開，裡面整齊放著五件東西，其中一件還是溫的。', incident: '一張字條寫著：「今晚至少要還掉一件。」', goal: '弄清楚失物的故事，把它還給該還的人', stages: ['挑出一件失物', '拼出它的故事', '決定要不要歸還'], obstacle: '失物只會在被拿起時透露片段', hidden: '來領東西的人要找的，其實是自己留下的。',
      endings: [['success', '物歸原主', '失物回到主人手上，故事完整'], ['normal', '留在箱子裡', '決定讓它再等一等']], tone: '溫暖、帶一點懸疑', questions: ['如果有一件失物等你去領，會是什麼？', '有什麼東西，你弄丟了卻不想找回來？'] },
    w3: { roles: ['撿到鑰匙的人', ''], rounds: 5, players: ['整理空失物箱時撿到鑰匙的人'], era: '現代', geo: '霧中的老街與打烊的書店', bg: '失物箱空了，只剩一把不屬於任何人的鑰匙。老街上每一扇門，都曾經有人等過誰。', rules: ['鑰匙只能開一扇門', '開過的門不能再關上'], conflict: '打開門會得到答案，也會失去想像', chars: [['修鎖匠', '老街上還亮著燈的修鎖匠', '寡言、講道理', '把這把鑰匙的來歷帶進墳墓', '鑰匙是他年輕時打的']], opening: '失物箱見底了，只剩一把生鏽的鑰匙，吊牌上的字已經看不清楚。', incident: '鑰匙在手心裡變暖，像在指路。', goal: '找到鑰匙對應的門，決定要不要打開', stages: ['問出鑰匙的來歷', '找到那扇門', '做出決定'], obstacle: '霧讓每條巷子看起來都一樣', hidden: '門後是一間一直有人打掃的空房間。',
      endings: [['hidden', '一直亮著的房間', '打開門並發現打掃的人'], ['normal', '把鑰匙留下', '不打開門，把鑰匙交給下一個人']], tone: '安靜、懸疑', questions: ['你會打開那扇門嗎？', '有沒有一件事，你寧願不知道答案？'] },
    w4: { roles: ['領航員', '觀測員'], mate: '思妤', rounds: 6, players: ['彼端號返航時的領航員', '負責清點回憶的觀測員'], bond: '一起抵達過彼端的旅伴', era: '公元 2190 年', geo: '返航中的彼端號，窗外是由回憶變成的星海', bg: '彼端號第一次返航。要回到起點，必須把一段回憶還給星海，作為回程的燃料。', rules: ['還給星海的回憶，兩個人都會忘記', '能源耗盡前必須做出決定'], conflict: '想回家，就得失去一段共同的回憶', chars: [['列車長', '彼端號的引導系統，只有聲音', '溫和、話少，從不替乘客決定', '讓列車回到起點', '它可以替乘客記住，但不能主動提起']], opening: '返航的第一天，燃料表旁亮起一盞沒見過的燈：「請選擇要歸還的回憶。」', incident: '窗外的星星開始一顆一顆變暗。', goal: '決定把哪一段回憶還給星海，平安返航', stages: ['清點共同的回憶', '嘗試找出別的辦法', '做出決定'], obstacle: '兩人在意的回憶不一樣', hidden: '只要有人願意再說一次，被忘記的回憶可以重新開始。',
      endings: [['success', '再說一次', '還掉回憶後，決定重新認識彼此'], ['normal', '燈還亮著', '找到別的燃料，列車慢慢返航']], ai: { pov: 'first', detail: 'rich' }, tone: '溫柔、不捨', questions: ['哪一段回憶，你絕對不想還回去？', '如果重新認識一次，你會先說什麼？'] }
  };
  const E = () => window.MeerorEngine, scene = (sc, w) => ({ category: sc.category, time_of_day: sc.time_of_day, mood: sc.mood, genre_tags: w.genres });
  /* 使用者以前用訪談或編輯器做的作品：用留下來的簡介、答案與開場組成設定，並沿用上游的世界 */
  function fromWork(w, base) {
    const a = w.answers || {}, duo = w.mode !== '單人', old = w.story && w.story.nodes && w.story.nodes[w.story.start], was = old ? old.lines.filter(l => l.who === 'host').map(l => l.t).join('') : '', b = base || {};
    return { roles: b.roles && (!duo || b.roles[1]) ? b.roles : ['主角', '同伴'], mate: b.mate || '思妤', rounds: 0, players: b.players && (!duo || b.players[1]) ? b.players : ['故事的主角', '和主角一起行動的同伴'], bond: b.bond || '', era: b.era || '', geo: b.geo || '', bg: [b.bg, w.desc].filter(Boolean).join('\n'), rules: b.rules || [], chars: b.chars || [],
      opening: was || w.desc, incident: a.idea ? '注意到了：' + a.idea : '', goal: a.idea ? '弄清楚「' + a.idea + '」背後的故事' : '走完這段故事，找到屬於自己的答案', events: a.change || [], endings: a.ending ? [['normal', a.ending, '劇情走到合適的地方時，以' + a.ending + '收尾']] : [], tone: a.mood || '', questions: ['如果是你，會怎麼處理' + (a.idea || '這件事') + '？', '這次有哪個選擇，和你平常的習慣不一樣？'] };
  }
  /* 組成引擎用的劇本。w.tale 是作者在編輯頁改過的內容，蓋過原本的設定 */
  function make(w, base, sc) {
    const t = Object.assign({}, TALES[w.id] || fromWork(w, base), w.tale), S = E().schema, duo = w.mode !== '單人', set = (m, d) => Object.assign(S.blank(m), S.cleanModule(m, d));
    const script = { id: w.id, canon: '', basic: set('basic', { title: w.title, summary: w.desc, genres: w.genres, cover: w.cover }), world: set('world', { era: t.era, geography: t.geo, background: t.bg || w.desc, rules: t.rules, conflict: t.conflict }),
      characters: (t.chars || []).map(([name, identity, personality, goal, secret], i) => ({ id: w.id + '-c' + i, ...set('characters', { name, identity, personality, goal, secret }) })),
      story: set('story', { opening: t.opening, incident: t.incident, player_a: t.players[0], player_b: duo ? t.players[1] : '', bond: duo ? t.bond : '', goal: t.goal, stages: t.stages, conflict: t.obstacle, events: t.events, hidden: t.hidden, endings: (t.endings || []).map(([type, name, condition], i) => ({ id: 'e' + (i + 1), type, name, condition })) }),
      interaction: set('interaction', { mode: duo ? 'duo' : 'solo', decision: t.decision || 'both', decider: t.decider || 'A', think_seconds: String(w.think_seconds || 60) }), ai: set('ai', t.ai || {}) };
    return { script, blueprint: { intro: w.desc, tone: t.tone || '', agendas: [], seeds: t.seeds || [] }, roles: { me: t.roles[0], partner: duo ? t.roles[1] : '' }, partner: duo ? t.mate : null, questions: t.questions || [], rounds: t.rounds || 0, scene: scene(sc, w) };
  }
  /* 示範：和思妤玩到第 2 輪的《星海彼端》。前兩輪先寫好，接著玩時由 AI 從玩家的選擇往下寫 */
  const PICKS = ['第一次看見流星的那個夜晚', '和家人一起吃的那頓晚餐', '什麼都不帶，重新開始'], R1 = ['彼端號緩緩離站，車廂裡只有我們兩個人。車票背面寫著一行小字：「只能帶走一段回憶。」', '窗外的城市縮成一個光點。觀測員把車票翻過來，又翻回去，輕聲問：「如果是你，會帶走哪一段？」'], R2 = ['我們把流星的那一夜寫在車票背面，字跡微微發亮。列車駛入星雲，警報聲劃破安靜：前方航道被隕石帶阻斷。', '控制台亮起兩盞燈，能源只夠做一件事。我們看著彼此，誰都沒有先伸手。'];
  const host = t => ({ cls: 'host', who: '主持人', t }), beat = text => ({ who: 'narrator', text }), scn = mood => ({ category: '太空', time_of_day: '夜晚', mood, genre_tags: ['科幻', '療癒'] });
  const sample = () => ({ 'ps-s1': { script: 's1', with: '思妤', node: 'r2', at: '2026-12-29T12:00:00Z',
    log: [...R1.map(host), { cls: 'me', who: '你・領航員', t: PICKS[0] }, { cls: '', k: 'mate', who: '思妤・觀測員', t: PICKS[0] }, { cls: 'sys', k: 'rule', t: '你們意見一致：' + PICKS[0] }, ...R2.map(host)],
    picks: [{ me: 0, mine: PICKS[0], others: [{ name: '思妤', role: '觀測員', idx: 0, t: PICKS[0] }], decided: 0, rule: '你們意見一致', texts: PICKS }],
    tale: { round: 2, due: false, state: null, events: [{ round: 1, seq: 0, summary: '兩人決定一起帶走第一次看見流星的那個夜晚', importance: 2, people: [] }], decisions: ['A', 'B'].map(seat => ({ round: 1, seat, kind: 'ai', text: PICKS[0] })),
      rounds: [{ round: 1, beats: R1.map(beat), choices: PICKS, scene: scn('浪漫') }, { round: 2, beats: R2.map(beat), choices: ['提高速度，冒險穿越隕石帶', '關掉引擎，等待隕石帶移開', '向列車長詢問有沒有別的路'], scene: scn('緊張') }] } } });
  return { has: id => !!TALES[id], make, sample };
})();
