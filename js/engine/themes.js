/* =====================================================================
 * 鏡伴 Meeror｜劇本的主題與分類標籤
 * ---------------------------------------------------------------------
 * 瀏覽器、伺服器與素材後台共用。主題和標籤只寫在這裡，創作、篩選、搜尋、喜好、配對與 AI 都從這裡讀。
 *   主題      一部劇本選 1 種，決定 AI 怎麼寫、預設播哪一首音樂
 *   分類標籤  選 1 到 5 種，決定故事裡有哪些元素
 *   情境      故事正在發生的時刻，例如追逐、告白。每一輪由 AI 判斷，用來換背景音樂；作者選音樂時也照它找
 *
 * 加一個標籤：在 TAG_GROUPS 適合的那一組加一行 [名稱, 給 AI 的一句話]，就完成了。排在前面的先顯示。
 * 加一個主題：在 THEMES 加一筆並標上 later（已經在用的素材庫才知道要補），再到 music.js 的 SEED 指定通用音樂、covers.js 的 PLAIN 指定預設封面、backdrops.js 的 ALSO 列出適合的背景。
 * 改名或拿掉：舊劇本裡的名稱要在 RENAMED 寫下對應到哪一個，資料才不會變成空白。
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else (root.MeerorEngine = root.MeerorEngine || {}).themes = make();
})(typeof self !== 'undefined' ? self : this, function () {
  /* line 給作者看；push 推進、choose 選項、prose 文字、avoid 避免，是每一輪給 AI 的寫法；start 用在開始遊玩前的準備；first、more、less 是訪談先問、加問與不主動問的項目 */
  const THEMES = [
    { key: 'romance', name: '浪漫', line: '兩個人的關係和心意，每一輪都有變化',
      push: '每一輪都讓重要的兩個人之間真的有變化：靠近一步、產生誤會，或有一句話沒說出口。事件是用來考驗這段關係的。',
      choose: '三個選項是感情上不同的距離，例如主動靠近、試探對方、先保留。',
      prose: '心意用動作、停頓和小細節表現，少直接寫喜歡或心動。步調放慢，留一點沒有說破的空間。',
      avoid: '不替玩家決定喜歡誰或答應什麼。親密的場面點到為止，不寫露骨的內容。',
      start: '基調寫出這段關係的張力；事件要能讓兩個人靠近或產生誤會', first: ['story.bond', 'basic.style'], more: ['characters'] },
    { key: 'suspense', name: '懸疑', line: '一點一點找線索，慢慢接近真相',
      push: '每一輪給一條查得到的新線索，同時留下一個新的疑點。線索要公平：真相揭開時，玩家回頭找得到根據。',
      choose: '三個選項是不同的查法，例如問人、找東西、比對矛盾，各自得到不同的資訊。',
      prose: '冷靜而精準，把不對勁的地方藏在平常的細節裡。角色可以說謊，旁白不能騙人。',
      avoid: '不要太早說出答案，也不要靠巧合或突然出現的新角色解開謎團。',
      start: '基調寫出哪裡不對勁；事件要能留下線索，或讓某個人的說法出現矛盾', first: ['story.hidden', 'characters'], more: ['story.incident', 'story.betrayal', 'story.death'] },
    { key: 'ancient', name: '古風', line: '古代背景，講身分、恩義和規矩',
      push: '事情沿著身分、恩義、規矩和名聲發展，一個決定會牽動家門、師門或朝廷。',
      choose: '選項要合乎角色的身分和當時的禮數，守禮、變通、破例各有代價。',
      prose: '用凝練、帶一點古意的白話。稱謂、器物、時辰和度量都合乎時代，說話有分寸，不要整段寫成文言文。',
      avoid: '不出現現代的用語、科技和說法，除非劇本設定本來就有，例如穿越。',
      start: '基調寫出時代的氣氛和規矩；事件要合乎那個時代', first: ['world.era', 'world.rules'], more: ['story.bond', 'characters'] },
    { key: 'heartwarming', name: '溫馨', later: true, line: '平凡的日子裡，人和人互相照顧',
      push: '每一輪都讓人和人之間多一點理解或照顧：一頓飯、一次幫忙、一句遲來的道歉。小事也可以是轉折，心結一點一點鬆開。',
      choose: '三個選項是不同的關心方式，例如直接開口、默默幫忙、先陪在旁邊。沒有標準答案，但對方的反應會不一樣。',
      prose: '語氣溫和、貼近生活，多寫食物、光線、聲音和習慣的小動作。感動從細節裡來，不用角色把道理說出來。',
      avoid: '不說教、不刻意催淚，也不靠重病、意外或壞人製造衝突。親情、友情和鄰居都可以是主角，不要自動寫成愛情。',
      start: '基調寫出這些人怎麼互相牽掛；事件從生活裡的小缺口開始，讓人有機會靠近', first: ['characters', 'story.bond'], more: ['basic.style', 'world.geography'] },
    { key: 'scifi', name: '科幻', line: '科技或未來改變了人的處境',
      push: '每一輪讓一項科技或設定帶來具體的後果，改變角色能做的事，或逼出一個難題。',
      choose: '選項讓玩家在效率、風險和人性之間取捨，並說清楚技術的限制。',
      prose: '用看得到、摸得到的細節呈現未來。新名詞第一次出現時，從情境就能看懂，不要上課。',
      avoid: '科技的規則前後一致，不要用突然出現的新技術解決問題。',
      start: '基調寫出科技帶來的處境；事件要來自世界的設定或技術的限制', first: ['world.rules'], more: ['world.era'] },
    { key: 'thriller', name: '驚悚', line: '危險就在附近，越來越近',
      push: '讓威脅一直在附近，而且越來越近。先有徵兆才現身，安全只是暫時的。',
      choose: '選項都是壓力下的決定：躲、逃、面對，或拿東西交換。猶豫也有代價。',
      prose: '句子短，節奏緊，多寫聲音、氣味和看不到的角落。可怕的是還沒發生的事。',
      avoid: '不靠血腥和殘虐嚇人，也不要每一段都在驚嚇，要留下安靜得不對勁的時候。',
      start: '基調寫出威脅是什麼、離玩家多近；事件要先給徵兆，再讓危險靠近', first: ['story.hidden', 'world.rules'], more: ['story.death', 'story.betrayal'] },
    { key: 'adventure', name: '冒險', line: '到沒去過的地方，闖過一道道難關',
      push: '每一輪讓玩家到一個新地方、遇到一道新阻礙，或發現一樣新東西，離目標更近，或因此繞路。',
      choose: '同一道難關要有三種真的不同的過法，例如用腦、用膽量、用交情，結果也不同。',
      prose: '明快、有畫面，寫出第一次看見的驚奇，也給一點幽默和喘息。',
      avoid: '不要一直趕路或聽人解釋，每一段都要有事情發生。',
      start: '基調寫出旅程的樣子；事件要能帶玩家到新的地方或遇到新的難關', first: ['world.rules'], more: ['story.death', 'story.leave'] },
    { key: 'period', name: '年代', later: true, line: '上個世紀的生活，大時代裡的小人物',
      push: '每一輪都讓那個年代的環境影響到人：一則消息、一項規定、一個機會或一次離別。時間可以往前走，但要交代清楚是哪一年、哪個季節。',
      choose: '選項要是那個年代的人真的做得到的事，在家人、前途和自己想過的生活之間取捨。',
      prose: '用當時的東西寫出年代，例如車票、收音機、書信、街上的招牌和吃的。語氣樸實，像在聽人說一段往事。',
      avoid: '不出現那個年代還沒有的東西和說法，也不要寫成古代或宮廷。真實的歷史事件只當背景，不改寫，也不替誰下評斷。',
      start: '基調寫出是哪個年代、在哪裡生活；事件要來自那個年代的環境或家裡的處境', first: ['world.era', 'world.geography'], more: ['characters', 'story.bond'] },
    { key: 'disaster', name: '災難', line: '災情不斷變化，在有限的時間和資源裡做決定',
      push: '每一輪都看得出災情的變化，例如水位、溫度、時間或存糧。情況會惡化，偶爾出現一個短暫的機會。',
      choose: '選項是資源、時間和先救誰之間的取捨，沒有完美的答案，後果會延續到後面。',
      prose: '寫實而急促，寫人在壓力下怎麼互相幫忙、怎麼起衝突，也寫得出一點希望。',
      avoid: '不把傷亡寫成奇觀，也不靠運氣脫險。',
      start: '基調寫出災難的規模和時間壓力；事件要讓災情惡化，或帶來短暫的機會', first: ['world.rules', 'world.conflict'], more: ['story.death', 'story.leave', 'world.geography'] },
    { key: 'other', name: '其它', line: '不屬於上面任何一種，由故事風格和標籤決定',
      push: '這部劇本沒有固定的套路。依世界觀、故事風格和分類標籤，決定這一輪要推進什麼。',
      choose: '選項是角色在那個當下真的會考慮的做法。',
      prose: '語氣照劇本的故事風格。沒有寫的話，用自然、貼近生活的文字。',
      avoid: '不要硬套其他主題的橋段，平淡的故事也可以好看。',
      start: '基調照劇本的風格和標籤；事件從角色的生活和世界觀裡長出來', first: ['basic.style'], more: ['characters', 'world.geography'] }
  ];
  /* 相似的放在一起，熱門的在前。match: false 的那組說的是敘事角度，不算口味，不拿來配對 */
  const TAG_GROUPS = [
    { name: '感情氛圍', tags: [['戀愛', '感情線要有進展'], ['療癒', '留下安慰和餘裕'], ['溫馨', '人與人之間的善意'], ['可愛', '討喜的角色和輕鬆的互動'], ['清新', '乾淨明亮的文字和情感']] },
    { name: '古風奇幻', tags: [['穿越', '來自另一個時代或世界的人，知識和處境有落差'], ['重生', '帶著前一次的記憶重來，想改變結果'], ['玄幻', '自成體系的超凡力量'], ['修仙', '修煉、境界和天道的考驗'], ['宮鬥', '宮裡的權力、結盟和暗算'], ['帝王', '君主的權力、責任和猜忌'], ['武俠', '武功、江湖規矩和俠義'], ['魔幻', '魔法和奇異生物是世界的一部分'], ['虛幻', '夢境和幻象，真假難分']] },
    { name: '懸疑生存', tags: [['推理', '謎底可以從線索推論出來'], ['生存', '資源有限，活下去是第一件事'], ['靈異', '鬼魂或無法解釋的現象'], ['災難', '大規模的天災或人禍'], ['怪物', '非人的威脅，有自己的習性和弱點'], ['生化', '病毒、感染或實驗'], ['戰爭', '戰火下的選擇和代價']] },
    { name: '生活成長', tags: [['青春', '年輕人的心事和第一次'], ['日常', '故事從小事裡長出來'], ['成長', '角色因為經歷而改變'], ['職業', '工作現場的專業和難題'], ['養成', '一點一點把人或事物帶大'], ['家族', '家人之間的情感和恩怨'], ['鄉村', '鄉下的人情、土地和步調']] },
    { name: '翻身致富', tags: [['逆襲', '從被看輕到翻身'], ['富二代', '富裕家庭帶來的資源和包袱'], ['白手起家', '從零開始打拚'], ['財富', '金錢的誘惑和取捨']] },
    { name: '科技遊戲', tags: [['遊戲', '有明確規則和輸贏的遊戲'], ['賽博', '高科技、低生活的都市'], ['科技', '技術改變人的生活'], ['宇宙', '星際、飛船或外星']] },
    { name: '時代世界', tags: [['時代', '特定年代的生活和限制'], ['架空', '自成一格的虛構國度或歷史'], ['異國', '異地的風土和文化差異'], ['政治', '權力、立場和談判'], ['宗教', '信仰和教團，尊重不同的信仰'], ['動物', '動物是重要的角色'], ['自然', '山海、四季和天氣']] },
    { name: '角色視角', match: false, tags: [['兩人', '聚焦兩個人的關係'], ['主角', '聚焦主角一個人的歷程'], ['群像', '好幾個角色各有自己的故事線']] }
  ];
  const MAX_TAGS = 5, OTHER = '其它', NAMES = THEMES.map(t => t.name), TAGS = TAG_GROUPS.flatMap(g => g.tags.map(t => t[0])), HINT = new Map(TAG_GROUPS.flatMap(g => g.tags));
  const uniq = a => [...new Set(a)], list = v => Array.isArray(v) ? v : v == null || v === '' ? [] : [v], ANGLE = new Set(TAG_GROUPS.filter(g => g.match === false).flatMap(g => g.tags.map(t => t[0])));
  /* 喜好可以選的：主題和標籤合在一起。「其它」說不出口味，視角也不算，所以不在裡面 */
  const LIKE_THEMES = NAMES.filter(n => n !== OTHER), LIKE_GROUPS = [{ name: '主題', tags: LIKE_THEMES }].concat(TAG_GROUPS.filter(g => g.match !== false).map(g => ({ name: g.name, tags: g.tags.map(t => t[0]).filter(t => !LIKE_THEMES.includes(t)) }))), LIKES = LIKE_GROUPS.flatMap(g => g.tags), MAX_LIKES = 12;
  /* 註冊時先列出來的標籤，其餘在個人卡片可以再加 */
  const HOT = ['戀愛', '療癒', '穿越', '重生', '魔幻', '推理', '生存', '青春', '日常', '逆襲', '遊戲', '時代'].filter(t => TAGS.includes(t));
  const themeOf = v => THEMES.find(t => t.name === v || t.key === v) || null;

  /* ---------- 舊資料 ----------
   * 2027-01 以前的劇本類型可以選 1 到 3 種：奇幻、科幻、懸疑、推理、療癒、青春、日常、冒險。
   * 能直接對應的成為主題，其餘變成標籤。原本選的類型另外保留在資料裡，不會遺失 */
  const RENAMED = { '奇幻': '魔幻' }, OLD = { '奇幻': { theme: 'adventure', tag: '魔幻' }, '科幻': { theme: 'scifi' }, '懸疑': { theme: 'suspense' }, '推理': { theme: 'suspense', tag: '推理' }, '療癒': { theme: 'other', tag: '療癒' }, '青春': { theme: 'other', tag: '青春' }, '日常': { theme: 'other', tag: '日常' }, '冒險': { theme: 'adventure' } };
  /* 舊類型的代號，素材庫的場景圖與音樂用 */
  const OLD_KEYS = { fantasy: '奇幻', mystery: '推理', healing: '療癒', youth: '青春', daily: '日常' };
  const cleanTags = v => uniq(list(v).map(x => RENAMED[x] || x).filter(x => HINT.has(x))).slice(0, MAX_TAGS);
  /* 舊類型 → 主題與標籤。先用第一個能直接對應的類型當主題；只有奇幻時是冒險，只有療癒、青春或日常時是其它 */
  function fromGenres(genres) {
    const l = uniq(list(genres)).filter(g => OLD[g]); if (!l.length) return { theme: '', tags: [] };
    const plain = l.find(g => !['療癒', '青春', '日常', '奇幻'].includes(g)) || l.find(g => g === '奇幻') || l[0]; return { theme: themeOf(OLD[plain].theme).name, tags: cleanTags(l.map(g => OLD[g].tag).filter(Boolean)) };
  }
  /* 喜好的名稱，照選單的順序。已經不用的舊名稱換成新的，不認得的丟掉 */
  const cleanLikes = v => { const has = new Set(list(v).map(x => RENAMED[x] || x)); return LIKES.filter(x => has.has(x)).slice(0, MAX_LIKES); };
  /* 註冊時選的故事喜好。舊選項換成新的主題和標籤；作品的「遊戲」、氛圍的「浪漫」和「溫馨」改了名字，才不會和標籤、主題混在一起。只能對舊的紀錄用一次 */
  const OLD_PICKS = { '奇幻': ['魔幻'], '懸疑推理': ['懸疑', '推理'], '愛情': ['浪漫', '戀愛'], '青春校園': ['青春'], '恐怖驚悚': ['驚悚'], '歷史古風': ['古風'], '日常療癒': ['日常', '療癒'], '喜劇': ['輕鬆搞笑'], '遊戲': ['電玩'], '浪漫': ['甜蜜'], '溫馨': ['溫暖'] };
  const upPicks = v => uniq(list(v).flatMap(x => OLD_PICKS[x] || [x]));

  /* ---------- 讀取一部劇本的分類 ---------- */
  /* 拿來比對口味的：主題加標籤，不含「其它」和視角。s：{ theme, tags } */
  const tasteOf = s => s ? uniq([s.theme].concat(list(s.tags)).filter(x => LIKES.includes(x))) : [];
  const all = s => [s && s.theme].concat(list(s && s.tags)).filter(Boolean), brief = (s, n = 2) => uniq(all(s)).slice(0, 1 + n);
  /* 每一輪給 AI 的寫法。b 是劇本的基本資料 */
  function guide(b) {
    const t = themeOf(b && b.theme), tags = cleanTags(b && b.tags); if (!t && !tags.length) return '';
    return (t ? `這部劇本的主題是「${t.name}」，照這個主題的寫法推進。和創作者寫的設定不同時，以創作者的設定為準：\n- 推進：${t.push}\n- 選項：${t.choose}\n- 文字：${t.prose}\n- 避免：${t.avoid}\n` : '') + (tags.length ? `分類標籤是故事裡要有的元素，自然地寫進去，不用每一輪都全部出現：${tags.map(x => `${x}（${HINT.get(x)}）`).join('；')}。\n` : '');
  }
  /* ---------- 情境 ----------
   * 一輪故事正在發生什麼。作者不用填，AI 每一輪從這裡選一個（scenes.js 的 moment），素材庫的音樂標著適合哪些情境。
   * 每一行：[代號, 名稱, 氣氛, 說明]。同一種氣氛之間不急著換音樂；HOT_FEEL 是緊張的，進入和離開都立刻換 */
  const MOMENT_GROUPS = [
    { name: '日常陪伴', moments: [['daily', '平常', 'plain', '沒有特別的事，普通的對話和移動'], ['comfort', '陪伴安慰', 'warm', '有人陪著，被理解或被照顧'], ['memory', '回憶往事', 'warm', '想起或說起從前'], ['playful', '輕鬆打鬧', 'bright', '好笑、可愛或鬥嘴'], ['celebrate', '慶祝熱鬧', 'bright', '宴席、市集、節慶或聚會']] },
    { name: '感情起伏', moments: [['confess', '心動告白', 'heart', '靠近、心動或說出心意'], ['farewell', '離別', 'sad', '送行、分開或道別'], ['grief', '失去悲傷', 'sad', '死亡、失敗或無法挽回的事'], ['solitude', '獨處沉思', 'quiet', '一個人靜下來想事情']] },
    { name: '出發前進', moments: [['journey', '旅途趕路', 'road', '在路上，往目的地前進'], ['explore', '探索未知', 'road', '走進沒去過的地方'], ['wonder', '眼前奇景', 'road', '第一次看見壯觀或神奇的景象'], ['prepare', '準備與修煉', 'road', '練習、打造或下定決心'], ['rite', '祈禱儀式', 'solemn', '宗教、祭典或莊嚴的場合']] },
    { name: '真相與算計', moments: [['investigate', '調查線索', 'mystery', '找東西、問人、拼湊真相'], ['scheme', '密謀算計', 'mystery', '交易、布局或爾虞我詐'], ['reveal', '真相揭開', 'mystery', '秘密說破或身分曝光']] },
    { name: '緊張危險', moments: [['standoff', '對峙談判', 'tense', '互不相讓，話裡帶刀'], ['stalk', '危險逼近', 'tense', '躲藏、被盯上或哪裡不對勁'], ['chase', '追逐逃跑', 'action', '追人或被追'], ['battle', '戰鬥', 'action', '動手、開戰或比試'], ['crisis', '危機爆發', 'action', '災難、崩塌或倒數計時']] },
    { name: '事情的結果', moments: [['triumph', '勝利逆轉', 'win', '贏了、翻身或做到了'], ['aftermath', '劫後餘生', 'quiet', '事情剛結束，終於安靜下來']] }
  ];
  const MOMENTS = MOMENT_GROUPS.flatMap(g => g.moments.map(([key, name, feel, line]) => ({ key, name, feel, line }))), HOT_FEEL = ['tense', 'action'], momentOf = v => MOMENTS.find(m => m.key === v || m.name === v) || null;
  /* 沒有寫情境，或寫「平常」時，從氛圍（scenes.js 的 mood）看是哪一種氣氛 */
  const MOOD_FEEL = { calm: 'plain', warm: 'plain', romantic: 'heart', joyful: 'bright', sad: 'sad', lonely: 'quiet', epic: 'road', mysterious: 'mystery', tense: 'tense', dangerous: 'tense', eerie: 'tense' };
  const feelOf = n => { const m = n && momentOf(n.moment); return m && m.feel !== 'plain' ? m.feel : n && MOOD_FEEL[(n.mood || [])[0]] || 'plain'; };
  const startGuide = b => { const t = themeOf(b && b.theme); return t ? `主題是「${t.name}」：${t.start}。` : ''; };
  return { THEMES, NAMES, OTHER, TAG_GROUPS, TAGS, MAX_TAGS, LIKE_THEMES, LIKE_GROUPS, LIKES, MAX_LIKES, HOT, RENAMED, OLD, OLD_KEYS, ANGLE, themeOf, hintOf: t => HINT.get(t) || '', cleanTags, cleanLikes, upPicks, fromGenres, tasteOf, all, brief, guide, startGuide, MOMENT_GROUPS, MOMENTS, HOT_FEEL, momentOf, feelOf };
});
